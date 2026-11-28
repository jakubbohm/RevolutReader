import * as Progress from "@radix-ui/react-progress";
import { RefreshCw } from "lucide-react";
import { useState, type JSX } from "react";
import { Button } from "./Button";
import { WakingCloud } from "./WakingCloud";
import { useWaitClock } from "./waitClock";

export interface WakingUpProps {
  /** The first request has had no answer for 45 s: the slow variant, with "Zkusit znovu". */
  slow: boolean;
  /**
   * "Zkusit znovu" in the slow variant. The same tap starts the cloud's story over, but the new drawing comes only with
   * the next render, so inside this call the drawing is still the old one.
   */
  onRetry: () => void;
}

/**
 * The waking-up screen (design system WakingUp, c009 design.md D2, D10), while the sleeping server starts, so a long
 * first load reads as expected rather than broken: a card with "Server se probouzí" (`text-title`), its sentence (muted
 * `text-body`), the waking cloud (`WakingCloud`, c020 design.md D3, D4, D6), and a thin indeterminate bar in
 * `color-accent`, Radix `Progress` with no value, so it waits rather than counts. Announced as a status. Under reduced
 * motion the bar stands still as a half-tone bar across the track. The slow variant says it takes longer than usual and
 * offers "Zkusit znovu", a secondary button across the card.
 *
 * The bar runs on the one wait clock (c019 design.md D9, `useWaitClock`): its phase is the document timeline's, set at
 * mount, so it moves in step with a waiting balance's shine whichever appeared first.
 */
export function WakingUp({ slow, onRetry }: WakingUpProps): JSX.Element {
  const bar = useWaitClock<HTMLDivElement>(true);
  // The cloud's story (c020 design.md D5): the drawing stays mounted when `slow` turns, so the story goes on; "Zkusit
  // znovu" raises the counter, its key, and asks again in the same tap; the next render, which also carries the
  // question's own state changes, inserts a new drawing, so the story starts over.
  const [story, setStory] = useState(0);
  const retry = (): void => {
    setStory((count) => count + 1);
    onRetry();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center gap-2 rounded-card border border-border bg-surface px-gutter pt-7 pb-section text-center shadow-card"
    >
      <p className="text-title text-ink">Server se probouzí</p>
      <p className="text-body text-ink-muted">
        {slow
          ? "Trvá to déle než obvykle. Zkontroluj připojení, nebo to zkus znovu."
          : "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty."}
      </p>
      <WakingCloud key={story} />
      <Progress.Root
        value={null}
        aria-label="Probouzení serveru"
        className="mt-1 mb-2 h-1 w-full overflow-hidden rounded-full bg-accent-soft"
      >
        <Progress.Indicator
          ref={bar}
          className="h-full w-2/5 animate-wait-bar rounded-full bg-accent motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-50"
        />
      </Progress.Root>
      {slow ? (
        <div className="w-full">
          <Button variant="secondary" block icon={RefreshCw} onClick={retry}>
            Zkusit znovu
          </Button>
        </div>
      ) : null}
    </div>
  );
}
