"use client";

// The title's menu and the creation sheet are one piece of paper: it grows from the menu into the sheet on the way in
// and folds back into it on the way out. It lives in the layout, so it stays up across the page change. It sits just
// under the creation screen, which goes see-through while it moves, so the panes come and go over the paper as it does.

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";

import { KeyHints } from "./atlas/SidePanel";
import { MENU, TITLE_KEYS } from "./menu";
import "./atlas/prologue.css";
import "./atlas/creation.css";

/** Creation's first question, already on the ribbon as the paper unfolds. */
export const FIRST_ASK = "What did the sea leave you?";

type Fold = {
  /** "open" grows the title's menu into the sheet; "close" folds the sheet into a copy of the menu, on creation's page. */
  dir: "open" | "close";
  /** Open: the title's menu paper and name ribbon. */
  menu?: HTMLElement;
  logo?: HTMLElement;
  /** The paper has finished moving. */
  moved: boolean;
  /** Open: Creation's own sheet is up under the layer, so the layer can go once it has moved. */
  sheet: boolean;
  /** Open: the paper is far enough grown for the panes to come in. */
  near: boolean;
};

let fold: Fold | null = null;
let folded: (() => void) | null = null;
let solid: (() => void) | null = null;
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

/** The title grows its menu into the sheet; resolves once the paper is opaque over the menu, to push the route then:
 *  pushed at once, a warm route swapped the menu away under paper still see-through. */
export const openFold = (menu: HTMLElement, logo: HTMLElement): Promise<void> =>
  new Promise((done) => {
    solid = done;
    set({ dir: "open", menu, logo, moved: false, sheet: false, near: false });
  });
/** Creation's sheet is on screen under the layer. */
export const sheetUp = (): void => {
  if (fold?.dir === "open" && !fold.sheet) set({ ...fold, sheet: true });
};
/** Creation folds its sheet into the menu; resolves once it lies there, to push "/" then. */
export const closeFold = (): Promise<void> =>
  new Promise((done) => {
    folded = done;
    set({ dir: "close", moved: false, sheet: true, near: false });
  });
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
/** The title's own menu is drawn where the copy lies: the layer goes. */
export const menuUp = (): void => {
  if (fold?.dir === "close") set(null);
};

/** Resolves once the page has drawn smoothly for about 200ms, or after 1.5s. The title's island stalls for most of a
 *  second just after it is up (measured: a few quick frames, then 370, 260 and 140ms ones). */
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
  const copy = useRef<HTMLDivElement>(null);
  const copyMenu = useRef<HTMLDivElement>(null);
  const copyLogo = useRef<HTMLHeadingElement>(null);
  const dir = f?.dir;

  useLayoutEffect(() => {
    if (!dir) return;
    const open = dir === "open";
    const menu = open ? fold!.menu! : matchMedia("(max-aspect-ratio: 6/5)").matches ? copyMenu.current!.querySelector<HTMLElement>(".menuScroll")! : copyMenu.current!;
    const logo = open ? fold!.logo! : copyLogo.current!;
    const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : open ? 650 : 750;
    // Back, the panes start out first and the paper follows a beat after.
    const opts: KeyframeAnimationOptions = { duration: ms, delay: open ? 0 : ms / 6, easing: "cubic-bezier(0.7, 0, 0.2, 1)", fill: "both", direction: open ? "normal" : "reverse" };
    const from = menu.getBoundingClientRect();
    const to = sheet.current!.getBoundingClientRect();
    const a = logo.getBoundingClientRect();
    const b = head.current!.getBoundingClientRect();
    // The box itself grows, not a clip of it, so the scroll's edge and curls are drawn at every size; the ribbon rides
    // its corner, so its flight is only what is left after the corner's move.
    const box = (r: DOMRect) => ({ top: `${r.top}px`, left: `${r.left}px`, right: `${innerWidth - r.right}px`, bottom: `${innerHeight - r.bottom}px` });
    const dx = a.left + a.width / 2 - (from.left + b.left - to.left + b.width / 2);
    const dy = a.top + a.height / 2 - (from.top + b.top - to.top + b.height / 2);
    // The rects are in screen pixels, the title's own lengths in its zoom's (globals.css).
    const zoom = logo.currentCSSZoom || 1;
    const fly = `${(b.left + b.width / 2 - a.left - a.width / 2) / zoom}px ${(b.top + b.height / 2 - a.top - a.height / 2) / zoom}px`;
    const grow = sheet.current!.animate([box(from), box(to)], opts);
    const fade: KeyframeAnimationOptions = open ? { duration: ms ? 150 : 0, fill: "both" } : opts;
    const cover = sheet.current!.animate([{ opacity: 0 }, { opacity: 1, offset: open ? 1 : 0.3 }, { opacity: 1 }], fade);
    const ribbon = head.current!.animate([{ translate: `${dx}px ${dy}px`, opacity: 0 }, { opacity: 1, offset: 0.4 }, { translate: "0 0", opacity: 1 }], opts);
    logo.animate([{ translate: "0 0", opacity: 1 }, { opacity: 0, offset: 0.4 }, { translate: fly, opacity: 0 }], opts);
    let near: number | undefined;
    let off: (() => void) | undefined;
    if (open) {
      // Swap routes only once both the menu and the island are covered.
      layer.current!.animate([{ opacity: 0 }, { opacity: 1 }], { ...fade, pseudoElement: "::before" });
      cover.onfinish = () => solid?.();
      // On a cold navigation, keep the last stretch of the unfold for the actual panes.
      near = window.setTimeout(() => {
        if (fold?.dir !== "open") return;
        if (ms && !fold.sheet) {
          grow.pause();
          ribbon.pause();
          off = subscribe(() => {
            if (fold?.dir !== "open" || !fold.sheet) return;
            off?.();
            grow.play();
            ribbon.play();
          });
        }
        set({ ...fold, near: true });
      }, ms * 0.55);
    } else {
      copy.current!.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { ...opts, direction: "normal" });
    }
    grow.onfinish = () => {
      if (fold?.dir !== dir) return;
      set({ ...fold, moved: true });
      if (!open) folded?.();
    };
    return () => {
      off?.();
      clearTimeout(near);
      cover.onfinish = null;
      grow.onfinish = null;
    };
  }, [dir]);

  useEffect(() => {
    if (f?.dir === "open" && f.moved && f.sheet) set(null);
  }, [f]);

  if (!f) return null;
  return (
    <div ref={layer} className="prologue creation crMorph" aria-hidden="true">
      <div ref={sheet} className="crSheet">
        <h1 ref={head} className="crHead">
          {FIRST_ASK}
        </h1>
      </div>
      {f.dir === "close" && (
        // The title as it will stand, laid out by its own CSS, for the paper to fold into before the title is loaded.
        <div ref={copy} className="canvas foldMenu">
          <div ref={copyMenu} className="titleMenu back">
            <h1 ref={copyLogo} className="logo">
              Greyfall
              <span className="logoSub">Ashen Crown</span>
            </h1>
            <div className="menuScroll">
              <nav className="menu">
                {MENU.map((m, i) => (
                  <span key={m.label} className={`menuItem${i ? "" : " on"}`} style={{ "--i": i } as React.CSSProperties}>
                    {m.label}
                  </span>
                ))}
              </nav>
              <p className="menuHint">{MENU[0]!.hint}</p>
              <p className="credit">© 2026 Designed and built by Nauqh</p>
            </div>
          </div>
          <KeyHints className="keySlip titleKeys back" keys={TITLE_KEYS} />
        </div>
      )}
    </div>
  );
}
