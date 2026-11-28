import type { JSX } from "react";
import drawing from "./waking-cloud.svg?raw";

/** The markup is a constant from a file in the repository, never data from a user or the server (c020 design.md D3). */
const markup = { __html: drawing };

/**
 * The design system's waking cloud (assets/Waking cloud/waking-cloud.svg, byte for byte in ./waking-cloud.svg), put into
 * the page inline inside a wrapper hidden from screen readers (`aria-hidden`, `data-waking-cloud`). At most 300 × 184 pt,
 * scaled down with its aspect ratio. Its story starts when it is inserted; a new element starts it over.
 */
export function WakingCloud(): JSX.Element {
  return (
    <div
      aria-hidden="true"
      data-waking-cloud=""
      dangerouslySetInnerHTML={markup}
    />
  );
}
