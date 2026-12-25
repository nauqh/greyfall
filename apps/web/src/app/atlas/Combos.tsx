import { CHARGE, HEAVY, PARRY, SKILLS, SLIP, SPIRIT, knows, type Skill } from "@greyfall/engine";
import { useEffect, useRef, useState } from "react";

import { packUrl } from "../../game/art";
import { POSES, RAISE, RUN_ON, spent, type Blade } from "../../game/heroPoses";
import { journeyStorage } from "../../shared/journey";
import { useTick } from "../sound";
import { typing } from "./Sack";
import { StatIcon, type Stat } from "./statIcons";
import "./combos.css";

/** One act of a combo. `charge` is L held from standing, `quick` one run on into, `crit` L on a staggered boss. */
type Beat = "cut" | "rise" | "finish" | "strong" | "crit" | "charge" | "quick" | "parry" | "evade" | Skill;
/** A key, how many of the beats it makes, and whether it is held through them. */
type Key = [cap: string, beats: number, held?: boolean];

interface Combo {
  name: string;
  keys: Key[];
  beats: Beat[];
  about: string;
  how: string[];
}

const EVADED = "Dash as a blow lands, so it passes through you. Look for the word Evaded.";
const HOLD = "Keep L down after the skill. The charge starts by itself and fills faster than one from standing.";

const GROUPS: { name: string; combos: Combo[] }[] = [
  {
    name: "Sword moves",
    combos: [
      { name: "Three Cuts", keys: [["K", 1], ["K", 1], ["K", 1]], beats: ["cut", "rise", "finish"], about: "Safe, and it fills the spirit ring.", how: ["Tap as fast as you like. A press made during a cut is kept."] },
      { name: "Strong Attack", keys: [["L", 1]], beats: ["strong"], about: "Slow, and it breaks a guard.", how: ["Blows hurt you while you wind up, but do not stop you."] },
      { name: "Charge", keys: [["L", 1, true]], beats: ["charge"], about: "The longer you hold, the harder it falls. It costs no spirit.", how: ["Fire flares at each of two levels. Let go at the second for the full blow, shown here.", "A dash drops the charge at any time."] },
      { name: "Rising Lunge", keys: [["K", 1], ["L", 1]], beats: ["cut", "lunge"], about: "Closes a gap of two tiles.", how: ["Press L during the cut. The lunge starts as the cut lands."] },
      { name: "Whirl", keys: [["K", 1], ["K", 1], ["L", 1]], beats: ["cut", "rise", "whirl"], about: "Cuts everything around you, twice.", how: ["Press L during the second cut."] },
      { name: "Skybreaker", keys: [["O", 1], ["L", 1]], beats: ["parry", "skybreaker"], about: "The answer to a parry or an evade.", how: ["Tap O as a blow lands, then press L soon after."] },
    ],
  },
  {
    name: "Spirit skills",
    combos: [
      { name: "Ember Wave", keys: [["U", 1]], beats: ["emberwave"], about: "Fire along the ground, five tiles of it.", how: ["Costs spirit, which every other blow earns.", "It turns toward the nearest foe and stops at walls."] },
      { name: "Ember Step", keys: [["J", 1]], beats: ["emberStep"], about: "Through the foe, and a cut from behind it.", how: ["Works from four tiles off.", "Nothing can touch you on the way."] },
      { name: "Cinder Storm", keys: [["P", 1]], beats: ["cinderStorm"], about: "Fires that circle you and burn all who come close.", how: ["They follow you for four seconds. Stay near the foe and keep cutting.", "A shield does not stop them. They add nothing to the gold bar."] },
      { name: "Falling Star", keys: [["M", 1]], beats: ["fallingStar"], about: "Up, and down on everything near.", how: ["Lands on a foe up to four tiles off, and burns all round it."] },
      { name: "Last Ember", keys: [["I", 1]], beats: ["lastEmber"], about: "The whole ring, spent on one foe.", how: ["Needs a full spirit ring.", "Nothing can touch you until it lands."] },
    ],
  },
  {
    name: "Combos",
    combos: [
      { name: "Ember Finish", keys: [["K", 1], ["K", 1], ["K", 1], ["L", 1, true]], beats: ["cut", "rise", "finish", "quick"], about: "Learn this one first.", how: ["Press and hold L during the third cut. The charge after it fills faster than one from standing."] },
      { name: "Lunge and Finish", keys: [["K", 1], ["L", 1], ["K", 1]], beats: ["cut", "lunge", "finish"], about: "In from two tiles off, and quickly done.", how: ["The lunge counts as the second cut, so K after it is the third.", "Press the next key as each blow lands."] },
      { name: "Long Chain", keys: [["K", 1], ["L", 1], ["L", 1], ["L", 1, true]], beats: ["cut", "lunge", "whirl", "quick"], about: "Every blow of L in one string.", how: ["Tap L again as each skill lands, and hold the last one.", "It takes most of your stamina. What is left buys one dash."] },
      { name: "Lunge and Burn", keys: [["K", 1], ["L", 2, true]], beats: ["cut", "lunge", "quick"], about: "In from two tiles off, and stay in.", how: [HOLD] },
      { name: "Whirl and Burn", keys: [["K", 1], ["K", 1], ["L", 2, true]], beats: ["cut", "rise", "whirl", "quick"], about: "For a crowd, or a boss at rest.", how: [HOLD] },
      { name: "Wave and Lunge", keys: [["U", 1], ["L", 1], ["L", 1]], beats: ["emberwave", "lunge", "whirl"], about: "Burn from afar, then close in.", how: ["The wave counts as the first cut, so L after it is the lunge."] },
      { name: "Round the Back", keys: [["K", 1], ["J", 1], ["L", 1], ["L", 1]], beats: ["cut", "emberStep", "lunge", "whirl"], about: "Best on a foe with a shield up.", how: ["Press J as the first cut lands. The rest falls on its back."] },
      { name: "Star and Storm", keys: [["M", 1], ["P", 1], ["L", 2, true]], beats: ["fallingStar", "cinderStorm", "whirl", "quick"], about: "Most of the ring in one breath.", how: ["Press P as the star lands, then hold L. You whirl and charge with the fires still round you.", "Takes 90 spirit."] },
      { name: "Charge Loop", keys: [["L", 1, true], ["L", 1, true]], beats: ["charge", "quick"], about: "Every charge makes the next one faster.", how: ["Let go at the second flare, then hold L again at once.", "Only for a foe that cannot answer."] },
    ],
  },
  {
    name: "Against bosses",
    combos: [
      { name: "Evade and Break", keys: [["Space", 1], ["L", 2, true]], beats: ["evade", "skybreaker", "quick"], about: "Fills most bosses' gold bar in one go.", how: [EVADED, HOLD] },
      { name: "Parry and Break", keys: [["O", 1], ["L", 2, true]], beats: ["parry", "skybreaker", "quick"], about: "The most stagger there is, for the best timing.", how: ["Tap O as the blow lands. Mashing it only guards.", HOLD] },
      { name: "Fell the Giant", keys: [["L", 1], ["L", 1, true]], beats: ["crit", "quick"], about: "When the gold bar is full and the boss reels.", how: ["Tap the first L. The critical blow is as strong as it gets without a charge.", "Then hold L for the second."] },
    ],
  },
];
const LIST = GROUPS.flatMap((g) => g.combos);

/** Whether any of `beats` is a skill still to be learned from a boss. */
function unlearned(beats: Beat[]): boolean {
  let slain: string[] = [];
  try {
    slain = JSON.parse(journeyStorage().getItem("greyfall.slain") ?? "[]");
  } catch {}
  return beats.some((b) => b in SKILLS && !knows(b as Skill, new Set(slain)));
}

const FLARE = CHARGE.at[1];
const QUICK = FLARE / CHARGE.quick;

/** What each act deals in plain cuts, adds to a boss's stagger, spends and earns. */
const WORTH: Record<Beat, { blow: number; stagger: number; cost?: number; earns?: number }> = {
  cut: { blow: 1, stagger: 1, earns: SPIRIT.hit },
  rise: { blow: 1, stagger: 1, earns: SPIRIT.hit },
  finish: { blow: 1, stagger: 1, earns: SPIRIT.hit },
  strong: { blow: HEAVY.blow, stagger: HEAVY.stagger, earns: SPIRIT.hit },
  crit: { blow: HEAVY.blow * PARRY.riposte, stagger: 0, earns: SPIRIT.hit },
  charge: { blow: HEAVY.blow * CHARGE.blow[2], stagger: CHARGE.stagger[2], earns: SPIRIT.hit + CHARGE.spirit[2] },
  quick: { blow: HEAVY.blow * CHARGE.blow[2], stagger: CHARGE.stagger[2], earns: SPIRIT.hit + CHARGE.spirit[2] },
  parry: { blow: 0, stagger: PARRY.stagger, earns: SPIRIT.parry },
  evade: { blow: 0, stagger: 0, earns: SPIRIT.slip },
  lunge: { ...SKILLS.lunge, earns: SPIRIT.hit },
  whirl: { ...SKILLS.whirl, earns: 2 * SPIRIT.hit, blow: 2 * SKILLS.whirl.blow, stagger: 2 * SKILLS.whirl.stagger },
  skybreaker: { ...SKILLS.skybreaker, earns: SPIRIT.hit },
  emberwave: SKILLS.emberwave,
  emberStep: SKILLS.emberStep,
  cinderStorm: { ...SKILLS.cinderStorm, blow: SKILLS.cinderStorm.burns * SKILLS.cinderStorm.blow },
  fallingStar: SKILLS.fallingStar,
  lastEmber: SKILLS.lastEmber,
};

function worth(beats: Beat[]): { blow: number; stagger: number; cost: number; earns: number } {
  const sum = { blow: 0, stagger: 0, cost: 0, earns: 0 };
  beats.forEach((b, i) => {
    const w = WORTH[b];
    // The next blow after an evade lands harder.
    sum.blow += w.blow * (beats[i - 1] === "evade" ? SLIP.blow : 1);
    sum.stagger += w.stagger;
    sum.cost += w.cost ?? 0;
    sum.earns += w.earns ?? 0;
  });
  return sum;
}

type Sheet = Blade | "parry" | "run" | "idle";
interface Act {
  /** Seconds it holds the captain. */
  len: number;
  poses: [number, Sheet, number, boolean?][];
  /** Px travelled between two moments, and the leap's height between two. */
  move?: [from: number, to: number, px: number];
  leap?: [from: number, to: number, px: number];
  /** The blade alight, filling between two moments. */
  glow?: [number, number];
  /** When fires start to circle the captain; they burn on past the act. */
  storm?: number;
  fx?: { at: number; art: "fire" | "blast"; x: number }[];
}

const strike = (from: number): Act["poses"] => [[from, "attack", 1], [from + 0.12, "attack", 2], [from + 0.23, "attack", 3]];
const skill = (k: keyof typeof POSES, more: Partial<Act> = {}): Act => ({ len: SKILLS[k].hit + SKILLS[k].rest, poses: POSES[k], ...more });
const ring = (at: number, r: number): NonNullable<Act["fx"]> => [-1, -0.5, 0.5, 1].map((k) => ({ at, art: "fire" as const, x: k * r }));
const LEAP = 1.65;

const strong: Act = { len: 1.15, poses: [[0, "attack2", 0], [0.17, "attack2", 1], [0.34, "attack", 0], [0.51, "attack", 1], [0.68, "attack", 2], [0.85, "attack", 3]] };
const ACTS: Record<Beat, Act> = {
  cut: { len: 0.5, poses: [[0, "attack", 0], [0.1, "attack", 1], [0.2, "attack", 2], [0.3, "attack", 3]] },
  rise: { len: 0.5, poses: [[0, "attack2", 0], [0.1, "attack2", 1], [0.2, "attack2", 2], [0.3, "attack2", 3]] },
  finish: { len: 0.55, poses: [[0, "attack2", 2], [0.1, "attack2", 3], [0.2, "attack", 2], [0.32, "attack", 3]] },
  strong,
  crit: { ...strong, fx: [{ at: 0.68, art: "blast", x: 80 }] },
  charge: { len: 0.4 + FLARE + 0.55, poses: [[0, "attack2", 0], [0.13, "attack2", 1], [0.26, "attack", 0], ...strike(0.4 + FLARE)], glow: [0.4, 0.4 + FLARE], fx: [{ at: 0.52 + FLARE, art: "blast", x: 80 }] },
  quick: { len: QUICK + 0.55, poses: [...RAISE.map(([s, sheet, frame]): Act["poses"][number] => [s, sheet, frame]), ...strike(QUICK).slice(1)], glow: [RAISE.at(-1)![0], QUICK], fx: [{ at: QUICK + 0.12, art: "blast", x: 80 }] },
  parry: { len: 0.45, poses: [0, 1, 2, 3, 4].map((f) => [f * 0.08, "parry", f]) },
  evade: { len: 0.35, poses: [0, 1, 2, 3].map((f) => [f * 0.08, "run", f]), move: [0, 0.3, 90] },
  lunge: skill("lunge", { move: [0.12, SKILLS.lunge.hit, 110] }),
  whirl: skill("whirl", { fx: ring(SKILLS.whirl.hit + 0.12, 90) }),
  skybreaker: skill("skybreaker", { move: [0.12, SKILLS.skybreaker.hit, 50], leap: [0.12, SKILLS.skybreaker.hit, 90], fx: [{ at: SKILLS.skybreaker.hit, art: "blast", x: 70 }] }),
  emberwave: skill("emberwave", { fx: [1, 2, 3, 4].map((k) => ({ at: SKILLS.emberwave.hit + k * 0.055, art: "fire" as const, x: 20 + k * 46 })) }),
  emberStep: { len: SKILLS.emberStep.hit + SKILLS.emberStep.rest, poses: [[0, "attack2", 0], [0.1, "attack2", 1, true], [SKILLS.emberStep.hit, "attack2", 2, true], [SKILLS.emberStep.hit + 0.1, "attack2", 3, true]], move: [0.08, 0.14, 150] },
  cinderStorm: {
    len: SKILLS.cinderStorm.hit + SKILLS.cinderStorm.rest,
    poses: [[0, "attack2", 1], [0.12, "attack", 1], [SKILLS.cinderStorm.hit, "attack", 2], [SKILLS.cinderStorm.hit + 0.1, "attack", 3]],
    storm: SKILLS.cinderStorm.hit,
  },
  fallingStar: { len: SKILLS.fallingStar.hit + SKILLS.fallingStar.rest, poses: [[0, "attack2", 1], [0.12, "attack", 0], [0.3, "attack", 1], [SKILLS.fallingStar.hit, "attack", 2], [SKILLS.fallingStar.hit + 0.12, "attack", 3]], leap: [0.12, SKILLS.fallingStar.hit, 150], fx: [{ at: SKILLS.fallingStar.hit, art: "blast", x: 40 }, ...ring(SKILLS.fallingStar.hit, 150)] },
  lastEmber: {
    len: SKILLS.lastEmber.hit + SKILLS.lastEmber.rest,
    poses: [[0, "attack", 1], ...Array.from({ length: 8 }, (_, i): Act["poses"][number] => [0.75 + i * 0.105, i % 2 ? "attack2" : "attack", 2, i % 2 === 1]), [LEAP, "attack", 1], [SKILLS.lastEmber.hit, "attack", 2], [SKILLS.lastEmber.hit + 0.14, "attack", 3]],
    leap: [LEAP, SKILLS.lastEmber.hit, 100],
    glow: [0, 0.75],
    fx: [{ at: SKILLS.lastEmber.hit, art: "blast", x: 60 }, ...ring(SKILLS.lastEmber.hit, 130)],
  },
};

/** The acts end to end, with when each begins: a cut gives way to a skill as it lands, a skill to what follows it, and any
 *  act to a held charge, as in the field. */
function script(beats: Beat[]): { at: number; act: Act }[] {
  let at = 0;
  return beats.map((b, i) => {
    const act = ACTS[b];
    const next = beats[i + 1];
    const from = at;
    at += (b === "cut" || b === "rise") && (next === "lunge" || next === "whirl") ? 0.22 : next === "quick" ? (b === "finish" ? 0.33 : act.len - RUN_ON) : next && b in SKILLS && b !== "lastEmber" ? spent(b as Exclude<Skill, "lastEmber">) : act.len;
    return { at: from, act };
  });
}

const share = (t: number, [a, b]: readonly [number, number, number?]): number => Math.max(0, Math.min(1, (t - a) / (b - a)));

const WARRIOR = "Units/Blue Units/Warrior/Warrior_";
const ART = {
  attack: [`${WARRIOR}Attack1.png`, 192],
  attack2: [`${WARRIOR}Attack2.png`, 192],
  parry: [`${WARRIOR}Parry.png`, 192],
  run: [`${WARRIOR}Run.png`, 192],
  idle: [`${WARRIOR}Idle.png`, 192],
  fire: ["Particle FX/Fire_03.png", 64],
  blast: ["Particle FX/Explosion_01.png", 192],
  flame: ["Effects/Fire/Fire.png", 128],
} as const;
const [W, H, FEET, K] = [560, 320, 278, 1.6];
/** The captain's feet in its 192 px frame. */
const SOLE = 137;

/** The captain at the picked combo, over and over, telling which act it is on; one pose held under reduced motion. */
function Stage({ beats, onBeat }: { beats: Beat[]; onBeat: (i: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tell = useRef(onBeat);
  tell.current = onBeat;
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    const art = Object.fromEntries(Object.entries(ART).map(([k, [file]]) => [k, Object.assign(new Image(), { src: packUrl(file) })])) as Record<keyof typeof ART, HTMLImageElement>;
    const acts = script(beats);
    const last = acts.at(-1)!;
    const end = last.at + last.act.len;
    const far = acts.reduce((n, { act }) => n + (act.move?.[2] ?? 0), 0);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cell = (k: keyof typeof ART, n: number, x: number, y: number, size: number, flip = false): void => {
      const f = ART[k][1];
      c.save();
      c.translate(Math.round(x), Math.round(y));
      if (flip) c.scale(-1, 1);
      c.drawImage(art[k], n * f, 0, f, f, -size / 2, 0, size, size);
      c.restore();
    };
    let raf = 0;
    let start = 0;
    let told = -2;
    const draw = (now: number): void => {
      start ||= now;
      // A breath before it, and another after.
      const t = still ? last.at + last.act.poses.at(-2)![0] : (((now - start) / 1000) % (end + 1.3)) - 0.4;
      const on = t < 0 || t >= end ? -1 : acts.filter((a) => t >= a.at).length - 1;
      if (on !== told) tell.current((told = still ? -1 : on));
      c.clearRect(0, 0, W, H);
      c.imageSmoothingEnabled = false;
      let x = W / 2 - far / 2;
      let lift = 0;
      for (const { at, act } of acts) {
        if (act.move) x += act.move[2] * share(t - at, act.move);
        if (act.leap && t - at < act.leap[1]) lift = act.leap[2] * Math.sin(Math.PI * Math.sqrt(share(t - at, act.leap)));
      }
      const pose = on >= 0 ? acts[on]!.act.poses.filter((p) => t - acts[on]!.at >= p[0]).at(-1)! : ([0, "idle", Math.floor(now / 110) % 8] as const);
      if (lift > 2) {
        c.fillStyle = "rgb(46 26 14 / 0.25)";
        c.beginPath();
        c.ellipse(x, FEET, 34, 8, 0, 0, Math.PI * 2);
        c.fill();
      }
      const lit = acts.find(({ at, act }) => act.storm !== undefined && t >= at + act.storm);
      const flames = lit ? [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2 + t / 0.26) : [];
      const circle = (front: boolean): void => {
        for (const [i, a] of flames.entries())
          if (Math.sin(a) > 0 === front) cell("flame", (Math.floor(now / 100) + i) % (art.flame.naturalWidth / ART.flame[1] || 1), x + Math.cos(a) * 110, FEET + Math.sin(a) * 26 - 0.8 * 90, 90);
      };
      circle(false);
      cell(pose[1], pose[2], x, FEET - SOLE * K - lift, 192 * K, pose[3]);
      circle(true);
      const glow = on >= 0 ? acts[on]!.act.glow : undefined;
      if (glow && t - acts[on]!.at < glow[1] + 0.12) {
        const r = 14 + 40 * share(t - acts[on]!.at, glow) + 3 * Math.sin(now / 45);
        const [gx, gy] = [x + 22, FEET - 128];
        const g = c.createRadialGradient(gx, gy, 0, gx, gy, r);
        g.addColorStop(0, "rgb(255 236 170 / 0.95)");
        g.addColorStop(0.4, "rgb(255 154 76 / 0.7)");
        g.addColorStop(1, "rgb(255 154 76 / 0)");
        c.fillStyle = g;
        c.fillRect(gx - r, gy - r, 2 * r, 2 * r);
      }
      for (const { at, act } of acts)
        for (const f of act.fx ?? []) {
          const n = Math.floor((t - at - f.at) * 18);
          if (f.art === "fire" && n >= 0 && n < 12) cell("fire", n, x + f.x, FEET - 88, 96);
          if (f.art === "blast" && n >= 0 && n < 8) cell("blast", n, x + f.x, FEET - 130, 200);
        }
      if (!still || !Object.values(art).every((i) => i.complete)) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [beats]);
  return <canvas ref={ref} width={W} height={H} className="comboStage" aria-hidden />;
}

/** The combo's keys in order; `on` lights the one its act is on. */
function Keys({ keys, on }: { keys: Key[]; on?: number }) {
  let from = 0;
  return (
    <span className="comboKeys">
      {keys.map(([cap, n, held], i) => {
        const lit = on !== undefined && on >= from && on < from + n;
        from += n;
        return (
          <span key={i} className={lit ? "lit" : undefined}>
            {held && <small>hold</small>}
            <kbd className={cap.length > 1 ? "keyCap wide" : "keyCap"}>{cap}</kbd>
          </span>
        );
      })}
    </span>
  );
}

const STEP: Record<string, number> = { w: -1, arrowup: -1, s: 1, arrowdown: 1 };

/**
 * The combos' page of the field menu: the moves and what they link into down the left with their
 * keys, as a fighting game lists its own, only the picked one's group open; the picked one performed in the middle, each key lit as it is pressed, over
 * what it is worth; how to do it on the right. One that needs a skill still to be learned is marked so, but in `practice`.
 */
export function CombosPage({ practice }: { practice: boolean }) {
  const [pick, setPick] = useState(0);
  const [on, setOn] = useState(-1);
  useTick(pick);
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      const d = STEP[e.key.toLowerCase()];
      if (d === undefined || typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      setPick((i) => (i + d + LIST.length) % LIST.length);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const p = LIST[pick]!;
  const w = worth(p.beats);
  const locked = (m: Combo): boolean => !practice && unlearned(m.beats);
  const numbers: [Stat, string, string | number][] = [
    ["attack", "Damage", `${+w.blow.toFixed(2)}x`],
    ["flasks", "Spirit spent", w.cost],
    ["agility", "Stagger", w.stagger],
    ["luck", "Spirit earned", w.earns],
  ];
  return (
    <div className="packBody bestiary combos">
      <nav className="beastList" aria-label="Combos">
        {GROUPS.map((g) => (
          <section key={g.name}>
            <h3>
              <button type="button" aria-expanded={g.combos.includes(p)} onMouseDown={(e) => e.preventDefault()} onClick={() => g.combos.includes(p) || setPick(LIST.indexOf(g.combos[0]!))}>
                {g.name}
                <small>{g.combos.length}</small>
              </button>
            </h3>
            {g.combos.includes(p) && g.combos.map((m) => {
              const i = LIST.indexOf(m);
              return (
                <button
                  key={m.name}
                  type="button"
                  ref={i === pick ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                  className="beastRow"
                  aria-pressed={i === pick}
                  // Not on enter: a group folding under a still mouse would take the pick from the keys.
                  onMouseMove={(e) => (e.movementX || e.movementY) && setPick(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setPick(i)}
                >
                  <b>{m.name}</b>
                  {locked(m) ? <span>Not learned</span> : <Keys keys={m.keys} />}
                </button>
              );
            })}
          </section>
        ))}
      </nav>
      <section className="sackSheet sackCaptain beastMiddle" aria-label={p.name}>
        <header className="sackWho">
          <span className="sackName">{p.name}</span>
        </header>
        <div className="beastScene">
          <Stage beats={p.beats} onBeat={setOn} />
        </div>
        <Keys keys={p.keys} on={on} />
        <div className="sackAttrs">
          <h3>What it is worth</h3>
          <dl className="sackStats">
            {numbers.map(([icon, k, v]) => (
              <div key={k}>
                <dt>
                  <StatIcon stat={icon} size={20} mono />
                  {k}
                </dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <article className="beastPage" key={p.name} aria-live="polite">
        <h3>How to do it</h3>
        <p className="beastAbout">{p.about}</p>
        {locked(p) && <p>{p.beats.length > 1 ? "It needs a skill you have not learned yet." : "You have not learned this yet."} Some bosses teach a skill when they fall.</p>}
        {p.how.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <p className="comboNote">Damage counts in plain cuts: 2x is two taps of K. Stagger fills the gold bar under a boss's health.</p>
      </article>
    </div>
  );
}
