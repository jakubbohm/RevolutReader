import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { documentTimeIs } from "../test/documentTimeline";
import { cloudDrawing } from "../test/wakingCloud";
import { WakingUp } from "./WakingUp";

// The waking-up screen (design system WakingUp, c009 design.md D10): "Server se probouzí" and its sentence, announced as
// a status, with an indeterminate bar (Radix Progress with no value). Read by role and text, as a screen reader meets it.

test("The waking-up screen is announced as a status, with an indeterminate bar", () => {
  render(<WakingUp slow={false} onRetry={() => {}} />);

  const status = screen.getByRole("status");
  expect(within(status).getByText("Server se probouzí")).toBeInTheDocument();
  expect(
    within(status).getByText(
      "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty.",
    ),
  ).toBeInTheDocument();
  const bar = within(status).getByRole("progressbar");
  expect(
    bar,
    "the bar shows no amount: it waits, it does not count",
  ).not.toHaveAttribute("aria-valuenow");
});

// The slow variant (D2, spec app-shell: a slow wake offers to try again), from 45 s without an answer: its sentence, and
// "Zkusit znovu", which asks the server again. The button's secondary look is the design's, not tested here.
test('The slow waking-up screen offers "Zkusit znovu" as a secondary button', async () => {
  let retries = 0;
  render(
    <WakingUp
      slow={true}
      onRetry={() => {
        retries += 1;
      }}
    />,
  );
  const user = userEvent.setup();

  expect(screen.getByText("Server se probouzí")).toBeInTheDocument();
  expect(
    screen.getByText(
      "Trvá to déle než obvykle. Zkontroluj připojení, nebo to zkus znovu.",
    ),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Zkusit znovu" }));
  expect(retries).toBe(1);
});

// c020 design.md D6: the order is the title, the sentence, the drawing, the bar, in the normal and the slow variant. The
// drawing is the one `WakingCloud` puts into the page, found by the kit's `cloudDrawing()`.
test.each([
  {
    variant: "normal",
    slow: false,
    sentence:
      "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty.",
  },
  {
    variant: "slow",
    slow: true,
    sentence:
      "Trvá to déle než obvykle. Zkontroluj připojení, nebo to zkus znovu.",
  },
])(
  "WakingUp shows the drawing after its sentence and before its bar ($variant)",
  ({ slow, sentence }) => {
    render(<WakingUp slow={slow} onRetry={() => {}} />);

    const status = screen.getByRole("status");
    const drawing = cloudDrawing();
    expect(drawing, "the waking cloud's drawing").not.toBeNull();
    expect(status.contains(drawing), "the drawing is on the card").toBe(true);
    const text = within(status).getByText(sentence);
    const bar = within(status).getByRole("progressbar");

    expect(
      text.compareDocumentPosition(drawing!),
      "the drawing comes after the sentence, outside it",
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(
      drawing!.compareDocumentPosition(bar),
      "the bar comes after the drawing, outside it",
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  },
);

// c020 design.md D5: the cloud's story goes on when the wait turns slow, and back. jsdom runs no animation, so the story
// is read by the drawing's element: the same element means it went on, a new one that it started over.
test("WakingUp keeps the same drawing element when slow turns true, and when it turns false again", () => {
  const { rerender } = render(<WakingUp slow={false} onRetry={() => {}} />);
  const first = cloudDrawing();
  expect(first, "the waking cloud's drawing").not.toBeNull();

  rerender(<WakingUp slow={true} onRetry={() => {}} />);
  expect(cloudDrawing(), "the same drawing in the slow variant").toBe(first);

  rerender(<WakingUp slow={false} onRetry={() => {}} />);
  expect(cloudDrawing(), "the same drawing back in the normal variant").toBe(
    first,
  );
});

// c020 design.md D5: "Zkusit znovu" starts the cloud's story over: in the same tap WakingUp gives the drawing a new key
// and calls onRetry, and the render that follows inserts a new element. Here the variant stays slow after the tap, so
// only WakingUp itself can have put the new drawing in.
test('"Zkusit znovu" calls onRetry once, and the next render puts a new drawing element into the card', async () => {
  let retries = 0;
  render(
    <WakingUp
      slow={true}
      onRetry={() => {
        retries += 1;
      }}
    />,
  );
  const user = userEvent.setup();
  const before = cloudDrawing();
  expect(before, "the waking cloud's drawing").not.toBeNull();

  await user.click(screen.getByRole("button", { name: "Zkusit znovu" }));

  const afterTheTap = cloudDrawing();
  expect(afterTheTap, "a drawing after the tap").not.toBeNull();
  expect(
    afterTheTap,
    "a new drawing element, its story starting over",
  ).not.toBe(before);
  expect(
    screen.getByRole("status").contains(afterTheTap),
    "the new drawing is on the card",
  ).toBe(true);
  expect(retries, "onRetry called once").toBe(1);
});

// c019 design.md D9: the bar runs on the one wait clock (./waitClock.ts), `animate-wait-bar` with the document
// timeline's phase set as its delay when it mounts, kept while it runs; the time is the kit's stand-in.
test("WakingUp's bar runs animate-wait-bar with the delay set at mount", () => {
  documentTimeIs(4200);
  const { rerender } = render(<WakingUp slow={false} onRetry={() => {}} />);
  const bar = screen.getByRole("progressbar").firstElementChild;
  expect(bar, "the bar's moving part").toBeInstanceOf(HTMLElement);
  expect(bar).toHaveClass("animate-wait-bar");
  expect((bar as HTMLElement).style.animationDelay, "at mount").toBe("-1200ms");

  documentTimeIs(5000);
  rerender(<WakingUp slow={true} onRetry={() => {}} />);
  expect(
    (bar as HTMLElement).style.animationDelay,
    "kept through a render",
  ).toBe("-1200ms");
});
