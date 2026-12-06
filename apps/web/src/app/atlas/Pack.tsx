import { BEASTS, GIFTS, QUESTS, questLog, type AreaId, type ItemName } from "@greyfall/engine";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { SackView } from "../../game/AtlasScene";
import { BestiaryPage, kills } from "./Bestiary";
import { SackPage, typing } from "./Sack";
import { ItemIcon } from "./ItemIcon";
import { StatIcon } from "./statIcons";
import { facts, QuestsPage } from "./Quests";
import { SettingsPage } from "../settings/Settings";
import "./sack.css";

const PAGES = ["Sack", "Quests", "Bestiary", "Settings"] as const;
type Page = (typeof PAGES)[number];

/** Each tab's mark, a cell of the item icon sheet (row, column): the tied sack, the sealed notice, the dark tome, the ring of keys. */
const TAB_ICON: Record<Page, [number, number]> = { Sack: [12, 6], Quests: [13, 11], Bestiary: [13, 7], Settings: [11, 10] };
/** Set once the sack has been opened; until then, from the first good past the gift (Hollis's gaff), the field keeps telling the player Tab opens it. */
const OPENED = "greyfall.sackOpened";

/**
 * The field menu, after The Witcher 3 and Kingdom Come: Deliverance II: one screen over the paused world, the sack and
 * the quests as folder tabs on it. Tab opens it at the sack and shuts it, Esc opens it at the settings and shuts it, A/D turn pages. Without `quests`
 * (the dev route keeps its questline board on J) it is the sack alone.
 */
export function Pack({ sack, gold, area, tracked, quests, game, esc, onOpen, onTrack, onWear }: { sack: SackView; gold: number; area: AreaId; tracked: string | null; quests: boolean; game: readonly { label: string; go: () => void }[]; esc: boolean; onOpen: (open: boolean) => void; onTrack: (id: string) => void; onWear: (item: ItemName) => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const pages: readonly Page[] = quests ? PAGES : PAGES.filter((p) => p !== "Quests");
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
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
      const k = e.key.toLowerCase();
      if (e.repeat) return;
      if (k === "tab") {
        e.preventDefault();
        setPage((p) => (p ? null : "Sack"));
      } else if (page === null) {
        if (k === "escape" && esc) setPage("Settings");
        return;
      }
      else if (k === "escape") setPage(null);
      else if (k === "a" || k === "d" || k === "arrowleft" || k === "arrowright") {
        const d = k === "a" || k === "arrowleft" ? -1 : 1;
        setPage(pages[(pages.indexOf(page) + d + pages.length) % pages.length]!);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [page, quests, esc]);
  // The page last open, kept on screen while the sheet fades out after it shuts.
  const [shown, setShown] = useState<Page | null>(null);
  useEffect(() => void (page && setShown(page)), [page]);
  const view = page ?? shown;
  const log = view === "Quests" ? questLog(facts()) : [];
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
          <div className="packSheet" data-page={view}>
            <header className="packTop">
              <div className="packTabs" role="tablist" aria-label="Menu">
                {pages.length > 1 && <kbd className="keyCap" aria-hidden>A</kbd>}
                {pages.map((p) => (
                  <button key={p} type="button" role="tab" aria-selected={p === view} className={`packTab${p === view ? " on" : ""}`} onMouseDown={(e) => e.preventDefault()} onClick={() => setPage(p)}>
                    <ItemIcon icon={{ x: TAB_ICON[p][1] * 32, y: TAB_ICON[p][0] * 32 }} size={48} />
                    {p}
                  </button>
                ))}
                {pages.length > 1 && <kbd className="keyCap" aria-hidden>D</kbd>}
              </div>
              <div className="packRight">
                {view === "Sack" ? (
                  <span className="packAside">
                    <StatIcon stat="gold" />
                    <b>{gold}</b>
                  </span>
                ) : view === "Quests" ? (
                  <span className="packAside">
                    <b>{log.filter((s) => s.done).length}</b> of {QUESTS.length} done
                  </span>
                ) : view === "Bestiary" ? (
                  <span className="packAside">
                    <b>{Object.keys(BEASTS).filter((k) => kills()[k]).length}</b> of {Object.keys(BEASTS).length} felled
                  </span>
                ) : null}
                <span className="packLevel" title={`Level ${sack.xp.level}`}>
                  <b>{sack.xp.level}</b>
                  <span>
                    <small>
                      {sack.xp.into}/{sack.xp.need} XP
                    </small>
                    <i aria-hidden style={{ "--fill": `${(sack.xp.into / sack.xp.need) * 100}%` } as CSSProperties} />
                  </span>
                </span>
              </div>
            </header>
            {view === "Sack" ? <SackPage sack={sack} area={area} onWear={page ? onWear : () => {}} /> : view === "Quests" ? <QuestsPage area={area} tracked={tracked} onTrack={onTrack} /> : view === "Bestiary" ? (
              <BestiaryPage />
            ) : (
              <SettingsPage game={game} />
            )}
          </div>
        </div>
      )}
    </>
  );
}
