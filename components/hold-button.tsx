"use client";

import { setHolding } from "@/lib/stage";

/** The same press and hold, for keyboards and for anyone who would rather have a button. */
export function HoldButton() {
  const start = () => setHolding(true);
  const stop = () => setHolding(false);
  return (
    <button
      type="button"
      className="button-line only-live"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => (event.key === " " || event.key === "Enter") && start()}
      onKeyUp={stop}
      onBlur={stop}
    >
      Hold to break it
    </button>
  );
}
