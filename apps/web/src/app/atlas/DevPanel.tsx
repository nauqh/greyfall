"use client";

import { AREAS, ATTRIBUTES, MAPPED_AREAS, areaMap, companionOf, mapCell, playMapId, type AreaId, type Levels } from "@greyfall/engine";
import { useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";

import type { AtlasApi, DevState } from "../../game/AtlasScene";
import { CLASS_ROWS } from "./Creation";
import "./dev.css";

const MAP_NAMES: Partial<Record<AreaId, string>> = { saltreach: "Southern Lowlands", steps: "The Sky", landing: "The Underneath" };
const destinations = AREAS.filter((a) => MAPPED_AREAS.includes(a.id));
const maps = destinations.filter((a) => playMapId(a.id) === a.id);
const TABS = ["Go", "Hero", "Screens"] as const;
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

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="devSection">
      <h3>
        {title} {count !== undefined && <b>{count}</b>}
      </h3>
      {children}
    </section>
  );
}

/** Dev mode's panel, in three tabs: where to go, the hero, and the screens to open. It hides with the HUD. */
export function DevPanel({
  state: s,
  api,
  onArea,
  onScreen,
}: {
  state: DevState;
  api: RefObject<AtlasApi | null>;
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
      </div>
      <footer className="devFoot">
        <kbd>`</kbd> free camera <kbd>H</kbd> hide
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
      <p className="devHint">Click to look, again to go.</p>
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
            <button type="button" className="devBtn" onClick={() => api.current?.devTalk(n.id)}>
              Talk
            </button>,
          ),
        )}
      </Section>
      <Section title="Bonfires" count={spots("fire").length}>
        {spots("fire").map((p) => place(`fire:${p.col},${p.row}`, p.name, p.col, p.row))}
      </Section>
      <Section title="Exits" count={s.exits.length}>
        {s.exits.map((x) => place(`exit:${x.name}${x.col},${x.row}`, x.name, x.col, x.row, x.barred && <i className="devTag devBarred">barred</i>))}
      </Section>
      {spots("boss").length > 0 && (
        <Section title="Bosses" count={spots("boss").length}>
          {spots("boss").map((p) => place(`boss:${p.col},${p.row}`, p.name, p.col, p.row))}
        </Section>
      )}
      {spots("note").length > 0 && (
        <Section title="Notes" count={spots("note").length}>
          {spots("note").map((p) => place(`note:${p.col},${p.row}`, p.name, p.col, p.row))}
        </Section>
      )}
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
        <dt>Class</dt>
        <dd>
          <select
            value={s.cls}
            aria-label="Class"
            onChange={(e) => {
              // The hero's look is drawn once, so a new class shows on a reload.
              localStorage.setItem("greyfall.class", JSON.stringify(e.target.value));
              location.reload();
            }}
          >
            {CLASS_ROWS.map((c) => (
              <option key={c.cls} value={c.cls}>
                {c.name}
              </option>
            ))}
          </select>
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
          {button("Death", () => api.current?.devKill(), "gold dropped here")}
          {button("Creation", () => onScreen("create"), "new game")}
          {button("Prologue", () => onScreen("prologue"), "on the game's route")}
        </div>
      </Section>
      <p className="devHint">The sack opens on Tab.</p>
    </>
  );
}
