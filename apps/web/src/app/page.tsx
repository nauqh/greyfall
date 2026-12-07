"use client";

// The title screen: the live island behind a game menu. Mouse or keys pick
// an entry, its button goes brown, and every way out closes the clouds.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useCloudExit } from "../game/Clouds";
import { foldDone, menuUp, openFold, peekFold, settle } from "./Fold";
import { GameCanvas } from "../game/GameCanvas";
import { KeyHints } from "./atlas/SidePanel";
import { Settings } from "./settings/Settings";
import { LANDING_MUSIC, loop, useTick } from "./sound";

// An entry without an href opens the settings in place of the menu. An `off` entry only toasts that it is not open yet.
// Journey goes straight to the Landing: through /atlas, its redirect showed bare sea before the page came up.
const MENU: readonly { href?: string; label: string; hint: string; off?: boolean }[] = [
  { href: "/atlas/landing", label: "Journey", hint: "The story. Wash ashore nameless and hunt the Grey Warlord." },
  { href: "/map", off: true, label: "War", hint: "Real-time war on one island: dig gold, raise an army, bring down the red hall." },
  { href: "/versus", off: true, label: "Versus", hint: "Auto chess. Buy, merge and place your band, then outlast AI clans or friends." },
  { label: "Settings", off: true, hint: "Keys and mouse for every mode." },
];

export default function Page() {
  const router = useRouter();
  const exit = useCloudExit();
  const [ready, setReady] = useState(false);
  const [pick, setPick] = useState(0);
  const [settings, setSettings] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [swapped, setSwapped] = useState(false);
  // Bumped per press, so a second press restarts the toast.
  const [toast, setToast] = useState(0);
  const items = useRef<(HTMLElement | null)[]>([]);
  useTick(pick);
  useEffect(() => loop(LANDING_MUSIC, 0.6, 1500), []);

  // The open scroll plays its 140ms exit (settings.css), then the other mounts.
  const swap = (to: boolean): void => {
    if (leaving) return;
    setLeaving(true);
    const out = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 140;
    setTimeout(() => {
      setSettings(to);
      setSwapped(true);
      setLeaving(false);
    }, out);
  };

  // A new game opens the menu out into the creation sheet while the page loads under it; a saved one goes through the
  // clouds the scene parts.
  const titleMenu = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLHeadingElement>(null);
  const paper = (): HTMLElement => (matchMedia("(max-aspect-ratio: 6/5)").matches ? titleMenu.current!.querySelector<HTMLElement>(".menuScroll")! : titleMenu.current!);
  const go = (href: string): void => {
    let fresh = false;
    try {
      fresh = href === "/atlas/landing" && localStorage.getItem("greyfall.prologue") !== "1";
    } catch {}
    if (!fresh) return exit.leave(() => router.push(href));
    if (peekFold()) return;
    openFold(paper(), logo.current!);
    router.push(href);
  };
  useEffect(() => router.prefetch("/atlas/landing"), [router]);

  // Back from creation the menu is drawn at once, over its own sea, and the sheet folds straight into it (the menu skips
  // its entrance). The island boots only after the fold, whose frames its boot would stall, and the sea lifts off it once
  // it draws smoothly, its cloud bank skipped.
  const [back] = useState(() => peekFold()?.dir === "close");
  const up = ready || back;
  const [sea, setSea] = useState<"on" | "off" | null>(back ? "on" : null);
  useLayoutEffect(() => {
    if (back) menuUp(paper(), logo.current!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready || !back) return;
    void settle().then(() => setSea(matchMedia("(prefers-reduced-motion: reduce)").matches ? null : "off"));
  }, [ready, back]);

  // Arrow keys and WASD step the pick, wrapping; E or Enter presses the focused entry.
  useEffect(() => {
    if (!up || settings) return;
    // Back from the settings, the pick stays on its entry.
    items.current[pick]?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent): void => {
      if ((e.key === "e" || e.key === "E") && !e.repeat) {
        (document.activeElement as HTMLElement | null)?.click();
        return;
      }
      const step = ({ ArrowDown: 1, s: 1, S: 1, d: 1, D: 1, ArrowUp: -1, w: -1, W: -1, a: -1, A: -1 } as Record<string, number>)[e.key];
      if (!step) return;
      e.preventDefault();
      // Focus drives the pick (onFocus), so the key only moves focus.
      const cur = Math.max(0, items.current.indexOf(document.activeElement as HTMLElement));
      items.current[(cur + step + MENU.length) % MENU.length]?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [up, settings]);

  return (
    <main className="stage">
      <GameCanvas
        start={(el) =>
          foldDone().then(() => import("../game/introAtlas")).then(({ startIntro }) => startIntro(el, back))
        }
        onReady={() => setReady(true)}
        bare={back}
      >
        {sea && <div className={`backSea${sea === "off" ? " off" : ""}`} onTransitionEnd={() => setSea(null)} />}
        {up && settings && <Settings leaving={leaving} back={() => swap(false)} />}
        {up && !settings && (
          <>
            <div ref={titleMenu} className={`titleMenu${swapped ? " swapIn" : ""}${leaving ? " leaving" : ""}${back ? " back" : ""}`}>
              <h1 ref={logo} className="logo">
                Greyfall
                <span className="logoSub">Ashen Crown</span>
              </h1>
              <div className="menuScroll">
                <nav className="menu" aria-label="Main menu">
                  {MENU.map((m, i) => {
                    const item = {
                      ref: (el: HTMLElement | null) => {
                        items.current[i] = el;
                      },
                      className: `menuItem${i === pick ? " on" : ""}`,
                      style: { "--i": i } as React.CSSProperties,
                      "aria-describedby": "menuHint",
                      onMouseEnter: (e: React.MouseEvent<HTMLElement>) => e.currentTarget.focus({ preventScroll: true }),
                      onFocus: () => setPick(i),
                    };
                    const href = m.href;
                    return m.off ? (
                      <button key={m.label} type="button" {...item} onClick={() => setToast((n) => n + 1)}>
                        {m.label}
                      </button>
                    ) : href ? (
                      <Link
                        key={m.label}
                        {...item}
                        href={href}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                          e.preventDefault();
                          go(href);
                        }}
                      >
                        {m.label}
                      </Link>
                    ) : (
                      <button key={m.label} type="button" {...item} onClick={() => swap(true)}>
                        {m.label}
                      </button>
                    );
                  })}
                </nav>
                <p id="menuHint" className="menuHint" key={pick}>
                  {MENU[pick]!.hint}
                </p>
                <p className="credit">© 2026 Designed and built by Nauqh</p>
              </div>
            </div>
            <KeyHints className="keySlip titleKeys" keys="W/S navigate   E select" />
          </>
        )}
        {toast > 0 && (
          <p key={toast} className="menuToast" role="status" onAnimationEnd={() => setToast(0)}>
            Not available yet
          </p>
        )}
      </GameCanvas>
      {exit.cover}
    </main>
  );
}
