import { useCallback, useEffect, useRef, useState } from "react";
import { readBalance, type Balance, type BalanceRead } from "./balance";
import {
  LAUNCH_INTAKE_LIMIT_MS,
  takeInNotificationBalances,
  watchAddress,
} from "./notificationIntake";
import { watchRefreshTriggers, watchReturns } from "./refreshTriggers";
import {
  OFFLINE,
  shown,
  type Facts,
  type Problem,
  type Shown,
} from "./screenState";
import { readSession, SignOutFailed, signOut, type Session } from "./session";
import {
  forgetStoredBalance,
  loadStoredBalance,
  storeBalance,
} from "./storedBalance";
import {
  forgetThisDevice,
  keepSubscriptionUp,
  unsubscribeThisDevice,
} from "./subscriptionUpkeep";
import {
  useTransactionList,
  type LoginEnded,
  type TransactionListModel,
} from "./useTransactionList";

/** How long the first question may go unanswered before the screen says the server is waking (D2). */
const WAKING_AFTER_MS = 1_500;

/**
 * How long the first question may go unanswered before the waking-up screen offers to try again (D2): 45 s, from the
 * wait measured on 2026-11-28 (c020 design.md D1; ADR-0006's note of that day). Every normal wait had its data by
 * 39 s, and the first question is answered before the data, so the mark clears normal waits by a little over 6 s.
 */
const SLOW_AFTER_MS = 45_000;

/**
 * How long a refresh may go unanswered before it counts as offline (D3): every balance read but the first load's own,
 * whether or not a read has succeeded yet, and asking again who is signed in. The same limit holds for an upkeep of the
 * push subscription and for the request to forget this device at a sign-out (c013 design.md D1, D2).
 */
const REFRESH_LIMIT_MS = 60_000;

/**
 * Runs `work` with the refresh's limit: its signal aborts after `REFRESH_LIMIT_MS`, and the timer goes once it ends. A
 * timer of the page's own, not AbortSignal.timeout, so the tests' clock drives it too.
 */
async function withRefreshLimit<T>(
  work: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const limit = new AbortController();
  const limitTimer = setTimeout(() => {
    limit.abort();
  }, REFRESH_LIMIT_MS);
  try {
    return await work(limit.signal);
  } finally {
    clearTimeout(limitTimer);
  }
}

/**
 * Waits for `work` until it settles, or at most `REFRESH_LIMIT_MS`, then goes on without it (c013 design.md D4: an
 * unsubscribe the browser leaves hanging). A timer of the page's own, cleared once `work` settles.
 */
async function atMostTheRefreshLimit(work: Promise<void>): Promise<void> {
  let limitTimer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<void>((resolve) => {
    limitTimer = setTimeout(resolve, REFRESH_LIMIT_MS);
  });
  try {
    await Promise.race([work, limit]);
  } finally {
    clearTimeout(limitTimer);
  }
}

/** What `withinLimit` answers when the limit came first. */
const LIMIT_REACHED = Symbol("limit reached");

/**
 * `work`'s answer when it settles within `ms`, else `LIMIT_REACHED`, while `work` goes on (c019 design.md D6: the
 * launch's wait for the intake). A timer of the page's own, cleared once `work` settles, so the tests' clock drives it.
 */
async function withinLimit<T>(
  work: Promise<T>,
  ms: number,
): Promise<T | typeof LIMIT_REACHED> {
  let limitTimer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<typeof LIMIT_REACHED>((resolve) => {
    limitTimer = setTimeout(() => resolve(LIMIT_REACHED), ms);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(limitTimer);
  }
}

/**
 * The balance to show (c019 design.md D6): the newer, by `readAt` compared as moments, of the latest read and the one
 * the phone keeps, which a notification's balance may have replaced; the read on a tie; either when the other is none.
 */
function newer(read: Balance | null, kept: Balance | null): Balance | null {
  if (read === null) return kept;
  if (kept === null) return read;
  return Date.parse(kept.readAt) > Date.parse(read.readAt) ? kept : read;
}

/** What the app's screens need from the sequence: what to show, and what the user's actions do. */
export interface AccountScreenModel {
  shown: Shown;
  /** The transaction list in the list slot (c010 design.md D8): what it shows, and its older pages. */
  list: Pick<TransactionListModel, "shown" | "loadOlder" | "retryOlder">;
  /** "Obnovit": the screen's refresh signal (`repeat`). */
  refresh: () => void;
  /** "Zkusit znovu": asks again on the slow waking-up screen; otherwise repeats what was under way, at once (`repeat`). */
  retry: () => void;
  /** "Odhlásit se" in the account menu; settles when the sign-out has ended, whatever its outcome (it never rejects). */
  signOut: () => Promise<void>;
  /** Turning notifications on failed (c012 design.md D8): the screen's one problem becomes the failure, replacing any other. */
  notificationsFailed: (offline: boolean) => void;
  /** A new turn-on (c012 design.md D8): clears that failure only; any read still clears every problem. */
  notificationsRetried: () => void;
}

/** A wake under way (D2): which of the first reads have landed since the woken server answered (c010 design.md D8). */
interface Wake {
  balance: boolean;
  list: boolean;
}

/**
 * The account screen's sequence (c009 design.md D2, D3, D4, D7): at start, the balance the phone keeps, loaded once the
 * launch's intake of notification balances has ended, or after 300 ms at most (`LAUNCH_INTAKE_LIMIT_MS`, c019
 * design.md D6); and who is signed in (`GET /api/me`), then, only for a signed-in user, the balance (`GET /api/balance`),
 * one after the other, so nothing is read at the bank for a visitor who gets the sign-in screen. The balance shown is
 * the newer, by `readAt`, of the latest read and the one the phone keeps, the read on a tie (`newer`, c019 D6): a read
 * does not replace a kept balance read later. The shown balance is confirmed (c019 D8) while it is what a successful
 * read returned: a balance an intake shows in its place is not. Any other outcome of a read, and every return to the
 * screen (an opening), clears it; "Obnovit" and coming back online leave it as it is.
 * What it learns becomes `Facts`, and the screen is what `shown` makes of them. The first question's wait: from 1.5 s
 * without an answer it is long, and an answer that took that long woke the server; from 45 s it is slow, and "Zkusit
 * znovu" asks again and starts the 45 s over (D2). The first load has no other cap (D3).
 *
 * Notifications' balances are taken in (`takeInNotificationBalances`, c019 design.md D5, D6) at a launch, from the
 * page's address and the notifications the phone still shows; at every return to the screen, from both; and at every
 * `hashchange`, from the address. Each keeps a balance only by c015's rule (`keepNotificationBalance`), and the kept
 * balance is loaded again only when one kept something; an intake that ends after the launch's 300 ms still does.
 *
 * One signal repeats what was under way (`repeat`): "Obnovit", "Zkusit znovu", every return to the screen and coming
 * back online (`watchRefreshTriggers`). With who is signed in unanswered (found offline, no usable answer), it asks
 * again, and the balance only after it; for a signed-in user, it reads the balance again. Both have the 60 s limit,
 * then end as offline. One question and one read at a time: a repeat while one is under way is ignored, not queued.
 * Each new question or read clears the screen's problem the moment it starts, and its outcome sets the next (D3, D7 c).
 *
 * The transaction list joins the screen (c010 design.md D8; `useTransactionList`): its newest page is read once the
 * server has named a signed-in user, beside the balance, and again on every repeat, so both requests go out together.
 * It reports whether it reads, its problem and whether a list is on screen, and `shown` makes one screen of both. After
 * a wake, the waking-up screen stays until both first reads have landed, whatever they brought.
 *
 * "Odhlásit se" signs out, after asking the server to forget this device (c013 design.md D2); once the server has
 * confirmed it, the balance the phone keeps is forgotten, the phone's push subscription unsubscribed, and the sign-in
 * screen shows with its note that the sign-out happened. A sign-out that failed (a server error, offline) leaves the
 * visitor on the account screen, still signed in, so the note never claims a sign-out that did not happen (c007
 * design.md D2). A 401 or 403 to who is signed in, to a balance read or to the list's newest page forgets the balance
 * and unsubscribes the phone too, and shows the sign-in screen (without the note) or the no-access screen (D4, D5 c;
 * c010 D8; c013 D4). The login ends only once on the screen: from then on nothing is read again and no upkeep runs, also
 * while the next screen waits for the phone's unsubscribe.
 *
 * The phone's push subscription is kept right at every opening (c013 design.md D1; `keepSubscriptionUp`). A launch: the
 * moment the screen learns that a user is signed in, by the first answer to who is signed in or a repeated one, an
 * upkeep runs beside the balance read, which never waits for it. A return: every return to the screen while a user is
 * signed in (`watchReturns`). One at a time, so an opening while one runs is ignored, with the refresh's limit; what it
 * comes to is never shown, but a 401 or 403 to one of its requests ends the login, once, as the list's does. "Obnovit"
 * and coming back online are no openings, so they run none. No upkeep starts while a sign-out is under way, from the
 * tap until it has ended, confirmed or failed (c013 design.md D2).
 */
export function useAccountScreen(): AccountScreenModel {
  const [session, setSession] = useState<Session | "waiting">("waiting");
  const [stored, setStored] = useState<Balance | null>(null);
  /** The kept balance has not been loaded yet at the launch: it waits for the intake (c019 design.md D6). */
  const [keptLoading, setKeptLoading] = useState(true);
  const [balance, setBalance] = useState<Balance | null>(null);
  /** `balance` is what this opening's latest balance read returned, and that read succeeded (c019 design.md D8). */
  const [readConfirmed, setReadConfirmed] = useState(false);
  const [reading, setReading] = useState<Facts["reading"]>("no");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [wait, setWait] = useState<Facts["wait"]>("short");
  const [wake, setWake] = useState<Wake | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  /** Set the moment a sign-out starts, so a second tap in the same turn sees it (state would not yet). */
  const signOutUnderWay = useRef(false);
  /** Whether the screen is on the page, for answers that come after it left. */
  const onPage = useRef(false);
  /** The first question has been answered. */
  const firstAnswered = useRef(false);
  /** The first question had no answer after `WAKING_AFTER_MS`: the server was asleep. */
  const firstAnswerLate = useRef(false);
  /** The 45 s mark's timer, started over by "Zkusit znovu" on the slow waking-up screen. */
  const slowMark = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Set the moment the question starts, so a second one asked for in the same turn sees it (state would not yet). */
  const askUnderWay = useRef(false);
  /** The latest question's number: the answer to one asked before it was given up, and is ignored. */
  const latestQuestion = useRef(0);
  /** As `askUnderWay`, for a balance read. */
  const readUnderWay = useRef(false);
  /**
   * How many logins have ended on this screen: a read started before the latest end lands for nobody, and is dropped;
   * once one has ended, nothing is read again nor any upkeep run (`repeat`, `runUpkeep`).
   */
  const loginsEnded = useRef(0);
  /**
   * How many returns to the screen there have been (c019 design.md D8: every return is an opening): a balance read
   * confirms the balance only when none came while it ran.
   */
  const openings = useRef(0);
  /** As `readUnderWay`, for an upkeep of the push subscription: an opening while one runs is ignored, not queued. */
  const upkeepUnderWay = useRef(false);

  /**
   * The device has no allowed login any more (D4, D5 c): a sign-out the server confirmed, or a 401 or 403 to who is
   * signed in or to a balance read. The balance the phone keeps is forgotten and the phone's push subscription
   * unsubscribed, together, before `next`, the sign-in or no-access screen, shows (c013 design.md D4); a failure of
   * either is ignored, and an unsubscribe the browser leaves hanging holds the next screen at most the refresh's limit.
   * What the screen held goes with them, and a read still under way is dropped when it lands.
   */
  const endLogin = useCallback(async (next: Session): Promise<void> => {
    loginsEnded.current += 1;
    await Promise.all([
      forgetStoredBalance(),
      atMostTheRefreshLimit(unsubscribeThisDevice()),
    ]);
    if (!onPage.current) return;

    setSession(next);
    setBalance(null);
    setReadConfirmed(false);
    setStored(null);
    setReading("no");
    setProblem(null);
  }, []);

  /**
   * A first read has landed, whatever it brought (D2; c010 design.md D8): once the balance's and the list's newest page
   * both have, a wake is over, and the server is awake for every read after them (D3).
   */
  const landed = useCallback((read: keyof Wake): void => {
    setWake((now) => {
      if (now === null) return null;
      const next = { ...now, [read]: true };
      return next.balance && next.list ? null : next;
    });
  }, []);

  /**
   * The list's newest page, or one of the upkeep's own requests, found the login ended (c010 design.md D8; c013 design.md
   * D1, D4): the same as a balance read that does (D5 c), once; the login ends only once on this screen, so an answer
   * that lands after that is dropped.
   */
  const endLoginOnce = useCallback(
    (ended: LoginEnded): void => {
      if (loginsEnded.current > 0) return;
      void endLogin(
        ended.kind === "signed out"
          ? { kind: "signed-out", justSignedOut: false }
          : { kind: "refused", email: ended.email },
      );
    },
    [endLogin],
  );

  const listLanded = useCallback((): void => {
    landed("list");
  }, [landed]);

  /**
   * One balance read, as `readTheBalance` (below) describes. Answers how the balance is read once more, when a return to the
   * screen came while this read ran (a refresh once a read has succeeded, else as this one), or `null` when no read
   * follows.
   */
  const readOnce = useCallback(
    async (
      as: "first" | "refresh",
      firstLoad: boolean,
    ): Promise<"first" | "refresh" | null> => {
      readUnderWay.current = true;
      const login = loginsEnded.current;
      const opening = openings.current;
      setReading(as);
      setProblem(null);

      // A timer of the page's own, not AbortSignal.timeout, so the tests' clock drives it too.
      const limit = firstLoad ? undefined : new AbortController();
      const limitTimer =
        limit === undefined
          ? undefined
          : setTimeout(() => {
              limit.abort();
            }, REFRESH_LIMIT_MS);

      let read: BalanceRead;
      try {
        read = await readBalance({ signal: limit?.signal });
      } finally {
        clearTimeout(limitTimer);
        readUnderWay.current = false;
      }
      if (!onPage.current || login !== loginsEnded.current) return null;

      // A read has landed, whatever it brought: a wake no longer waits for it (D2, D3; c010 design.md D8).
      landed("balance");

      // The login has ended (D5 c): a 401 leads to the sign-in screen, with no note that a sign-out happened; a 403 to
      // the no-access screen, naming the account.
      if (read.kind === "signed out") {
        await endLogin({ kind: "signed-out", justSignedOut: false });
        return null;
      }
      if (read.kind === "refused") {
        await endLogin({ kind: "refused", email: read.email });
        return null;
      }

      setReading("no");
      // Only a successful read started in the current opening confirms the shown balance; every other outcome (offline,
      // the 60 s limit, a bank problem, an unexpected answer) leaves it unconfirmed, so a failed "Obnovit" turns a live
      // balance stale, and a read started before a return confirms nothing (c019 design.md D8).
      const sameOpening = opening === openings.current;
      setReadConfirmed(read.kind === "read" && sameOpening);
      if (read.kind === "read") {
        setBalance(read.balance);
        // Kept after every successful read, in place of the one before (D4); a failed write is ignored.
        void storeBalance(read.balance);
      }
      if (read.kind === "offline") setProblem(OFFLINE);
      // A failure at the bank, or an answer the app cannot read, keeps what is shown, with its banner (D5).
      if (
        read.kind === "bank unavailable" ||
        read.kind === "bank rate limited" ||
        read.kind === "bank access expired" ||
        read.kind === "unexpected"
      )
        setProblem({ kind: read.kind });

      // A return came while this read ran, and its own repeat was ignored: the opening gets a read of its own now.
      if (sameOpening) return null;
      return read.kind === "read" ? "refresh" : as;
    },
    [endLogin, landed],
  );

  /**
   * Reads the balance and takes in what it brought, unless a read is under way: then nothing is sent. `as` is how the
   * screen shows it: as the first read until one has succeeded, then as a refresh. Every read but the first load's own
   * (`firstLoad`, the one after the first answer to who is signed in) is a refresh for the limit: with no answer after
   * `REFRESH_LIMIT_MS` it is aborted, and so ends as offline (D3); the first load's read has no limit, since the first
   * load shows the waking-up screens instead (D2). A read that lands after the login ended is neither shown nor kept
   * (D4); one that finds the login ended (401, 403) ends it here too. Once a read has landed, whatever its outcome, the
   * wake no longer waits for it (`landed`): after the wake, reads show the header refreshing or the placeholder, never
   * the waking-up screen (D2, D3).
   *
   * Only a read started in the current opening confirms the balance (c019 design.md D8, E-1). A return to the screen
   * while a read is under way finds its own repeat ignored; so once that read has landed, confirming nothing, the
   * balance is read once more, with the refresh's limit, and that read is the opening's own. One read after another,
   * never a queue: other repeats during a read, such as "Obnovit", stay ignored.
   */
  const readTheBalance = useCallback(
    async (as: "first" | "refresh", firstLoad: boolean): Promise<void> => {
      if (readUnderWay.current) return;
      let next: "first" | "refresh" | null = as;
      let first = firstLoad;
      while (next !== null) {
        next = await readOnce(next, first);
        first = false;
      }
    },
    [readOnce],
  );

  /**
   * One upkeep of the phone's push subscription (c013 design.md D1), unless one is under way, a sign-out is under way
   * (from the tap until it has ended, confirmed or failed; D2), or a login has ended on this screen (`repeat`): then
   * nothing is asked. An upkeep already running at the tap goes on as it is (D2); after a failed sign-out, the next
   * opening runs one again (D3). It has the refresh's limit: with no answer after `REFRESH_LIMIT_MS` its request is
   * aborted, so a request left unanswered cannot block the next opening's upkeep. It runs under the login it started
   * with, while the screen is on the page (D6). What it comes to is never shown; only a 401 or 403 to one of its requests
   * ends the login, as the list's does (D1, D4).
   */
  const runUpkeep = useCallback(async (): Promise<void> => {
    if (
      upkeepUnderWay.current ||
      signOutUnderWay.current ||
      loginsEnded.current > 0
    )
      return;
    upkeepUnderWay.current = true;
    const login = loginsEnded.current;

    try {
      const outcome = await withRefreshLimit((signal) =>
        keepSubscriptionUp({
          stillSignedIn: () => onPage.current && login === loginsEnded.current,
          signal,
        }),
      );
      if (outcome.kind === "login ended") endLoginOnce(outcome.ended);
    } finally {
      upkeepUnderWay.current = false;
    }
  }, [endLoginOnce]);

  /**
   * Asks who is signed in, unless the question is under way: then nothing is sent, and the answer is `null`. `anew`
   * asks again all the same and gives the question under way up: its answer, whenever it comes, is `null` too. `signal`
   * aborts the request, which then reads as offline.
   */
  const askOnce = useCallback(
    async ({
      anew = false,
      signal,
    }: {
      anew?: boolean;
      signal?: AbortSignal;
    } = {}): Promise<Session | null> => {
      if (askUnderWay.current && !anew) return null;
      askUnderWay.current = true;
      const question = ++latestQuestion.current;

      try {
        const answer = await readSession({ signal });
        return question === latestQuestion.current ? answer : null;
      } finally {
        if (question === latestQuestion.current) askUnderWay.current = false;
      }
    },
    [],
  );

  /**
   * Who is signed in, as the server answered: it replaces the screen's problem (offline, unexpected, or none), and for a
   * signed-in user the balance is read next, as the first load's read when `firstLoad` (`readTheBalance`). Nobody signed
   * in (401) or a refused account (403): the device has no allowed login, so the balance it keeps is forgotten first
   * (D4).
   */
  const takeInAnswer = useCallback(
    async (answer: Session, firstLoad: boolean): Promise<void> => {
      if (!onPage.current) return;
      if (answer.kind === "signed-out" || answer.kind === "refused") {
        await endLogin(answer);
        return;
      }

      setSession(answer);
      setProblem(
        answer.kind === "offline" || answer.kind === "unexpected"
          ? { kind: answer.kind }
          : null,
      );
      if (answer.kind === "signed-in") await readTheBalance("first", firstLoad);
    },
    [endLogin, readTheBalance],
  );

  /**
   * Asks who is signed in again, after the first question found the phone offline or got an unexpected answer, and takes
   * in the answer; nothing when a question is under way (D3, "Asking again who is signed in"). The moment it starts,
   * the screen's problem goes, and the screen shows what it has, the stored balance in its default state or the empty
   * frame: who is signed in is unknown again, with a short wait, so no waking-up screen (the 1.5 s and 45 s marks belong
   * to the first load). With no answer after `REFRESH_LIMIT_MS` it is aborted, and so ends as offline. For a signed-in
   * user the balance read follows, with the refresh's limit.
   */
  const askWhoIsSignedIn = useCallback(async (): Promise<void> => {
    if (askUnderWay.current) return;
    setSession("waiting");
    setWait("short");
    setProblem(null);

    const answer = await withRefreshLimit((signal) => askOnce({ signal }));
    if (answer !== null) await takeInAnswer(answer, false);
  }, [askOnce, takeInAnswer]);

  /**
   * The first load's answer to who is signed in: a signed-in user's that took 1.5 s or more woke the server, so the
   * waking-up screen stays until the reads that follow at once, the balance's and the list's newest page, have landed,
   * whatever they bring (D2; c010 design.md D8; `landed` ends the wake). Any other late answer is no wake: no answer at
   * all is offline (D2), and after an unexpected one no read follows until a repeated question; the sign-in and
   * no-access screens have no waking-up screen. The balance read that follows it is the first load's, with no limit.
   */
  const takeInFirstAnswer = useCallback(
    async (answer: Session): Promise<void> => {
      firstAnswered.current = true;
      if (firstAnswerLate.current && answer.kind === "signed-in")
        setWake({ balance: false, list: false });
      await takeInAnswer(answer, true);
    },
    [takeInAnswer],
  );

  /** From 45 s without the first answer, the waking-up screen is the slow one (D2). */
  const markSlowIfUnanswered = useCallback((): void => {
    if (!firstAnswered.current) setWait("slow");
  }, []);

  useEffect(() => {
    onPage.current = true;

    // Loads what the phone keeps, without waiting for any answer (D2); a failing store reads as none. At a launch it
    // runs once the intake has ended or its 300 ms have passed (`loadStored`), later after each intake that kept one.
    async function showStored(): Promise<void> {
      const kept = await loadStoredBalance();
      if (onPage.current) setStored(kept);
    }

    // A launch first takes in the balance of the notification that opened it and of those the phone still shows (c019
    // design.md D5, D6), so the older kept balance never flashes before it; a browser call left hanging holds the kept
    // balance back for 300 ms at most, and an intake that ends later still shows what it kept. Until the kept balance
    // has loaded, the screen shows neither the whole-screen offline state nor the balance's placeholder (`keptLoading`).
    async function loadStored(): Promise<void> {
      const intake = takeInNotificationBalances({
        fromAddress: true,
        fromList: true,
      });
      const first = await withinLimit(intake, LAUNCH_INTAKE_LIMIT_MS);
      await showStored();
      if (onPage.current) setKeptLoading(false);
      if (first !== LIMIT_REACHED) return;
      if ((await intake).kept) await showStored();
    }

    // While the screen is on the page (c019 design.md D5, D6): a tap on a notification while the app is in the
    // background, on this page, changes its fragment, and every change is taken in; every return to the screen takes in
    // the notifications the phone still shows, and the page's address in case. The screen then shows the balance kept
    // from them; a fragment's intake that keeps nothing changes nothing. A return always loads the kept balance again,
    // as every opening does (account-balance): the service worker may have kept a push's balance behind the open page,
    // from a notification of its own that carries no address; the newer of it and the read is shown.
    async function takeIn(fromList: boolean): Promise<void> {
      const { kept } = await takeInNotificationBalances({
        fromAddress: true,
        fromList,
      });
      if (kept || fromList) await showStored();
    }
    const stopWatchingAddress = watchAddress(() => {
      void takeIn(false);
    });
    // Every return is an opening (c019 design.md D8): the balance is no longer confirmed, and waits for the read the
    // return repeats (`watchRefreshTriggers`), or, with a read under way, for the one that follows it (`readTheBalance`).
    // Coming back online is no opening and leaves it as it is.
    const stopWatchingReturns = watchReturns(() => {
      openings.current += 1;
      setReadConfirmed(false);
      void takeIn(true);
    });

    // The first question unanswered after 1.5 s: the server is waking (D2).
    const wakingMark = setTimeout(() => {
      if (firstAnswered.current) return;
      firstAnswerLate.current = true;
      setWait("long");
    }, WAKING_AFTER_MS);
    slowMark.current = setTimeout(markSlowIfUnanswered, SLOW_AFTER_MS);

    async function start(): Promise<void> {
      const answer = await askOnce();
      if (answer !== null) await takeInFirstAnswer(answer);
    }

    void loadStored();
    void start();

    return () => {
      stopWatchingAddress();
      stopWatchingReturns();
      clearTimeout(wakingMark);
      clearTimeout(slowMark.current);
      onPage.current = false;
    };
  }, [askOnce, takeInFirstAnswer, markSlowIfUnanswered]);

  /**
   * "Zkusit znovu" on the slow waking-up screen (D2): the first question is sent again, the one still unanswered given
   * up, and the 45 s start over; the page is never reloaded.
   */
  const askAgainAfterASlowWake = useCallback(async (): Promise<void> => {
    setWait("long");
    clearTimeout(slowMark.current);
    slowMark.current = setTimeout(markSlowIfUnanswered, SLOW_AFTER_MS);

    const answer = await askOnce({ anew: true });
    if (answer !== null) await takeInFirstAnswer(answer);
  }, [askOnce, takeInFirstAnswer, markSlowIfUnanswered]);

  const signedIn = session !== "waiting" && session.kind === "signed-in";
  const unanswered =
    session === "waiting" ||
    session.kind === "offline" ||
    session.kind === "unexpected";
  const hasRead = balance !== null;

  // The openings (c013 design.md D1). A launch: the moment the server names a signed-in user, by the first answer or a
  // repeated one, the upkeep runs beside the balance read, which has already gone out. A return: every return to the
  // screen while the user stays signed in; the watch stops when the login ends.
  useEffect(() => {
    if (!signedIn) return undefined;
    void runUpkeep();
    return watchReturns(() => {
      void runUpkeep();
    });
  }, [signedIn, runUpkeep]);

  // The list reads its newest page once the server has named a signed-in user, never for a visitor (c010 design.md D8).
  const list = useTransactionList({
    enabled: signedIn,
    onLoginEnded: endLoginOnce,
    onNewestLanded: listLanded,
  });
  const { refresh: refreshTheList } = list;

  /**
   * Repeats what was under way (D2, D3): the question while who is signed in is unanswered; for a signed-in user, the
   * balance read, shown as the first read until one succeeded, and always with the refresh's limit, and the list's newest
   * page with it (c010 design.md D8). Nothing for a visitor on the sign-in or no-access screen, and nothing once a login
   * has ended on this screen, though its next screen may still wait for the phone's unsubscribe: the login ends only
   * once on a screen (c013 design.md D4), and signing in again opens the page afresh (c007 design.md D2).
   */
  const repeat = useCallback((): void => {
    if (loginsEnded.current > 0) return;
    if (signedIn) {
      void readTheBalance(hasRead ? "refresh" : "first", false);
      refreshTheList();
    } else if (unanswered) void askWhoIsSignedIn();
  }, [
    signedIn,
    unanswered,
    hasRead,
    readTheBalance,
    refreshTheList,
    askWhoIsSignedIn,
  ]);

  // Every return to the screen and coming back online repeat what was under way: no throttle.
  useEffect(() => watchRefreshTriggers(repeat), [repeat]);

  /** "Zkusit znovu": on the slow waking-up screen it asks again at once; otherwise it repeats what was under way. */
  const retry = useCallback((): void => {
    if (session === "waiting" && wait === "slow") void askAgainAfterASlowWake();
    else repeat();
  }, [session, wait, askAgainAfterASlowWake, repeat]);

  /**
   * "Odhlásit se" (D6): one sign-out at a time, busy while it runs. First the server is asked to forget this device,
   * while the login still allows it, with the refresh's limit; whatever it answers, the sign-out request follows (c013
   * design.md D2). Confirmed: the balance the phone keeps is forgotten and the phone unsubscribed before the signed-out
   * screen shows (D4; c013 D4). Failed: the visitor stays signed in on the account screen, the balance shown and kept,
   * the phone's subscription with it, and its banner, offline or not, replaces any other.
   */
  async function signOutFromMenu(): Promise<void> {
    if (signOutUnderWay.current) return;
    signOutUnderWay.current = true;
    setSigningOut(true);

    await withRefreshLimit((signal) => forgetThisDevice({ signal }));

    try {
      await signOut();
    } catch (failure) {
      setProblem({
        kind: "sign-out failed",
        offline: failure instanceof SignOutFailed && failure.offline,
      });
      setSigningOut(false);
      signOutUnderWay.current = false;
      return;
    }

    await endLogin({ kind: "signed-out", justSignedOut: true });
    setSigningOut(false);
    signOutUnderWay.current = false;
  }

  /** Turning notifications on failed (c012 design.md D8): set like a failed sign-out, replacing any other problem. */
  const notificationsFailed = useCallback((offline: boolean): void => {
    setProblem({ kind: "notifications failed", offline });
  }, []);

  /** A new turn-on (c012 design.md D8): clears its earlier failure, and only that. */
  const notificationsRetried = useCallback((): void => {
    setProblem((current) =>
      current?.kind === "notifications failed" ? null : current,
    );
  }, []);

  const balanceShown = newer(balance, stored);
  const facts: Facts = {
    session,
    balance: balanceShown,
    keptLoading,
    // Confirmed only while the shown balance is the read's itself: one an intake shows in its place is not (D8).
    confirmed:
      readConfirmed && balanceShown !== null && balanceShown === balance,
    reading,
    wait,
    wokeUp: wake !== null,
    problem,
    signingOut,
    list: list.report,
  };

  return {
    shown: shown(facts),
    list: {
      shown: list.shown,
      loadOlder: list.loadOlder,
      retryOlder: list.retryOlder,
    },
    refresh: repeat,
    retry,
    signOut: signOutFromMenu,
    notificationsFailed,
    notificationsRetried,
  };
}
