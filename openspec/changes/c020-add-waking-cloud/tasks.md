# Tasks: c020-add-waking-cloud

Before this list: no bootstrap (the frontend stack exists), and the baseline. The baseline holds one known exception, accepted once. Until group 1 is done, the traceability check reports this change's 8 scenarios as not claimed, and the claim "app-shell / A slow wake offers to try again after 30 seconds" as naming a removed scenario.

Run with `/tdd-apply c020-add-waking-cloud` (GitHub issue #121, no roadmap step; the owner picks the review mode at the start). The change's scenarios (design.md § How each scenario is verified):

- **5 frontend scenario tests** in `app-shell`:
  - 1 rewritten (the sentence);
  - 1 renamed and rewritten (the slow variant at 45 s);
  - 3 new (the drawing, and its story through the slow variant and "Zkusit znovu").
- **3 manual rows,** new: the story, dark mode and reduced motion on the iPhone (design.md D8).
- **The removed scenario's test** ("… after 30 seconds") becomes the 45-second one in 1.2.

The work is sliced per scenario. Slice 3 builds the drawing, and slices 4 and 5 its story's rules.

Expected green on arrival, accepted as a guard and proven by a mutation at its `[close]`:

- **Slice 4** (the story goes on when the wait turns slow) follows from slice 3. `AccountScreen` keeps one `WakingUp` for both bodies, and React leaves an unchanged `dangerouslySetInnerHTML` alone (design.md D5).

Suggested chapters, which `/tdd-apply` confirms at the acceptance gate:

- **Chapter A:** group 1 alone.
- **Chapter B:** slices 1–2, the text and the time (`WakingUp`'s sentence, `useAccountScreen`'s slow mark).
- **Chapter C:** slices 3–5, the drawing and its story (`WakingCloud`, `WakingUp`).

Conventions for the run:

- Docs tasks are the orchestrator's. Renaming or deleting a test is the test-writer's, and deleting production code the implementer's.
- **"Green"** means the full suite: `dotnet test` (Docker running; it holds the traceability check), and `npm --prefix src/RevolutReader.Web test`, `lint`, `typecheck` and `format:check`. Exception: this change's scenario tests that are still red stay red until their slice.
- **A mutation** (a guard slice's `[close]`): the orchestrator breaks the named rule in the production code by hand, runs the scenario's test and sees it red, then restores the code with `git restore` and sees it green. Nothing of it is committed; `.tdd-state.md` records what was broken and the red result.
- **UI slices (1, 3–5):** the implementer gets the design files saved from the artifacts (design.md D10; `/tdd-apply` § 0).
  - From the design system `1795870307-be6d`:
    - `project/README.md`;
    - `project/components/WakingUp/README.md` and `project/components/WakingUp/preview.html`;
    - `project/components/src/index.tsx` and `project/components/bundle.css`;
    - `project/assets/Waking cloud/README.md` and `project/assets/Waking cloud/waking-cloud.svg`.
  - From the Screens design `1795872364-4f66`: `account-waking-stored.dc.html`, `signin-waiting.dc.html` and `signin-waiting-slow.dc.html`.
  - Read them again by link if a newer version exists. The saved `waking-cloud.svg` must have the SHA-256 in design.md D2. If it differs, the design changed: stop for the owner.

## 1. [acceptance] Acceptance tests

- [x] 1.1 Foundation, the test-writer's: `src/test/wakingCloud.ts` with `cloudDrawing()`. It finds the drawing on screen through its wrapper (`[data-waking-cloud] > svg`, design.md D3, § Public API sketch), or gives null, and has self-tests on a made-up wrapper. Verify: its tests pass
- [x] 1.2 Acceptance: app-shell / A sleeping server shows the waking-up screen after 1.5 seconds (frontend; rewritten: the new sentence, a 28 s wake). Verify: the test fails on the sentence
- [x] 1.3 Acceptance: app-shell / A slow wake offers to try again after 45 seconds (frontend; the 30 s scenario's test renamed and rewritten: no slow sentence at 44 s, the slow sentence and "Zkusit znovu" at 45 s, and the tap asks again). Verify: the test fails at 44 s; the traceability check finds no claim of the removed name
- [x] 1.4 Acceptance: app-shell / The waking-up screen shows the card waking the sleeping cloud (frontend; new: after 1.5 s, `cloudDrawing()` is after the sentence and before the bar; the status holds no image a screen reader meets). Verify: the test fails, no drawing
- [x] 1.5 Acceptance: app-shell / The cloud's story goes on when the wake turns slow (frontend; new: the server does not answer; the drawing at 1.5 s is the same element at 45 s, when the slow sentence shows). Verify: the test fails, no drawing
- [x] 1.6 Acceptance: app-shell / "Zkusit znovu" starts the cloud's story over (frontend; new: at 45 s, after the tap, `cloudDrawing()` is a new element). Verify: the test fails, no drawing
- [x] 1.7 Acceptance: app-shell / The cloud's story plays on the iPhone (manual; a new row, design.md D8: light mode; the knocks, the shake, the grey tint with its bolt at about 11–13 s, the alarm clock, the yawn, the facepalm; from 26 s the loop until the data). Verify: the row in `tests/manual-scenarios.md`; the traceability check counts it
- [x] 1.8 Acceptance: app-shell / In dark mode the cloud takes its dark colours (manual; a new row, D8). Verify: the row; the traceability check counts it
- [x] 1.9 Acceptance: app-shell / Under reduced motion the cloud stands still (manual; a new row, D8: Reduce Motion on, turned off again afterwards). Verify: the row; the traceability check counts it

## 2. [unit] Slice 1 — The sentence

- [x] 2.1 The waking-up screen is announced as a status with "Server se probouzí", the sentence "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty." and an indeterminate bar (`WakingUp.test.tsx`, the existing test's sentence)

## 3. [close] Slice 1 — A sleeping server shows the waking-up screen after 1.5 seconds

- [x] 3.1 The scenario's test passes. Verify: green, including app-shell / A sleeping server shows the waking-up screen after 1.5 seconds

## 4. [unit] Slice 2 — The slow mark

- [x] 4.1 With no answer to who is signed in, the waking-up screen is not slow at 44 s and is slow at 45 s (`useAccountScreen.test.ts`, the existing 30 s test moved to 45 s)
- [x] 4.2 After "Zkusit znovu" on the slow screen, the screen is not slow 44 s after the tap and is slow again at 45 s
- [x] 4.3 The slow body's test in `screenState.test.ts` names the 45 s mark in its title (it reads `Facts.wait`, not the clock)

## 5. [wiring] Slice 2 — 45 seconds

- [ ] 5.1 `SLOW_AFTER_MS = 45_000`. The comments in `useAccountScreen.ts`, `screenState.ts` and `WakingUp.tsx` that name the 30 s mark name 45 s. Verify: group 4 green; `grep -rn "30 s\|30_000" src/RevolutReader.Web/src/app src/RevolutReader.Web/src/components` finds no slow mark

## 6. [close] Slice 2 — A slow wake offers to try again after 45 seconds

- [ ] 6.1 The scenario's test passes. Verify: green, including app-shell / A slow wake offers to try again after 45 seconds
- [ ] 6.2 Docs (design.md D9):
  - ADR-0006, a dated note under its 2026-11-20 measurement: the figures of 2026-11-28, the sentence and the 45 s mark, and #18 closed with the decision to keep scaling to zero;
  - `docs/software-factory/lessons.md` R-109: how to set the moment a waiting screen says "longer than usual", and how to measure the wait as the user sees it.

  Verify: the links resolve; R-109 has its *Topic* and *Setup produces*

## 7. [unit] Slice 3 — The drawing

- [ ] 7.1 `components/waking-cloud.svg` is the design system's file unchanged: its SHA-256 is `49ff39ff1d528e07ea5198a8170940bd15a52a942d54a8771679485f9f7e46ec` (`WakingCloud.test.tsx`). The implementer makes it green by copying the file the design-fetcher saved, unchanged (design.md D2)
- [ ] 7.2 `WakingCloud` puts the file's drawing into the page inside a wrapper hidden from screen readers: the drawing is there (`viewBox` `0 28 300 184`), and no image or label of it is reachable by role
- [ ] 7.3 `WakingUp` shows the drawing after its sentence and before its bar, in the normal and the slow variant

## 8. [wiring] Slice 3 — The card's look

- [ ] 8.1 `WakingUp` as design.md D4 and D6 describe:
  - the disc and the `Moon` import gone;
  - the order: title, sentence, drawing, bar, and in the slow variant "Zkusit znovu";
  - `pt-7 px-gutter pb-section`, `gap-2`, the bar `mt-1 mb-2`;
  - `WakingCloud` at most 300 pt wide with the aspect ratio 300 / 184, its SVG filling it;
  - the component's comment naming the inline drawing's condition for a later Content Security Policy (D3).

  Verify: group 7 green; the frontend build, `lint`, `typecheck` and `format:check` pass; the built bundle holds the drawing once

## 9. [close] Slice 3 — The waking-up screen shows the card waking the sleeping cloud

- [ ] 9.1 The scenario's test passes. Verify: green, including app-shell / The waking-up screen shows the card waking the sleeping cloud
- [ ] 9.2 Docs (design.md D9):
  - `docs/conventions/workflow.md` § 8, the copied files: the waking cloud, its path, byte for byte, put into the page inline, its hash pinned by a test, its generator kept in the design system;
  - the row for a design made in a Design of its own, in § 8's "Where a change starts" and in `.claude/rules/design.md`, only if the owner agreed to it at the review of this change;
  - `docs/software-factory/lessons.md` R-7, two notes dated 2026-11-28: a design from a canvas of its own enters through the design-system prompt; a generated, animated drawing is copied byte for byte, put inline and pinned by its hash.

  Verify: the links resolve; § 8 and the rule say the same

## 10. [unit] Slice 4 — The story through the slow variant

- [ ] 10.1 `WakingUp` keeps the same drawing element when `slow` turns true, and when it turns false again (expected green on arrival)

## 11. [close] Slice 4 — The cloud's story goes on when the wake turns slow

- [ ] 11.1 The scenario's test passes, as expected after slice 3, and is proven by a mutation: with `WakingCloud` keyed by `slow`, it fails. Verify: green, including app-shell / The cloud's story goes on when the wake turns slow; the mutation's red result in `.tdd-state.md`

## 12. [unit] Slice 5 — A new story on "Zkusit znovu"

- [ ] 12.1 "Zkusit znovu" puts a new drawing element into the card, and then calls `onRetry` once

## 13. [close] Slice 5 — "Zkusit znovu" starts the cloud's story over

- [ ] 13.1 The scenario's test passes. Verify: green, including app-shell / "Zkusit znovu" starts the cloud's story over

## 14. [close] Acceptance green

- [ ] 14.1 All 5 frontend scenario tests of this change pass and the full suite is green. The traceability check passes (the 3 manual rows count), and `dotnet format whitespace --verify-no-changes` and the frontend checks are clean. Verify: each command's output
- [ ] 14.2 Local check with `aspire start --isolated` (from the worktree; the Mock ASPSP), the owner looking in a desktop browser:
  - with the API stopped (Aspire's proxy holds the request, as a cold start does), the waking-up screen shows the story, which plays as the storyboard shows;
  - at 45 s the slow sentence comes and the story goes on;
  - "Zkusit znovu" starts it over;
  - the browser's dark-mode and reduced-motion emulation show the dark colours and the still frame;
  - the card's spacing matches the three artboards;
  - the API started again: the data replaces the card.

  Verify: the owner sees each
- [ ] 14.3 `CLAUDE.md` checked against every command this change touched (none expected); no `pm/progress.md` row (issue-only work). Verify: `CLAUDE.md`'s commands run as written

## Workflow follow-up

A change's path after its `[close]` commit (workflow.md § 6):

- The push and a draft PR `feat: show the card waking a sleeping cloud while the server wakes`, on the owner's go. It refers to #121 (`Refs #121`) without closing it (design.md D8), and no closing word stands before the issue's number. If `main` has moved on, merge it first.
- The owner runs `/code-review xhigh --comment` on the PR; `/triage-review <PR>` works through the findings.
- Archive with `/opsx:archive` on the branch, before the merge. The traceability check must pass first.
- The owner marks the PR ready and squash-merges it.
- After the deploy, the owner runs the three iPhone rows (1.7–1.9) on the owner's iPhone. The PR recording their dates in `tests/manual-scenarios.md` closes #121.
