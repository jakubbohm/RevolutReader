# Proposal: c020-add-waking-cloud

## TL;DR

- **What:** the waking-up screen ("Server se probouzí") shows the app's card trying to wake a sleeping cloud, the server "in the cloud", in place of the moon ([#121](https://github.com/jakubbohm/RevolutReader/issues/121)). It is an animated drawing between the screen's sentence and its bar. The sentence says "asi půl minuty" instead of "asi 20 sekund", and the slow variant ("Trvá to déle než obvykle", "Zkusit znovu") appears after 45 s instead of 30 s. Both figures come from the wait measured on 2026-11-28. The drawing is the design system's `waking-cloud.svg`, copied byte for byte and put into the page inline.
- **Out of scope:** the app icon with a face; an "awake" moment when the data arrives; anything that makes the server wake faster (the app keeps scaling to zero, #18 closed); browser tests of the animation.
- **Riskiest assumption:** that the iPhone's Home Screen app plays the drawing's CSS animations as the design draws them, including the cloud's grey tint, which the design session flagged for iOS. The manual rows check it after the deploy.
- **Added scenarios** (`app-shell`): A slow wake offers to try again after 45 seconds · The waking-up screen shows the card waking the sleeping cloud · The cloud's story goes on when the wake turns slow · "Zkusit znovu" starts the cloud's story over · The cloud's story plays on the iPhone (manual) · In dark mode the cloud takes its dark colours (manual) · Under reduced motion the cloud stands still (manual).
- **Modified** (`app-shell`): A sleeping server shows the waking-up screen after 1.5 seconds (its sentence).
- **Removed** (`app-shell`): A slow wake offers to try again after 30 seconds, with its requirement, which the 45-second one replaces. OpenSpec keeps a modified requirement's scenario names, so the renamed scenario needs a new requirement.

## Why

[Issue #121](https://github.com/jakubbohm/RevolutReader/issues/121). This is work after the initial development, with no roadmap step, so the issue is its only tracker (`CLAUDE.md` § Project management). It touches **UC2** (the account detail: its first load after the server has slept; kickoff ch. 5). It decides no open question. It builds on Q4's answer: the app scales to zero ([ADR-0006](../../../docs/adr/0006-hosting-registry-and-job.md)), so a first load after a quiet spell waits for the server to start.

- **The wait is long and the screen says it is shorter.**
  - The measurement ([#121, 2026-11-28](https://github.com/jakubbohm/RevolutReader/issues/121#issuecomment-7238692910)) covered every app opening that woke the server in the workspace's 30 days: 41 openings. It timed each from the moment Azure noticed the request to the moment both first reads had landed.
  - The median is 28.2 s and the middle half 25.4–30.6 s. Every normal wait ended by 39 s, and the slowest took 48.8 s (Azure took 41 s to start the container).
  - The screen says "asi 20 sekund", yet all 41 waits took longer.
- **The slow variant misleads.** It appears at 30 s, inside the normal spread: 15 of the 41 normal waits had their data only after 30 s (it watches only the first request, so somewhat fewer saw it; design.md D1). It then tells the daughter to check her connection, and its "Zkusit znovu" cannot make a starting server answer sooner.
- **The wait should be fun rather than tedious** (the owner). A design session made the story in a canvas of its own, version B of two, chosen by the owner ([canvas B](https://claude.ai/artifact/RtSpAdEQRt2riK9gwftuZs); the issue explains why version A was rejected). The design loop then brought the design system and the Screens design up to it (workflow.md § 8, 2026-11-28).

The owner decided, 2026-11-28, in this change's explore: the sentence "asi půl minuty"; the slow variant after 45 s; the drawing copied unchanged from the design system and put into the page inline (design.md D1–D3).

## What Changes

- **The waking-up screen's sentence:** "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty." (design.md D1).
- **The slow variant after 45 s without an answer** (was 30 s). "Zkusit znovu" starts the 45 s over, as it started the 30 s (D1).
- **The waking cloud** (D2–D5):
  - The design system's drawing goes between the sentence and the bar, in place of the 56 pt disc with the moon. It is hidden from screen readers, since the screen's text says what happens.
  - It is at most 300 × 184 pt, and scales down on a narrower card.
  - Its story starts when the screen appears and goes on when the wait turns slow. "Zkusit znovu" starts it over.
  - It follows the phone's dark mode, and under reduced motion it stands still on the cloud yawning. Both come from the drawing's own styles.
- **The card's spacing** as the design system now has it: padding 28 pt at the top, 16 pt at the sides and 24 pt at the bottom; 8 pt between items; the bar with 4 pt more above it and 8 pt below (D6).
- **The drawing is one file copied unchanged:** `src/RevolutReader.Web/src/components/waking-cloud.svg`, byte for byte the design system's `assets/Waking cloud/waking-cloud.svg`. A test pins its SHA-256, so an accidental edit fails the build (D2).
- **Records** (D9): a dated note in ADR-0006; workflow.md § 8 (the waking cloud among the copied files; a row for a design made in a canvas of its own was proposed and declined by the owner, 2026-11-28, design.md D9); `tests/manual-scenarios.md` (three rows); lessons R-7 (two notes) and R-109.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-shell`:
  - "The app says the server is waking up" (modified): the sentence; its scenario's text and example wait.
  - "A slow wake offers to try again" (removed) gives way to "A wake that takes unusually long offers to try again" (added): 45 s instead of 30 s, with its scenario "A slow wake offers to try again after 45 seconds". OpenSpec 1.14.3 refuses a modified requirement that drops a scenario name, so the scenario's new name needs a new requirement.
  - "The waking-up screen tells the story of the card waking the server" (added), with six scenarios: three frontend, three manual.

## Non-goals

- **The app icon with the mascot's face** (canvas A's proposal): not approved; the icon stays as it is.
- **An "awake" moment when the data arrives:** neither designed nor asked for. The data arriving is the story's ending, and the screen simply gives way.
- **A shorter wait:** an always-on replica, a longer cool-down or a bigger container. ADR-0006 keeps them, with their prices; #18 was closed on 2026-11-28 with the decision to keep scaling to zero.
- **Browser tests of the animation** (the handover's Playwright snapshot idea): the project has no browser tests ([divergences.md R-19](../../../docs/software-factory/divergences.md)). The iPhone, the real target, is checked by hand.
- **Changing the story's timing** to the measured wait: the owner kept canvas B's timing (2026-11-28).
- **Any other screen, text or behaviour of the first load:** the 1.5 s before the waking-up screen, what replaces it, and the kept balance above it stay as they are.

## Impact

- **Frontend** (`src/RevolutReader.Web/src/`):
  - `components/waking-cloud.svg` (new, copied) and `components/WakingCloud.tsx` (new): the drawing, put into the page inline and hidden from screen readers.
  - `components/WakingUp.tsx`: the sentence, the drawing in place of the moon, the spacing, and the story started over by "Zkusit znovu".
  - `app/useAccountScreen.ts`: the slow mark at 45 s.
  - Comments naming 20 s or 30 s in `app/screenState.ts` and `app/useAccountScreen.ts`.
  - The test kit gets a way to find the drawing on screen (`src/test/`).
- **Tests:**
  - `scenarios/app-shell.test.tsx`: two scenarios rewritten and three added.
  - `components/WakingUp.test.tsx` and a new `components/WakingCloud.test.tsx`.
  - `tests/manual-scenarios.md`: three rows.
- **Docs:** ADR-0006 (note); `docs/conventions/workflow.md` § 8 (`.claude/rules/design.md` unchanged: § 8's proposed row was declined); `docs/software-factory/lessons.md` R-7 and R-109.
- **The bundle:** about 54 kB more JavaScript, about 9 kB gzipped (the drawing as a string).
- **Backend, API contract, infrastructure, settings:** none.
- **Users:** the phones take the new app at their next opening (vite-plugin-pwa, `skipWaiting`). Nothing is stored or migrated.
