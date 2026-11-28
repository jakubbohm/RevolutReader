# Design: c020-add-waking-cloud

## TL;DR

- **The figures come from the wait measured on 2026-11-28** (D1): the sentence says "asi půl minuty" (median 28.2 s), and the slow variant appears after 45 s (every normal wait had its data by 39 s; 15 of 41 had it only after 30 s). Both are the owner's decisions.
- **The drawing is one file copied byte for byte** (D2): `src/RevolutReader.Web/src/components/waking-cloud.svg` is the design system's `assets/Waking cloud/waking-cloud.svg`, and a test pins its SHA-256. A later change to the drawing is a new copy and a new hash, never an edit. Its source, the generator, stays in the design system.
- **Put into the page inline at build time** (D3): Vite's `?raw` import, inserted by a new `WakingCloud` component inside a wrapper hidden from screen readers. Inline because a CSS animation starts when its element is inserted, and the drawing's own media queries then follow the page (dark mode, reduced motion). Every one of its rules, animations and ids carries the `tpm-` or `cl-` prefix (checked), so nothing leaks into the app's styles.
- **The story's restart rules sit in `WakingUp`** (D5): the drawing mounts with the card and stays through the slow variant. "Zkusit znovu" gives it a new key before calling `onRetry`. Tests check it by the drawing element's identity, since jsdom runs no animation.
- **New or changed interfaces:** `WakingCloud` (new component); `WakingUp` (same props; the sentence, the drawing, the spacing, the restart); `useAccountScreen`'s slow mark at 45 s; the test kit's `cloudDrawing()`.
- **Integration points:** none outside the frontend. No API, contract, setting, storage or infrastructure change.
- **Hard to reverse:** nothing. A revert brings back the moon, the old sentence and 30 s.

## Context

- **The waking-up screen today** (`components/WakingUp.tsx`, c009 design.md D2, D10; c019 D9): a card with a 56 pt `color-accent-soft` disc holding `moon`, "Server se probouzí", the sentence "… asi 20 sekund.", and an indeterminate bar on the one waiting clock (`useWaitClock`). In the slow variant, the slow sentence and "Zkusit znovu".
- **When it shows** (`app/useAccountScreen.ts`, `app/screenState.ts`): from 1.5 s without an answer to who is signed in, until the first balance and transaction reads have landed. The slow mark is `SLOW_AFTER_MS = 30_000`. "Zkusit znovu" (`askAgainAfterASlowWake`) sends the question again, sets the wait back to long and starts the mark over.
- **Where it is rendered** (`screens/AccountScreen.tsx`): one `WakingUp` for both bodies, "waking" and "waking slow", at the same place in the tree. So it stays mounted when the wait turns slow and when "Zkusit znovu" turns it back.
- **The design** (§ Design parts and versions): the design system now holds the mascot as its second custom drawing, with its generator, and its `WakingUp` shows it. The Screens design's three waking-up artboards use that `WakingUp`.
- **The page sets no Content Security Policy** (no header in the API, no meta tag in `index.html`; checked 2026-11-28).

## Goals / Non-Goals

**Goals:**

- The waking-up screen as the design system's `WakingUp` now draws it, with the story's start, continuation and restart as the spec states.
- One copy of the drawing that can only change by being copied again from the design system.

**Non-Goals:**

- Retiming the story, or tying it to the waiting clock: it is a story, not a wait indicator (the design system's motion exception).
- Rebuilding the drawing in React, or running its generator in the build (D2).
- Any change to when the waking-up screen shows or what replaces it.

## Decisions

### D1. The sentence and the slow mark from the measured wait

The measurement ([#121, 2026-11-28](https://github.com/jakubbohm/RevolutReader/issues/121#issuecomment-7238692910)):

- **What it covers:** 41 app openings that woke the server. Each is timed from Azure's scale-out event (`KEDAScaleTargetActivated`) to the end of the later of the first balance and transaction reads (`AppRequests`).
- **The result:** median 28.2 s, middle half 25.4–30.6 s, 9 in 10 under 35.7 s, slowest 48.8 s. The daughter's two wake-ups took about 25.5 s each.

The owner decided (2026-11-28):

- **The sentence:** "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty."
  - Alternatives: "asi 25 sekund", which fits her two waits but 34 of the 41 waits were longer; keeping "asi 20 sekund", which every wait exceeded.
- **The slow mark: 45 s** (`SLOW_AFTER_MS = 45_000`). "Zkusit znovu" starts the 45 s over.
  - On this data, only the 48.8 s wait (Azure's slow start) could have reached it, and every normal wait had its data by 39 s. Both figures run to the data. The slow mark watches only the first request, `GET /api/me`, whose answer comes before the first reads end (they took a median 2.4 s from that request's start), so its margin over the normal waits is a little more than 6 s (ADR-0006's 2026-11-28 note). The logs hold that request's answer too, but it was not counted separately.
  - Alternatives:
    - 40 s, which leaves only 1 s of margin;
    - 50 s or 60 s, which make a broken wait longer to notice; 60 s would match the refresh's limit;
    - keeping 30 s, which sits inside the normal spread: more than 1 in 3 normal waits had their data only after 30 s (somewhat fewer saw its message, since it watches only `GET /api/me`).

### D2. The drawing is a copied file, pinned by its hash

- **Where:** `src/RevolutReader.Web/src/components/waking-cloud.svg`, next to the only component that uses it. It is byte for byte the design system's `project/assets/Waking cloud/waking-cloud.svg`, which is also byte for byte the design session's handover file (54,026 bytes, SHA-256 `49ff39ff1d528e07ea5198a8170940bd15a52a942d54a8771679485f9f7e46ec`, compared 2026-11-28).
- **Which kind of design file:** the files the app ships are copied as they are (workflow.md § 8). The drawing is one of them, like the app icon. It is LF-only text, so the repository's `eol=lf` rule for the frontend leaves its bytes alone.
- **How it gets into the repository:** in `/tdd-apply`, the `design-fetcher` saves it from the design system with the change's other design files (§ Design parts and versions), and the implementer copies that saved file. Nobody copies it by hand.
- **The guard:** a unit test reads the committed file and checks its SHA-256 against the value above. An editor, a formatter or a hand edit then fails the build.
- **A later change to the drawing** comes through the design loop like any other design change. The design session changes the generator and regenerates. The change that applies it copies the new file and updates the hash in the same commit. The generator never comes into the repository.
- **The design system's README says** "In the app, use the same two generated pieces" (the bare drawing and its styles). Only `waking-cloud.svg` and the generator are files of the design system; the bare drawing exists only inside its bundle. `waking-cloud.svg` holds the same drawing with the same styles, so the look is the same.
- **Alternatives** (the owner chose this option in the explore, 2026-11-28):
  - **Split by hand into a React component and a CSS file** (the handover's suggestion): plain React with no raw markup. But every change to the drawing means redoing the split, and the repository's copy no longer matches the design system's file.
  - **An `<img>`:** the simplest. But a browser may reuse the image's running animation when the card comes back, so "Zkusit znovu" could not reliably start the story over. And the drawing's media queries would follow the image's own context, not the page.
  - **Running the generator in the build:** Python would join the toolchain, for one drawing.

### D3. Put into the page inline, at build time

- `WakingCloud` imports the file with Vite's `?raw` (a string at build time; `vite/client` types are already in `tsconfig.app.json`). It renders it with `dangerouslySetInnerHTML` inside a wrapper `div` with `aria-hidden="true"` and `data-waking-cloud`.
- **Why inline:**
  - The drawing's CSS animations start when its element is inserted. So a new element starts the story over, and the same element goes on (D5).
  - The drawing's own `@media (prefers-color-scheme: dark)` and `@media (prefers-reduced-motion: reduce)` then apply in the page, as the app's theme does.
  - No request.
- **Safety:** the markup is a constant built from a file in the repository, never data from a user or the server. The page sets no Content Security Policy. A later policy would have to allow the drawing's `<style>` (a `style-src` with `'unsafe-inline'`, or a hash of it), or the drawing would show unstyled.
- **No clash with the app's styles:** an inline SVG's `<style>` applies to the whole document. Every rule, animation and id in it carries the `tpm-` or `cl-` prefix: 174 selectors, 60 animations and two clip-path ids, `tpm-eye-l` and `tpm-eye-r` (checked 2026-11-28). The ids are global, so the page holds one drawing at a time. The app shows one `WakingUp` at a time.
- **Hidden from screen readers:** the file carries `role="img"` and `aria-label="Karta budí spící mráček"` for use on its own. The wrapper's `aria-hidden` hides both, so the card's `role="status"` text is all a screen reader meets.
- **Lint:** the app's oxlint configuration does not flag `dangerouslySetInnerHTML` (checked 2026-11-28 on a scratch file with the app's config).

### D4. Its size

- **The size:** the wrapper is 300 pt wide at most, the card's full width below that, with the aspect ratio 300 / 184. The SVG fills the wrapper, overriding its own `width` and `height` attributes.
- **Why it rarely scales:** on the narrowest current iPhones (375 pt), the card leaves 311 pt inside its padding, so the drawing shows at full size. It scales down only in a narrower window, such as a desktop browser or a split view.
- **From the design system:** `.tp-waking-mascot`, with `max-width: 100%` and `aspect-ratio: 300 / 184`.

### D5. When the story starts, goes on and starts over

- **It starts when the screen appears:** `WakingCloud` mounts with `WakingUp`.
- **It goes on when the wait turns slow:** `slow` only re-renders `WakingUp`. React leaves an unchanged `dangerouslySetInnerHTML` alone, and `AccountScreen` keeps the same `WakingUp` for "waking" and "waking slow".
- **"Zkusit znovu" starts it over:** `WakingUp` keeps a story counter and passes it to `WakingCloud` as its `key`. A tap raises the counter and calls `onRetry`, in the same handler. The next render, which also carries the question's own state changes, inserts a new drawing, so inside `onRetry` the drawing is still the old one. This is the design system's reference behaviour ("the component restarts the mascot's story itself").
- **How it is verified:** jsdom runs no animation, so the tests compare the drawing's element. They find it with the kit's `cloudDrawing()`: the same element means the story went on; a new one means it started over. The animation itself is the manual rows' (D8).

### D6. The card's look

- **What changes:** the disc and its `moon` go, and with them the `lucide-react` import of `Moon`.
- **The order:** the title, the sentence, the drawing, the bar, and in the slow variant "Zkusit znovu".
- **The spacing:** padding `pt-7` (28 pt), `px-gutter`, `pb-section`; `gap-2` between items; the bar `mt-1 mb-2`.
- **No new token:** 28 pt is 7 steps of the 4 pt grid (`--spacing`), as the design system writes it (`spacing` × 7).
- **The drawing is a new design part,** the design system's second custom drawing, decided in the design loop (2026-11-28).
- **The bar, its waiting clock and the slow sentence's place** stay as they are.

### D7. What the handover suggested that is not adopted

The design session's handover holds suggestions, not requirements (#121):

- **Not adopted:**
  - a TSX conversion of the drawing (D2);
  - Playwright WebKit snapshots at the storyboard's times: the project has no browser tests ([divergences.md R-19](../../../docs/software-factory/divergences.md));
  - the `[data-theme]` rules of the design system's `bundle.css`: the app has no `data-theme`, and follows the phone's setting.
- **Adopted as suggested:**
  - one drawing at a time;
  - `aria-hidden`;
  - no restart when the wait turns slow, and a restart on "Zkusit znovu";
  - removing the drawing when the data comes, with no outro.

### D8. The iPhone rows

Three rows in `tests/manual-scenarios.md`, run on the owner's iPhone, in the Home Screen app, right after the merge deploys, and again at M7 on the daughter's.

- **Before each opening:** the server must be asleep. It sleeps when no copy of the app runs, a few minutes after the last request; any opening of the app or Revolut notification wakes it. Claude checks, read-only, right before each opening, that the container app runs no copy.
- **The rows:**
  - **"The cloud's story plays on the iPhone":** in light mode, the story as the storyboard shows it:
    - the knocks, the shake, and the cloud's grey tint with its bolt at about 11–13 s, which the design session flagged for iOS;
    - the alarm clock, the yawn, the facepalm;
    - from 26 s, the loop until the data replaces the card.
  - **"In dark mode the cloud takes its dark colours":** iOS in dark mode. The card, the cloud and the desk show in the drawing's dark colours on the dark card.
  - **"Under reduced motion the cloud stands still":** Reduce Motion on, which is turned off again afterwards. The drawing stands on the yawning cloud.
- **The issue stays open until they are done:** the PR refers to #121 (`Refs #121`) without closing it, and the PR that records the rows' dates closes it (workflow.md § 6).

### D9. Records

- **ADR-0006:** a dated note under its 2026-11-20 measurement. It gives the new figures; says the waking-up screen now says "asi půl minuty" and turns slow after 45 s; and records that #18 was closed on 2026-11-28 with the decision to keep scaling to zero.
- **workflow.md § 8:**
  - **The copied files:** the waking cloud joins them. The bullet gives its path, says it is byte for byte the design system's file, put into the page inline, with its hash pinned by a test, and that its generator stays in the design system.
  - **Proposed, and declined by the owner (2026-11-28, in the apply):** a row in "Where a change starts" for a design made in a Design of its own, as canvas B was. Claude Code would read it and write the design-system prompt from it. Then would come the two update prompts, and the change that builds it would read the design system, not the side canvas. § 8 stays as it is.
- **`.claude/rules/design.md`:** no change, since the row was declined.
- **`docs/software-factory/lessons.md`:**
  - **R-7 gets two notes:** a design made in a canvas of its own enters the loop through the design-system prompt; a generated, animated drawing lives in the design system with its generator, and the app copies the generated file byte for byte, puts it into the page inline and pins its hash.
  - **A new R-109:** how to set the moment a waiting screen says "longer than usual". It comes from the measured spread of normal waits, above the slowest normal one with a margin, not from the typical wait. The wait is measured from the platform's scale-out event, because the server's own request times miss its start-up: for the stated usual wait to the last first read, as the user sees it; for the mark to the answer of the request it watches.
- **`creating-handover-package.md` § Inventory:** no change. Its Design rows already cite R-7, and the drawing is this app's, not a reusable artifact.
- **`CLAUDE.md`:** no command changes.

### D10. Design parts and versions

Read on 2026-11-28 by link (workflow.md § 8):

- **Design system** "Tarjeta Papá" ([claude.ai/artifact/5pHJrprsxkXFyJD6ie6pXn](https://claude.ai/artifact/5pHJrprsxkXFyJD6ie6pXn)), version `1795870307-be6d`:
  - `project/README.md`: Motion (the mascot's exception), Accessibility (reduced motion), Iconography (two custom drawings, `moon` no longer in use);
  - `project/components/WakingUp/README.md`: content, spacing, the mascot, slow, accessibility;
  - `project/components/WakingUp/preview.html`;
  - `project/components/src/index.tsx`: the reference `WakingUp` and `WAKING_CLOUD`;
  - `project/components/bundle.css`: `.tp-waking`, `.tp-progress`, `.tp-waking-mascot`;
  - `project/assets/Waking cloud/README.md` and `project/assets/Waking cloud/waking-cloud.svg` (D2).
- **Screens design** "Tarjeta Papá – app screens" ([claude.ai/artifact/BbFPxcBjrd8jUbcPZi3Yq7](https://claude.ai/artifact/BbFPxcBjrd8jUbcPZi3Yq7)), version `1795872364-4f66`. The artboards:
  - `account-waking-stored.dc.html` (Account / Detail / Waking up, balance stored);
  - `signin-waiting.dc.html` (Sign-in / Waiting / Default);
  - `signin-waiting-slow.dc.html` (Sign-in / Waiting / Slow).
- **The origin, not a source:** canvas B "Tarjeta Papá – maskot B: karta budí mráček" ([claude.ai/artifact/RtSpAdEQRt2riK9gwftuZs](https://claude.ai/artifact/RtSpAdEQRt2riK9gwftuZs)), version `1795860004-923d`, from which the design system was brought up to date. The apply reads the two designs above, not canvas B.

## Public API sketch

```ts
// src/components/WakingCloud.tsx (new)
/**
 * The design system's waking cloud (assets/Waking cloud/waking-cloud.svg, byte for byte in ./waking-cloud.svg), put into
 * the page inline inside a wrapper hidden from screen readers (`aria-hidden`, `data-waking-cloud`). At most 300 × 184 pt,
 * scaled down with its aspect ratio. Its story starts when it is inserted; a new element starts it over.
 */
export function WakingCloud(): JSX.Element;

// src/components/WakingUp.tsx (props unchanged)
export interface WakingUpProps {
  /** The first request has had no answer for 45 s: the slow variant, with "Zkusit znovu". */
  slow: boolean;
  /** "Zkusit znovu" in the slow variant, called after the cloud's story has been started over. */
  onRetry: () => void;
}
/** The title, the sentence ("… asi půl minuty."), `WakingCloud`, the bar on the waiting clock; slow: the slow sentence and "Zkusit znovu". */
export function WakingUp(props: WakingUpProps): JSX.Element;

// src/app/useAccountScreen.ts
const SLOW_AFTER_MS = 45_000; // was 30_000

// src/test/wakingCloud.ts (new, test kit)
/** The waking cloud's drawing on screen, or null. The same element means its story went on; a new one, that it started over. */
export function cloudDrawing(): Element | null;
```

## Rule ownership

| Rule (spec `app-shell`) | Enforced by |
|---|---|
| The sentence says "asi půl minuty" | `WakingUp` |
| The slow variant after 45 s; "Zkusit znovu" starts the 45 s over | `useAccountScreen` (`SLOW_AFTER_MS`, `askAgainAfterASlowWake`) |
| The drawing between the sentence and the bar | `WakingUp` |
| The drawing hidden from screen readers | `WakingCloud` (the wrapper's `aria-hidden`) |
| The story starts when the screen appears | `WakingCloud` mounted with `WakingUp`; the drawing's animations start at insertion |
| The story goes on when the wait turns slow | `WakingUp` (the same `WakingCloud` across `slow`); `AccountScreen` (the same `WakingUp` for both bodies) |
| "Zkusit znovu" starts the story over | `WakingUp` (a new key and `onRetry` in one tap) |
| Dark colours; standing still under reduced motion | the drawing's own styles (the design system's file) |
| The copy is the design system's file, unchanged | `WakingCloud.test.tsx` (its SHA-256) |

## Error model

No new operation. A missing drawing file fails the build (the `?raw` import), not the page. Nothing in the drawing can fail at run time: it is static markup.

## Ports and contracts

None new or changed.

## How each scenario is verified

| Scenario (`app-shell`) | Level | Why |
|---|---|---|
| A sleeping server shows the waking-up screen after 1.5 seconds | frontend | the screen's text, on the test clock |
| A slow wake offers to try again after 45 seconds | frontend | the screen's text and the retry, on the test clock |
| The waking-up screen shows the card waking the sleeping cloud | frontend | the drawing's place and its being hidden from screen readers, which only the page shows |
| The cloud's story goes on when the wake turns slow | frontend | the drawing's element stays the same (D5) |
| "Zkusit znovu" starts the cloud's story over | frontend | the drawing's element is new after the tap (D5) |
| The cloud's story plays on the iPhone | manual | jsdom runs no animation; only the iPhone shows how iOS plays it, the grey tint included (D8) |
| In dark mode the cloud takes its dark colours | manual | `prefers-color-scheme` acts in CSS, which jsdom does not apply (D8) |
| Under reduced motion the cloud stands still | manual | `prefers-reduced-motion` acts in CSS, which jsdom does not apply (D8) |

## Risks / Trade-offs

- **[Risk] iOS might not show the cloud's grey tint.** The `cl-color` keyframes animate `fill` between custom properties, which the design session flagged for iOS Safari. → The first manual row checks it. If it fails, the fix is a design change through the loop: hex values in the generator, then a new copy and hash. It is never an edit of the file in the repository.
- **[Risk] jsdom's CSS parser may print errors** for the drawing's `<style>` while tests render it. → Harmless to the results. The kit's setup can silence that one message if it buries real output.
- **[Trade-off] Raw markup in a component:** `dangerouslySetInnerHTML` of a file from the repository (D3), against a hand-made component that drifts from the design (D2). The owner chose the copied file.
- **[Trade-off] The bundle grows** by about 54 kB, about 9 kB gzipped, and the service worker precaches it with the app.
- **[Risk] A later Content Security Policy** without `'unsafe-inline'` for styles would leave the drawing unstyled. → Recorded in D3 and in the component's comment, for whoever adds a policy.
- **[Trade-off] The story's high point** (the alarm, 16–20 s) comes before the data usually arrives (25–31 s), so most waits end in the half-awake moment or the first loop. The owner kept canvas B's timing.

## Migration Plan

1. Merge; the deploy ships the new frontend. The phones take it at their next opening (vite-plugin-pwa, `skipWaiting`). Nothing is stored or migrated.
2. The three iPhone rows (D8) on the owner's iPhone, right after the deploy. The PR recording their dates closes #121.
3. **Rollback:** revert the squash commit. The moon, "asi 20 sekund" and 30 s come back.

## Open Questions

None. The one proposal left to the owner, the § 8 row for a design made in a canvas of its own (D9), was declined on 2026-11-28, in the apply.
