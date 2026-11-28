import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { cloudDrawing } from "./wakingCloud";

// The test kit's own checks: the waking cloud's drawing (./wakingCloud.ts) is found through its wrapper, and only there.

/** A drawing in a wrapper as `WakingCloud` writes it (c020 design.md D3), with a made-up picture in place of the cloud. */
function MadeUpCloud() {
  return (
    <div aria-hidden="true" data-waking-cloud="">
      <svg role="img" aria-label="Made-up cloud" viewBox="0 0 300 184">
        <circle cx="150" cy="92" r="40" />
      </svg>
    </div>
  );
}

test("A drawing in its wrapper is the cloud's drawing", () => {
  const { container } = render(<MadeUpCloud />);

  expect(cloudDrawing()).toBe(container.querySelector("svg"));
});

test("A screen with no wrapper has no cloud's drawing", () => {
  render(<p>Server se probouzí</p>);

  expect(cloudDrawing()).toBeNull();
});

test("A wrapper with no drawing in it has no cloud's drawing", () => {
  render(<div aria-hidden="true" data-waking-cloud="" />);

  expect(cloudDrawing()).toBeNull();
});

test("A drawing outside the wrapper is not the cloud's drawing", () => {
  render(
    <div>
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" />
      </svg>
    </div>,
  );

  expect(cloudDrawing()).toBeNull();
});

test("The same drawing rendered again is the same element, and a new one a new element", () => {
  const { rerender } = render(<MadeUpCloud key="first" />);
  const first = cloudDrawing();

  rerender(<MadeUpCloud key="first" />);
  expect(cloudDrawing()).toBe(first);

  rerender(<MadeUpCloud key="second" />);
  expect(cloudDrawing()).not.toBeNull();
  expect(cloudDrawing()).not.toBe(first);
});

test("Two drawings on the screen fail the read", () => {
  render(
    <>
      <MadeUpCloud />
      <MadeUpCloud />
    </>,
  );

  expect(() => cloudDrawing()).toThrow(/2 waking clouds/);
});
