// The hero and the monsters it fights on an area map: their numbers (`ATLAS.md`'s starting values) and the rules a
// fight runs on. The scene moves the sprites; what a monster does next and what a blow takes off come from here.

import { canStep, cellKey, stepsFrom, tileDistance, type Cell } from "./island.ts";
import type { AreaId } from "./atlas.ts";
import type { WorldFlag } from "./npcs.ts";

/** The player: a Warrior in blue, nameless here. */
/** A walk, not a sprint: 2.8 tiles a second (4 read as running everywhere). */
/** Swings: the first two of a combo `chain` seconds apart, the finisher's recovery `every`; a swing within `combo` seconds of
 *  being ready again chains. A raised shield lets a fifth of a blow from the front through. A blow that lands whole on
 *  a shield-bearer holds it `flinch` seconds and undoes a swing not yet landed. */
export const HERO = { hp: 100, attack: 12, chain: 0.65, every: 1.1, hit: 0.2, speed: 2.8, sprint: 1.6, guard: 0.2, combo: 1.4, flasks: 3, flask: 40, flinch: 0.3 } as const;

/** The class picked at a new game's start. */
export type HeroClass = "warrior" | "lancer" | "archer" | "monk";
/** The attributes levelled at a bonfire, after the Souls games and Kingdom Come. */
export const ATTRIBUTES = ["vigour", "endurance", "strength", "agility", "intelligence", "warmth", "luck"] as const;
export type Attribute = (typeof ATTRIBUTES)[number];

/** Levels in each attribute. */
export type Levels = Record<Attribute, number>;

/**
 * What a class changes of `HERO`. Only the Warrior and the Lancer carry something to guard with. `start`: its
 * attributes at a new game, twenty in all, as a Dark Souls class is its starting spread. `weapon`: its blow's own
 * weight, before `scales`, the attributes its attack grows with, each level a share of `LEVEL_UP.attack`.
 */
export const CLASSES: Record<HeroClass, { start: Levels; weapon: number; chain: number; every: number; speed: number; reach: number; shield: boolean; scales: Partial<Record<Attribute, number>>; knockAll?: boolean; pin?: boolean; mend?: number; draw?: Draw; fire?: FireArrow }> = {
  warrior: { start: { vigour: 5, endurance: 4, strength: 2, agility: 2, intelligence: 1, warmth: 3, luck: 3 }, weapon: 6, chain: HERO.chain, every: HERO.every, speed: HERO.speed, reach: 1, shield: true, scales: { strength: 1, agility: 0.5 } },
  // Every thrust throws the foe back, not only the finisher; the most health, slow between blows.
  lancer: { start: { vigour: 8, endurance: 3, strength: 4, agility: 1, intelligence: 0, warmth: 3, luck: 1 }, weapon: 5, chain: 0.9, every: 1.4, speed: 2.5, reach: 1, shield: true, knockAll: true, scales: { strength: 1, vigour: 0.25 } },
  // Shoots from afar, fliers too, the third arrow pinning its mark; the shot held to draw it, and a fire arrow in place of a
  // guard. Reach is paid for in health, a Warrior's less one hit, and a draw any blow breaks.
  archer: { start: { vigour: 3, endurance: 4, strength: 1, agility: 5, intelligence: 1, warmth: 2, luck: 4 }, weapon: 2, chain: 0.8, every: 1.3, speed: 3, reach: 5, shield: false, pin: true, scales: { agility: 1 }, draw: { least: 0.25, full: 1, most: 2.5, reach: 2, stamina: 24, walk: 0.4 }, fire: { burn: 4, tick: 0.5, share: 0.25, stamina: 30, wait: 2 } },
  // Casts from afar, the third prayer mending this much of its own health; the least health, and no guard.
  monk: { start: { vigour: 3, endurance: 4, strength: 0, agility: 2, intelligence: 5, warmth: 4, luck: 2 }, weapon: 1, chain: 0.8, every: 1.3, speed: 2.6, reach: 4, shield: false, mend: 0.1, scales: { intelligence: 0.75 } },
};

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
  minotaur: { hp: 400, attack: 30, every: 2.4, windup: 0.9, poise: true, aggro: 9, leash: 14, speed: 2.0, gold: 150 },
  // The Bull's Wall's boss, after the Taurus Demon: a goblin chief on a war boar, on a wall too narrow to circle. Its
  // moves are BOSS_KITS'; it sees the length of its wall.
  rampartBull: { hp: 260, attack: 24, every: 2.4, windup: 0.85, poise: true, aggro: 10, leash: 40, speed: 2.4, gold: 120 },
  // The Belfry's boss, after the Bell Gargoyles: a stone gargoyle on the bell loft.
  stoneWarden: { hp: 380, attack: 26, every: 2.6, windup: 1.0, poise: true, aggro: 9, leash: 14, speed: 2.0, gold: 160 },
  // The Landing's end, the Cinder Troll in the Bull's Ring: its moves are BOSS_KITS', warned long, to teach the roll.
  troll: { hp: 220, attack: 18, every: 2.0, windup: 0.8, poise: true, aggro: 7, leash: 9, speed: 1.5, gold: 80 },
  // The King's Barrow's hex-priest king, after Gaping Dragon's slowness: the Horned Key.
  barrowKing: { hp: 600, attack: 36, every: 2.6, windup: 1.0, poise: true, aggro: 9, leash: 14, speed: 1.6, gold: 220 },
  // The bosses past the Ember Key, each in an arena of its own; their moves are BOSS_KITS'. The Weaver: the Silk Key.
  weaver: { hp: 460, attack: 23, every: 1.8, windup: 0.6, poise: true, aggro: 9, leash: 16, speed: 2.6, gold: 200 },
  // Optional, asleep on its isle: a beast grown vast on the Hearth's warmth.
  shellBelow: { hp: 720, attack: 42, every: 2.6, windup: 1.3, poise: true, aggro: 9, leash: 16, speed: 1.4, gold: 260 },
  // The last: the Citadel's lord, kept warm by his crown, quick for his weight.
  warlord: { hp: 850, attack: 48, every: 2.0, windup: 0.75, poise: true, aggro: 10, leash: 18, speed: 2.2, gold: 400 },
  oldBamboo: { hp: 520, attack: 32, every: 2.4, windup: 0.9, poise: true, aggro: 9, leash: 16, speed: 2.0, gold: 220 },
  // The Belfry's other gargoyle, woken off the far turret when the Warden is half broken.
  gargoyle: { hp: 120, attack: 14, every: 2.2, windup: 0.7, parry: 0.18, poise: true, aggro: 12, leash: 16, speed: 2.4, gold: 30 },
  // The Rampart Boar's rider, thrown off it at half: a goblin chief afoot.
  boarChief: { hp: 90, attack: 12, every: 2.0, windup: 0.6, parry: 0.14, poise: true, aggro: 12, leash: 40, speed: 2.4, gold: 40 },
  sunSentinel: { hp: 640, attack: 38, every: 2.4, windup: 0.9, poise: true, aggro: 9, leash: 16, speed: 2.0, gold: 280 },
  // Old Bamboo's cubs, called down to fight beside him: not taken, they run at the first blow.
  pandaCub: { flees: true, hp: 30, attack: 6, every: 2.2, windup: 0.6, parry: 0.16, aggro: 7, leash: 14, speed: 2.4, gold: 4 },
};

/** How much harder the rank and file stand the further the land lies from the shore, so they keep pace with the levels
 *  bought on the way. A boss's arena is not listed: bosses climb on their own numbers. */
export const AREA_WEIGHT: Partial<Record<AreaId, number>> = {
  landing: 1,
  harbour: 1,
  burg: 1.1,
  ramparts: 1.2,
  chapel: 1.3,
  emberwood: 1.4,
  saltreach: 1.5,
  crags: 1.6,
  barrowmoor: 1.75,
  undercroft: 1.85,
  deeps: 1.95,
  fen: 2,
  keep: 2.1,
  steps: 2.1,
  hollow: 2.2,
  gilded: 2.25,
  greyfall: 2.4,
};

/** A monster's numbers where it stands: health, blow and gold weighed by its land; a boss's kind never. */
export function weighed(kind: string, stats: FoeStats, area: AreaId): FoeStats {
  const w = BOSS_KITS[kind] ? 1 : (AREA_WEIGHT[area] ?? 1);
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
 *   through it as it passes.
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
}

/** A boss's moves, the seconds it stands open after each, and how it picks the next: by how far off its mark is, what
 *  it did last, whether it rages and what it sees. Below `rage.at` of its health it turns: it stops, roars, takes no
 *  harm for a moment, then opens its second phase with `rage.opener`, winding up in `rage.haste` of the time after;
 *  `rage.look` is the dweller kind it is drawn as from then; `rage.bare`, its shield cast aside.
 *  `stone`: the share of a blow it takes except while it stands open after a move. `wards`: a dweller kind that keeps
 *  it from all harm while any of them stands in its arena. `shield`: a blow from the side it faces is parried, so it is hurt only from behind. */
export interface BossKit {
  moves: Record<string, BossMove>;
  recover: number;
  rage?: { at: number; haste: number; opener?: string; look?: string; bare?: boolean };
  stone?: number;
  wards?: string;
  shield?: boolean;
  /** Its stone skin opens only when a charge leaves it dazed, not after every move. */
  dazedOnly?: boolean;
  /** Asleep at its post until struck: the first blow lands whole and wakes it. */
  sleeps?: boolean;
  /** It comes down from above onto the hero once they near its post, a blow this hard on whoever is still under it. */
  drops?: number;
  /** Stamina drawn a second from a hero within `radius` tiles, and none of it coming back there. */
  drains?: { radius: number; rate: number; raging?: number };
  /** Struck this many times, as in Hollow Knight, it reels: its blow undone, open and hurt in full a moment. */
  stagger?: number;
  pick(distance: number, last: string | null, raging: boolean, sees: BossSight): string | null;
}

/** One of `options` at random, never `last` again while another is left: a boss with a choice, not a loop learnt once. */
export function vary(last: string | null, ...options: string[]): string {
  const fresh = options.filter((o) => o !== last);
  const from = fresh.length ? fresh : options;
  return from[Math.floor(Math.random() * from.length)]!;
}

/** The bosses with moves of their own, after `ATLAS.md`. Tiles, seconds and points. */
export const BOSS_KITS: Partial<Record<string, BossKit>> = {
  // The Cinder Troll, Tidewake's lesson: a club slam on a ground circle, a charge down a line, the outflow's hot
  // water flung to scald, each warned long, and every blow on him lands. Up close he slams and lifts the club again,
  // holding it high before it falls: roll on the fall, not the lift. Right on him he sweeps first. A charge a rock in
  // the Ring stops dead leaves him dazed and open.
  troll: {
    moves: {
      slam: { shape: "mark", windup: 1.0, radius: 1, damage: 16, then: "late" },
      late: { shape: "mark", windup: 1.6, radius: 1, damage: 16 },
      sweep: { shape: "self", windup: 1.1, radius: 2, damage: 14, then: "slam" },
      charge: { shape: "line", windup: 0.9, tiles: 6, width: 1, speed: 10, damage: 14, stun: 2.5 },
      toss: { shape: "scatter", windup: 0.95, patches: 3, radius: 2, damage: 4, burn: 3, tick: 0.6, colour: 0xd8f0ff },
    },
    recover: 1.1,
    drops: 16,
    stagger: 8,
    pick: (d, last) => (d <= 2 ? (last === "late" ? "toss" : d <= 1 ? vary(last, "sweep", "slam") : "slam") : d > 6 ? null : last === "charge" ? "toss" : "charge"),
  },
  // The Ember Bull: his hide turns most of a blow but while he stands spent after a move. A horn swipe up close, a
  // quick hook after it, then a stomp held long round him; from three tiles off a rush that sets the ash alight behind
  // him and leaves him blown, the long opening. Past half he bellows, rushes twice running, and bellows again up close after a second rush.
  minotaur: {
    moves: {
      swipe: { shape: "front", windup: 0.7, radius: 1, damage: 23, then: "hook" },
      hook: { shape: "front", windup: 0.4, radius: 1, damage: 15, then: "stomp" },
      stomp: { shape: "self", windup: 1.3, radius: 2, damage: 25 },
      rush: { shape: "line", windup: 1.0, tiles: 9, width: 1, speed: 11, damage: 28, past: 1, recover: 2, wake: { burn: 6, damage: 6 } },
      again: { shape: "line", windup: 0.7, tiles: 9, width: 1, speed: 13, damage: 28, past: 1, recover: 2.4, wake: { burn: 6, damage: 6 } },
      bellow: { shape: "self", windup: 0.6, radius: 3, damage: 15, then: "stomp" },
      tremor: { shape: "wave", windup: 1.1, radius: 6, speed: 7, damage: 20, colour: 0xff7a3a },
    },
    recover: 0.8,
    rage: { at: 0.5, haste: 0.75, opener: "bellow" },
    stone: 0.3,
    stagger: 10,
    pick: (d, last, raging) =>
      raging && last === "rush"
        ? "again"
        : d <= 1
          ? raging && last === "again" ? "bellow" : vary(last, "swipe", "swipe", "stomp", "tremor")
          : d >= 3 && d <= 9 && last !== "rush" && last !== "again" ? vary(last, "rush", "rush", "tremor") : null,
  },
  // The Rampart Boar: a goblin chief on the garrison's war boar, on a wall three lanes wide. Its hide shrugs off
  // blows but while it stands dazed, and only the parapet dazes it. It charges down one lane, the chief hauls it
  // round to charge again where the hero went, then calls the goblins' cannons down while it turns: one string. Up
  // close it gores and bucks late. Past the line the boar throws him: the chief fights on afoot, and the boar,
  // riderless, charges and doubles back at once, quicker, with no cannons.
  rampartBull: {
    moves: {
      gore: { shape: "front", windup: 0.7, radius: 1, damage: 20, then: "buck" },
      buck: { shape: "self", windup: 1.2, radius: 1, damage: 16 },
      charge: { shape: "line", windup: 1.0, tiles: 14, width: 1, speed: 14, damage: 26, past: 3, stun: 2.5, then: "wheel" },
      wheel: { shape: "line", windup: 0.45, tiles: 14, width: 1, speed: 16, damage: 22, past: 3, stun: 2.5, then: "cannons" },
      cannons: { shape: "scatter", windup: 1.4, patches: 6, radius: 3, damage: 18 },
      bolt: { shape: "line", windup: 0.8, tiles: 14, width: 1, speed: 16, damage: 24, past: 3, stun: 2.5, then: "back" },
      back: { shape: "line", windup: 0.4, tiles: 14, width: 1, speed: 16, damage: 22, past: 3, stun: 2.5, recover: 1.6 },
      throw: { shape: "summon", windup: 0.5, damage: 0, summon: { kind: "boarChief", n: 1, cap: 1 } },
    },
    recover: 1.1,
    rage: { at: 0.6, haste: 0.7, opener: "throw", look: "pig" },
    stone: 0.1,
    dazedOnly: true,
    pick: (d, last, raging) => (d <= 1 && last !== "buck" ? "gore" : raging ? "bolt" : "charge"),
  },
  // The Stone Warden: a gargoyle on the bell loft, its skin stone: a blow takes a fifth off it but while it stands open
  // after a move. It comes down off the bell's frame onto whoever walks in. Up close its wings beat twice, then it
  // rises and crashes down on the mark late; a step off, the bell tolls round it, safe only hugging it or past the
  // ring; further, it dives the length of the loft; and it shakes the roof's stones down. Past half its mate wakes on
  // the far turret and it keeps to the air: it dives and brings the roof down after every dive. The bell itself,
  // struck, dazes stone.
  stoneWarden: {
    moves: {
      buffet: { shape: "self", windup: 0.7, radius: 1, damage: 18, then: "beat" },
      beat: { shape: "self", windup: 0.4, radius: 1, damage: 12, then: "crash" },
      crash: { shape: "mark", windup: 1.5, radius: 1, damage: 22 },
      toll: { shape: "ring", windup: 1.2, inner: 2, radius: 3, damage: 20 },
      dive: { shape: "line", windup: 0.9, tiles: 8, width: 1, speed: 16, flies: true, damage: 22 },
      swoop: { shape: "line", windup: 0.8, tiles: 8, width: 1, speed: 18, flies: true, damage: 22, then: "rubble" },
      rubble: { shape: "scatter", windup: 1.5, patches: 7, radius: 4, damage: 16 },
      mate: { shape: "summon", windup: 0.6, damage: 0, summon: { kind: "gargoyle", n: 1, cap: 1 } },
    },
    recover: 1.6,
    rage: { at: 0.5, haste: 0.8, opener: "mate" },
    stone: 0.2,
    drops: 20,
    stagger: 10,
    pick: (d, last, raging) =>
      d <= 1
        ? last === "crash" ? (raging ? "swoop" : "toll") : vary(last, "buffet", "buffet", "toll")
        : d <= 3 && !raging
          ? vary(last, "toll", "dive")
          : d <= 8 ? (raging ? vary(last, "swoop", "swoop", "rubble") : vary(last, "dive", "rubble")) : "rubble",
  },
  // The Barrow King: the eldest barrow-warden in an old king's bone face, and no blade bites him while the grave
  // totems round his hall stand. A curse bursts under the mark and again where the hero went, grave fire runs the
  // ground from him to it and burns on, and he raises the barrow's dead; and while a totem lies broken and one of his
  // dead stands, he sends it to stand the totem up again: cut the dead down before he does. Past his line he sings a
  // dirge, raises more, and after the second curse holds a doom over the mark a long while before it falls.
  barrowKing: {
    moves: {
      hex: { shape: "mark", windup: 1.0, radius: 1, damage: 29, colour: 0x9a6ae0, then: "rehex" },
      rehex: { shape: "mark", windup: 0.45, radius: 1, damage: 18, colour: 0x9a6ae0 },
      curse: { shape: "mark", windup: 0.9, radius: 1, damage: 29, colour: 0x9a6ae0, then: "recurse" },
      recurse: { shape: "mark", windup: 0.45, radius: 1, damage: 18, colour: 0x9a6ae0, then: "doom" },
      doom: { shape: "mark", windup: 1.8, radius: 2, damage: 31, colour: 0x9a6ae0 },
      gravefire: { shape: "trail", windup: 1.1, damage: 8, burn: 5, tick: 0.6, colour: 0x7cf0b0 },
      raise: { shape: "summon", windup: 1.4, damage: 0, summon: { kind: "skull", n: 2, cap: 3 } },
      rouse: { shape: "mark", windup: 2.2, radius: 0, damage: 0, revive: "graveTotem", colour: 0x8cf0b4 },
      dirge: { shape: "summon", windup: 0.8, damage: 0, summon: { kind: "skull", n: 3, cap: 4 } },
      wail: { shape: "wave", windup: 1.2, radius: 7, speed: 5, damage: 18, colour: 0x9a6ae0 },
    },
    recover: 1.2,
    rage: { at: 0.66, haste: 0.75, opener: "dirge" },
    wards: "graveTotem",
    stagger: 12,
    pick: (d, last, raging, sees) =>
      sees.fallen > 0 && sees.adds > 0 && last !== "rouse"
        ? "rouse"
        : d > 9
          ? null
          : last === "rehex" || last === "doom"
            ? raging ? vary(last, "raise", "wail") : "gravefire"
            : last === "gravefire" || last === null || (sees.fallen > 0 && sees.adds === 0)
              ? "raise"
              : raging ? vary(last, "curse", "curse", "wail") : vary(last, "hex", "hex", "gravefire"),
  },
  // The Weaver, after Quelaag: quick and often, and her hide turns most of a blow but where she lands from a leap or a
  // pounce, spent. She strings webs that hold whoever stands in them and leaps after them, and pounces on whoever
  // they hold, over anything; she bites twice up close and then holds the third. Past her line she hangs the whole
  // cavern with silk, bites no more, and only weaves and pounces.
  weaver: {
    moves: {
      bite: { shape: "front", windup: 0.6, radius: 1, damage: 21, then: "nip" },
      nip: { shape: "front", windup: 0.4, radius: 1, damage: 13, then: "fang" },
      fang: { shape: "front", windup: 1.2, radius: 1, damage: 26 },
      leap: { shape: "line", windup: 0.8, tiles: 7, width: 1, speed: 18, flies: true, damage: 23, recover: 1.6 },
      pounce: { shape: "line", windup: 0.5, tiles: 9, width: 1, speed: 22, flies: true, damage: 34, recover: 1.8 },
      web: { shape: "scatter", windup: 1.0, patches: 6, radius: 3, damage: 0, burn: 8, tick: 1, snare: 0.4, colour: 0xf0ece0, then: "leap" },
      shroud: { shape: "scatter", windup: 1.0, patches: 14, radius: 5, damage: 0, burn: 10, tick: 1, snare: 0.4, colour: 0xf0ece0 },
      brood: { shape: "summon", windup: 1.2, damage: 0, summon: { kind: "spider", n: 3, cap: 4 } },
    },
    recover: 0.4,
    rage: { at: 0.4, haste: 0.75, opener: "shroud" },
    stone: 0.3,
    stagger: 9,
    pick: (d, last, raging, sees) =>
      sees.snared && last !== "pounce" && d <= 9
        ? "pounce"
        : raging
          ? last === "leap" ? "shroud" : last === "shroud" && sees.adds === 0 ? "brood" : vary(last, "web", "web", "pounce")
          : d <= 1
            ? last === "fang" ? "web" : vary(last, "bite", "bite", "web")
            : last === "leap" && sees.adds === 0 ? "brood" : vary(last, "web", "leap"),
  },
  // The Shell Below, asleep on its isle: the first blow on it lands whole and wakes it, and after that no blade gets
  // through its shell but while it lies flipped. It bites, snaps again, then rears and stamps the isle late, and it
  // draws in and spins down a line; a stone tree or the lake stops the spin and turns it on its back, belly up and
  // open. Past its line it spins twice running.
  shellBelow: {
    moves: {
      bite: { shape: "front", windup: 0.9, radius: 1, damage: 34, then: "snap" },
      snap: { shape: "front", windup: 0.45, radius: 1, damage: 23, then: "stamp" },
      stamp: { shape: "self", windup: 1.5, radius: 2, damage: 29 },
      spin: { shape: "line", windup: 1.2, tiles: 10, width: 3, speed: 13, damage: 36, stun: 3.5 },
      respin: { shape: "line", windup: 0.7, tiles: 10, width: 3, speed: 15, damage: 36, stun: 3.5 },
    },
    recover: 1.2,
    rage: { at: 0.6, haste: 0.8, opener: "stamp" },
    stone: 0,
    dazedOnly: true,
    sleeps: true,
    pick: (d, last, raging) =>
      raging && last === "spin" ? "respin" : d <= 1 ? vary(last, "bite", "bite", "stamp") : d <= 2 ? "stamp" : d <= 10 ? "spin" : null,
  },
  // The Grey Warlord, the last: his crown drinks the warmth from whoever stands near him, so the hero's stamina bleeds
  // away beside him and does not come back there: strike and get out. His mail turns most of a blow but after the
  // crown comes down, the last of each string: a cleave, a second, then the crown brought down late; or a lunge to the
  // mark and the crown after it. The Grey run along the ground, lying long, so the hall closes in. Past his line the
  // cold rings out round him, the crown drinks from further off, and after each crown falls his taken garrison comes.
  warlord: {
    moves: {
      cleave: { shape: "front", windup: 0.7, radius: 2, damage: 45, then: "backhand" },
      backhand: { shape: "front", windup: 0.45, radius: 2, damage: 29, then: "crown" },
      crown: { shape: "mark", windup: 1.3, radius: 1, damage: 48, recover: 1.8 },
      lunge: { shape: "line", windup: 0.8, tiles: 7, width: 1, speed: 16, damage: 42, past: 1, then: "crown" },
      grey: { shape: "trail", windup: 1.0, damage: 11, burn: 16, tick: 0.6, colour: 0x9c9fa8 },
      cold: { shape: "ring", windup: 1.0, inner: 1, radius: 3, damage: 32, colour: 0x9c9fa8 },
      legion: { shape: "summon", windup: 1.0, damage: 0, summon: { kind: "taken", n: 3, cap: 4 } },
      frost: { shape: "wave", windup: 0.9, radius: 7, speed: 8, damage: 32, colour: 0x9c9fa8 },
    },
    recover: 0.4,
    rage: { at: 0.7, haste: 0.7, opener: "cold" },
    stone: 0.35,
    drains: { radius: 2, rate: 18, raging: 3 },
    stagger: 14,
    pick: (d, last, raging, sees) =>
      raging && last === "crown" && sees.adds === 0
        ? "legion"
        : d <= 2
          ? last === "crown" ? (raging ? vary(last, "grey", "frost") : "grey") : "cleave"
          : last === "crown" || d > 8 ? "grey" : raging ? vary(last, "lunge", "lunge", "frost") : "lunge",
  },
  // Old Bamboo, the pandas' grandsire on the Tinker Peak: his fur turns most of a blow but while he sits to eat. He
  // swats and belly-slams late after it, he rolls and rolls back and slams, he hurls bamboo, and after it he sits down
  // to eat, mending as he chews, open, until a blow startles him out of it. His cubs are not taken: struck once, they
  // run. Past half he shakes the peak, calls the cubs back, and hurls twice before he eats.
  oldBamboo: {
    moves: {
      swat: { shape: "front", windup: 0.6, radius: 1, damage: 23, then: "slam" },
      slam: { shape: "self", windup: 1.4, radius: 2, damage: 32 },
      roll: { shape: "line", windup: 1.0, tiles: 8, width: 2, speed: 12, damage: 32, then: "tumble" },
      tumble: { shape: "line", windup: 0.45, tiles: 8, width: 2, speed: 12, damage: 26, then: "slam" },
      toss: { shape: "scatter", windup: 1.1, patches: 4, radius: 2, damage: 20 },
      hail: { shape: "scatter", windup: 1.0, patches: 6, radius: 3, damage: 20, then: "toss" },
      eat: { shape: "self", windup: 0.6, radius: 0, damage: 0, recover: 4, feeds: 16, colour: 0x8cd080 },
      quake: { shape: "self", windup: 0.9, radius: 3, damage: 26 },
      cubs: { shape: "summon", windup: 1.2, damage: 0, summon: { kind: "pandaCub", n: 3, cap: 3 } },
    },
    recover: 0.5,
    rage: { at: 0.5, haste: 0.75, opener: "quake" },
    stone: 0.25,
    stagger: 10,
    pick: (d, last, raging, sees) =>
      last === null || (raging && last === "quake" && sees.adds === 0)
        ? "cubs"
        : last === "toss"
          ? "eat"
          : last === "slam" || d > 8
            ? raging ? "hail" : "toss"
            : d <= 1 ? (raging ? vary(last, "swat", "swat", "quake") : "swat") : vary(last, "roll", "roll", "toss"),
  },
  // The Sun Sentinel, Sunhold's hall guard: its shield turns every blow from the side it faces, so it is beaten
  // from behind. A thrust that runs it past the mark (turn and strike), a shield bash twice and a sunburst held late
  // in a ring round it, and sunfire falling to burn before it thrusts. Past its line it throws the shield down: every
  // blow lands now, but it comes quicker, thrusts and turns to thrust back at once, and flares round it up close.
  sunSentinel: {
    moves: {
      thrust: { shape: "line", windup: 0.9, tiles: 6, width: 1, speed: 22, damage: 38, past: 2 },
      bash: { shape: "front", windup: 0.6, radius: 1, damage: 26, then: "rebash" },
      rebash: { shape: "front", windup: 0.4, radius: 1, damage: 17, then: "sunburst" },
      sunburst: { shape: "ring", windup: 1.4, inner: 2, radius: 4, damage: 32, colour: 0xffe080 },
      sunfire: { shape: "scatter", windup: 1.2, patches: 5, radius: 3, damage: 9, burn: 3, tick: 0.5, colour: 0xffd040, then: "thrust" },
      lance: { shape: "line", windup: 0.8, tiles: 6, width: 1, speed: 22, damage: 38, past: 2, then: "back" },
      back: { shape: "line", windup: 0.45, tiles: 6, width: 1, speed: 22, damage: 32, past: 2, recover: 1.6 },
      flare: { shape: "self", windup: 0.7, radius: 3, damage: 26, colour: 0xffe080 },
      dawn: { shape: "wave", windup: 1.0, radius: 7, speed: 8, damage: 29, colour: 0xffe080 },
    },
    recover: 1.4,
    rage: { at: 0.35, haste: 0.6, opener: "flare", bare: true },
    shield: true,
    stagger: 10,
    pick: (d, last, raging) =>
      raging
        ? d <= 2 && last !== "flare" ? "flare" : last === "back" ? vary(last, "sunfire", "dawn") : vary(last, "lance", "lance", "dawn")
        : d <= 2 ? (last === "sunburst" ? "thrust" : vary(last, "bash", "bash", "sunburst")) : last === "thrust" ? "sunfire" : d <= 6 ? vary(last, "thrust", "thrust", "sunfire") : "sunfire",
  },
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
      return round(self, move.radius ?? 5, (x, y) => x !== 0 || y !== 0);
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

/** A bow drawn and held: let go before `least` seconds it is a plain shot; after, the arrow's blow grows to `most`
 *  times a plain one at `full` seconds, which also flies `reach` tiles further, throws its mark back and pins it.
 *  Loosing costs `stamina`; drawn, the hero walks at `walk` of its pace. */
export interface Draw {
  least: number;
  full: number;
  most: number;
  reach: number;
  stamina: number;
  walk: number;
}

/** An arrow loosed alight: a plain shot's blow where it lands, and the ground round it burning `burn` seconds, every
 *  `tick` seconds hurting a monster stood in it `share` of that blow. It costs `stamina`, then `wait` times the
 *  finisher's recovery before the next shot. */
export interface FireArrow {
  burn: number;
  tick: number;
  share: number;
  stamina: number;
  wait: number;
}

/** How far a bow held `held` seconds is drawn, 0 to 1; 0 below its least, a plain shot. */
export function drawn(draw: Draw, held: number): number {
  return held < draw.least ? 0 : Math.min(1, held / draw.full);
}

/** A drawn arrow's blow: a plain one's `attack` grown with the draw. */
export function drawnBlow(draw: Draw, attack: number, held: number): number {
  return Math.round(attack * (1 + (draw.most - 1) * drawn(draw, held)));
}

/** Seconds until the hero can swing again after swing `step`: quick between the first two, a longer recovery after the
 *  finisher; `swing` is the kit's share of that wait. */
export function swingWait(step: number, cls: HeroClass = "warrior", swing = 1): number {
  return (step >= 3 ? CLASSES[cls].every : CLASSES[cls].chain) * swing;
}

/**
 * A strong attack, L, after the Souls games: always there, paid in `stamina` times a swing's cost. A longer swing
 * landing `hit` seconds in at `blow` times a swing's weight, then `wait` times the finisher's recovery. Once begun it
 * is committed, and a blow taken before it lands does not stop it. It breaks any wind-up but a boss's, poise or none,
 * and counts `stagger` blows toward a reel.
 */
export const HEAVY = { blow: 2, hit: 0.5, stamina: 1.6, wait: 1.5, stagger: 2 } as const;

/** Only a class with a blade in hand and a shield on the arm swings heavy; a bow draws and a prayer is cast instead. */
export function canHeavy(cls: HeroClass): boolean {
  return CLASSES[cls].shield;
}

/** Stamina a strong attack costs, from a swing's. */
export function heavyCost(swing: number): number {
  return Math.round(swing * HEAVY.stamina);
}

/** A heavy blow's weight, from a swing's `attack`. */
export function heavyBlow(attack: number): number {
  return Math.round(attack * HEAVY.blow);
}

/** Seconds until the hero can swing again after a heavy blow; `swing` is the kit's share of that wait. */
export function heavyWait(cls: HeroClass, swing = 1): number {
  return CLASSES[cls].every * HEAVY.wait * swing;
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
/** A weapon in place of the class's own: its blow before `scales`, its share of the class's swing wait, its reach. */
export interface Arms {
  attack: number;
  swing: number;
  reach: number;
  scales: Partial<Record<Attribute, number>>;
}
/** What the captain wears, by name; no weapon is the class's own. */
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

export const NO_LEVELS: Levels = { vigour: 0, endurance: 0, strength: 0, agility: 0, intelligence: 0, warmth: 0, luck: 0 };
/**
 * What one level adds: Vigour health, Endurance stamina, the class's `scales` attack, Agility a quicker swing and a
 * cheaper roll, Warmth healing per ember, Luck gold and trade goods. Past `SOFT_CAP` in an attribute, half as much.
 */
export const LEVEL_UP = { hp: 10, stamina: 10, attack: 2, swing: 0.015, roll: 0.5, flask: 4, greed: 0.05, find: 0.05 } as const;
export const SOFT_CAP = 20;
/** The numbers at nothing in their attribute, so a Warrior's start is `HERO`'s. */
const BASE = { hp: 50, stamina: 60, flask: 28, roll: 23 } as const;

/** A class's attributes: its start and the levels bought on top. */
export function attributes(cls: HeroClass, bought: Levels = NO_LEVELS): Levels {
  return Object.fromEntries(ATTRIBUTES.map((a) => [a, CLASSES[cls].start[a] + bought[a]])) as Levels;
}
/** Agility's floor: a swing never under this share of its wait, a roll never under this much stamina. */
const QUICKEST = { swing: 0.7, roll: 12 } as const;

/** Levels as a save kept them: one from before the seven kept three, by what each raised. */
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
  "Smoked Haunch": { cost: 250, adds: { hp: 25 }, about: "Salt meat, hung a winter over the harbour fire at Lanternport. Raises the bearer's health. No ship has put in for three winters, and nobody asks what the meat was." },
  "Ember Shard": { cost: 300, adds: { flasks: 1 }, about: "A splinter of Lanternport's fire, which Old Ferrow has never let go out. One more ember to carry. The fire was old before the Grey came, and nobody remembers who lit it." },
  "Brenna's Edge": { cost: 400, adds: { attack: 3 }, about: "An edge ground onto the blade by Brenna the Smith. Every blow bites deeper. She will not say what she ground it on." },
  "Keener Edge": { cost: 800, adds: { attack: 3 }, needs: "Brenna's Edge", about: "Brenna's edge, honed again once the Stone Warden fell silent on the bell roof. Bites deeper than the first. She says the stone taught it something." },
  "Grey-Iron Edge": { cost: 1200, adds: { attack: 4 }, needs: "Keener Edge", about: "Brenna's edge, laid in iron from a chapel bell and quenched cold. Bites deeper still. What it cuts does not quite mend." },
  "Pine Resin": { cost: 450, adds: { flask: 15 }, about: "Pine sap from the Emberwood, boiled thick and rubbed into the embers. Each ember heals more. The pines stand only on the wood's west edge now; the rest went to jungle." },
  "Banded Shield": { cost: 600, adds: { block: -0.36 }, about: "Oak bound in iron bands, the shield of Highward's watch. A blow taken on it costs less stamina. The watch held the wards behind these, until the wards fell one by one." },
  "Kindled Shard": { cost: 900, adds: { flasks: 1 }, about: "A shard of the fire the Ember Bull lay on, burning again now it is gone. One more ember to carry. The horned have no need of fire, and yet the bull lay on one." },
  "Prospector's Purse": { cost: 500, adds: { greed: 0.25 }, about: "The purse of a prospector who went into the hills and did not come back. More gold from the fallen. It is never quite full, and coin finds its way in." },
  "Gnome Powder": { cost: 500, adds: { attack: 2 }, about: "Nim's blasting powder, rubbed into the edge. Every blow bites deeper, with a crack. The gnomes below made it for Sunhold's works, and were paid in the leavings." },
  "Tinker's Buckler": { cost: 700, adds: { block: -0.24 }, about: "Brass plates riveted on springs by Nim the Tinker. A blow taken on it costs little stamina. It rings when struck, and the arm hardly knows." },
  // Given by the folk, or sold once their questline goes the hard way; a cost of nothing is never sold.
  "The Forty's Banner": { cost: 0, adds: { hp: 40 }, about: "The banner of Sergeant Corwin's forty, kept dry under the one who ran. Raises the bearer's health. Corwin has found thirty-nine of them. He is still looking for the fortieth." },
  "Ansel's Edge": { cost: 700, adds: { attack: 2 }, about: "The second of two edges Ansel of the Wall paid Brenna for. Every blow bites deeper. He came back for the first one, at last." },
  "The Thrown Coin": { cost: 0, slot: "charm", adds: { greed: 0.25 }, about: "A coin thrown down the Old Well, to see who would come after. More gold from the fallen. Nobody climbs back up the well. That is its rule." },
  "Smuggler's Coat": { cost: 400, adds: { hp: 25 }, about: "A smuggler's coat, sold by Jory. Raises the bearer's health. Its last wearer swore he swapped for it deeper in. Nobody deeper in ever swapped a thing." },
  "Sister's Candle": { cost: 600, adds: { flask: 15 }, about: "A candle of the Order, burned down a winter of nights at Mother Ysolde's fire. Each ember heals more. She lit one each night long after the praying stopped." },
  "Hollow Water": { cost: 0, adds: { flasks: 1 }, about: "Water from the lake at the bottom of the world, warm as a hand. One more ember to carry, and it will not go out. The Pilgrims drink nothing else. Old Ferrow would not." },
  "Digger's Torch": { cost: 500, adds: { greed: 0.25 }, about: "A goblin's pit torch, lit forty seasons and never let out. More gold from the fallen. The digging was paid for at last, and gold still follows the light." },
  "Stilled Bell": { cost: 0, slot: "charm", adds: { flask: 15 }, about: "A handbell of the Stilled, rung to quiet the warm ones. Each ember heals more. Rung over an ember, it quiets a wound instead." },
  "Mum's Bread": { cost: 0, adds: { hp: 20 }, about: "Bread from Penny's mum, baked in an east lane oven that sat cold a long while. Raises the bearer's health. Mostly ash. Eaten anyway." },
  "Salt-Glass Lantern": { cost: 600, adds: { flasks: 1 }, about: "A lantern blown on the salt coast, the glass thick as a thumb. One more ember to carry. It came in on the first ship to put in for three winters." },
  "Hollis's Gaff": { cost: 0, adds: { attack: 3 }, about: "Hollis the Castaway's fishing gaff, its hook filed to an edge. Every blow bites deeper. Lent, not given: the sea wants it back past the Ring." },
  "Wheel Cog": { cost: 0, slot: "charm", adds: { stamina: 20 }, about: "A cog off the lift wheel, worn bright by Old Bamboo's feet. Raises the bearer's stamina. Carried, it seems to keep turning." },
  // Worn, not kept: a weapon in the hand, a coat on the back. Brenna's forge yard.
  "Watch Hanger": { cost: 350, slot: "weapon", adds: {}, arms: { attack: 5, swing: 0.85, reach: 1, scales: { agility: 1, strength: 0.25 } }, about: "A short sword of the Ward's watch, light in the hand. Quick to swing, and it grows with agility. Brenna found a rack of them in the Garrison, and no hands to go with them." },
  "Bearded Axe": { cost: 600, slot: "weapon", adds: {}, arms: { attack: 9, swing: 1.25, reach: 1, scales: { strength: 1.25 } }, about: "A woodcutter's axe off the Coppice, the beard ground to an edge. Slow to swing, every blow deep, and it grows with strength. The Keepers still cut with its brothers, and did not ask for this one back." },
  "Rampart Bill": { cost: 800, slot: "weapon", adds: {}, arms: { attack: 7, swing: 1.2, reach: 2, scales: { strength: 1, vigour: 0.25 } }, about: "A hook on a pole, the watch's weapon on the Ramparts. Strikes a step further off, slow to swing. The wall was held with these, until there was no watch left to hold them." },
  "Quilted Jack": { cost: 300, slot: "armour", adds: { hp: 15, weight: 0.1 }, about: "Linen stitched thick over wool, a watchman's coat. Raises health, and weighs little. It was cut for a broader man." },
  "Keeper's Mail": { cost: 900, slot: "armour", adds: { hp: 40, weight: 0.3 }, about: "Iron rings riveted shut at Brenna's anvil, one at a time. Raises health a good deal; rolls come slower, and the breath after them. She made it for a Keeper who never came to fetch it." },
  // The gifts: one picked at a new game's start, come ashore with the captain; never sold.
  "Drowned Locket": { cost: 0, slot: "charm", adds: { hp: 20 }, about: "A locket come ashore, salt in the hinge. Raises the bearer's health. Whose face was in it, the sea kept. It still sits warm against the chest." },
  "Notched Whetstone": { cost: 0, slot: "charm", adds: { attack: 2 }, about: "A whetstone worn hollow by a hand that is not the bearer's. Every blow bites deeper. Whose hand, the sea kept." },
  "Tinder Tin": { cost: 0, slot: "charm", adds: { flasks: 1 }, about: "A tin shut tight before the ship went down, the coal in it kept dry. One more ember to carry. It smells of the sea." },
  "Gull-Picked Purse": { cost: 0, slot: "charm", adds: { greed: 0.25 }, about: "A purse come ashore empty; the gulls had the coins. More gold from the fallen. It has a knack for filling again." },
  "Pitch Oil": { cost: 250, slot: "oil", adds: {}, bane: { family: "goblin", share: 0.3 }, about: "Pitch boiled thin and worked into the edge. Bites deeper into goblins. They grease their hides against the cold, and pitch cuts grease." },
  "Hunter's Oil": { cost: 300, slot: "oil", adds: {}, bane: { family: "beast", share: 0.3 }, about: "Bear fat and pine smoke, a trapper's oil. Bites deeper into beasts. The trappers stopped coming down for it three winters ago." },
  "Grave Oil": { cost: 350, slot: "oil", adds: {}, bane: { family: "dead", share: 0.3 }, about: "The oil the barrow-diggers rubbed into their spades. Bites deeper into the dead. Jory says the diggers never needed it twice." },
  "Salt Oil": { cost: 400, slot: "oil", adds: {}, bane: { family: "taken", share: 0.3 }, about: "Brine boiled down to an oil, white at the rim. Bites deeper into the Grey's own. Salt holds against the Grey; nobody in Lanternport can say why." },
} as const satisfies Record<string, { cost: number; adds: Partial<Kit>; needs?: string; slot?: Slot; arms?: Arms; bane?: Bane; about: string }>;
export type ItemName = keyof typeof ITEMS;
/** The gifts a new game offers: one taken ashore, kept for the run. */
export const GIFTS: readonly ItemName[] = ["Drowned Locket", "Notched Whetstone", "Tinder Tin", "Gull-Picked Purse"];
/** Lent on the Landing, to learn the sack on: gone once the captain is ashore past the Ring. */
export const LENT: readonly ItemName[] = ["Hollis's Gaff"];

/**
 * Trade goods: what a felled monster of a kind in `from` leaves beside its gold, one time in `1 / chance`. Picked up
 * with E, carried by the count, and sold to `buyer`, the one merchant whose trade it is, for `worth` gold each.
 */
export const LOOT = {
  "Scrap Iron": { worth: 10, buyer: "brenna", from: ["torch", "spear", "taken"], chance: 0.35, about: "Iron off a digger or one of the taken, pitted and bent out of true. Brenna buys it by weight, for the forge. Some of it was a soldier's, once." },
  "Spider Silk": { worth: 8, buyer: "mags", from: ["spider"], chance: 0.4, about: "A hank of web, tougher than net twine. Mags buys it, and the fishers buy it off her. Nobody in Lanternport asks how big the spider was." },
  "Scaled Hide": { worth: 9, buyer: "mags", from: ["lizard", "snake"], chance: 0.35, about: "A hide in scales, off the fen, stiff with salt. Mags buys it for boot soles. She calls it snakeskin, whatever it came off." },
  "Stolen Ring": { worth: 20, buyer: "jory", from: ["thief"], chance: 0.3, about: "A ring a thief took off someone else's hand. Jory buys it and never asks whose. Most of the hands are cold now." },
  "Grave Beads": { worth: 12, buyer: "jory", from: ["skull"], chance: 0.3, about: "Beads strung on gut, off the dead that walk the barrows. Jory buys them. He will not say who for." },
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

/** The weapon `cls` fights with: the one worn, if owned and the class holds a blade; else the class's own. */
function armsOf(cls: HeroClass, worn: Worn, bought: ReadonlySet<string>): Arms {
  const own = CLASSES[cls];
  const w = worn.weapon && bought.has(worn.weapon) && own.shield ? (ITEMS[worn.weapon as ItemName] as { arms?: Arms }).arms : undefined;
  return w ?? { attack: own.weapon, swing: 1, reach: own.reach, scales: own.scales };
}

/** Stamina a swing costs, after the Souls games: a slower blade costs more, so no weapon wins on damage a bar of
 *  stamina. A bow's shot or a prayer costs a plain swing. */
export function swingCost(cls: HeroClass, worn: Worn = NOTHING_WORN, bought: ReadonlySet<string> = new Set()): number {
  const own = CLASSES[cls];
  return own.shield ? Math.round(((STAMINA.swing * own.chain) / HERO.chain) * armsOf(cls, worn, bought).swing) : STAMINA.swing;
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

/** The player's numbers from their class's attributes, the levels bought on them, and the goods bought and worn. */
export function kit(bought: ReadonlySet<string>, levels: Levels = NO_LEVELS, cls: HeroClass = "warrior", worn: Worn = NOTHING_WORN): Kit {
  const at = attributes(cls, levels);
  const worth = (a: Attribute) => Math.min(at[a], SOFT_CAP) + Math.max(0, at[a] - SOFT_CAP) / 2;
  const arms = armsOf(cls, worn, bought);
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
    for (const [stat, n] of Object.entries(item.adds) as [keyof Kit, number][]) k[stat] += n;
  }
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
export const PARRY = { window: 0.2, mash: 0.5, open: 1.4, riposte: 2.5, stagger: 2 } as const;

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
