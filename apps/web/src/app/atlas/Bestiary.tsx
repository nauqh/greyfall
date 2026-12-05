import { BEASTS, KNOWN, bestiary, oilFor, type BestiaryPage as Page } from "@greyfall/engine";
import { useEffect, useState } from "react";

import { packUrl } from "../../game/art";
import { useTick } from "../sound";
import { typing } from "./Sack";
import { KeyHints } from "./SidePanel";

const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/** The pack's portrait for each kind, by its sheets: a knight in black or yellow takes that colour's soldier's face. */
const AVATAR: Record<string, string> = {
  torch: "Enemy Pack/Torch Goblin/Torch Goblin_Avatar.png",
  spear: "Enemy Pack/Spear Goblin/Spear Goblin_Avatar.png",
  boarChief: "Enemy Pack/Spear Goblin/Spear Goblin_Avatar.png",
  rampartBull: "Enemy Pack/Spear Goblin/Spear Goblin_Avatar.png",
  thief: "Enemy Pack/Thief/Thief_Avatar.png",
  skull: "Enemy Pack/Skull/Skull_Avatar.png",
  graveTotem: "Enemy Pack/Skull/Skull_Avatar.png",
  gnoll: "Enemy Pack/Gnoll/Gnoll_Avatar.png",
  imp: "Enemy Pack/Imp/Imp_Avatar.png",
  spider: "Enemy Pack/Spider/Spider_Avatar.png",
  weaver: "Enemy Pack/Spider/Spider_Avatar.png",
  snake: "Enemy Pack/Snake/Snake_Avatar.png",
  bat: "Enemy Pack/Giant Bat/Giant Bat_Avatar.png",
  gargoyle: "Enemy Pack/Giant Bat/Giant Bat_Avatar.png",
  stoneWarden: "Enemy Pack/Giant Bat/Giant Bat_Avatar.png",
  bee: "Enemy Pack/Bumblebee/Bumblebee_Avatar.png",
  bear: "Enemy Pack/Bear/Bear_Avatar.png",
  pandaCub: "Enemy Pack/Panda/Panda_Avatar.png",
  oldBamboo: "Enemy Pack/Panda/Panda_Avatar.png",
  lizard: "Enemy Pack/Lizard/Lizard_Avatar.png",
  shaman: "Enemy Pack/Hex Shaman/Hex Shaman_Avatar.png",
  barrowKing: "Enemy Pack/Hex Shaman/Hex Shaman_Avatar.png",
  slingshot: "Enemy Pack/Slingshot Gnome/Slingshot Gnome_Avatar.png",
  troll: "Enemy Pack/Troll/Troll_Avatar.png",
  minotaur: "Enemy Pack/Minotaur/Minotaur__Avatar.png",
  shellBelow: "Enemy Pack/Turtle/Turtle_Avatar.png",
  taken: "UI Elements/UI Elements/Human Avatars/Avatars_21.png",
  warlord: "UI Elements/UI Elements/Human Avatars/Avatars_21.png",
  sunSentinel: "UI Elements/UI Elements/Human Avatars/Avatars_13.png",
};

/** The kinds felled, how many times each. */
export function kills(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem("greyfall.bestiary") ?? "{}");
  } catch {
    return {};
  }
}

function Avatar({ kind, size }: { kind: string; size: number }) {
  const a = AVATAR[kind];
  return (
    <span className={`beastAvatar${a?.startsWith("UI") ? " knight" : ""}`} style={{ width: size, height: size }}>
      {a && <img src={packUrl(a)} alt="" />}
    </span>
  );
}

/**
 * The bestiary's page of the field menu, after The Witcher 3's: every kind felled down one sheet, the picked one's page
 * beside it, its numbers once it has fallen `KNOWN` times, and its family with the oil that bites deeper into it.
 */
export function BestiaryPage() {
  const [pick, setPick] = useState(0);
  useTick(pick);
  const pages = bestiary(kills());
  const at = Math.min(pick, pages.length - 1);
  const p: Page | undefined = pages[at];
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      const d = STEP[e.key.toLowerCase()];
      if (d === undefined) return;
      e.preventDefault();
      setPick((i) => Math.max(0, Math.min(i + d, pages.length - 1)));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [pages.length]);
  const family = p && BEASTS[p.kind]!.family;
  const oil = family && oilFor(family);
  const kin = p ? pages.filter((o) => o.family === p.family) : [];
  return (
    <>
      <div className="packBody quests">
        <section className="sackSheet questList" aria-label="Bestiary">
          <h3>Felled</h3>
          {pages.map((b, i) => (
            <button
              key={b.kind}
              type="button"
              ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              className="questRow beastRow"
              aria-pressed={i === at}
              onMouseEnter={() => setPick(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setPick(i)}
            >
              <Avatar kind={b.kind} size={34} />
              <b>{b.name}</b>
              <small>{b.family}</small>
              <span className="questCount">{b.kills}</span>
            </button>
          ))}
        </section>
        {pages.length === 0 && (
          <section className="sackSheet">
            <p className="sackEmpty">Nothing felled yet. Each kind gets a page the first time one falls.</p>
          </section>
        )}
        {p && (
          <section className="sackSheet sackNote questNote" aria-live="polite">
            <header>
              <Avatar kind={p.kind} size={72} />
              <span>
                <b>{p.name}</b>
                <small>{p.family}</small>
              </span>
            </header>
            <p>{p.about}</p>
            {p.known ? (
              <ul className="beastFacts">
                {p.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            ) : (
              <p className="beastLearn">
                Felled {p.kills} of {KNOWN}: fell more to learn its numbers.
              </p>
            )}
          </section>
        )}
        {p && (
          <section className="sackSheet questPlace" aria-label="Family">
            <h3>Family</h3>
            <b>{p.family}</b>
            <p>{oil ? `${oil} bites deeper into every one of them. Rub it on the blade from the sack.` : "No oil is sold against them."}</p>
            <p className="questWay">{kin.map((k) => k.name).join(", ")}</p>
          </section>
        )}
      </div>
      <KeyHints className="sackKeys" keys="W/S pick   Esc close" />
    </>
  );
}
