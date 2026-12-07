"use client";

// The title's menu and the creation sheet are one piece of paper: it grows from the menu into the sheet on the way in
// and folds back into it on the way out. It lives in the layout, so it stays up across the page change and the next
// page loads under it while it moves, rather than after.

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";

import "./atlas/prologue.css";
import "./atlas/creation.css";

type Fold = {
  /** "open" grows the menu into the sheet; "close" holds the sheet until the title gives its menu, then folds into it. */
  dir: "open" | "close";
  /** The title's menu paper and name ribbon. */
  menu?: HTMLElement;
  logo?: HTMLElement;
  /** The paper has finished moving. */
  moved: boolean;
  /** Creation's own sheet is up under the layer, so the layer can go once it has moved. */
  sheet: boolean;
};

let fold: Fold | null = null;
const subs = new Set<() => void>();
const set = (next: Fold | null): void => {
  fold = next;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

export const useFold = (): Fold | null => useSyncExternalStore(subscribe, () => fold, () => null);
export const peekFold = (): Fold | null => fold;

/** The title grows its menu into the sheet; push the route straight after. */
export const openFold = (menu: HTMLElement, logo: HTMLElement): void => set({ dir: "open", menu, logo, moved: false, sheet: false });
/** Creation's sheet is on screen under the layer. */
export const sheetUp = (): void => {
  if (fold?.dir === "open" && !fold.sheet) set({ ...fold, sheet: true });
};
/** Creation hands its sheet back; push "/" straight after. */
export const closeFold = (): void => set({ dir: "close", moved: false, sheet: true });
/** Resolves once no fold is on screen. */
export const foldDone = (): Promise<void> =>
  new Promise((done) => {
    if (!fold) return done();
    const off = subscribe(() => {
      if (fold) return;
      off();
      done();
    });
  });
/** The title is up: fold into its menu. */
export const menuUp = (menu: HTMLElement, logo: HTMLElement): void => {
  if (fold?.dir === "close" && !fold.menu) set({ ...fold, menu, logo });
};

/** Resolves once the page has drawn smoothly for about 200ms, or after 1.5s. The title's island stalls for most of a
 *  second just after it is up (measured: a few quick frames, then 370, 260 and 140ms ones), and a fold started into
 *  that jumps half its way at once. */
export const settle = (): Promise<void> =>
  new Promise((done) => {
    const end = performance.now() + 1500;
    let last = performance.now();
    let calm = 0;
    const tick = (now: number): void => {
      calm = now - last < 25 ? calm + 1 : 0;
      last = now;
      if (calm >= 12 || now > end) done();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

export function FoldLayer() {
  const f = useFold();
  const layer = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    if (!f?.menu || !f.logo || f.moved) return;
    const { menu, logo, dir } = f;
    let gone = false;
    const run = (): void => {
      if (gone) return;
      const opts: KeyframeAnimationOptions = {
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 750,
        easing: "cubic-bezier(0.7, 0, 0.2, 1)",
        fill: "both",
        direction: dir === "open" ? "normal" : "reverse",
      };
      const from = menu.getBoundingClientRect();
      const to = sheet.current!.getBoundingClientRect();
      const a = logo.getBoundingClientRect();
      const b = head.current!.getBoundingClientRect();
      // The box itself grows, not a clip of it, so the scroll's edge and curls are drawn at every size; the ribbon rides
      // its corner, so its flight is only what is left after the corner's move.
      const box = (r: DOMRect) => ({ top: `${r.top}px`, left: `${r.left}px`, right: `${innerWidth - r.right}px`, bottom: `${innerHeight - r.bottom}px` });
      const dx = a.left + a.width / 2 - (from.left + b.left - to.left + b.width / 2);
      const dy = a.top + a.height / 2 - (from.top + b.top - to.top + b.height / 2);
      const fly = `${b.left + b.width / 2 - a.left - a.width / 2}px ${b.top + b.height / 2 - a.top - a.height / 2}px`;
      const grow = sheet.current!.animate([{ ...box(from), opacity: 0 }, { opacity: 1, offset: 0.3 }, { ...box(to), opacity: 1 }], opts);
      head.current!.animate([{ translate: `${dx}px ${dy}px`, opacity: 0 }, { opacity: 1, offset: 0.4 }, { translate: "0 0", opacity: 1 }], opts);
      logo.animate([{ translate: "0 0", opacity: 1 }, { opacity: 0, offset: 0.4 }, { translate: fly, opacity: 0 }], opts);
      // The sea is up by halfway in, so a page that arrives early swaps under it unseen.
      layer.current!.animate([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], { ...opts, pseudoElement: "::before" });
      grow.onfinish = () => fold && set({ ...fold, moved: true });
    };
    // Out, the paper grows on the frame the key is pressed; back, it waits on the held sheet for the island to settle.
    if (dir === "open") run();
    else void settle().then(run);
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f?.menu]);

  useEffect(() => {
    if (f?.moved && (f.dir === "close" || f.sheet)) set(null);
  }, [f]);

  if (!f) return null;
  return (
    <div ref={layer} className="prologue creation crMorph" aria-hidden="true">
      <div ref={sheet} className="crSheet">
        <h1 ref={head} className="crHead">
          Class
        </h1>
      </div>
    </div>
  );
}
