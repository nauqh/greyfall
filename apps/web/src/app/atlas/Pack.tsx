import { journeyStorage } from "../../shared/journey";
import { BEASTS, GIFTS, QUESTS, questLog, type AreaId, type ItemName } from "@greyfall/engine";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { SackView } from "../../game/AtlasScene";
import { BestiaryPage, kills } from "./Bestiary";
import { CombosPage } from "./Combos";
import { SackPage, typing } from "./Sack";
import { KeyHints } from "./SidePanel";
import { StatIcon } from "./statIcons";
import { facts, QuestsPage } from "./Quests";
import { SettingsPage } from "../settings/Settings";
import "./sack.css";

const PAGES = ["Sack", "Quests", "Bestiary", "Combos", "Settings"] as const;
type Page = (typeof PAGES)[number];

// Each tab's mark, a silhouette by Lorc for game-icons.net (CC BY 3.0) as the stat icons are, in the tab's own ink.
const TAB_ICON: Record<Page, string> = {
  Sack: "M363.783 23.545c-9.782.057-16.583 3.047-20.744 10.22-17.51 30.18-38.432 61.645-48.552 97.245 2.836.83 5.635 1.787 8.373 2.853 7.353 2.863 14.38 6.482 20.542 10.858 27.534-25.542 58.165-45.21 87.45-65.462 11.356-7.854 12.273-13.584 10.183-20.83-2.09-7.246-9.868-16.365-20.525-23.176-10.658-6.81-23.87-11.33-34.73-11.68-.68-.022-1.345-.03-1.997-.027zm-68.998.746c-10.02-.182-17.792 6.393-23.924 20.24-8.94 20.194-10.212 53.436-1.446 83.185.156-.008.31-.023.467-.03 1.99-.087 3.99-.072 6 .03 9.436-34.822 27.966-64.72 44.013-91.528-10.31-8.496-18.874-11.782-25.108-11.896zM197.5 82.5 187 97.97c14.82 10.04 29.056 19.725 39.813 31.374 3.916 4.24 7.37 8.722 10.31 13.607a38.13 38.13 0 0 1 13.69-10.792c.407-.188.82-.355 1.228-.53-3.423-5.44-7.304-10.418-11.51-14.972C227.765 102.83 212.29 92.52 197.5 82.5zm223.77 12.27c-29.255 20.228-58.575 39.152-84.348 62.78.438.576.848 1.168 1.258 1.76 20.68-6.75 49.486-15.333 73.916-19.41 11.484-1.916 15.66-6.552 17.574-13.228 1.914-6.676.447-16.71-5.316-26.983a63.277 63.277 0 0 0-3.083-4.92zm-223.938 47.87c-14.95.2-29.732 4.3-43.957 12.766l9.563 16.03c21.657-12.89 42.626-14.133 65.232-4.563.52-5.592 1.765-10.66 3.728-15.21.35-.806.73-1.586 1.123-2.354-11.87-4.52-23.83-6.827-35.688-6.67zm75.8 3.934c-5.578-.083-10.597.742-14.427 2.526-4.377 2.038-7.466 4.914-9.648 9.97-.884 2.047-1.572 4.54-1.985 7.494.456-.007.91-.03 1.365-.033 16.053-.084 32.587 2.77 49.313 9.19 7.714 2.96 15.062 7.453 22.047 13.184 3.217-2.445 4.99-4.72 5.773-6.535 1.21-2.798 1.095-5.184-.634-8.82-3.46-7.275-15.207-16.955-28.856-22.27-6.824-2.658-13.98-4.224-20.523-4.614-.818-.05-1.627-.08-2.424-.092zm-24.757 38.457c-22.982.075-44.722 7.386-65 19.782-32.445 19.835-60.565 53.124-80.344 90.032-19.777 36.908-31.133 77.41-31.186 110.53-.053 33.06 10.26 57.27 32.812 67.782.043.02.082.043.125.063h.032c24.872 11.51 65.616 19.337 108.407 20.092 42.79.756 87.79-5.457 121.874-20.187 21.96-9.49 34.545-28.452 40.5-54.156 5.954-25.705 4.518-57.657-2.375-89.314-6.894-31.657-19.2-63.06-34.095-87.875-14.894-24.814-32.614-42.664-48.063-48.593-14.664-5.627-28.898-8.2-42.687-8.156z",
  Quests: "M103.432 17.844a86.782 86.782 0 0 0-3.348.08c-2.547.11-5.083.334-7.604.678-20.167 2.747-39.158 13.667-52.324 33.67-24.613 37.4 2.194 98.025 56.625 98.025.536 0 1.058-.012 1.583-.022v.704h60.565c-10.758 31.994-30.298 66.596-52.448 101.43a283.192 283.192 0 0 0-6.29 10.406l34.878 35.733-56.263 9.423c-32.728 85.966-27.42 182.074 48.277 182.074v-.002l9.31.066c23.83-.57 46.732-4.298 61.325-12.887 4.174-2.458 7.63-5.237 10.467-8.42h-32.446c-20.33 5.95-40.8-6.94-47.396-25.922-8.956-25.77 7.52-52.36 31.867-60.452a55.552 55.552 0 0 1 17.565-2.834v-.406h178.33c-.57-44.403 16.35-90.125 49.184-126 23.955-26.176 42.03-60.624 51.3-94.846l-41.225-24.932 38.272-6.906-43.37-25.807h-.005l.002-.002.002.002 52.127-8.85c-5.232-39.134-28.84-68.113-77.37-68.113C341.14 32.26 222.11 35.29 149.34 28.496c-14.888-6.763-30.547-10.723-45.908-10.652zm.464 18.703c13.137.043 27.407 3.804 41.247 10.63l.033-.07c4.667 4.735 8.542 9.737 11.68 14.985H82.92l10.574 14.78c10.608 14.83 19.803 31.99 21.09 42.024.643 5.017-.11 7.167-1.814 8.836-1.705 1.67-6.228 3.875-15.99 3.875-40.587 0-56.878-44.952-41.012-69.06C66.238 46.64 79.582 39.22 95.002 37.12a64.146 64.146 0 0 1 8.894-.573zM118.5 80.78h46.28c4.275 15.734 3.656 33.07-.544 51.51H131.52c1.9-5.027 2.268-10.574 1.6-15.77-1.527-11.913-7.405-24.065-14.62-35.74zm101.553 317.095c6.44 6.84 11.192 15.31 13.37 24.914 3.797 16.736 3.092 31.208-1.767 43.204-4.526 11.175-12.576 19.79-22.29 26h237.19c14.448 0 24.887-5.678 32.2-14.318 7.312-8.64 11.2-20.514 10.705-32.352a47.733 47.733 0 0 0-2.407-13.18l-69.91-8.205 42.017-20.528c-8.32-3.442-18.64-5.537-31.375-5.537H220.053zm-42.668.506a36.999 36.999 0 0 0-3.457.153 34.825 34.825 0 0 0-7.824 1.63c-15.11 5.02-25.338 21.54-20.11 36.583 3.673 10.57 15.347 17.71 25.654 13.938l1.555-.57h43.354c.946-6.36.754-13.882-1.358-23.192-3.71-16.358-20.543-28.483-37.815-28.54z",
  Bestiary: "M179.3 38.94C154.7 77.7 142.7 139.7 168.4 185.9l-16.3 9.2c-6.7-11.9-11.2-24.4-13.9-37.2-34.5-6.3-69.42-7.5-104.98-2.1 34.07 10.1 52.77 23.7 76.68 46.7-26.82 9.7-60.25 30.2-92.93 70.2 35.47-8.8 64.83-11.5 89.43-6.3-36.94 22.5-64.06 56.1-88.34 114.1 35.9-17.2 64.89-18.8 102.94-18.8-23.07 32.7-35.27 77.2-36.31 112.8 24.51-26 57.61-60.2 87.21-79 3 29.9 15 58.3 35.9 85.3-.2-43.9 10.3-88.3 31.6-133.4-18.8 9-32.4 18.1-49.9 29.3 6.2-27.9 12.4-55.8 18.7-83.7-23.3 2.4-39 10-60.5 18.5 16.3-33.1 32.7-66.1 49.1-99.2l16.8 8.3-28.4 57.4c18.4-4.4 28.7-4.1 45.7-1.3-4.5 20.4-9 40.7-13.6 61 65.3-36.2 148.3-45.9 226.7-50 7.6-12.9 13.8-24.2 18.8-34.8l-6.3-24.4-24.4 30.8-7.8-27.5-22.5 29.2-7.5-26.1-23.9 31.5-7.7-28.2-23.8 31.4 1.2-41.1 22.6-42.7 7.6 28.3 23.9-31.5 7.6 28.2 23.5-30 6.5 26.9 24.5-30.8 7.8 27.5 24.6-32c2.3-10.8 4.6-22.4 7.4-35.7-55.5-3.7-106.3 4.8-154 9.8-38-20.8-80.8-26.8-121.9-18.5-13.6-29.69-27.2-59.38-40.9-89.06zM325.5 158.3c-4.5 14.2-13 18.3-24.7 20.6-16.1-4.4-28.3-15.5-34.4-30.2 20.4-3.8 42.4 3.4 59.1 9.6z",
  // Two blades crossed.
  Combos: "M52 40l28 104 236 236-34 34 28 28 46-46 74 74 40-40-74-74 46-46-28-28-34 34L144 80zM460 40l-104 40-74 74 54 54 96-64zM230 302l-54-54-44 44-34-34-28 28 46 46-74 74 40 40 74-74 46 46 28-28-34-34z",
  Settings: "M234.875 18.78c-26.087 2.367-51.557 8.56-74.875 18.782 15.37 32.763 14.222 66.706-6.72 82.407-20.835 15.617-54.055 7.965-81.124-15.69-16.246 19.452-29.336 41.36-38.875 65.626 33.83 12.333 56.635 37.665 52.94 63.5-3.698 25.835-32.697 43.74-68.626 46.094 2.338 25.796 8.91 50.778 18.937 73.875 17.81-8.182 35.793-11.09 51.095-8.938 13.032 1.87 23.927 7.015 31.156 16.657 15.817 21.097 7.603 54.713-16.78 81.97 19.516 16.35 42.216 29.444 66.594 39.03 12.33-33.828 37.655-56.634 63.5-52.938 25.844 3.697 43.74 32.696 46.094 68.625 26.087-2.365 51.557-8.555 74.875-18.78-15.766-32.997-14.26-67.588 6.843-83.406 9.64-7.23 22.568-9.022 35.594-7.125 15.112 2.16 31.19 10.25 45.563 22.78 16.088-19.345 29.4-41.51 38.875-65.594-33.83-12.332-56.635-37.653-52.938-63.5 3.697-25.846 32.665-43.772 68.594-46.125-2.36-25.944-8.774-50.663-18.906-73.874-32.612 15.117-66.66 13.145-82.282-7.687-15.696-20.944-7.252-53.86 16.688-81-19.52-16.352-42.248-29.447-66.625-39.032-12.332 33.828-37.657 56.66-63.5 52.968-25.846-3.693-43.744-32.696-46.095-68.625zm21.656 95.126c79.626 0 144.376 64.752 144.376 144.375 0 79.626-64.75 144.376-144.375 144.376-79.624 0-144.374-64.75-144.374-144.375 0-79.624 64.75-144.374 144.375-144.374zm0 18.688c-69.524 0-125.686 56.162-125.686 125.687 0 69.526 56.162 125.69 125.687 125.69 69.526 0 125.69-56.164 125.69-125.69 0-69.522-56.164-125.686-125.69-125.686zm.033 15.125c61.094 0 110.625 49.53 110.625 110.624 0 61.095-49.53 110.625-110.625 110.625s-110.625-49.53-110.625-110.626c0-61.095 49.53-110.625 110.625-110.625z",
};

/** Set once the sack has been opened; until then, from the first good past the gift (Hollis's gaff), the field keeps telling the player Tab opens it. */
const OPENED = "greyfall.sackOpened";

/**
 * The field menu, after The Witcher 3 and Kingdom Come: Deliverance II: one screen over the paused world, the sack and
 * the quests as folder tabs on it. Tab opens it at the sack and shuts it, Esc opens it at the settings, Q or Esc shuts it, A/D turn pages, and C opens it at the combos. Without `quests`
 * (the dev route keeps its questline board on J) it is the sack alone.
 */
export function Pack({ sack, gold, area, tracked, quests, practice, game, esc, onOpen, onTrack, onWear }: { sack: SackView; gold: number; area: AreaId; tracked: string | null; quests: boolean; practice: boolean; game: readonly { label: string; go: () => void }[]; esc: boolean; onOpen: (open: boolean) => void; onTrack: (id: string) => void; onWear: (item: ItemName) => void }) {
  const [page, setPage] = useState<Page | null>(null);
  const pages: readonly Page[] = quests ? PAGES : PAGES.filter((p) => p !== "Quests");
  const [opened, setOpened] = useState(() => {
    try {
      return journeyStorage().getItem(OPENED) === "1";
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
      journeyStorage().setItem(OPENED, "1");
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
      } else if (k === "c" && (page || esc)) setPage(page === "Combos" ? null : "Combos");
      else if (page === null) {
        if (k === "escape" && esc) setPage("Settings");
        return;
      }
      else if (k === "escape" || k === "q") setPage(null);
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
        <KeyHints className="keySlip sackNudge" keys="Tab open your sack" live />
      )}
      {view && (
        <div className={`pack${page ? "" : " shut"}`} role="dialog" aria-label={view} onAnimationEnd={(e) => e.target === e.currentTarget && !page && setShown(null)}>
          <div className="packSheet" data-page={view}>
            <header className="packTop">
              <div className="packTabs" role="tablist" aria-label="Menu">
                {pages.length > 1 && <kbd className="keyCap" aria-hidden>A</kbd>}
                {pages.map((p) => (
                  <button key={p} type="button" role="tab" aria-selected={p === view} className={`packTab${p === view ? " on" : ""}`} onMouseDown={(e) => e.preventDefault()} onClick={() => setPage(p === view ? null : p)}>
                    <svg viewBox="0 0 512 512" width={40} height={40} fill="currentColor" aria-hidden="true">
                      <path d={TAB_ICON[p]} />
                    </svg>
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
                    <b>{Object.keys(BEASTS).filter((k) => kills()[k]).length}</b> kinds felled
                  </span>
                ) : null}
                <span className="packLevel" title={`Level ${sack.xp.level}`}>
                  <b><small>Lv.</small> {sack.xp.level}</b>
                  <span>
                    <small>
                      {sack.xp.into}/{sack.xp.need} XP
                    </small>
                    <i aria-hidden style={{ "--fill": `${(sack.xp.into / sack.xp.need) * 100}%` } as CSSProperties} />
                  </span>
                </span>
              </div>
            </header>
            {view === "Sack" ? <SackPage mark={TAB_ICON.Sack} sack={sack} area={area} onWear={page ? onWear : () => {}} /> : view === "Quests" ? <QuestsPage area={area} tracked={tracked} onTrack={onTrack} /> : view === "Bestiary" ? (
              <BestiaryPage mark={TAB_ICON.Bestiary} />
            ) : view === "Combos" ? <CombosPage practice={practice} /> : (
              <SettingsPage game={game} />
            )}
          </div>
        </div>
      )}
    </>
  );
}
