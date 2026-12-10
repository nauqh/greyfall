"use client";

// The fade through the dark between pages, for the screens that are not a
// Phaser scene (the Versus lobby and room, the title) and for the canvas's
// loader. Same colour and timings as terrain.ts pageVeil, so an HTML screen and
// a scene hand over on one dark.

import { useEffect, useState, type ReactNode } from "react";

import { VEIL } from "./art";

/**
 * "cover" sits dark, "open" fades off the page, "close" fades in over it.
 * Timed in JS, not by animationend, which never fires under reduced motion.
 */
export function Veil({ mode, onDone }: { mode: "cover" | "open" | "close"; onDone?: () => void }) {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (mode === "cover") return;
    const t = setTimeout(() => {
      if (mode === "open") setGone(true);
      onDone?.();
    }, mode === "open" ? VEIL.openMs : VEIL.closeMs);
    return () => clearTimeout(t);
    // Runs once per mount: a new mode is a new veil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;
  return <div className={`veil ${mode}`} aria-hidden />;
}

/**
 * For a DOM screen's exits: `leave(go)` fades to dark and then runs `go`.
 * Render `cover` somewhere in the screen; it is null until a leave starts.
 */
export function useVeilExit(): { cover: ReactNode; leave: (go: () => void) => void } {
  const [go, setGo] = useState<(() => void) | null>(null);
  return {
    cover: go ? <Veil mode="close" onDone={go} /> : null,
    // First exit wins: a double click must not restart the close.
    leave: (next) => setGo((cur) => cur ?? next),
  };
}
