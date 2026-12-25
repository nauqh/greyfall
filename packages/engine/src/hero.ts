// The hero and the monsters it fights on an area map: their numbers (`ATLAS.md`'s starting values) and the rules a
// fight runs on. The scene moves the sprites; what a monster does next and what a blow takes off come from here.

import { canStep, cellKey, stepsFrom, tileDistance, type Cell } from "./island.ts";
import { beasts } from "./bosses/beasts.ts";
import { predators } from "./bosses/predators.ts";
import { ancients } from "./bosses/ancients.ts";
import { champions } from "./bosses/champions.ts";
import type { AreaId } from "./atlas.ts";
import type { WorldFlag } from "./npcs.ts";

/** The player: a Warrior in blue, nameless here. */
/** A walk, not a sprint: 2.8 tiles a second (4 read as running everywhere). */
/** Swings: the first two of a combo `chain` seconds apart, the finisher's recovery `every`; a swing within `combo` seconds of
 *  being ready again chains. A raised shield lets a fifth of a blow from the front through. A blow that lands whole
 *  holds it `flinch` seconds and undoes a swing not yet landed; for `mercy` seconds no other blow lands, after Hollow
 *  Knight, so two foes or a boss's string cannot chain it. Burns still do. An ember's health lands `mend` seconds after
 *  it is burned, and a blow taken whole before then loses it. */
export const HERO = { hp: 100, attack: 12, chain: 0.65, every: 1.1, hit: 0.2, speed: 2.8, sprint: 1.6, guard: 0.2, combo: 1.4, flasks: 3, flask: 40, mend: 0.4, flinch: 0.3, mercy: 0.7 } as const;

/** The attributes levelled at a bonfire, after the Souls games and Kingdom Come. */
export const ATTRIBUTES = ["vigour", "endurance", "strength", "agility", "warmth", "luck"] as const;
export type Attribute = (typeof ATTRIBUTES)[number];

/** Levels in each attribute. */
export type Levels = Record<Attribute, number>;

/** The captain's attributes at a new game. */
export const START: Levels = { vigour: 5, endurance: 4, strength: 2, agility: 2, warmth: 3, luck: 3 };

/**
 * The pace of a fight, after Dark Souls: a monster stands this long after striking, open to a punish, and no more
 * than `engage` close in on one mark at a time; the rest hold back and wait their turn. A wind-up broken by a hit tries
 * again `retry` seconds on, so a steady swing cannot hold a monster off for good. Past `commit` of its wind-up the blow
 * is coming: a plain hit no longer breaks it, only a strong one, so mashing K trades blows instead of stunlocking.
 */
export const PACE = { recover: 0.45, engage: 2, retry: 0.8, commit: 0.5 } as const;

/** Whether a hit `elapsed` seconds into a `windup`-second wind-up breaks it: early, any hit; committed, only a strong one. */
export function breaksWindup(elapsed: number, windup: number, heavy = false): boolean {
  return heavy || elapsed < windup * PACE.commit;
}

export interface FoeStats {
  hp: number;
  attack: number;
  /** Seconds between blows. */
  every: number;
  /** Seconds it winds up before a blow lands: the moment to roll or raise a shield. */
  windup: number;
  /** Seconds before its blow lands that a parry catches it, read off its sheet: the last frames before contact. 0: it
   *  cannot be parried, as a frill's burst or a breath of fire is no blade. */
  parry?: number;
  /** Unflinching: a hit does not break its wind-up. */
  poise?: boolean;
  /** A hide a plain swing barely bites: the share of it that lands. A strong attack lands whole. */
  hide?: number;
  /** Tiles within which it notices the hero. */
  aggro: number;
  /** Tiles from its post past which it gives up and walks back. */
  leash: number;
  /** Tiles a second. */
  speed: number;
  /** The gold it drops where it falls. */
  gold: number;
  /** Tiles it strikes from, throwing or shooting; beside it (1) when unset. */
  range?: number;
  /** On the wing: a blade cannot reach it, only a bow. */
  flies?: boolean;
  /** Not taken, only frightened: struck once, it runs off and is gone. */
  flees?: boolean;
}

/** A common foe's other blow, `blow` times its plain one after a wind-up of its own. */
export interface SecondBlow {
  windup: number;
  blow: number;
  /** Tiles off it springs from, landing beside its mark: used only from there, never beside it. */
  lunge?: number;
  /** No shield holds it: a parry, a dash or a step back does. */
  breaks?: boolean;
  /** Seconds after the first that it throws once more. */
  again?: number;
}
export const SECOND: Partial<Record<string, SecondBlow>> = {
  // Held back past the beat its plain swing teaches.
  torch: { windup: 1.1, blow: 1.4 },
  spear: { windup: 0.9, blow: 1.25, lunge: 3 },
  skull: { windup: 0.95, blow: 1.2, breaks: true },
  gnoll: { windup: 0.8, blow: 1, again: 0.55 },
};

/** Whether `kind`'s next blow, after a plain one, is its other: half the time, so never first nor twice running. The
 *  Landing teaches the plain ones, so there it never is. */
export function secondNext(kind: string, area: AreaId, rnd: () => number = Math.random): boolean {
  return !!SECOND[kind] && area !== "landing" && rnd() < 0.5;
}

/** What a gold stone on the map is worth, picked up once. */
export const GOLD_STONE = 25;

/** No rest with a live foe this many tiles (Chebyshev) from the fire. */
export const REST_CLEAR = 8;

/** The monsters that fight, by dweller kind; everything else on a map is scenery or a bystander. Most are a little
 *  slower than the hero, so it can walk away from a fight; spiders and thieves are quicker. */
export const FOES: Partial<Record<string, FoeStats>> = {
  torch: { hp: 45, attack: 6, every: 2.4, windup: 0.6, parry: 0.22, aggro: 6, leash: 10, speed: 2.2, gold: 6 },
  spear: { hp: 60, attack: 8, every: 2.8, windup: 0.75, parry: 0.15, aggro: 6, leash: 10, speed: 2.2, gold: 9 },
  skull: { hp: 38, attack: 5, every: 2.2, windup: 0.55, parry: 0.18, aggro: 5, leash: 9, speed: 1.9, gold: 7 },
  // The dead who kept their posts, crouched behind a shield: they wake only close, and never leave the spot they hold.
  skullGuard: { hp: 68, attack: 7, every: 2.6, windup: 0.7, parry: 0.24, poise: true, aggro: 3, leash: 4, speed: 1.7, gold: 10 },
  // The horned taken at their posts in the Citadel, keeping the oath: slow, and every blow a heavy one.
  minotaurGuard: { hp: 165, attack: 16, every: 2.8, windup: 0.9, parry: 0.1, poise: true, aggro: 6, leash: 10, speed: 1.8, gold: 35 },
  // The bamboo-folk in their groves: let alone until someone comes in among the bamboo.
  panda: { hp: 90, attack: 9, every: 2.4, windup: 0.7, parry: 0.16, poise: true, aggro: 4, leash: 7, speed: 2.2, gold: 10 },
  // The Citadel's garrison, taken by the Grey at their posts and drawn to the Warlord's warmth.
  taken: { hp: 60, attack: 8, every: 2.4, windup: 0.65, parry: 0.2, poise: true, aggro: 6, leash: 10, speed: 1.8, gold: 6 },
  spider: { hp: 33, attack: 5, every: 2.0, windup: 0.5, parry: 0.14, aggro: 5, leash: 8, speed: 3, gold: 5 },
  thief: { hp: 42, attack: 7, every: 2.0, windup: 0.45, parry: 0.15, aggro: 5, leash: 8, speed: 3, gold: 15 },
  lizard: { hp: 52, attack: 7, every: 2.6, windup: 0.7, parry: 0, poise: true, aggro: 5, leash: 9, speed: 2.2, gold: 8 },
  snake: { hp: 27, attack: 4, every: 2.2, windup: 0.5, parry: 0.16, aggro: 4, leash: 7, speed: 2.2, gold: 4 },
  // Throwers and shooters: they stop at range and let fly.
  gnoll: { hp: 68, attack: 9, every: 3.0, windup: 0.8, poise: true, aggro: 7, leash: 10, speed: 2.2, gold: 12, range: 4 },
  // A grave totem in the King's Barrow: it never moves or strikes, only stands, and while one does the king is warded.
  graveTotem: { hp: 60, attack: 2, every: 99, windup: 1, poise: true, aggro: 0, leash: 0, speed: 0, gold: 0 },
  shaman: { hp: 52, attack: 9, every: 3.2, windup: 0.9, poise: true, aggro: 7, leash: 10, speed: 1.9, gold: 14, range: 5 },
  // On the wing, over anything, quick: only an archer brings them down.
  bat: { hp: 24, attack: 4, every: 2.2, windup: 0.5, parry: 0.14, aggro: 6, leash: 9, speed: 3, gold: 5, flies: true },
  imp: { hp: 33, attack: 6, every: 2.4, windup: 0.6, parry: 0, aggro: 6, leash: 9, speed: 3, gold: 9, flies: true },
  bee: { hp: 12, attack: 3, every: 2.0, windup: 0.45, parry: 0.12, aggro: 4, leash: 6, speed: 3.2, gold: 2, flies: true },
  // Bosses: never back once slain.
  // The Ember Hollow's boss, the Ember Bull: its moves are BOSS_KITS'. The Ember Key.
  minotaur: { hp: 680, attack: 30, every: 2.4, windup: 0.9, poise: true, aggro: 9, leash: 14, speed: 2.0, gold: 150 },
  // The Bull's Wall's boss, after the Taurus Demon: a goblin chief on a war boar, on a wall too narrow to circle. Its
  // moves are BOSS_KITS'; it sees the length of its wall.
  rampartBull: { hp: 380, attack: 24, every: 2.4, windup: 0.85, poise: true, aggro: 10, leash: 40, speed: 2.4, gold: 120 },
  // The Belfry's boss, after the Bell Gargoyles: a stone gargoyle on the bell loft.
  stoneWarden: { hp: 640, attack: 26, every: 2.6, windup: 1.0, poise: true, aggro: 9, leash: 14, speed: 2.0, gold: 160 },
  // The Landing's end, the Cinder Troll in the Bull's Ring: its moves are BOSS_KITS', warned long, to teach the roll.
  troll: { hp: 560, attack: 18, every: 2.0, windup: 0.8, poise: true, aggro: 7, leash: 9, speed: 1.5, gold: 80 },
  // The King's Barrow's hex-priest king, after Gaping Dragon's slowness: the Horned Key.
  barrowKing: { hp: 1700, attack: 36, every: 2.6, windup: 1.0, poise: true, aggro: 9, leash: 14, speed: 1.6, gold: 220 },
  // The bosses past the Ember Key, each in an arena of its own; their moves are BOSS_KITS'. The Weaver: the Silk Key.
  weaver: { hp: 1350, attack: 23, every: 1.8, windup: 0.6, poise: true, aggro: 9, leash: 16, speed: 2.6, gold: 200 },
  // Optional, asleep on its isle: a beast grown vast on the Hearth's warmth.
  shellBelow: { hp: 1500, attack: 42, every: 2.6, windup: 1.3, poise: true, aggro: 9, leash: 16, speed: 1.4, gold: 260 },
  // The last: the Citadel's lord, kept warm by his crown, quick for his weight.
  warlord: { hp: 1500, attack: 48, every: 2.0, windup: 0.75, poise: true, aggro: 10, leash: 18, speed: 2.2, gold: 400 },
  oldBamboo: { hp: 950, attack: 32, every: 2.4, windup: 0.9, poise: true, aggro: 9, leash: 16, speed: 2.0, gold: 220 },
  golem: { hp: 135, attack: 16, every: 2.8, windup: 0.9, parry: 0, poise: true, aggro: 4, leash: 7, speed: 1.6, gold: 25 },
  // The Belfry's other gargoyle, woken off the far turret when the Warden is half broken.
  gargoyle: { hp: 120, attack: 14, every: 2.2, windup: 0.7, parry: 0.18, poise: true, aggro: 12, leash: 16, speed: 2.4, gold: 30 },
  // The Rampart Boar's rider, thrown off it at half: a goblin chief afoot.
  boarChief: { hp: 90, attack: 12, every: 2.0, windup: 0.6, parry: 0.14, poise: true, aggro: 12, leash: 40, speed: 2.4, gold: 40 },
  sunSentinel: { hp: 1900, attack: 38, every: 2.4, windup: 0.9, poise: true, aggro: 9, leash: 16, speed: 2.0, gold: 280 },
  // Old Bamboo's cubs, called down to fight beside him: not taken, they run at the first blow.
  pandaCub: { flees: true, hp: 30, attack: 6, every: 2.2, windup: 0.6, parry: 0.16, aggro: 7, leash: 14, speed: 2.4, gold: 4 },
};

/** How much harder the rank and file stand the further the land lies from the shore, so they keep pace with the levels
 *  bought on the way. A boss's arena is not listed: bosses climb on their own numbers. */
export const AREA_WEIGHT: Partial<Record<AreaId, number>> = {
  landing: 1,
  harbour: 1,
  burg: 1.1,
  emberwood: 1.4,
  saltreach: 1.5,
  crags: 1.6,
  barrowmoor: 1.75,
  undercroft: 1.85,
  deeps: 1.95,
  fen: 2,
  steps: 2.1,
  hollow: 2.2,
  gilded: 2.25,
  greyfall: 2.4,
};

/** A monster's numbers where it stands: health, blow and gold weighed by its land; a boss's kind never. */
export function weighed(kind: string, stats: FoeStats, area: AreaId, weight = AREA_WEIGHT[area] ?? 1): FoeStats {
  const w = BOSS_KITS[kind] ? 1 : weight;
  return w === 1 ? stats : { ...stats, hp: Math.round(stats.hp * w), attack: Math.round(stats.attack * w), gold: Math.round(stats.gold * w) };
}

/**
 * A boss's blow, warned on the ground for `windup` seconds before it lands, where `shape` says:
 * - mark: a circle `radius` round the mark;
 * - self: a circle `radius` round the boss;
 * - ring: round the boss from `inner` out to `radius`, safe up close and far off;
 * - front: within `radius` of the boss, on the mark's side;
 * - line: a charge `tiles` long and `width` wide at the mark, the boss carried down it at `speed`; stopped by a wall
 *   unless it `flies`;
 * - scatter: `patches` cells within `radius` of the mark, the mark's own first;
 * - trail: the cells from the boss to the mark;
 * - summon: `n` of `kind` raised beside the boss, while fewer than `cap` it raised still stand;
 * - wave: a shockwave rolling out from the boss to `radius` at `speed` tiles a second, hurting only at its front: roll
 *   through it as it passes, or stand behind whatever stops it.
 * With `burn`, the cells stay alight that many seconds, hurting `damage` every `tick`, guard or no.
 */
export interface BossMove {
  shape: "mark" | "self" | "ring" | "front" | "line" | "scatter" | "trail" | "summon" | "wave";
  windup: number;
  damage: number;
  radius?: number;
  inner?: number;
  tiles?: number;
  width?: number;
  speed?: number;
  flies?: boolean;
  patches?: number;
  burn?: number;
  tick?: number;
  summon?: { kind: string; n: number; cap: number };
  /** Burning ground that also holds: whoever stands in it walks at this share of their pace. */
  snare?: number;
  /** The colour its blasts and burning ground take, where not the fire's own. */
  colour?: number;
  /** A charge cut short by a wall leaves the boss dazed: this many seconds more standing open. */
  stun?: number;
  /** A charge runs only this many tiles past the mark, so it ends near enough to punish. */
  past?: number;
  /** Seconds it stands open after this move, in place of its kit's. */
  recover?: number;
  /** A charge that leaves its line burning behind it, this many seconds, hurting `damage` a tick. */
  wake?: { burn: number; damage: number };
  /** It sits through its recover regaining this much health a second, until struck out of it. */
  feeds?: number;
  erupts?: boolean;
  /** It leaps onto its mark, from up to `BLOW.leap` tiles off. */
  leap?: boolean;
  relief?: number;
  /** One of its raised dead stands a fallen one of this kind back up where it stood; if none is left, nothing. */
  revive?: string;
  /** Wound up the moment this move lands, with no recover and no wait between: the next blow of a string. */
  then?: string;
}

/** What a boss sees of the fight when it picks: its mark held in a web, how many it raised still stand, how many of
 *  its wards lie broken. */
export interface BossSight {
  snared: boolean;
  adds: number;
  fallen: number;
  hp?: number;
  behind?: boolean;
  burning?: boolean;
  food?: number;
  recent?: readonly string[];
}

/** A boss's moves, the seconds it stands open after each, and how it picks the next: by how far off its mark is, what
 *  it did last, whether it rages and what it sees. Below `rage.at` of its health it turns: it stops, roars, takes no
 *  harm for a moment, then opens its second phase with `rage.opener`, winding up in `rage.haste` of the time after;
 *  `rage.look` is the dweller kind it is drawn as from then; `rage.bare`, its shield cast aside.
 *  `stone`: the share of a blow it takes except while it stands open after a move. `wards`: a dweller kind that keeps
 *  it from all harm while any of them stands in its arena. `shield`: resolves a direct hit while the boss still carries its shield. */
export interface BossKit {
  moves: Record<string, BossMove>;
  recover: number;
  rage?: { at: number; haste: number; opener?: string; look?: string; bare?: boolean };
  stone?: number;
  wards?: string;
  shield?(attack: number, front: boolean, recovering: boolean, heavy: boolean): { damage: number; guarded: boolean; pressure: number };
  /** Its stone skin opens only when a charge leaves it dazed, not after every move. */
  dazedOnly?: boolean;
  /** Asleep at its post until struck: the first blow lands whole and wakes it. */
  sleeps?: boolean;
  /** It comes down from above onto the hero once they near its post, a blow this hard on whoever is still under it. */
  drops?: number;
  /** Stamina drawn a second from a hero within `radius` tiles, and none of it coming back there. */
  drains?: { radius: number; rate: number; raging?: number };
  /** Struck this many times, as in Hollow Knight, it reels: its blow undone, open and hurt in full a moment, the
   *  captain's first blow on it a riposte. */
  stagger?: number;
  /** The move it breaks out with when struck `FLURRY.pressed` times running in its opening. */
  answer: string;
  /** The string of blows its second phase adds, up close. */
  flurry: string;
  final?: { at: number; opener: string };
  pick(distance: number, last: string | null, raging: boolean, sees: BossSight): string | null;
}

/** When a boss breaks into its string or its answer: `pressed` blows taken on its feet, none `lull` s after the last, are answered `wait` s on, cutting its
 *  opening short, so a combo is a turn taken and not a lock; past its rage line, or `at` for one with none, its flurry
 *  comes by itself within `near` tiles. */
export const FLURRY = { pressed: 5, lull: 1.5, wait: 0.15, near: 2, at: 0.5 } as const;

/** Seconds until a boss at `hp` of its health, left alone for `POISE.rest` s, shakes off one blow toward its stagger, after
 *  Sekiro: slower the more it is hurt, and never once down to `POISE.spent`. */
export const POISE = { rest: 3, each: 0.6, spent: 0.5 } as const;
export function poiseBack(hp: number): number {
  return hp <= POISE.spent ? Infinity : (POISE.each * (1 - POISE.spent)) / (hp - POISE.spent);
}

/** The blow a boss breaks into rather than pick, if any: its flurry once turned, never again while still among its `recent`
 *  moves unless `pressed`; before that only its answer, when `pressed`. */
export function flurryFor(kit: BossKit, distance: number, late: boolean, recent: readonly string[], pressed: boolean): string | undefined {
  if (distance > FLURRY.near) return undefined;
  if (late && !recent.includes(kit.flurry)) return kit.flurry;
  return pressed ? kit.answer : undefined;
}

export { vary } from "./bosses/tactics.ts";

export const BOSS_KITS: Partial<Record<string, BossKit>> = {
  ...beasts,
  ...predators,
  ...ancients,
  ...champions,
};

/**
 * The cells a boss's blow falls on, from where the boss stands at the mark: `open` says where a body could stand, and
 * `rnd` (0 to 1) scatters. A charge's cells run in order, so the last is where the boss ends up.
 */
export function bossAim(move: BossMove, self: Cell, mark: Cell, open: (c: Cell) => boolean, rnd: () => number = Math.random): Cell[] {
  const round = (at: Cell, r: number, keep: (dc: number, dr: number) => boolean = () => true): Cell[] => {
    const out: Cell[] = [];
    for (let dr = -r; dr <= r; dr++) for (let dc = -r; dc <= r; dc++) if (keep(dc, dr) && open({ col: at.col + dc, row: at.row + dr })) out.push({ col: at.col + dc, row: at.row + dr });
    return out;
  };
  const [dc, dr] = [mark.col - self.col, mark.row - self.row];
  const n = Math.max(Math.abs(dc), Math.abs(dr));
  switch (move.shape) {
    case "mark":
      return round(mark, move.radius ?? 1);
    case "self":
      return round(self, move.radius ?? 1);
    case "wave":
      return round(self, move.radius ?? 5, (x, y) => (x !== 0 || y !== 0) && clearShot(self, { col: self.col + x, row: self.row + y }, (c) => !open(c)));
    case "ring":
      return round(self, move.radius ?? 3, (x, y) => Math.max(Math.abs(x), Math.abs(y)) >= (move.inner ?? 2));
    case "front":
      return round(self, move.radius ?? 1, (x, y) => (x !== 0 || y !== 0) && x * dc + y * dr >= 0);
    case "scatter": {
      const near = round(mark, move.radius ?? 2, (x, y) => x !== 0 || y !== 0);
      const picked = open(mark) ? [mark] : [];
      while (picked.length < (move.patches ?? 3) && near.length) picked.push(near.splice(Math.floor(rnd() * near.length), 1)[0]!);
      return picked;
    }
    case "trail": {
      const out: Cell[] = [];
      for (let i = 1; i <= n; i++) {
        const c = { col: self.col + Math.round((dc * i) / n), row: self.row + Math.round((dr * i) / n) };
        if (open(c)) out.push(c);
      }
      return out;
    }
    case "summon": {
      const ring = round(self, 2, (x, y) => Math.max(Math.abs(x), Math.abs(y)) === 2);
      const picked: Cell[] = [];
      while (picked.length < (move.summon?.n ?? 1) && ring.length) picked.push(ring.splice(Math.floor(rnd() * ring.length), 1)[0]!);
      return picked;
    }
    case "line": {
      // Each step of the charge: its centre cell, and the cells abreast of it across its way.
      const out: Cell[] = [];
      const half = Math.floor((move.width ?? 1) / 2);
      const across = Math.abs(dc) >= Math.abs(dr) ? [0, 1] : [1, 0];
      let prev = self;
      for (let i = 1; n > 0 && i <= Math.min(move.tiles ?? 6, n + (move.past ?? Infinity)); i++) {
        const c = { col: self.col + Math.round((dc * i) / n), row: self.row + Math.round((dr * i) / n) };
        if (move.flies ? !open(c) : !canStep(prev, c)) break;
        for (let k = -half; k <= half; k++) {
          const side = { col: c.col + across[0]! * k, row: c.row + across[1]! * k };
          if (k !== 0 && open(side)) out.push(side);
        }
        out.push((prev = c));
      }
      return out;
    }
  }
}

/** Whether a missile flies clear from `a` to `b`: no tile it crosses, the two ends aside, is cover (a wall, a wood). */
export function clearShot(a: Cell, b: Cell, cover: (c: Cell) => boolean): boolean {
  const n = Math.max(Math.abs(b.col - a.col), Math.abs(b.row - a.row)) * 2;
  for (let i = 1; i < n; i++) {
    const c = { col: Math.round(a.col + ((b.col - a.col) * i) / n), row: Math.round(a.row + ((b.row - a.row) * i) / n) };
    if (!(c.col === a.col && c.row === a.row) && !(c.col === b.col && c.row === b.row) && cover(c)) return false;
  }
  return true;
}

/** Whether a monster may start a blow at its mark: only while fewer than `PACE.engage` others are already at it. */
export function mayEngage(engaged: number): boolean {
  return engaged < PACE.engage;
}

/** Whether a striker reaching `range` tiles can hit a monster: one on the wing only from afar, with a bow. */
export function canReach(range: number, foe: FoeStats): boolean {
  return !foe.flies || range > 1;
}

export type Intent = "attack" | "chase" | "return" | "idle";

/**
 * What a monster does now. It strikes a hero within its reach (beside it, or as far as it throws), chases one it has
 * noticed while within its leash, and otherwise walks back to its post. A dead hero, or none, is ignored.
 */
export function foeIntent(foe: Cell, home: Cell, hero: Cell | null, stats: FoeStats): Intent {
  const leashed = tileDistance(foe, home) <= stats.leash;
  if (hero && leashed && tileDistance(foe, hero) <= (stats.range ?? 1)) return "attack";
  if (hero && leashed && tileDistance(foe, hero) <= stats.aggro && tileDistance(hero, home) <= stats.leash) return "chase";
  return foe.col === home.col && foe.row === home.row ? "idle" : "return";
}

/** Which swing of the three-swing combo comes next, 1 to 3, given how long the hero has been ready: the third knocks
 *  back, and a pause starts over. */
export function comboStep(last: number, secondsReady: number): number {
  return last >= 3 || secondsReady > HERO.combo ? 1 : last + 1;
}

/** Seconds until the hero can swing again after swing `step`: quick between the first two, a longer recovery after the
 *  finisher; `swing` is the kit's share of that wait. */
export function swingWait(step: number, swing = 1): number {
  return (step >= 3 ? HERO.every : HERO.chain) * swing;
}

/**
 * A strong attack, L, after the Souls games: always there, paid in `stamina` times a swing's cost. A longer swing
 * landing `hit` seconds in at `blow` times a swing's weight, then `wait` times the finisher's recovery. Once begun it
 * is committed, and a blow taken before it lands does not stop it. It breaks any wind-up but a boss's, poise or none,
 * and counts `stagger` blows toward a reel.
 */
export const HEAVY = { blow: 2, hit: 0.5, stamina: 1.6, wait: 1.5, stagger: 2 } as const;

/** Stamina a strong attack costs, from a swing's. */
export function heavyCost(swing: number): number {
  return Math.round(swing * HEAVY.stamina);
}

/** A heavy blow's weight, from a swing's `attack`. */
export function heavyBlow(attack: number): number {
  return Math.round(attack * HEAVY.blow);
}

/** Seconds until the hero can swing again after a heavy blow; `swing` is the kit's share of that wait. */
export function heavyWait(swing = 1): number {
  return HERO.every * HEAVY.wait * swing;
}

/** An ember spent: `heal` back, never past whole; none spent with none left or nothing to heal. */
export function drink(hp: number, max: number, flasks: number, heal: number = HERO.flask): { hp: number; flasks: number } {
  if (flasks <= 0 || hp >= max) return { hp, flasks };
  return { hp: Math.min(max, hp + heal), flasks: flasks - 1 };
}

/** The captain's numbers that a merchant's goods raise. */
export interface Kit {
  hp: number;
  attack: number;
  flasks: number;
  /** What an ember gives back. */
  flask: number;
  /** Stamina a blow on the shield costs, a point of its weight. */
  block: number;
  /** A felled monster's gold, times this. */
  greed: number;
  stamina: number;
  /** The share of a swing's wait that is left. */
  swing: number;
  /** Stamina a roll costs. */
  roll: number;
  /** A felled monster's chance of a trade good, times this. */
  find: number;
  /** Tiles a blow carries. */
  reach: number;
  /** Armour's weight: a roll takes `WEIGHT.roll` times this longer, stamina comes back `WEIGHT.regen` times this slower. */
  weight: number;
}

export const WEIGHT = { roll: 1, regen: 0.5 } as const;

/** Where a good is worn, after Kingdom Come: owned and not worn, it does nothing. Charms fill `CHARM_SLOTS`; one weapon,
 *  one coat, one oil on the blade. */
export type Slot = "charm" | "weapon" | "armour" | "oil";
export const CHARM_SLOTS = 3;
/** A weapon: its blow before `scales`, the attributes its attack grows with, each level a share of `LEVEL_UP.attack`; its
 *  share of a swing's wait, its reach. */
export interface Arms {
  attack: number;
  swing: number;
  reach: number;
  scales: Partial<Record<Attribute, number>>;
}
/** What the captain wears, by name; no weapon is the sword come ashore with. */
export interface Worn {
  charms: readonly string[];
  weapon?: string;
  armour?: string;
  oil?: string;
}
/** A blade oil, after The Witcher's: kept once bought, rubbed on in the sack, and while on, `share` more of every blow
 *  lands on a monster of `family` (the bestiary's). */
export interface Bane {
  family: string;
  share: number;
}
export const NOTHING_WORN: Worn = { charms: [] };

export const NO_LEVELS: Levels = { vigour: 0, endurance: 0, strength: 0, agility: 0, warmth: 0, luck: 0 };
/**
 * What one level adds: Vigour health, Endurance stamina, the weapon's `scales` attack, Agility a quicker swing and a
 * cheaper roll, Warmth healing per ember, Luck gold and trade goods. Past `SOFT_CAP` in an attribute, half as much.
 */
export const LEVEL_UP = { hp: 10, stamina: 10, attack: 2, swing: 0.015, roll: 0.5, flask: 4, greed: 0.05, find: 0.05 } as const;
export const SOFT_CAP = 20;
/** The numbers at nothing in their attribute, so the captain's start is `HERO`'s. */
const BASE = { hp: 50, stamina: 60, flask: 28, roll: 23 } as const;

/** The captain's attributes: the start and the levels bought on top. */
export function attributes(bought: Levels = NO_LEVELS): Levels {
  return Object.fromEntries(ATTRIBUTES.map((a) => [a, START[a] + bought[a]])) as Levels;
}
/** Agility's floor: a swing never under this share of its wait, a roll never under this much stamina. */
const QUICKEST = { swing: 0.7, roll: 12 } as const;

/** Levels as a save kept them: one from before these kept three, by what each raised. */
export function savedLevels(raw: Partial<Record<string, unknown>>): Levels {
  const was: Partial<Record<Attribute, string>> = { vigour: "hp", endurance: "stamina", strength: "attack" };
  const n = (v: unknown) => (typeof v === "number" && v > 0 ? Math.floor(v) : 0);
  return Object.fromEntries(ATTRIBUTES.map((a) => [a, n(raw[a] ?? raw[was[a] ?? ""])])) as Levels;
}

/** The captain's level: one, and one more for each level bought. */
export function heroLevel(levels: Levels): number {
  return 1 + ATTRIBUTES.reduce((n, a) => n + levels[a], 0);
}

/** XP to rise from `level` to the next, a sixth more with every level. */
export function levelXp(level: number): number {
  return Math.round((150 * 1.15 ** (level - 1)) / 10) * 10;
}

/** The level `xp` reaches, and how far it is into the next. */
export function xpLevel(xp: number): { level: number; into: number; need: number } {
  let [level, left] = [1, Math.max(0, xp)];
  while (left >= levelXp(level)) left -= levelXp(level++);
  return { level, into: left, need: levelXp(level) };
}

/** The XP that reaches `level`: what an old save, whose levels were bought with gold, starts with. */
export function xpAt(level: number): number {
  let xp = 0;
  for (let l = 1; l < level; l++) xp += levelXp(l);
  return xp;
}

/** The XP a foe gives when it falls: twice the gold it drops. */
export function killXp(stats: FoeStats): number {
  return stats.gold * 2;
}

/**
 * What the merchants sell, after the Souls games: upgrades bought once and kept, never a bag of clutter. Keyed by
 * name, which is what a save keeps; each adds to the player's numbers, an edge only on top of the one before.
 */
export const ITEMS = {
  "Smoked Haunch": { cost: 250, adds: { hp: 25 }, about: "Salt meat smoked over Lanternport's fire. Raises the bearer's health. The fishers cut it thin enough to see the knife through it." },
  "Ember Shard": { cost: 300, adds: { flasks: 1 }, about: "A splinter of the fire Old Ferrow tends in Lanternport. Lets you carry one more ember. Whenever the rain sets in, Ferrow sleeps sitting up." },
  "Brenna's Edge": { cost: 400, adds: { attack: 3 }, about: "Brenna has ground a fresh edge on the blade. Every blow bites deeper. She tests it on the hairs of her forearm." },
  "Keener Edge": { cost: 800, adds: { attack: 3 }, needs: "Brenna's Edge", about: "Honed by Brenna after the Stone Warden fell. Every blow bites deeper. She's testing the edge on her other arm now." },
  "Grey-Iron Edge": { cost: 1200, adds: { attack: 4 }, needs: "Keener Edge", about: "Brenna has worked iron from a chapel bell into the edge. Every blow bites deeper. A nick in the blade shows the two metals side by side." },
  "Pine Resin": { cost: 450, adds: { flask: 15 }, about: "Pine sap from the Emberwood, boiled thick and rubbed into the embers. Each ember heals more. The pines stand only on the wood's west edge now; the rest went to jungle." },
  "Banded Shield": { cost: 600, adds: { block: -0.36 }, about: "An oak shield bound in iron. Blocking costs less stamina. On the back, a watchman has scratched a plan of Highward's lanes." },
  "Kindled Shard": { cost: 900, adds: { flasks: 1 }, about: "A coal from the Ember Bull's bed. Lets you carry one more ember. The goblins took turns feeding that fire. The night shift slept up against his back." },
  "Prospector's Purse": { cost: 500, adds: { greed: 0.25 }, about: "Brings in more gold from the fallen. Each pocket is marked for a different hill above Lanternport. The seams are full of grit." },
  "Gnome Powder": { cost: 500, adds: { attack: 2 }, about: "Nim's blasting powder, rubbed into the edge. Every blow bites deeper, with a crack. The gnomes below made it for Sunhold's works, and were paid in the leavings." },
  "Tinker's Buckler": { cost: 700, adds: { block: -0.24 }, about: "Brass plates riveted on springs by Nim the Tinker. A blow taken on it costs little stamina. It rings when struck, and the arm hardly knows." },
  // Given by the folk, or sold once their questline goes the hard way; a cost of nothing is never sold.
  "The Forty's Banner": { cost: 0, adds: { hp: 40 }, about: "The banner of Sergeant Corwin's forty. Raises the bearer's health. The man who ran took it with him. When Corwin unrolled it, the cloth inside was dry." },
  "Ansel's Edge": { cost: 700, adds: { attack: 2 }, about: "The second of two edges Ansel of the Wall paid Brenna for. Every blow bites deeper. He came back for the first one, at last." },
  "The Thrown Coin": { cost: 0, slot: "charm", adds: { greed: 0.25 }, about: "A coin thrown down the Old Well. More gold from the fallen. One edge is flattened where it struck the stones on the way down." },
  "Smuggler's Coat": { cost: 400, adds: { hp: 25 }, about: "A smuggler's coat, sold by Jory. Raises the bearer's health. Its last wearer swore he swapped for it deeper in. Nobody deeper in ever swapped a thing." },
  "Sister's Candle": { cost: 600, adds: { flask: 15 }, about: "A candle from Mother Ysolde's fire. Each ember heals more. Every night she sets out a candle for each sister who went down to the chapel." },
  "Hollow Water": { cost: 0, adds: { flasks: 1 }, about: "Water from the lake at the bottom of the world, warm as a hand. One more ember to carry, and it will not go out. The Pilgrims drink nothing else. Old Ferrow would not." },
  "Digger's Torch": { cost: 500, adds: { greed: 0.25 }, about: "Tally's pit torch. More gold from the fallen. A thumbprint in the pitch, with a little ear drawn on either side." },
  "Stilled Bell": { cost: 0, slot: "charm", adds: { flask: 15 }, about: "A handbell of the Stilled, rung to quiet the warm ones. Each ember heals more. Rung over an ember, it quiets a wound instead." },
  "Mum's Bread": { cost: 0, adds: { hp: 20 }, about: "Bread from Penny's mum. Raises the bearer's health. The bottom is burnt black. Someone has scraped the worst of it off your share." },
  "Salt-Glass Lantern": { cost: 600, adds: { flasks: 1 }, about: "Thick salt glass, blown on the coast. Lets you carry one more ember. A sailor brought it ashore from the first ship to put in at Lanternport in four winters." },
  "Hollis's Gaff": { cost: 0, adds: { attack: 3 }, about: "A fishing gaff lent by Hollis the Castaway. Every blow bites deeper. Past the Bull's Ring the sea takes it back." },
  "Wheel Cog": { cost: 0, slot: "charm", adds: { stamina: 20 }, about: "A worn cog from the lift on Tinker Peak. Raises stamina. Wrapped in a handkerchief with a black ring of grease washed almost white." },
  // Worn, not kept: a weapon in the hand, a coat on the back. Brenna's forge yard.
  "Watch Hanger": { cost: 350, slot: "weapon", adds: {}, arms: { attack: 6, swing: 0.85, reach: 1, scales: { agility: 0.7, strength: 0.25 } }, about: "A short sword of the Ward's watch, light in the hand. Quick to swing, and it grows with agility. Brenna found a rack of them in the Garrison, and no hands to go with them." },
  "Bearded Axe": { title: "Garrison Broadsword", cost: 600, slot: "weapon", adds: {}, arms: { attack: 9, swing: 1.25, reach: 1, scales: { strength: 1.5 } }, about: "A broad, heavy sword out of the Garrison. Slow to swing, every blow deep, and it grows with strength. It hung over the door there so long that the wall behind it is a different colour." },
  "Rampart Bill": { title: "Rampart Longsword", cost: 800, slot: "weapon", adds: {}, arms: { attack: 7, swing: 1.2, reach: 2, scales: { strength: 1, vigour: 0.25 } }, about: "A long sword carried by the watch on the Ramparts. Slow to swing, but strikes a step further off. The edge near the point is nicked all one way, from the rims of shields." },
  "Quilted Jack": { cost: 300, slot: "armour", adds: { hp: 15, weight: 0.1 }, about: "Linen stitched thick over wool, a watchman's coat. Raises health, and weighs little. It was cut for a broader man." },
  "Keeper's Mail": { cost: 900, slot: "armour", adds: { hp: 40, weight: 0.3 }, about: "Iron rings riveted shut at Brenna's anvil, one at a time. Raises health a good deal; rolls come slower, and the breath after them. She made it for a Keeper who never came to fetch it." },
  // Found lying in the lands (finds.ts), never sold: each a trade against what a slot already holds.
  "Stolen Boots": { cost: 0, slot: "charm", adds: { roll: -4 }, about: "Good boots, soled twice, taken off a man in the Emberwood who was let go without them. Rolling costs the bearer less stamina. The thieves had them by all winter and never put them on." },
  "False Weight": { cost: 0, slot: "charm", adds: { find: 0.3 }, about: "A salt-weight bored out and plugged with cork. The fallen leave more worth selling. With this in the other pan, a light sack passes for a full one." },
  "Cagewright's Harness": { cost: 0, slot: "armour", adds: { hp: 10, stamina: 20 }, about: "The straps a gnome hung in to build the lift's cages, let out for a longer back. Raises health a little and stamina more, and weighs nothing. The last cage on Brasscrag stands half built, with the tools laid by it." },
  "Barrow Blade": { cost: 0, slot: "weapon", adds: {}, arms: { attack: 8, swing: 1, reach: 1, scales: { strength: 1, warmth: 0.5 } }, about: "A short, broad sword from the kings' mounds, the edge still on it. It grows with strength and with warmth. Men dig Kingsrest for gold because the gold is warm. This is iron, and it is warm too." },
  "Eel-Skin Coat": { cost: 0, slot: "armour", adds: { hp: 20, roll: -2 }, about: "Eel skins sewn double, the coat the fishers wear in the Eel Shallows. Raises health, and rolling costs less stamina. This one got as far as the Cold Springs, and its wearer got no further." },
  "Silk Wraps": { cost: 0, slot: "charm", adds: { swing: -0.06 }, about: "Web from under the Old Well, spun to thread and wound for the wrists. Swings come quicker. Somebody sat down there long enough to spin it, and never came up to sell it." },
  "King's Arm-Ring": { cost: 0, slot: "charm", adds: { hp: 30 }, about: "A gold ring for the upper arm, from the Great Barrow. Raises the bearer's health. The kings' guard still stand their rows down there, and one of them has a bare arm." },
  "Stone Root": { cost: 0, slot: "charm", adds: { stamina: 10, block: -0.24 }, about: "A root off the Stone Grove, heavy as a fist. Raises stamina a little, and a blow taken on the shield costs less of it. The trees there went to stone standing. The cold came to them first." },
  "Bell Clapper": { cost: 0, slot: "charm", adds: { attack: 3 }, about: "The tongue of a watch bell from Cloudstair. Every blow lands harder. When one side wore flat, the watch turned it round. The other side is nearly flat now." },
  "Gilder's Wax": { cost: 0, slot: "charm", adds: { flask: 20 }, about: "Gold leaf clings to the wax. Each ember heals more. The wax set at a slant in the pot. Set it on the floor of the Fallen Quarter and it lies level." },
  "Horned Maul": { title: "Horned Greatsword", cost: 0, slot: "weapon", adds: {}, arms: { attack: 13, swing: 1.5, reach: 1, scales: { strength: 2 } }, about: "A greatsword from the Citadel, its grip cut for the hands of the horned. Slow to swing, every blow a heavy one, and it grows with strength. The horned stood over the diggers with these. They are standing there yet." },
  // The gifts: one picked at a new game's start, come ashore with the captain; never sold.
  "Drowned Locket": { cost: 0, slot: "charm", adds: { hp: 20 }, about: "A locket washed ashore, salt in the hinge. Raises the bearer's health. The face inside has washed away. A curl of hair is still caught under the rim." },
  "Notched Whetstone": { cost: 0, slot: "charm", adds: { attack: 2 }, about: "A ship's whetstone. Every blow bites deeper. One face is hollow from years of sharpening knives. On the other, a narrow groove just fits a fishhook." },
  "Tinder Tin": { cost: 0, slot: "charm", adds: { flasks: 1 }, about: "A sailor's tin of dry tinder. Lets you carry one more ember. The strip of waxed linen round the lid held all the way to the bottom and back." },
  "Gull-Picked Purse": { cost: 0, slot: "charm", adds: { greed: 0.25 }, about: "A purse pecked open by gulls. More gold from the fallen. The little pocket sewn into the lining escaped their notice." },
  "Pitch Oil": { cost: 250, slot: "oil", adds: {}, bane: { family: "goblin", share: 0.3 }, about: "Pitch boiled thin and worked into the edge. Bites deeper into goblins. They grease their hides against the cold, and pitch cuts grease." },
  "Hunter's Oil": { cost: 300, slot: "oil", adds: {}, bane: { family: "beast", share: 0.3 }, about: "Bear fat and pine smoke, a trapper's oil. Bites deeper into beasts. The trappers stopped coming down for it three winters ago." },
  "Grave Oil": { cost: 350, slot: "oil", adds: {}, bane: { family: "dead", share: 0.3 }, about: "The oil the barrow-diggers rubbed into their spades. Bites deeper into the dead. Jory says the diggers never needed it twice." },
  "Salt Oil": { cost: 400, slot: "oil", adds: {}, bane: { family: "taken", share: 0.3 }, about: "Brine boiled down to an oil, white at the rim. Bites deeper into the Grey's own. Salt holds against the Grey; nobody in Lanternport can say why." },
} as const satisfies Record<string, { title?: string; cost: number; adds: Partial<Kit>; needs?: string; slot?: Slot; arms?: Arms; bane?: Bane; about: string }>;
export type ItemName = keyof typeof ITEMS;

/** What a good is called on screen: saves and shops know it by its key, which three weapons, once no swords, have outgrown. */
export function titleOf(item: ItemName): string {
  return (ITEMS[item] as { title?: string }).title ?? item;
}
/** The gifts a new game offers: one taken ashore, kept for the run. */
export const GIFTS: readonly ItemName[] = ["Drowned Locket", "Notched Whetstone", "Tinder Tin", "Gull-Picked Purse"];
/** Lent on the Landing, to learn the sack on: gone once the captain is ashore past the Ring. */
export const LENT: readonly ItemName[] = ["Hollis's Gaff"];

/**
 * Trade goods: what a felled monster of a kind in `from` leaves beside its gold, one time in `1 / chance`. Picked up
 * with E, carried by the count, and sold to `buyer`, the one merchant whose trade it is, for `worth` gold each.
 */
export const LOOT = {
  "Scrap Iron": { worth: 10, buyer: "brenna", from: ["torch", "spear", "taken", "minotaurGuard"], chance: 0.35, about: "Iron off a digger or one of the taken, pitted and bent out of true. Brenna buys it by weight, for the forge. Some of it was a soldier's, once." },
  "Spider Silk": { worth: 8, buyer: "mags", from: ["spider"], chance: 0.4, about: "A hank of web, tougher than net twine. Mags buys it and sells it on to the fishers. A little goes a long way towards mending a net." },
  "Scaled Hide": { worth: 9, buyer: "mags", from: ["lizard", "snake"], chance: 0.35, about: "A hide in scales, off the fen, stiff with salt. Mags buys it for boot soles. She calls it snakeskin, whatever it came off." },
  "Stolen Ring": { worth: 20, buyer: "jory", from: ["thief"], chance: 0.3, about: "A stolen ring. Jory buys it by weight. He files the letters off the inside before he puts it out for sale." },
  "Grave Beads": { worth: 12, buyer: "jory", from: ["skull", "skullGuard"], chance: 0.3, about: "Barrow beads strung on gut. Jory buys them by the strand. He counts them twice if he thinks you dug them up yourself." },
  "Tooth Charm": { worth: 16, buyer: "jory", from: ["shaman"], chance: 0.4, about: "A mask's charm, teeth on a cord, worn for the Old Law. Jory buys it, though no one in Lanternport would wear one. Whose teeth, the masks do not say." },
  "Gnoll Tusk": { worth: 14, buyer: "nim", from: ["gnoll"], chance: 0.4, about: "A tusk off one of the Grey's dogs, yellow at the root. Nim the Tinker grinds it into his powder. What it adds, he calls a trade secret." },
} as const satisfies Record<string, { worth: number; buyer: string; from: readonly string[]; chance: number; about: string }>;
export type LootName = keyof typeof LOOT;

/** The good a felled monster of `kind` leaves, if any: `roll` is one draw in [0, 1), `find` the kit's. */
export function lootDrop(kind: string, roll: number, find = 1): LootName | undefined {
  const name = (Object.keys(LOOT) as LootName[]).find((n) => (LOOT[n].from as readonly string[]).includes(kind));
  return name && roll < LOOT[name].chance * find ? name : undefined;
}

/** A good's slot, if it is worn rather than kept. */
export function slotOf(item: string): Slot | undefined {
  return (ITEMS[item as ItemName] as { slot?: Slot } | undefined)?.slot;
}

/** The oil on the blade, if it is owned. */
export function baneOf(worn: Worn, bought: ReadonlySet<string>): Bane | undefined {
  return worn.oil && bought.has(worn.oil) ? (ITEMS[worn.oil as ItemName] as { bane?: Bane }).bane : undefined;
}

/** The sword the captain comes ashore with. */
const SWORD: Arms = { attack: 6, swing: 1, reach: 1, scales: { strength: 1, agility: 0.5 } };

/** The weapon worn, if owned; else the captain's own. */
function armsOf(worn: Worn, bought: ReadonlySet<string>): Arms {
  return (worn.weapon && bought.has(worn.weapon) && (ITEMS[worn.weapon as ItemName] as { arms?: Arms }).arms) || SWORD;
}

/** Stamina a swing costs, after the Souls games: a slower blade costs more, so no weapon wins on damage a bar of
 *  stamina. */
export function swingCost(worn: Worn = NOTHING_WORN, bought: ReadonlySet<string> = new Set()): number {
  return Math.round(STAMINA.swing * armsOf(worn, bought).swing);
}

/** Whether `item` is on: a kept good always, a charm among the first `CHARM_SLOTS` worn, a weapon or coat if it is the one. */
function isOn(item: string, worn: Worn): boolean {
  const slot = slotOf(item);
  if (slot === "charm") return worn.charms.slice(0, CHARM_SLOTS).includes(item);
  return !slot || worn[slot] === item;
}

/** `worn` with `item` put on, or taken off if it was on. A charm goes on only into a free slot; a weapon or coat
 *  takes the place of the one before. */
export function toggleWorn(worn: Worn, item: string): Worn {
  const slot = slotOf(item);
  if (!slot) return worn;
  if (slot === "charm") {
    if (worn.charms.includes(item)) return { ...worn, charms: worn.charms.filter((c) => c !== item) };
    return worn.charms.length < CHARM_SLOTS ? { ...worn, charms: [...worn.charms, item] } : worn;
  }
  return { ...worn, [slot]: worn[slot] === item ? undefined : item };
}

/** `worn` once `item` is gained: on at once if its slot is free, as a gift is worn ashore. */
export function wearIfFree(worn: Worn, item: string): Worn {
  const slot = slotOf(item);
  if (!slot || (slot !== "charm" && worn[slot]) || isOn(item, worn)) return worn;
  return toggleWorn(worn, item);
}

/** The player's numbers from their attributes, the levels bought on them, and the goods bought and worn. Attack from a
 *  good is by the weapon's swing, so an edge adds as much a second to a slow blade as to a quick one. */
export function kit(bought: ReadonlySet<string>, levels: Levels = NO_LEVELS, worn: Worn = NOTHING_WORN): Kit {
  const at = attributes(levels);
  const worth = (a: Attribute) => Math.min(at[a], SOFT_CAP) + Math.max(0, at[a] - SOFT_CAP) / 2;
  const arms = armsOf(worn, bought);
  const scaled = Object.entries(arms.scales).reduce((n, [a, share]) => n + share * worth(a as Attribute), 0);
  const k: Kit = {
    hp: BASE.hp + Math.round(worth("vigour") * LEVEL_UP.hp),
    attack: arms.attack + Math.round(scaled * LEVEL_UP.attack),
    flasks: HERO.flasks,
    flask: BASE.flask + Math.round(worth("warmth") * LEVEL_UP.flask),
    block: STAMINA.block,
    greed: 1 + worth("luck") * LEVEL_UP.greed,
    stamina: BASE.stamina + Math.round(worth("endurance") * LEVEL_UP.stamina),
    swing: Math.max(QUICKEST.swing, 1 - worth("agility") * LEVEL_UP.swing) * arms.swing,
    roll: Math.max(QUICKEST.roll, Math.round(BASE.roll - worth("agility") * LEVEL_UP.roll)),
    find: 1 + worth("luck") * LEVEL_UP.find,
    reach: arms.reach,
    weight: 0,
  };
  for (const [name, item] of Object.entries(ITEMS)) {
    if (!bought.has(name) || !isOn(name, worn)) continue;
    for (const [stat, n] of Object.entries(item.adds) as [keyof Kit, number][]) k[stat] += stat === "attack" ? n * arms.swing : n;
  }
  k.attack = Math.round(k.attack);
  return k;
}

/** One line of a merchant's stock: on sale once `after`, a boss kind, has fallen, and once `flag`, a world flag, has happened. */
export interface Stock {
  item: ItemName;
  after?: string;
  flag?: WorldFlag;
}

/** What a merchant shows: each line whose boss has fallen and whose lesser edge is owned, bought ones included. */
export function onOffer(stock: readonly Stock[], bought: ReadonlySet<string>, slain: ReadonlySet<string>, flags: ReadonlySet<string>): Stock[] {
  return stock.filter((s) => (!s.after || slain.has(s.after)) && (!s.flag || flags.has(s.flag)) && (!("needs" in ITEMS[s.item]) || bought.has((ITEMS[s.item] as { needs: string }).needs)));
}

/**
 * Stamina, after Dark Souls: every swing, roll and blow on the shield spends it, sprinting drains it, and it comes back
 * quickly once nothing has been spent for a moment, a third as fast behind a raised shield. Seconds and points.
 */
export const STAMINA = { max: 100, regen: 45, delay: 1, guarded: 1 / 3, swing: 18, roll: 22, sprint: 15, block: 1.2 } as const;

/** Whether an action can start: any stamina at all will do, as in Dark Souls; the cost may take it to nothing. */
export function canAct(stamina: number): boolean {
  return stamina > 0;
}

/** Stamina after spending: never below nothing. */
export function spend(stamina: number, cost: number): number {
  return Math.max(0, stamina - cost);
}

/** Stamina after `dt` seconds, `idle` seconds since any was last spent, the shield up or not, slowed by armour's `weight`; never past `max`. */
export function recover(stamina: number, dt: number, idle: number, guarding: boolean, max: number = STAMINA.max, weight = 0): number {
  if (idle < STAMINA.delay) return stamina;
  return Math.min(max, stamina + STAMINA.regen * (1 - weight * WEIGHT.regen) * dt * (guarding ? STAMINA.guarded : 1));
}

/** A blow on the shield: it costs stamina by its weight, `rate` a point, and with too little left the guard breaks and it lands whole. */
export function block(stamina: number, attack: number, rate: number = STAMINA.block): { stamina: number; broken: boolean } {
  const cost = attack * rate;
  return stamina >= cost ? { stamina: stamina - cost, broken: false } : { stamina: 0, broken: true };
}

/** A parry, after Sekiro: the guard's press. A blow landing within `window` s of it does nothing and leaves its
 *  striker reeling `open` s, its next hit taken `riposte` times over; a boss takes no riposte but `stagger` blows toward
 *  a reel. A press within `mash` s of the last opens no window; a miss is only a guard. */
export const PARRY = { window: 0.2, mash: 0.5, open: 1.4, riposte: 2.5, stagger: 4 } as const;

/** A roll pressed at the last moment, after Bayonetta and Breath of the Wild: within `window` s of the
 *  blow it slips, the roll's stamina comes back and the next blow within `open` s lands `blow` times over, dashing back
 *  to the foe it slipped from up to `back` tiles off. */
export const SLIP = { window: 0.2, open: 2, blow: 1.5, back: 5 } as const;

/** Whether a roll pressed `before` seconds ahead of a blow slips it: only one about to land. */
export function slips(before: number): boolean {
  return before >= 0 && before <= SLIP.window;
}

/** A guard counter, after Elden Ring: a strong attack begun within `open` s of a blow held on the shield lands `hit` s
 *  in, not `HEAVY.hit`, and counts `stagger` blows toward a reel. */
export const COUNTER = { open: 0.8, hit: 0.25, stagger: 3 } as const;

/**
 * K's other blows, after the Souls games: the moment picks the move, no button is added. `slash` out of a sprint lunges
 * and throws the foe back; `rise` within `after` s of a roll's end is quick; `bash` from behind the shield hardly hurts, but
 * shoves and breaks any wind-up but a boss's. `blow` and `stamina` are shares of a swing's, `wait` of the finisher's
 * recovery; it lands `hit` s in, `lunge` tiles on.
 */
export const STRIKES = {
  slash: { blow: 1.2, stamina: 1.2, hit: 0.25, wait: 1, lunge: 1.2 },
  rise: { blow: 1, stamina: 1, hit: 0.12, wait: 0.6, after: 0.3 },
  bash: { blow: 0.3, stamina: 1.2, hit: 0.15, wait: 0.9 },
} as const;
export type Strike = keyof typeof STRIKES;

/** The move K makes now, or none for the combo. A foe `open` to a heavier blow is swung at, not wasted on a bash. */
export function strikeFor(guarding: boolean, sprinting: boolean, sinceRoll: number, open: boolean): Strike | undefined {
  if (guarding) return open ? undefined : "bash";
  if (sprinting) return "slash";
  return sinceRoll >= 0 && sinceRoll <= STRIKES.rise.after ? "rise" : undefined;
}

/** Spirit, after Khazan: earned by a blow landed, faster by a parry or a slip, and spent on the skills with keys of their own. A parry or a slip
 *  leaves `open` seconds for the skybreaker. */
export const SPIRIT = { max: 100, hit: 8, parry: 30, slip: 25, open: 1.5 } as const;

/**
 * L's skills, free as any combo is, by what came before it: `lunge` after one swing closes on a foe, `whirl` after two cuts all round twice,
 * `skybreaker` off a parry or a slip counts most toward a stagger. `blow` is a share of a swing's, for each cut; `cost` is
 * spirit; `chain` is the swing of the combo it stands in for, so the next K or L goes on from there; it lands `hit` s in, up to `tiles` on, and holds the hero `rest` s after. The rest have keys of their own and are
 * paid in spirit: `emberwave` runs fire `length` tiles along the ground, `emberStep` cuts from behind a foe within
 * `length`, `cinderStorm` sets fires round the hero that burn all within `wide` tiles `burns` times, `every` s apart, `fallingStar` comes down on all within `wide` tiles, and `lastEmber`
 * spends the whole ring on one foe.
 */
export const SKILLS = {
  lunge: { blow: 1.5, cost: 0, chain: 2, hit: 0.36, rest: 0.35, tiles: 2.4, stagger: 1 },
  whirl: { blow: 0.8, cost: 0, chain: 3, hit: 0.24, rest: 0.5, tiles: 0, stagger: 1 },
  skybreaker: { blow: 2.5, cost: 0, chain: 1, hit: 0.6, rest: 0.4, tiles: 1.2, stagger: 6 },
  emberwave: { blow: 2, cost: 40, chain: 1, hit: 0.3, rest: 0.35, tiles: 0, stagger: 2, length: 5 },
  emberStep: { blow: 1.2, cost: 20, chain: 1, hit: 0.2, rest: 0.3, tiles: 0, stagger: 1, length: 4 },
  cinderStorm: { blow: 0.5, cost: 50, chain: 2, hit: 0.3, rest: 0.25, tiles: 0, stagger: 0, length: 3, wide: 1.6, burns: 6, every: 0.7 },
  fallingStar: { blow: 2.4, cost: 40, chain: 2, hit: 0.7, rest: 0.4, tiles: 0, stagger: 4, length: 4, wide: 2 },
  lastEmber: { blow: 7, cost: 100, chain: 0, hit: 2.15, rest: 0.55, tiles: 0, stagger: 8, length: 4 },
} as const;
export type Skill = keyof typeof SKILLS;

/** The boss whose fall teaches each skill paid in spirit, cheapest first and the whole ring last. */
export const TAUGHT = { emberStep: "rampartBull", emberwave: "minotaur", fallingStar: "oldBamboo", cinderStorm: "barrowKing", lastEmber: "sunSentinel" } as const satisfies Partial<Record<Skill, string>>;
export type Special = keyof typeof TAUGHT;

/** Whether `skill` is the captain's, with these bosses `slain`: the free ones always are. */
export function knows(skill: Skill, slain: ReadonlySet<string>): boolean {
  return !(skill in TAUGHT) || slain.has(TAUGHT[skill as Special]);
}

/** L held, after Khazan's greatsword: `at` seconds of holding reach each level past a plain strong attack, whose blow and
 *  stagger these are shares and counts of; it falls by itself at `most`. Right after a finisher or another charge it
 *  fills `quick` times as fast, for `flow` seconds. `spirit` is what each level earns over a plain blow's. */
export const CHARGE = { at: [0.35, 0.95], most: 2.2, quick: 1.7, flow: 1.5, blow: [1, 1.3, 1.7], stagger: [2, 3, 4], spirit: [0, 7, 17] } as const;

/** The level a charge `held` seconds has reached: 0, 1 or 2. */
export function chargeLevel(held: number, quick: boolean): 0 | 1 | 2 {
  const t = held * (quick ? CHARGE.quick : 1);
  return t >= CHARGE.at[1] ? 2 : t >= CHARGE.at[0] ? 1 : 0;
}

/** The skill L makes after `swings` of the combo, or `opened` by a parry or a slip. */
export function skillFor(swings: number, opened: boolean): "lunge" | "whirl" | "skybreaker" | undefined {
  return opened ? "skybreaker" : swings === 1 ? "lunge" : swings === 2 ? "whirl" : undefined;
}

/** A boss's blow of its own body, after Khazan: read off its swing, not the floor. It turns with its mark and steps up to
 *  `step` tiles in, set only `lock` s before it lands. Its flash comes `tell` s before: a press on seeing it, some 0.25 s
 *  late, falls inside `PARRY.window` and `SLIP.window`. A leap spends `air` s off the ground, set as it leaves it. */
export const BLOW = { tell: 0.4, lock: 0.25, step: 2, leap: 5, air: 0.45 } as const;

/** Whether a boss's move is a blow of its body, that a shield can catch. The rest is magic or fire, told by the ground it
 *  will fall on: one with a colour of its own, or thrown. */
export function bodily(m: BossMove): boolean {
  return m.damage > 0 && !m.burn && m.colour === undefined && ["front", "self", "mark", "line"].includes(m.shape);
}

/** Whether a blow `since` seconds after the parry's press is caught. */
export function parries(since: number, window: number = PARRY.window): boolean {
  return window > 0 && since >= 0 && since <= window;
}

/** What of a blow gets through a raised shield: a share of it, never nothing. */
export function throughGuard(attack: number): number {
  return Math.max(1, Math.ceil(attack * HERO.guard));
}

/** What a blow leaves: never below nothing. */
export function struck(hp: number, attack: number): number {
  return Math.max(0, hp - attack);
}

/** Whether a straight walk from `a` to `b` stays on ground, each cell it crosses a step from the last. */
export function clearLine(a: Cell, b: Cell): boolean {
  const n = Math.max(Math.abs(b.col - a.col), Math.abs(b.row - a.row)) * 2;
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const c = { col: Math.round(a.col + ((b.col - a.col) * i) / n), row: Math.round(a.row + ((b.row - a.row) * i) / n) };
    if (c.col === prev.col && c.row === prev.row) continue;
    if (!canStep(prev, c)) return false;
    prev = c;
  }
  return true;
}

/** A grid path pulled straight: from each point, on to the farthest later cell in a clear line, so a walk is a few
 *  straight legs rather than a staircase of cells. */
export function smoothPath(from: Cell, path: readonly Cell[]): Cell[] {
  const out: Cell[] = [];
  let at = from;
  for (let i = 0; i < path.length; ) {
    let j = path.length - 1;
    while (j > i && !clearLine(at, path[j]!)) j--;
    out.push(path[j]!);
    at = path[j]!;
    i = j + 1;
  }
  return out;
}

/**
 * The shortest walk from `from` to the reachable cell nearest `to`: `to` itself when it can be walked to, else the
 * closest the walker can get (the edge of a wood, the shore), so a click on what blocks the way still goes somewhere.
 * The cells after `from`; empty when nothing nearer is reachable.
 */
export function routeToward(from: Cell, to: Cell, limit = 6000): Cell[] {
  const prev = new Map<number, Cell | null>([[cellKey(from), null]]);
  const queue = [from];
  // Nearest in a straight line, so a click beside a corner goes to the side it was on.
  const far = (c: Cell) => Math.hypot(c.col - to.col, c.row - to.row);
  let best = from;
  let bestD = far(from);
  for (let i = 0; i < queue.length && i < limit && bestD > 0; i++) {
    for (const n of stepsFrom(queue[i]!)) {
      if (prev.has(cellKey(n))) continue;
      prev.set(cellKey(n), queue[i]!);
      queue.push(n);
      const d = far(n);
      if (d < bestD) [best, bestD] = [n, d];
    }
  }
  const way: Cell[] = [];
  for (let c: Cell | null = best; c && cellKey(c) !== cellKey(from); c = prev.get(cellKey(c)) ?? null) way.unshift(c);
  return way;
}
