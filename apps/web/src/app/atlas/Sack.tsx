import { CHARM_SLOTS, holdOf, type AreaId, type ItemName } from "@greyfall/engine";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { SackView } from "../../game/AtlasScene";
import { packUrl } from "../../game/art";
import { ITEM_ICON } from "../../game/itemIcons";
import { useTick } from "../sound";
import { CAPTAIN } from "./CreationScene";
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
/** The order they stand in, a gap between each group: the body, the blade, the guard, the embers, the spoils. */
const ORDER: SackView["stats"][number]["key"][][] = [["hp", "stamina", "weight"], ["attack", "swing", "reach"], ["block", "roll"], ["flasks", "flask"], ["greed", "find"]];
/** The movement keys walk the goods; the world is paused under the menu. */
const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/** The list's heads, in order: what is worn, by where, then what always works, then what sells. */
const GROUPS: [string, (s: SackView["items"][number]) => boolean][] = [
  ["Weapons", (s) => s.slot === "weapon"],
  ["Armour", (s) => s.slot === "armour"],
  ["Charms", (s) => s.slot === "charm"],
  ["Oils", (s) => s.slot === "oil"],
  ["Kept", (s) => !s.slot && s.count === undefined],
  ["Trade goods", (s) => s.count !== undefined],
];

/** What a worn good's slot is called, as the note under it says. */
const SLOT_WORD = { charm: "Charm", weapon: "Weapon", armour: "Armour", oil: "Oil" } as const;

const SLOT_ICON = {
  weapon: ITEM_ICON["Brenna's Edge"],
  armour: ITEM_ICON["Keeper's Mail"],
  oil: ITEM_ICON["Pitch Oil"],
  charm: ITEM_ICON["Drowned Locket"],
};

/** The sack's page of the field menu, after The Witcher 3 and Kingdom Come: the goods down the left by kind, the captain in the
 *  middle with what they wear about them and the picked good told under them, their numbers on the right, each beside what the
 *  pick would make it. W/S or the arrows pick a good; E puts a charm, weapon or coat on or takes it off. */
export function SackPage({ mark, sack, area, onWear }: { mark: string; sack: SackView; area: AreaId; onWear: (item: ItemName) => void }) {
  const [pick, setPick] = useState(0);
  const items = GROUPS.flatMap(([, is]) => sack.items.filter(is));
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const pickRef = useRef(pick);
  pickRef.current = pick;
  useTick(pick);
  useEffect(() => {
    const n = sack.items.length;
    if (!n) return;
    const key = (e: KeyboardEvent): void => {
      if (e.key.toLowerCase() === "e" && !e.repeat && !typing(e.target)) {
        const at = itemsRef.current[Math.min(pickRef.current, n - 1)];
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
  const good = items[Math.min(pick, items.length - 1)];
  const worn = sack.items.filter((s) => s.slot === "charm" && s.worn);
  const full = good?.slot === "charm" && !good.worn && worn.length >= CHARM_SLOTS;
  const points = sack.xp.level - sack.level;
  // Only the hold the captain stands in, as its folk's word is the one that counts here; none out in the wilds.
  const hold = sack.standing.find((h) => h.hold === holdOf(area));
  const gear = (["weapon", "armour", "oil"] as const).map((k) => [k, sack.items.find((s) => s.slot === k && s.worn)] as const);
  const slot = (kind: keyof typeof SLOT_WORD, s: SackView["items"][number] | undefined, key: string) => {
    const at = items.findIndex((i) => (s ? i === s : i.slot === kind));
    return (
      <figure key={key} className="sackGear" data-match={good?.slot === kind && (kind !== "charm" || (good.worn ? good === s : !s))}>
        <button
          type="button"
          className="sackIcon"
          disabled={at < 0}
          aria-label={`${SLOT_WORD[kind]}: ${s?.title ?? s?.label ?? "Empty"}`}
          title={s?.title ?? s?.label ?? "Empty"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setPick(at)}
        >
          {s ? <ItemIcon icon={s.icon} size={48} /> : <span className="slotEtching"><ItemIcon icon={SLOT_ICON[kind]} size={36} /></span>}
        </button>
        <figcaption>{SLOT_WORD[kind]}</figcaption>
      </figure>
    );
  };
  const name = sack.name ?? "The Wanderer";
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
        <ItemIcon icon={s.icon} size={40} />
        {s.count !== undefined && <b className="sackCount">{s.count}</b>}
      </span>
      <b>{s.title ?? s.label}</b>
      {/* What an arm grows with is told on its card; the row has no room for it. */}
      <small>{s.gives.split(", grows")[0]}</small>
      {s.worn && <em className="sackWorn">{s.slot === "oil" ? "On the blade" : "Worn"}</em>}
    </button>
  );
  return (
    <>
      <div className="packBody sackBody">
        <section className="sackSheet" aria-label="Goods">
          {sack.items.length ? (
            <div className="sackList">
              <div ref={goodsRef} className="sackGoods" onScroll={measure}>
                {GROUPS.map(([head, is]) => {
                  const own = items.filter(is);
                  return own.length ? (
                    <section key={head}>
                      <h3>
                        {head} {head === "Trade goods" && <span>worth {worth} gold</span>}
                      </h3>
                      {own.map((s) => row(s, items.indexOf(s)))}
                    </section>
                  ) : null;
                })}
              </div>
              {bar && (
                <div className="sackBar" aria-hidden="true">
                  <span style={{ top: `${bar.top * 100}%`, height: `${bar.size * 100}%` }} />
                </div>
              )}
            </div>
          ) : (
            <p className="sackEmpty">
              <svg viewBox="0 0 512 512" width={64} height={64} fill="currentColor" aria-hidden>
                <path d={mark} />
              </svg>
              <strong>Your sack is empty</strong>
              Buy gear from merchants or help the folk you meet along the road.
            </p>
          )}
        </section>
        <section className="sackSheet sackCaptain" aria-label="Captain">
          <header className="sackWho">
            <span className="sackName">{name}</span>
            {points > 0 && <small>{points === 1 ? "1 point" : `${points} points`} to spend at a bonfire</small>}
            {hold && (
              <span className="sackHold" title={hold.off ? `${Math.round(hold.off * 100)}% off ${hold.name}'s prices` : `A stranger in ${hold.name}`}>
                <RankIcon rank={hold.level} size={20} />
                {hold.rank} in {hold.name}
              </span>
            )}
          </header>
          <div className="sackDoll">
            {gear.map(([k, s]) => slot(k, s, k))}
            <span
              className="sackFigure"
              aria-hidden="true"
              style={{ backgroundImage: `url("${packUrl(CAPTAIN.sheet)}")`, backgroundSize: `${CAPTAIN.frames * 192}px 192px`, "--frames": CAPTAIN.frames } as CSSProperties}
            />
            {Array.from({ length: CHARM_SLOTS }, (_, i) => slot("charm", worn[i], `charm${i}`))}
          </div>
          {good && (
            <div className="sackNote sackPick" aria-live="polite" onMouseDown={(e) => e.preventDefault()}>
              <span className="sackLook">
                <ItemIcon icon={good.icon} size={64} />
              </span>
              <b>{good.title ?? good.label}</b>
              {good.slot && <em className="sackSlot">{full ? `Charm, ${CHARM_SLOTS} already worn` : SLOT_WORD[good.slot]}</em>}
              <small>{good.gives}</small>
              {good.about && <p>{good.about}</p>}
              {good.slot && !full && (
                <KeyHints className="sackKeys" keys={`E ${good.slot === "oil" ? (good.worn ? "wipe off" : "rub on") : good.worn ? "take off" : "wear"}`} onKey={{ E: () => onWear(good.label as ItemName) }} />
              )}
            </div>
          )}
        </section>
        <section className="sackSheet sackStatus" aria-label="Status">
          <h3>Status</h3>
          <dl className="sackStats">
            {ORDER.flatMap((group) =>
              group.map((key, i) => {
                const s = sack.stats.find((x) => x.key === key)!;
                const to = good?.change?.find((c) => c.key === key);
                return (
                  <div key={key} className={i ? undefined : "first"}>
                    <dt>
                      <StatIcon stat={ICON[key]} size={20} mono />
                      {s.label}
                    </dt>
                    <dd>
                      {s.now}
                      {to && (
                        <span className={to.better ? "better" : "worse"}>
                          <i role="img" aria-label="to" />
                          {to.after}
                        </span>
                      )}
                    </dd>
                  </div>
                );
              }),
            )}
          </dl>
          <div className="sackAttrs">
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
          </div>
        </section>
      </div>
    </>
  );
}
