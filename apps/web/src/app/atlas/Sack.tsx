import { CHARM_SLOTS, type ItemName } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import type { SackView } from "../../game/AtlasScene";
import { packUrl } from "../../game/art";
import { useTick } from "../sound";
import { CLASS_ROWS } from "./Creation";
import { ItemIcon } from "./ItemIcon";
import { STATS } from "./LevelUp";
import { KeyHints } from "./SidePanel";
import { RankIcon, StatIcon, type Stat } from "./statIcons";
import "./sack.css";

export const typing = (t: EventTarget | null): boolean =>
  t instanceof HTMLInputElement ||
  t instanceof HTMLTextAreaElement ||
  t instanceof HTMLSelectElement ||
  (t instanceof HTMLElement && t.isContentEditable);

/** Each number's icon, as the level-up screen draws them; block costs stamina, so it takes stamina's. */
const ICON: Record<SackView["stats"][number]["key"], Stat> = {
  hp: "hp",
  attack: "attack",
  flasks: "flasks",
  flask: "flasks",
  block: "stamina",
  greed: "gold",
  stamina: "stamina",
  swing: "agility",
  roll: "walk",
  find: "luck",
  reach: "reach",
  weight: "walk",
};
/** The order Dark Souls lists them: what the captain is, then what the captain does. */
const ORDER: SackView["stats"][number]["key"][] = ["hp", "stamina", "attack", "reach", "flasks", "flask", "block", "roll", "swing", "weight", "greed", "find"];
/** The movement keys walk the goods; the world is paused under the menu. */
const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/** What a worn good's slot is called, as the note under it says. */
const SLOT_WORD = { charm: "Charm", weapon: "Weapon", armour: "Armour", oil: "Oil" } as const;

/** The sack's page of the field menu, after a Souls inventory: the goods down one sheet, what the picked one is beside
 *  them, the captain's numbers on the right as The Witcher 3 keeps its stats. W/S or the arrows pick a good; E puts a
 *  charm, weapon or coat on or takes it off, as Kingdom Come equips from its inventory. */
export function SackPage({ sack, onWear }: { sack: SackView; onWear: (item: ItemName) => void }) {
  const [pick, setPick] = useState(0);
  const pickRef = useRef(pick);
  pickRef.current = pick;
  useTick(pick);
  useEffect(() => {
    const n = sack.items.length;
    if (!n) return;
    const key = (e: KeyboardEvent): void => {
      if (e.key.toLowerCase() === "e" && !e.repeat && !typing(e.target)) {
        const at = sack.items[Math.min(pickRef.current, n - 1)];
        if (at?.slot) onWear(at.label as ItemName);
        return;
      }
      const d = STEP[e.key.toLowerCase()];
      if (d === undefined || typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      setPick((p) => {
        const at = Math.min(p, n - 1);
        return at + d >= 0 && at + d < n ? at + d : at;
      });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [sack.items, onWear]);
  const goodsRef = useRef<HTMLDivElement>(null);
  // The bar's thumb, as fractions of the list: where it starts and how much of it shows; none while all of it shows.
  const [bar, setBar] = useState<{ top: number; size: number } | null>(null);
  const measure = (): void => {
    const el = goodsRef.current;
    if (!el) return;
    setBar(el.scrollHeight > el.clientHeight + 1 ? { top: el.scrollTop / el.scrollHeight, size: el.clientHeight / el.scrollHeight } : null);
  };
  useEffect(measure, [sack.items.length]);
  const good = sack.items[Math.min(pick, sack.items.length - 1)];
  const stats = ORDER.flatMap((k) => sack.stats.filter((s) => s.key === k));
  const worn = sack.items.filter((s) => s.slot === "charm" && s.worn);
  const charms = worn.length;
  const name = sack.name ?? "The Wanderer";
  const cls = CLASS_ROWS.find((c) => c.cls === sack.cls) ?? CLASS_ROWS[0]!;
  // Kept goods come first in the list, then the trade goods, each under its own head as Kingdom Come sorts its inventory.
  const kept = sack.items.filter((s) => s.count === undefined).length;
  const worth = sack.items.reduce((n, s) => n + (s.worth ?? 0) * (s.count ?? 0), 0);
  const row = (s: SackView["items"][number], i: number) => (
    <button
      type="button"
      key={s.label}
      ref={s === good ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
      className="sackRow"
      aria-pressed={s === good}
      onMouseEnter={() => setPick(i)}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => setPick(i)}
    >
      <span className="sackIcon">
        <ItemIcon icon={s.icon} size={56} />
        {s.count !== undefined && <b className="sackCount">{s.count}</b>}
        {s.worn && <b className="sackWorn">E</b>}
      </span>
      <b>{s.label}</b>
      <small>{s.gives}</small>
    </button>
  );
  return (
    <>
      <div className="packBody sackBody">
        <section className="sackSheet" aria-label="Goods">
          {sack.items.length ? (
            <div className="sackList">
              <div ref={goodsRef} className="sackGoods" onScroll={measure}>
                {kept > 0 && <h3>Kept</h3>}
                {sack.items.slice(0, kept).map(row)}
                {kept < sack.items.length && (
                  <h3>
                    Trade goods <span>worth {worth} gold</span>
                  </h3>
                )}
                {sack.items.slice(kept).map((s, i) => row(s, kept + i))}
              </div>
              {bar && (
                <div className="sackBar" aria-hidden="true">
                  <span style={{ top: `${bar.top * 100}%`, height: `${bar.size * 100}%` }} />
                </div>
              )}
            </div>
          ) : (
            <p className="sackEmpty">Empty. Merchants sell goods you keep for good, and the folk give some.</p>
          )}
        </section>
        {good && (
          <section className="sackSheet sackNote" aria-live="polite">
            <span className="sackLook">
              <ItemIcon icon={good.icon} size={96} />
            </span>
            <b>{good.label}</b>
            <small>{good.gives}</small>
            {good.slot && (
              <em className="sackSlot">
                {SLOT_WORD[good.slot]}, {good.slot === "oil" ? (good.worn ? "on the blade" : "not on the blade") : good.worn ? "worn" : good.slot === "charm" && charms >= CHARM_SLOTS ? `${CHARM_SLOTS} charms already worn` : "not worn"}
              </em>
            )}
            {good.about && <p>{good.about}</p>}
          </section>
        )}
        <section className="sackSheet sackStatus" aria-label="Status">
          <div className="sackWho">
            <span
              className="sackFigure"
              aria-hidden="true"
              style={{ backgroundImage: `url("${packUrl(cls.idle)}")`, backgroundSize: `${(cls.frames * cls.frame) / 2}px ${cls.frame / 2}px` }}
            />
            <span>
              {name}
              <small>{cls.name}</small>
            </span>
            <b>Level {sack.level}</b>
          </div>
          <h3>Charms</h3>
          <div className="sackCharms">
            {Array.from({ length: CHARM_SLOTS }, (_, i) => worn[i]).map((c, i) => (
              <span key={c?.label ?? `empty${i}`} className="sackIcon" title={c?.label ?? "Empty"}>
                {c && <ItemIcon icon={c.icon} size={48} />}
              </span>
            ))}
          </div>
          <h3>Attributes</h3>
          <dl className="sackStats">
            {STATS.map((s) => (
              <div key={s.stat}>
                <dt>
                  <StatIcon stat={s.icon} size={20} mono />
                  {s.name}
                </dt>
                <dd>{sack.attributes[s.stat]}</dd>
              </div>
            ))}
          </dl>
          <h3>Standing</h3>
          <dl className="sackStats">
            {sack.standing.map((h) => (
              <div key={h.name} title={h.off ? `${Math.round(h.off * 100)}% off ${h.name}'s prices` : `A stranger in ${h.name}`}>
                <dt>
                  <RankIcon rank={h.level} size={20} />
                  {h.name}
                </dt>
                <dd>{h.rank}</dd>
              </div>
            ))}
          </dl>
          <h3>Status</h3>
          <dl className="sackStats">
            {stats.map((s) => (
              <div key={s.key}>
                <dt>
                  <StatIcon stat={ICON[s.key]} size={20} mono />
                  {s.label}
                </dt>
                <dd>{s.now}</dd>
              </div>
            ))}
          </dl>
        </section>
        <KeyHints className="sackKeys" keys={`A/D page   W/S pick${good?.slot ? `   E ${good.slot === "oil" ? (good.worn ? "wipe off" : "rub on") : good.worn ? "take off" : "wear"}` : ""}   R/F scroll   Esc close`} />
      </div>
    </>
  );
}
