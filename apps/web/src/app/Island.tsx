"use client";

// The title's island, kept in the layout: built on the first visit to the title, then hidden and paused while another
// page is up. Coming back finds it drawn and warm; rebuilt, it fetched its 101 art files again, sent every texture to
// the GPU again and stalled its first frames, the sea held over it the while.

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { GameCanvas } from "../game/GameCanvas";
import { foldDone, peekFold, useFold } from "./Fold";

let ready = false;
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

/** The island has drawn its first frame; stays true while it is kept. */
export const useIslandReady = (): boolean => useSyncExternalStore(subscribe, () => ready, () => false);
export const peekIslandReady = (): boolean => ready;

export function IslandHost() {
  const home = usePathname() === "/";
  // Journey's paper grows over the island while the next page loads: the island stays on, over that page, until the
  // paper has landed, or that page's loading clouds show white through the sea still fading in.
  const fold = useFold();
  const over = !home && fold?.dir === "open" && !fold.moved;
  const [built, setBuilt] = useState(false);
  const game = useRef<{ pause: (on: boolean) => void } | null>(null);
  useEffect(() => {
    if (home) setBuilt(true);
    game.current?.pause(!home && !over);
  }, [home, over]);

  if (!built) return null;
  return (
    <div className={home ? "island" : over ? "island over" : "island away"} aria-hidden="true">
      <GameCanvas
        // Built under a fold back from creation, it boots after the fold, its cloud bank skipped for the title's sea.
        start={(el) =>
          foldDone()
            .then(() => import("../game/introAtlas"))
            .then(({ startIntro }) => (game.current = startIntro(el, peekFold()?.dir === "close" || document.querySelector(".backSea") !== null)))
        }
        onReady={() => {
          ready = true;
          subs.forEach((f) => f());
          game.current?.pause(window.location.pathname !== "/");
        }}
      />
    </div>
  );
}
