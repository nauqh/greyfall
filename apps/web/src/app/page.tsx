"use client";

// The title screen: the live island behind a game menu. Mouse or keys pick
// an entry, its button goes brown, and every way out fades to dark.

import { clearJourney, journeyStorage, resumePath } from "../shared/journey";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Veil, useVeilExit } from "../game/Veil";
import { menuUp, openFold, peekFold, settle } from "./Fold";
import { peekIslandReady, useIslandReady } from "./Island";
import { KeyHints } from "./atlas/SidePanel";
import { Settings } from "./settings/Settings";
import { journeyMenu, MENU, TITLE_KEYS } from "./menu";
import { LANDING_MUSIC, loop, useTick } from "./sound";

export default function Page() {
  const router = useRouter();
  const exit = useVeilExit();
  // The island itself is kept in the layout (Island.tsx); warm, it was already drawn when this page came up.
  const ready = useIslandReady();
  const [warm] = useState(peekIslandReady);
  const [pick, setPick] = useState(0);
  const [screen, setScreen] = useState<"main" | "journey" | "settings">("main");
  const [saved, setSaved] = useState(false);
  const settings = screen === "settings";
  const journey = screen === "journey";
  const menu = journey ? journeyMenu(saved) : MENU;
  const [leaving, setLeaving] = useState(false);
  const [swapped, setSwapped] = useState(false);
  // Bumped per press, so a second press restarts the toast.
  const [toast, setToast] = useState(0);
  const items = useRef<(HTMLElement | null)[]>([]);
  useTick(pick);
  useEffect(() => loop(LANDING_MUSIC, 0.6, 1500), []);

  // The open scroll plays its 140ms exit (settings.css), then the other mounts.
  const swap = (to: typeof screen): void => {
    if (leaving) return;
    setLeaving(true);
    const out = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 140;
    setTimeout(() => {
      if (to === "journey") {
        try {
          setSaved(journeyStorage().getItem("greyfall.prologue") === "1");
        } catch {
          setSaved(false);
        }
      }
      if (to === "journey" || journey) setPick(0);
      setScreen(to);
      setSwapped(true);
      setLeaving(false);
    }, out);
  };

  // A new game opens the menu out into the creation sheet while the page loads under it; a saved one goes through the
  // clouds the scene parts.
  const titleMenu = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLHeadingElement>(null);
  const paper = (): HTMLElement => (matchMedia("(max-aspect-ratio: 6/5)").matches ? titleMenu.current!.querySelector<HTMLElement>(".menuScroll")! : titleMenu.current!);
  const newGame = (): void => {
    if (peekFold() || leaving) return;
    const storage = journeyStorage();
    if (storage.getItem("greyfall.prologue") === "1") {
      clearJourney(storage);
      setSaved(false);
    }
    void openFold(paper(), logo.current!).then(() => router.push("/atlas/landing"));
  };
  const go = (href: string): void => {
    const path = href === "/atlas/landing" ? resumePath(journeyStorage()) : href;
    exit.leave(() => router.push(path));
  };
  useEffect(() => router.prefetch("/atlas/landing"), [router]);

  // Back from creation the sheet has already folded into a copy of this menu (Fold.tsx): the menu is drawn at once, over
  // its own sea and with no entrance, so it takes the copy's place unseen. The sea lifts off the kept island at once; off
  // one first built now, once it draws smoothly.
  const [back] = useState(() => peekFold()?.dir === "close");
  const up = ready || back;
  const [sea, setSea] = useState<"on" | "off" | null>(back ? "on" : null);
  useLayoutEffect(() => {
    if (back) menuUp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready || !back) return;
    const lift = (): void => setSea(matchMedia("(prefers-reduced-motion: reduce)").matches ? null : "off");
    if (!warm) return void settle().then(lift);
    const id = requestAnimationFrame(() => requestAnimationFrame(lift));
    return () => cancelAnimationFrame(id);
  }, [ready, back, warm]);

  // Arrow keys and WASD step the pick, wrapping; E or Enter presses the focused entry.
  useEffect(() => {
    if (!up || settings) return;
    // Back from the settings, the pick stays on its entry.
    items.current[pick]?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent): void => {
      if (journey && (e.key === "Escape" || e.key.toLowerCase() === "q") && !e.ctrlKey && !e.metaKey && !e.altKey) return swap("main");
      if ((e.key === "e" || e.key === "E") && !e.repeat) {
        (document.activeElement as HTMLElement | null)?.click();
        return;
      }
      const step = ({ ArrowDown: 1, s: 1, S: 1, d: 1, D: 1, ArrowUp: -1, w: -1, W: -1, a: -1, A: -1 } as Record<string, number>)[e.key];
      if (!step) return;
      e.preventDefault();
      // Focus drives the pick (onFocus), so the key only moves focus.
      const cur = Math.max(0, items.current.indexOf(document.activeElement as HTMLElement));
      items.current[(cur + step + menu.length) % menu.length]?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [up, screen, leaving]);

  return (
    <main className="stage">
      <div className="canvas">
        {/* Come back another way to the kept island, the dark the page left on lifts off it, as a new one's would. */}
        {warm && !back && <Veil mode="open" />}
        {sea && <div className={`backSea${sea === "off" ? " off" : ""}`} onTransitionEnd={() => setSea(null)} />}
        {up && settings && <Settings leaving={leaving} back={() => swap("main")} />}
        {up && !settings && (
          <>
            <div ref={titleMenu} className={`titleMenu${swapped ? " swapIn" : ""}${leaving ? " leaving" : ""}${back ? " back" : ""}`}>
              <h1 ref={logo} className="logo">
                Greyfall
                <span className="logoSub">Ashen Crown</span>
              </h1>
              <div className="menuScroll">
                <nav className="menu" aria-label={journey ? "Journey" : "Main menu"}>
                  {menu.map((m, i) => {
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
                    return m.disabled ? (
                      <button key={m.label} type="button" {...item} aria-disabled="true">
                        {m.label}
                      </button>
                    ) : m.off ? (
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
                      <button key={m.label} type="button" {...item} onClick={() => m.action === "new" ? newGame() : swap(m.action ?? "settings")}>
                        {m.label}
                      </button>
                    );
                  })}
                </nav>
                <p id="menuHint" className="menuHint" key={pick}>
                  {menu[pick]!.hint}
                </p>
                <p className="credit">© 2026 Designed and built by Nauqh</p>
              </div>
            </div>
            <KeyHints className={`keySlip titleKeys${back ? " back" : ""}`} keys={journey ? `${TITLE_KEYS}   Q back` : TITLE_KEYS} />
          </>
        )}
        {toast > 0 && (
          <p key={toast} className="menuToast" role="status" onAnimationEnd={() => setToast(0)}>
            Not available yet
          </p>
        )}
      </div>
      {exit.cover}
    </main>
  );
}
