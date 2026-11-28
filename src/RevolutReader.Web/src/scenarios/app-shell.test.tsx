import { isInaccessible, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect } from "vitest";
import { errorBanner, warningBanner } from "../test/banners";
import {
  ago,
  HOUR,
  MINUTE,
  SECOND,
  startTestClock,
  timePasses,
  userOnTheTestClock,
} from "../test/clock";
import { renderApp } from "../test/renderApp";
import { scenario } from "../test/scenario";
import {
  after,
  balance,
  goOffline,
  goOnline,
  kept,
  leaveApp,
  noAnswerYet,
  phoneKeeps,
  serverError,
  signedIn,
} from "../test/server";
import { cloudDrawing } from "../test/wakingCloud";

const LUCIE = signedIn("Lucie Nováková", "lucie@example.com");
const WAKING_UP = "Server se probouzí";
const WAKING_UP_SENTENCE =
  "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty.";
const SLOW_WAKE =
  "Trvá to déle než obvykle. Zkontroluj připojení, nebo to zkus znovu.";
const OFFLINE_NOTHING_STORED =
  "Zůstatek a pohyby se načtou, jakmile budeš online.";
const HEALTH_CHECK = "GET /health";

scenario("app-shell", "The top bar shows the app name", async () => {
  renderApp("iPhone Home Screen", { whoIsSignedIn: LUCIE });

  const name = within(await screen.findByRole("banner")).getByText(
    "Tarjeta Papá",
  );
  expect(name).toBeInTheDocument();
  expect(name.closest("[lang]")).toHaveAttribute("lang", "es");
});

scenario("app-shell", "The account menu shows who is signed in", async () => {
  renderApp("iPhone Home Screen", { whoIsSignedIn: LUCIE });
  const user = userEvent.setup();
  const trigger = await screen.findByRole("button", {
    name: "Účet a odhlášení",
  });
  expect(screen.getByRole("banner")).toContainElement(trigger);

  await user.click(trigger);

  const menu = await screen.findByRole("menu");
  expect(within(menu).getByText("Přihlášený účet")).toBeInTheDocument();
  expect(within(menu).getByText("Lucie Nováková")).toBeInTheDocument();
  expect(within(menu).getByText("lucie@example.com")).toBeInTheDocument();
  expect(within(menu).getAllByRole("menuitem")).toHaveLength(1);
  expect(
    within(menu).getByRole("menuitem", { name: "Odhlásit se" }),
  ).toBeInTheDocument();
});

scenario(
  "app-shell",
  "A sleeping server shows the waking-up screen after 1.5 seconds",
  async () => {
    startTestClock();
    renderApp("iPhone Home Screen", {
      whoIsSignedIn: after(28 * SECOND, LUCIE),
      balance: balance(286.4),
    });

    await timePasses(0);
    expect(screen.queryByText(WAKING_UP)).not.toBeInTheDocument();
    await timePasses(1.5 * SECOND);
    expect(screen.getByText(WAKING_UP)).toBeInTheDocument();
    expect(screen.getByText(WAKING_UP_SENTENCE)).toBeInTheDocument();

    await timePasses(28 * SECOND - 1.5 * SECOND);
    expect(screen.getByText("286,40 €")).toBeInTheDocument();
    expect(screen.queryByText(WAKING_UP)).not.toBeInTheDocument();
  },
);

scenario(
  "app-shell",
  "A slow wake offers to try again after 45 seconds",
  async () => {
    startTestClock();
    const app = renderApp("iPhone Home Screen", {
      whoIsSignedIn: noAnswerYet,
    });
    const user = userOnTheTestClock();

    await timePasses(44 * SECOND);
    expect(screen.getByText(WAKING_UP)).toBeInTheDocument();
    expect(
      screen.queryByText(SLOW_WAKE),
      "the slow sentence before 45 seconds",
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Zkusit znovu" }),
      '"Zkusit znovu" before 45 seconds',
    ).not.toBeInTheDocument();
    await timePasses(SECOND);

    expect(screen.getByText(WAKING_UP)).toBeInTheDocument();
    expect(screen.getByText(SLOW_WAKE)).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Zkusit znovu" });
    expect(app.timesSent("GET /api/me")).toBe(1);
    await user.click(retry);
    await timePasses(0);
    expect(app.timesSent("GET /api/me")).toBe(2);
  },
);

scenario(
  "app-shell",
  "The waking-up screen shows the card waking the sleeping cloud",
  async () => {
    startTestClock();
    renderApp("iPhone Home Screen", {
      whoIsSignedIn: after(28 * SECOND, LUCIE),
      balance: balance(286.4),
    });

    await timePasses(1.5 * SECOND);

    const drawing = theCloudsDrawing();
    const wakingUp = wakingUpScreen();
    expect(wakingUp.contains(drawing), "the drawing is on the card").toBe(true);
    const sentence = within(wakingUp).getByText(WAKING_UP_SENTENCE);
    const bar = within(wakingUp).getByRole("progressbar");
    expect(
      standsBelow(drawing, sentence),
      "the drawing stands below the sentence",
    ).toBe(true);
    expect(standsBelow(bar, drawing), "the bar stands below the drawing").toBe(
      true,
    );

    expect(
      isInaccessible(drawing),
      "a screen reader does not meet the drawing",
    ).toBe(true);
    expect(
      within(wakingUp).queryAllByRole("img"),
      "the images a screen reader meets on the waking-up screen",
    ).toEqual([]);
  },
);

scenario(
  "app-shell",
  "The cloud's story goes on when the wake turns slow",
  async () => {
    startTestClock();
    renderApp("iPhone Home Screen", { whoIsSignedIn: noAnswerYet });

    await timePasses(1.5 * SECOND);
    const underWay = theCloudsDrawing();
    expect(screen.queryByText(SLOW_WAKE)).not.toBeInTheDocument();

    await timePasses(45 * SECOND - 1.5 * SECOND);
    expect(screen.getByText(SLOW_WAKE)).toBeInTheDocument();

    expect(cloudDrawing(), "the same drawing, its story going on").toBe(
      underWay,
    );
  },
);

scenario(
  "app-shell",
  '"Zkusit znovu" starts the cloud\'s story over',
  async () => {
    startTestClock();
    renderApp("iPhone Home Screen", { whoIsSignedIn: noAnswerYet });
    const user = userOnTheTestClock();
    await timePasses(45 * SECOND);
    const retry = screen.getByRole("button", { name: "Zkusit znovu" });
    const before = theCloudsDrawing();

    await user.click(retry);
    await timePasses(0);

    const afterTheTap = theCloudsDrawing();
    expect(afterTheTap, "a new drawing, its story started over").not.toBe(
      before,
    );
  },
);

scenario(
  "app-shell",
  "A stored balance shows at once while the server wakes",
  async () => {
    startTestClock();
    await phoneKeeps(kept(286.4, ago(2 * HOUR)));
    renderApp("iPhone Home Screen", {
      whoIsSignedIn: after(20 * SECOND, LUCIE),
      balance: balance(286.4),
    });

    // At once: no time passes, the app only reads what the phone keeps.
    await timePasses(0);
    expect(screen.getByText("286,40 €")).toBeInTheDocument();
    expect(screen.getByText("Aktualizováno před 2 h")).toBeInTheDocument();
    expect(screen.queryByText(WAKING_UP)).not.toBeInTheDocument();

    await timePasses(1.5 * SECOND);
    const stored = screen.getByText("286,40 €");
    const wakingUp = screen.getByText(WAKING_UP);
    expect(
      stored.compareDocumentPosition(wakingUp) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      "the waking-up screen stands below the balance",
    ).toBeTruthy();
  },
);

scenario(
  "app-shell",
  "Offline with a stored balance shows it with the offline banner",
  async () => {
    startTestClock();
    await phoneKeeps(kept(286.4, ago(2 * HOUR)));
    goOffline();

    renderApp("iPhone Home Screen", {
      whoIsSignedIn: LUCIE,
      balance: balance(286.4),
    });
    await timePasses(0);

    expect(screen.getByText("286,40 €")).toBeInTheDocument();
    expect(screen.getByText("Aktualizováno před 2 h")).toBeInTheDocument();
    const warning = warningBanner("Jsi offline");
    expect(
      within(warning).getByRole("button", { name: "Zkusit znovu" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Pohyby se načtou, jakmile budeš online."),
    ).toBeInTheDocument();
  },
);

scenario(
  "app-shell",
  "Offline with nothing stored says the balance loads once online",
  async () => {
    startTestClock();
    goOffline();

    const app = renderApp("iPhone Home Screen", {
      whoIsSignedIn: LUCIE,
      balance: balance(286.4),
    });
    await timePasses(0);

    expect(screen.getByText("Jsi offline")).toBeInTheDocument();
    expect(screen.getByText(OFFLINE_NOTHING_STORED)).toBeInTheDocument();
    // Only these two under the top bar: nothing else to read there.
    expect(textOf(screen.getByRole("main"))).toBe(
      textOf("Jsi offline", OFFLINE_NOTHING_STORED),
    );
    expect(app.requests()).toEqual([]);
  },
);

scenario("app-shell", "Coming back online loads what was waiting", async () => {
  startTestClock();
  goOffline();
  renderApp("iPhone Home Screen", {
    whoIsSignedIn: LUCIE,
    balance: balance(286.4),
  });
  await timePasses(0);
  expect(screen.getByText("Jsi offline")).toBeInTheDocument();

  goOnline();
  await timePasses(0);

  expect(screen.getByText("286,40 €")).toBeInTheDocument();
});

scenario(
  "app-shell",
  "A refresh with no answer for 60 seconds counts as offline",
  async () => {
    startTestClock();
    renderApp("iPhone Home Screen", {
      whoIsSignedIn: LUCIE,
      balance: [balance(286.4), noAnswerYet],
    });
    const user = userOnTheTestClock();
    await timePasses(0);
    expect(screen.getByText("286,40 €")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Obnovit" }));
    await timePasses(59 * SECOND);
    expect(screen.queryByText("Jsi offline")).not.toBeInTheDocument();
    await timePasses(SECOND);

    expect(screen.getByText("286,40 €")).toBeInTheDocument();
    expect(warningBanner("Jsi offline")).toBeInTheDocument();
  },
);

scenario(
  "app-shell",
  "An unexpected answer to who is signed in shows a banner with a retry",
  async () => {
    startTestClock();
    const app = renderApp("iPhone Home Screen", {
      whoIsSignedIn: serverError,
    });
    const user = userOnTheTestClock();

    await timePasses(0);

    const error = errorBanner("Zůstatek se nepodařilo načíst");
    expect(
      within(error).getByText("Zkus to prosím za chvíli."),
    ).toBeInTheDocument();
    const retry = within(error).getByRole("button", { name: "Zkusit znovu" });
    expect(app.timesSent("GET /api/me")).toBe(1);
    await user.click(retry);
    await timePasses(0);
    expect(app.timesSent("GET /api/me")).toBe(2);
  },
);

scenario(
  "app-shell",
  "The app keeps the server awake while it is on the screen",
  async () => {
    startTestClock();
    const app = renderApp("iPhone Home Screen", {
      whoIsSignedIn: LUCIE,
      balance: balance(286.4),
    });

    await timePasses(0);
    expect(app.timesSent(HEALTH_CHECK), "when it opened").toBe(1);
    await timePasses(4 * MINUTE - SECOND);
    expect(app.timesSent(HEALTH_CHECK), "before 4 minutes").toBe(1);
    await timePasses(SECOND);
    expect(app.timesSent(HEALTH_CHECK), "after 4 minutes").toBe(2);
    await timePasses(4 * MINUTE - SECOND);
    expect(app.timesSent(HEALTH_CHECK), "before 8 minutes").toBe(2);
    await timePasses(SECOND);
    expect(app.timesSent(HEALTH_CHECK), "after 8 minutes").toBe(3);

    leaveApp();
    await timePasses(8 * MINUTE);
    expect(app.timesSent(HEALTH_CHECK), "in the background").toBe(3);
  },
);

scenario(
  "app-shell",
  "The app lets the server sleep after 30 minutes without use",
  async () => {
    startTestClock();
    const app = renderApp("iPhone Home Screen", {
      whoIsSignedIn: LUCIE,
      balance: balance(286.4),
    });
    const user = userOnTheTestClock();

    await timePasses(28 * MINUTE - SECOND);
    expect(app.timesSent(HEALTH_CHECK), "up to 24 minutes, every 4").toBe(7);
    await timePasses(SECOND);
    expect(app.timesSent(HEALTH_CHECK), "the one at 28 minutes").toBe(8);
    await timePasses(40 * MINUTE - 28 * MINUTE);
    expect(app.timesSent(HEALTH_CHECK), "none after 28 minutes").toBe(8);

    await user.click(screen.getByRole("main"));
    await timePasses(0);
    expect(app.timesSent(HEALTH_CHECK), "as soon as someone taps").toBe(9);
  },
);

/** The drawing of the card and the sleeping cloud, which must be on the screen. */
function theCloudsDrawing(): Element {
  const drawing = cloudDrawing();
  if (drawing === null)
    throw new Error(
      "No drawing of the card and the sleeping cloud is on the screen.",
    );
  return drawing;
}

/** The waking-up screen: the status, as assistive technology hears it, that says the server is waking up. */
function wakingUpScreen(): HTMLElement {
  const status = screen
    .getAllByRole("status")
    .find((element) => within(element).queryByText(WAKING_UP) !== null);
  if (status === undefined)
    throw new Error(`No status saying "${WAKING_UP}" is on the screen.`);
  return status;
}

/**
 * Whether `element` stands below `other` in the order the screen reads, neither inside the other: a descendant also
 * follows its ancestor, so only the bare "following" position counts.
 */
function standsBelow(element: Element, other: Element): boolean {
  return (
    other.compareDocumentPosition(element) === Node.DOCUMENT_POSITION_FOLLOWING
  );
}

/** Text as one reads it, with no regard to how it is spaced or split into elements. */
function textOf(...parts: (HTMLElement | string)[]): string {
  return parts
    .map((part) => (typeof part === "string" ? part : (part.textContent ?? "")))
    .join("")
    .replace(/\s+/g, "");
}
