/**
 * The waking cloud on the waking-up screen (c020 design.md D3, D5): the drawing `WakingCloud` puts into the page inside
 * its wrapper, `[data-waking-cloud]`, hidden from screen readers. jsdom runs no animation, so a scenario reads the
 * cloud's story by the drawing's element: the same element means the story went on, a new one that it started over.
 * Synchronous: on the test clock (./clock.ts), call it after `timePasses`.
 */

/**
 * The waking cloud's drawing on screen, or null. The same element means its story went on; a new one, that it started
 * over. Throws when the screen holds more than one: the drawing's ids are global, so the page holds one at a time.
 */
export function cloudDrawing(): Element | null {
  const drawings = document.querySelectorAll("[data-waking-cloud] > svg");
  if (drawings.length > 1)
    throw new Error(
      `The screen holds ${drawings.length} waking clouds; it shows one at a time.`,
    );
  return drawings.item(0);
}
