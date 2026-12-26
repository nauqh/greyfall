"use client";

import { AREAS, ATTRIBUTES, MAPPED_AREAS, areaMap, companionOf, mapCell, playMap, playMapId, savedCell, type AreaId, type AreaMap, type Levels } from "@greyfall/engine";
import { useEffect, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";

import type { AtlasApi, DevState } from "../../game/AtlasScene";
import "./dev.css";

const MAP_NAMES: Partial<Record<AreaId, string>> = { saltreach: "Southern Lowlands", steps: "The Sky", landing: "The Underneath" };
const destinations = AREAS.filter((a) => MAPPED_AREAS.includes(a.id));
const maps = destinations.filter((a) => playMapId(a.id) === a.id);
const TABS = ["Go", "Hero", "Screens", "Scenes"] as const;
type Tab = (typeof TABS)[number];
const TAB_KEY = "greyfall.devTab";
export type DevScreen = "rest" | "level" | "travel" | "map" | "settings" | "create" | "prologue";

/** Typing in a field stays in the field: the page's and the scene's keys listen on the window. */
const keep = (e: KeyboardEvent): void => {
  const t = e.target;
  if ((t instanceof HTMLInputElement && t.type !== "checkbox") || t instanceof HTMLSelectElement) e.stopPropagation();
};

/** A whole number field that writes on Enter or on leaving it. */
function Num({ value, min = 0, label, set }: { value: number; min?: number; label: string; set: (n: number) => void }) {
  const put = (v: string): void => {
    const n = Math.floor(Number(v));
    if (v !== "" && Number.isFinite(n) && n >= min && n !== value) set(n);
  };
  return (
    <input
      key={value}
      type="number"
      min={min}
      defaultValue={value}
      aria-label={label}
      onBlur={(e) => put(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && put(e.currentTarget.value)}
    />
  );
}

/** The sections folded away, kept while the panel comes and goes: at first, those the map itself shows. */
const folded = new Set(["Folk", "Bonfires", "Notes"]);

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <details className="devSection" open={!folded.has(title)} onToggle={(e) => void (e.currentTarget.open ? folded.delete(title) : folded.add(title))}>
      <summary>
        {title} {count !== undefined && <b>{count}</b>}
      </summary>
      {children}
    </details>
  );
}

/** Dev mode's panel, in four tabs: where to go, the hero, the screens to open, and the crossings and boss openings to play. It hides with the HUD. */
export function DevPanel({
  state: s,
  api,
  busy,
  onArea,
  onScreen,
}: {
  state: DevState;
  api: RefObject<AtlasApi | null>;
  /** A crossing is under way. */
  busy: boolean;
  onArea: (to: AreaId) => void;
  onScreen: (screen: DevScreen) => void;
}) {
  const [tab, setTab] = useState<Tab>(() => {
    try {
      const t = localStorage.getItem(TAB_KEY) as Tab | null;
      return t && TABS.includes(t) ? t : "Go";
    } catch {
      return "Go";
    }
  });
  const pickTab = (t: Tab): void => {
    setTab(t);
    try {
      localStorage.setItem(TAB_KEY, t);
    } catch {}
  };
  const set = api.current?.devSet ?? (() => {});
  return (
    <aside className="devPanel" aria-label="Dev" onKeyDown={keep} onKeyUp={keep}>
      <header className="devHead">
        <h2>Dev</h2>
        <span>{AREAS.find((a) => a.id === s.area)?.name ?? s.area}</span>
      </header>
      <nav className="devTabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tab} onClick={() => pickTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      <div className="devBody">
        {tab === "Go" && <Go key={playMapId(s.area)} s={s} api={api} onArea={onArea} />}
        {tab === "Hero" && <Hero s={s} set={set} />}
        {tab === "Screens" && <Screens s={s} api={api} onScreen={onScreen} />}
        {tab === "Scenes" && <Scenes s={s} api={api} busy={busy} onArea={onArea} />}
      </div>
      <footer className="devFoot">
        <kbd>`</kbd> free camera <kbd>V</kbd> hide
      </footer>
    </aside>
  );
}

function Go({ s, api, onArea }: { s: DevState; api: RefObject<AtlasApi | null>; onArea: (to: AreaId) => void }) {
  // The place last flown to: a second click on it sets the hero down there.
  const current = playMapId(s.area);
  const regions = destinations.filter((a) => playMapId(a.id) === current);
  const [aim, setAim] = useState<string | null>(null);
  const go = (key: string, col: number, row: number): void => {
    if (aim === key) {
      api.current?.devPut(col, row);
      setAim(null);
    } else {
      api.current?.devLook(col, row);
      setAim(key);
    }
  };
  const place = (k: string, name: string, col: number, row: number, tag?: ReactNode, children?: ReactNode) => (
    <div key={k} className="devRow" aria-current={aim === k || undefined}>
      <button type="button" className="devLink" onClick={() => go(k, col, row)} title={aim === k ? "Click again to go there" : "Look there"}>
        {name}
        {tag}
        {aim === k && <i className="devTag">go</i>}
      </button>
      {children}
    </div>
  );
  const spots = (kind: DevState["spots"][number]["kind"]) => s.spots.filter((p) => p.kind === kind);
  return (
    <>
      <Section title="Maps" count={maps.length}>
        <div className="devMaps">
          {maps.map(({ id, name }) => (
            <button key={id} type="button" className="devChip" aria-current={id === current || undefined} disabled={id === current} onClick={() => onArea(id)}>
              {MAP_NAMES[id] ?? name}
            </button>
          ))}
        </div>
      </Section>
      <p className="devHint">On the map: click someone to talk, a note to read it, anywhere else to stand there. In these lists: click to look, again to go.</p>
      {spots("boss").length > 0 && (
        <Section title="Bosses" count={spots("boss").length}>
          {spots("boss").map((p) => {
            const down = !!p.boss && s.slain.includes(p.boss);
            return place(
              `boss:${p.col},${p.row}`,
              p.name,
              p.col,
              p.row,
              down && <i className="devTag">fallen</i>,
              p.boss && (
                <button
                  type="button"
                  className="devBtn"
                  title={down ? "Stands again, never met. The map reloads" : "Falls now, with all that follows"}
                  onClick={() => {
                    if (!down) return api.current?.devFell(p.boss!);
                    api.current?.devRaise(p.boss!);
                    onArea(current);
                  }}
                >
                  {down ? "Raise" : "Fell"}
                </button>
              ),
            );
          })}
        </Section>
      )}
      {regions.length > 1 && (
        <Section title="On this map" count={regions.length}>
          {regions.map(({ id, name }) => {
            const at = mapCell(id, areaMap(id).entry);
            return place(`area:${id}`, name, at.col, at.row, id === s.area && <i className="devTag">here</i>);
          })}
        </Section>
      )}
      <Section title="Folk" count={s.npcs.length}>
        {s.npcs.map((n) =>
          place(
            `npc:${n.id}`,
            n.name,
            n.col,
            n.row,
            n.shop && <i className="devTag">shop</i>,
            <>
              <button type="button" className="devBtn" onClick={() => api.current?.devTalk(n.id)}>
                Talk
              </button>
              <button type="button" className="devBtn" title="As if never met" onClick={() => api.current?.devTalk(n.id, true)}>
                Anew
              </button>
            </>,
          ),
        )}
      </Section>
      <Section title="Bonfires" count={spots("fire").length}>
        {spots("fire").map((p) => place(`fire:${p.col},${p.row}`, p.name, p.col, p.row))}
      </Section>
      {spots("note").length > 0 && (
        <Section title="Notes" count={spots("note").length}>
          {spots("note").map((p) => place(`note:${p.col},${p.row}`, p.name, p.col, p.row))}
        </Section>
      )}
    </>
  );
}

const KINDS = ["Boss openings", "Boat", "Lifts", "Caves and stairs", "Drops", "Roads, gates and ladders", "Rockfalls"] as const;
interface Way {
  key: string;
  kind: (typeof KINDS)[number];
  name: string;
  route: string;
  map: AreaId;
  col: number;
  row: number;
  /** The boss's kind, for its opening. */
  boss?: string;
}
const landOf = (id: AreaId) => AREAS.find((a) => a.id === id)!;
const kindOf = (from: AreaId, e: AreaMap["exits"][number]): Way["kind"] => {
  if (e.name === "The Boat") return "Boat";
  if (e.name.includes("Lift")) return "Lifts";
  if (landOf(from).tier === landOf(e.to).tier) return "Roads, gates and ladders";
  return e.kind === "drop" ? "Drops" : "Caves and stairs";
};
let ways: Way[] | undefined;
/** Every way out of every map, every heap a lever brings down and every boss. Builds them all the first time, some 2 s. */
const allWays = (): Way[] =>
  (ways ??= maps.flatMap(({ id }) => {
    const m = playMap(id);
    const out = m.exits.map((e): Way => {
      const from = savedCell(m, e.at).area;
      return { key: `${id}:${e.at.col},${e.at.row}`, kind: kindOf(from, e), name: e.name, route: `${landOf(from).name} to ${landOf(e.to).name}`, map: id, ...e.at };
    });
    for (const { name, lever } of m.locks ?? []) if (lever) out.push({ key: `${id}:${name}`, kind: "Rockfalls", name, route: `${landOf(savedCell(m, lever.at).area).name}: ${lever.verb}`, map: id, ...lever.at });
    for (const { boss } of m.arenas ?? []) {
      const d = m.dwellers.find((o) => o.kind === boss);
      const b = d && m.bosses.find((o) => Math.max(Math.abs(o.col - d.col), Math.abs(o.row - d.row)) <= 2);
      if (b) out.push({ key: `${id}:${boss}`, kind: "Boss openings", name: b.name, route: landOf(savedCell(m, b).area).name, map: id, col: b.col, row: b.row, boss });
    }
    return out;
  }));
// Outlive the panel, which is gone while a scene plays: the one waiting for its map, and the last one played.
let waiting: Way | undefined;
let played: string | undefined;

const play = (api: AtlasApi | null, w: Way): void => (w.boss ? api?.devMeet(w.boss) : api?.devCross(w.col, w.row));

function Scenes({ s, api, busy, onArea }: { s: DevState; api: RefObject<AtlasApi | null>; busy: boolean; onArea: (to: AreaId) => void }) {
  const [list, setList] = useState(ways);
  useEffect(() => {
    // After a paint, so the wait is seen to be one.
    const t = setTimeout(() => setList(allWays()), 50);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (list) document.querySelector(".devScreen[aria-current]")?.scrollIntoView({ block: "center" });
  }, [list]);
  const here = playMapId(s.area);
  useEffect(() => {
    if (busy || waiting?.map !== here) return;
    const w = waiting;
    waiting = undefined;
    play(api.current, w);
  }, [busy, here, api]);
  const go = (w: Way): void => {
    if (busy) return;
    played = w.key;
    if (w.map === here) return play(api.current, w);
    waiting = w;
    onArea(w.map);
  };
  if (!list) return <p className="devHint">Reading every map...</p>;
  return (
    <>
      <p className="devHint">Click to play one: a way barred or not, a boss met or fallen. This panel comes back after.</p>
      {KINDS.map((kind) => {
        // This map's own first.
        const of = list.filter((w) => w.kind === kind).sort((a, b) => Number(b.map === here) - Number(a.map === here));
        return (
          <Section key={kind} title={kind} count={of.length}>
            <div className="devScreens">
              {of.map((w) => (
                <button key={w.key} type="button" className="devScreen" aria-current={w.key === played || undefined} disabled={busy} onClick={() => go(w)}>
                  {w.name}
                  <small>{w.route}</small>
                </button>
              ))}
            </div>
          </Section>
        );
      })}
    </>
  );
}

function Hero({ s, set }: { s: DevState; set: AtlasApi["devSet"] }) {
  const lv = (a: keyof Levels, n: number): void => set({ levels: { ...s.levels, [a]: n } });
  return (
    <>
      <dl className="devStats">
        <dt>Cell</dt>
        <dd>{s.hero ? `${s.hero.col}, ${s.hero.row}` : "-"}</dd>
        <dt>Quarter</dt>
        <dd>{s.district ?? "-"}</dd>
      </dl>
      <div className="devActions">
        <label className="devCheck devToggle">
          <input type="checkbox" checked={s.god} onChange={() => set({ god: !s.god })} />
          No damage
        </label>
        <button type="button" className="devBtn" onClick={() => set({ heal: true })}>
          Full heal
        </button>
      </div>
      <dl className="devStats">
        <dt>Gold</dt>
        <dd>
          <Num value={s.gold} label="Gold" set={(gold) => set({ gold })} />
        </dd>
        <dt>Embers</dt>
        <dd>
          <Num value={s.flasks} label="Embers" set={(flasks) => set({ flasks })} />
        </dd>
      </dl>
      <Section title="Levels" count={ATTRIBUTES.reduce((n, a) => n + s.levels[a], 0)}>
        <dl className="devStats devLevels">
          {ATTRIBUTES.map((a) => (
            <div key={a}>
              <dt>{a}</dt>
              <dd>
                <Num value={s.levels[a]} label={a} set={(n) => lv(a, n)} />
              </dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}

function Screens({ s, api, onScreen }: { s: DevState; api: RefObject<AtlasApi | null>; onScreen: (screen: DevScreen) => void }) {
  const shops = s.npcs.filter((n) => n.shop || companionOf(n.id));
  const button = (label: string, go: () => void, note?: string) => (
    <button key={label} type="button" className="devScreen" onClick={go}>
      {label}
      {note && <small>{note}</small>}
    </button>
  );
  return (
    <>
      <Section title="Bonfire">
        <div className="devScreens">
          {button("Rest", () => onScreen("rest"), "at the nearest fire")}
          {button("Level up", () => onScreen("level"))}
          {button("Travel list", () => onScreen("travel"))}
          {button("Travel map", () => onScreen("map"))}
        </div>
      </Section>
      <Section title="Shops and companions" count={shops.length}>
        {shops.length === 0 ? (
          <p className="devHint">No merchant or companion in this area.</p>
        ) : (
          <div className="devScreens">{shops.map((n) => button(n.name, () => api.current?.devTalk(n.id)))}</div>
        )}
      </Section>
      <Section title="Lane House">
        <div className="devScreens">{button("Notice board", () => api.current?.devBoard(), "from anywhere")}</div>
      </Section>
      <Section title="Game">
        <div className="devScreens">
          {button("Settings", () => onScreen("settings"))}
          {button("Death", () => api.current?.devKill(), "gold and XP dropped here")}
          {button("Creation", () => onScreen("create"), "new game")}
          {button("Prologue", () => onScreen("prologue"), "on the game's route")}
        </div>
      </Section>
      <p className="devHint">The sack opens on Tab.</p>
    </>
  );
}
