import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { cloudDrawing } from "../test/wakingCloud";
import { WakingCloud } from "./WakingCloud";

// The waking cloud (c020 design.md D2, D3): the design system's assets/Waking cloud/waking-cloud.svg, copied byte for byte
// next to this component and put into the page inline, hidden from screen readers.

/**
 * The SHA-256 of the design system's waking-cloud.svg (54,026 bytes, design.md D2). A later change to the drawing is a new
 * copy of the file and a new hash here, in the same commit; never an edit of the copy.
 */
const DESIGN_SYSTEM_FILE_SHA256 =
  "49ff39ff1d528e07ea5198a8170940bd15a52a942d54a8771679485f9f7e46ec";

/**
 * The copy's text as Vite's `?raw` reads it: the file's bytes decoded as UTF-8, nothing else changed (line endings and a
 * byte-order mark stay). Encoding it again gives back the very bytes of a valid UTF-8 file, which the drawing is; any
 * other byte would decode to a replacement character and so change the hash. Through a glob, so a missing copy is this
 * test's failure rather than an import error of the whole file.
 */
const copies = import.meta.glob<string>("./waking-cloud.svg", {
  query: "?raw",
  import: "default",
  eager: true,
});

async function sha256Hex(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

test("components/waking-cloud.svg is the design system's file unchanged", async () => {
  const copy = copies["./waking-cloud.svg"];
  expect(
    copy,
    "components/waking-cloud.svg, the copy of the design system's file",
  ).toBeTypeOf("string");

  expect(await sha256Hex(copy!)).toBe(DESIGN_SYSTEM_FILE_SHA256);
});

// D3: the file carries role="img" and its aria-label for use on its own; the wrapper's aria-hidden hides both, so the
// card's status text is all a screen reader meets. The hidden query shows the drawing really is there with its role.
test("WakingCloud puts the file's drawing into the page inside a wrapper hidden from screen readers", () => {
  render(<WakingCloud />);

  const drawing = cloudDrawing();
  expect(drawing, "the drawing inside its wrapper").not.toBeNull();
  expect(drawing).toHaveAttribute("viewBox", "0 28 300 184");
  expect(
    screen.queryAllByRole("img", { hidden: true }),
    "the file's own role, there for use on its own",
  ).toEqual([drawing]);

  expect(
    screen.queryAllByRole("img"),
    "no image reachable by role",
  ).toHaveLength(0);
  expect(
    screen.queryByRole("img", { name: "Karta budí spící mráček" }),
    "no label of it reachable by role",
  ).toBeNull();
});
