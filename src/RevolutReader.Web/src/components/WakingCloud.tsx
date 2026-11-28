import type { JSX } from "react";
import drawing from "./waking-cloud.svg?raw";

/** The markup is a constant from a file in the repository, never data from a user or the server (c020 design.md D3). */
const markup = { __html: drawing };

/**
 * The design system's waking cloud (assets/Waking cloud/waking-cloud.svg, byte for byte in ./waking-cloud.svg), put into
 * the page inline inside a wrapper hidden from screen readers (`aria-hidden`, `data-waking-cloud`). At most 300 × 184 pt,
 * scaled down with its aspect ratio. Its story starts when it is inserted; a new element starts it over.
 *
 * Inline, so its CSS animations start at insertion and its own `prefers-color-scheme` and `prefers-reduced-motion`
 * queries follow the page (c020 design.md D3). The drawing carries its styles in a `<style>` element of its own: a
 * later Content Security Policy must allow it (`style-src` with `'unsafe-inline'`, or the hash of that style), or the
 * drawing shows unstyled. Its clip-path ids are global, so the page holds one drawing at a time.
 */
export function WakingCloud(): JSX.Element {
  return (
    <div
      aria-hidden="true"
      data-waking-cloud=""
      className="aspect-300/184 w-full max-w-75 *:size-full"
      dangerouslySetInnerHTML={markup}
    />
  );
}
