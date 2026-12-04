import { BEASTS, GIFTS, TASKS, taskLog, type AreaId, type ItemName } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import type { SackView } from "../../game/AtlasScene";
import { BestiaryPage, kills } from "./Bestiary";
import { SackPage, typing } from "./Sack";
import { StatIcon } from "./statIcons";
import { facts, TasksPage } from "./Tasks";
import "./sack.css";

const PAGES = ["Sack", "Tasks", "Bestiary"] as const;
type Page = (typeof PAGES)[number];
/** Each page's own key, as Kingdom Come: Deliverance II opens its one menu at the inventory on I and the journal on J. */
const KEY: Record<string, Page> = { tab: "Sack", j: "Tasks", b: "Bestiary" };
/** The columns that tell of the pick, which R/F scroll: with no mouse to wheel them, a long one would hide its foot. */
const READ = ".sackNote, .sackStatus, .taskPlace";
/** Set once the sack has been opened; until then, from the first good past the gift (Hollis's gaff), the field keeps telling the player Tab opens it. */
const OPENED = "greyfall.sackOpened";

/**
 * The field menu, after The Witcher 3 and Kingdom Come: Deliverance II: one screen over the paused world, the sack and
 * the tasks as folder tabs on it. Tab or J opens it at its page and shuts it from there, the other key turns to the
 * other page, A/D turn pages, Esc shuts it. Without `tasks` (the dev route keeps its questline board on J) it is the sack alone.
 */
export function Pack({ sack, gold, area, tracked, tasks, onOpen, onTrack, onWear }: { sack: SackView; gold: number; area: AreaId; tracked: string | null; tasks: boolean; onOpen: (open: boolean) => void; onTrack: (id: string) => void; onWear: (item: ItemName) => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const pages: readonly Page[] = tasks ? PAGES : PAGES.filter((p) => p !== "Tasks");
  const [opened, setOpened] = useState(() => {
    try {
      return localStorage.getItem(OPENED) === "1";
    } catch {
      return false;
    }
  });
  // Opened before there is anything past the gift to see does not count: the nudge still comes with the gaff.
  const worth = sack.items.some((i) => !(GIFTS as readonly string[]).includes(i.label));
  useEffect(() => {
    if (page !== "Sack" || !worth) return;
    setOpened(true);
    try {
      localStorage.setItem(OPENED, "1");
    } catch {}
  }, [page, worth]);
  const tell = useRef(onOpen);
  tell.current = onOpen;
  const was = useRef(false);
  // Told only on a change: a menu that never opened must not wake a world something else paused.
  useEffect(() => {
    if (was.current !== (page !== null)) tell.current((was.current = page !== null));
  }, [page]);
  useEffect(() => () => void (was.current && tell.current(false)), []);
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      // Held, it keeps scrolling, so the repeat is let through here only.
      if (page && (k === "r" || k === "f")) {
        for (const el of document.querySelectorAll<HTMLElement>(`.pack :is(${READ})`)) el.scrollBy({ top: k === "r" ? -120 : 120, behavior: "smooth" });
        return;
      }
      if (e.repeat) return;
      const to = KEY[k];
      if (to && pages.includes(to)) {
        e.preventDefault();
        setPage((p) => (p === to ? null : to));
      } else if (page === null) return;
      else if (k === "escape") setPage(null);
      else if (k === "a" || k === "d" || k === "arrowleft" || k === "arrowright") {
        const d = k === "a" || k === "arrowleft" ? -1 : 1;
        setPage(pages[(pages.indexOf(page) + d + pages.length) % pages.length]!);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [page, tasks]);
  // The page last open, kept on screen while the sheet fades out after it shuts.
  const [shown, setShown] = useState<Page | null>(null);
  useEffect(() => void (page && setShown(page)), [page]);
  const view = page ?? shown;
  const log = view === "Tasks" ? taskLog(facts()) : [];
  return (
    <>
      {/* Keeps focus off the buttons, so Space rolls rather than pressing them. */}
      <button type="button" className="sackButton" aria-expanded={page !== null} onMouseDown={(e) => e.preventDefault()} onClick={() => setPage((p) => (p ? null : "Sack"))}>
        Sack <kbd className="keyCap wide">Tab</kbd>
      </button>
      {!opened && worth && page === null && (
        <p className="sackNudge" role="status">
          <kbd className="keyCap wide">Tab</kbd> to open your sack.
        </p>
      )}
      {view && (
        <div className={`pack${page ? "" : " shut"}`} role="dialog" aria-label={view} onAnimationEnd={(e) => e.target === e.currentTarget && !page && setShown(null)}>
          <div className="packSheet">
            <header className="packTop">
              <div className="packTabs" role="tablist" aria-label="Menu">
                {pages.map((p) => (
                  <button key={p} type="button" role="tab" aria-selected={p === view} className={`packTab${p === view ? " on" : ""}`} onMouseDown={(e) => e.preventDefault()} onClick={() => setPage(p)}>
                    {p}
                  </button>
                ))}
              </div>
              {view === "Sack" ? (
                <span className="packAside">
                  <StatIcon stat="gold" />
                  <b>{gold}</b>
                </span>
              ) : view === "Tasks" ? (
                <span className="packAside">
                  <b>{log.filter((s) => s.done).length}</b> of {TASKS.length} done
                </span>
              ) : (
                <span className="packAside">
                  <b>{Object.keys(BEASTS).filter((k) => kills()[k]).length}</b> of {Object.keys(BEASTS).length} felled
                </span>
              )}
            </header>
            {view === "Sack" ? <SackPage sack={sack} onWear={page ? onWear : () => {}} /> : view === "Tasks" ? <TasksPage area={area} tracked={tracked} onTrack={onTrack} /> : <BestiaryPage />}
          </div>
        </div>
      )}
    </>
  );
}
