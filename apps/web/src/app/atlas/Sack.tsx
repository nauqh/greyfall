import { useEffect, useRef, useState } from "react";

import type { SackView } from "../../game/AtlasScene";
import { packUrl } from "../../game/art";
import { useTick } from "../sound";
import { CLASS_ROWS } from "./Creation";
import { ItemIcon } from "./ItemIcon";
import { STATS } from "./LevelUp";
import { KeyHints } from "./SidePanel";
import { StatIcon, type Stat } from "./statIcons";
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
};
/** The order Dark Souls lists them: what the captain is, then what the captain does. */
const ORDER: SackView["stats"][number]["key"][] = ["hp", "stamina", "attack", "flasks", "flask", "block", "roll", "swing", "greed", "find"];
/** The movement keys walk the goods; the world is paused under the menu. */
const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/** The sack's page of the field menu, after a Souls inventory: the goods down one sheet, what the picked one is beside
 *  them, the captain's numbers on the right as The Witcher 3 keeps its stats. W/S or the arrows pick a good. */
export function SackPage({ sack }: { sack: SackView }) {
  const [pick, setPick] = useState(0);
  useTick(pick);
  useEffect(() => {
    const n = sack.items.length;
    if (!n) return;
    const key = (e: KeyboardEvent): void => {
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
  }, [sack.items.length]);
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
      </div>
      <KeyHints className="sackKeys" keys="A/D page   W/S pick   R/F scroll   Esc close" />
    </>
  );
}
