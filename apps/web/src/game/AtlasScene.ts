import { journeyStorage, setRest } from "../shared/journey";
import { type Trial } from "./trials";
// The Atlas: Aurum in three tiers, drawn with the war map's
// autotiler and dressed area by area. Each tier renders to its own camera and
// shows alone: the sky over its cloud bank, the Surface on the sea, the
// Underneath as rock with its caverns lit. Lifts join the tiers where they
// stand, and a click on one rides it. On an area map the hero walks and fights, the camera held on it; dev mode
// frees the camera over the whole map.

import { BEAST, EP } from "./beasts";
import {
  AREAS,
  DESCENTS,
  SEA_MOUTH,
  AREA_CODE,
  ATTRIBUTES,
  COMPANIONS,
  LANE_HOUSE,
  NOTICES,
  QUESTS,
  stepNotice,
  noticeState,
  clueShown,
  beastOut,
  type NoticeState,
  type Notice,
  companionOf,
  companionPlan,
  foeTarget,
  fogEntry,
  mendTarget,
  willWalk,
  TIERS,
  MAPPED_AREAS,
  areaMap,
  playMap,
  SANCTUARIES,
  mapCell,
  savedCell,
  districtOf,
  fireName,
  FINDS,
  FIRES,
  FOES,
  REST_CLEAR,
  BOSS_KITS,
  bossAim,
  bossStep,
  bossWindupMs,
  stepsFrom,
  type BossMove,
  type Note,
  GOLD_STONE,
  HERO,
  attributes,
  ITEMS,
  GIFTS,
  LENT,
  kit,
  slotOf,
  toggleWorn,
  wearIfFree,
  WEIGHT,
  type Worn,
  type Slot,
  xpLevel,
  xpAt,
  killXp,
  statsOf,
  weighed,
  heroLevel,
  savedLevels,
  type Levels,
  onOffer,
  type ItemName,
  type Kit,
  NPCS,
  PACE,
  breaksWindup,
  mayEngage,
  SECOND,
  secondNext,
  type SecondBlow,
  STAMINA,
  BLOW, FLURRY, flurryFor, POISE, poiseBack,
  bodily,
  RECKONING,
  RECKONINGS,
  reckoningDue,
  reckoningRow,
  reckoningStep,
  PARRY,
  SKILLS,
  SPIRIT,
  TAUGHT,
  knows,
  type Special,
  CHARGE,
  chargeLevel,
  skillFor,
  type Skill,
  SLIP,
  slips,
  COUNTER,
  parries,
  block,
  canAct,
  recover,
  spend,
  canReach,
  clearLine,
  clearShot,
  TALK_RANGE,
  canStep,
  comboStep,
  drink,
  swingWait,
  HEAVY,
  STRIKES,
  type Strike,
  strikeFor,
  titleOf,
  baneOf,
  bites,
  chosenDeed,
  type Deed,
  standings,
  rankIn,
  price,
  greeting,
  noticeFacts,
  RANKS,
  OFF,
  HOLDS,
  type Hold,
  bestiaryPage,
  heavyBlow,
  heavyCost,
  heavyWait,
  nextTalk,
  talkKey,
  visiting,
  whereabouts,
  findRoute,
  wayOn,
  foeIntent,
  smoothPath,
  groundColours,
  struck,
  throughGuard,
  swingCost,
  tileDistance,
  atlasMap,
  footprint,
  shown,
  PEBBLE,
  solidCells,
  inGate,
  useIsland,
  type AreaId,
  type AreaMap,
  type Arena,
  type District,
  type AtlasMap,
  type AtlasTier,
  type BandOrder,
  type Cell,
  type CompanionKind,
  type CompanionStats,
  type Dweller,
  LOOT,
  lootDrop,
  type LootName,
  type FoeStats,
  type GateKind,
  sameCell,
  type Npc,
  type Voice,
  type Placed,
  type TierId,
  type Whereabouts,
  type WorldFlag,
  MOVED,
} from "@greyfall/engine";
import * as Phaser from "phaser";

import { BUILDINGS, DECOR, packUrl } from "./art";
import { DPR, startGame } from "./boot";
import { contact, release, shatter, slash } from "./bossEffects";
import { POSES, RAISE, RUN_ON, spent, type Blade } from "./heroPoses";
import { drawCaverns } from "./cavernArt";
import { drawSunhold, plank } from "./sunholdArt";
import { skyLandmark } from "./skyLandmarks";
import { CELL, buildMap, loadGroundColours, trailTiles } from "./islandMap";
import { gives, sackItem } from "./goods";
import { ITEM_ICON } from "./itemIcons";
import { runDeath, runEnter, runFelled, runKill, runOff, runTick } from "./runlog";
import { STRAT_COLS, STRAT_ROWS, at, clearOfHigher, climbsStair, findPath, isForest, isLand, isSlope, isWalkable, level, stairLean } from "./stratMap";
import { DEPTH, addDecor, pageVeil, loadTerrain, prepareTerrain, standing } from "./terrain";
import { HAND } from "./ui";
import { BLOCK, BONES, BOSS_MUSIC, CLASH, CLICK, COINS, CONFIRM, CRACKLE, DASH, ERROR, FALL, GLASS, GUARD, GUARD_BREAK, HERALD, HIT, HURT, LATCH, LEATHER, LIT, loop, ONWARD, PAGE, play, STEP, swell, SWING, TROLL_CHARGE, TROLL_DAZED, TROLL_FALL, TROLL_GROWL, TROLL_LAND, TROLL_ROAR, TROLL_ROCK, TROLL_SLAM, TROLL_STEP, TROLL_TELL, UNSHEATHE, WHET } from "../app/sound";

export interface AtlasApi {
  /** Fly to an area, on its own tier. */
  focus: (id: AreaId) => void;
  /** Show a tier from its own height. */
  tier: (id: TierId) => void;
  /** In an area's map: rebuild the scene as another area's map, arriving at its exit back to `from`. */
  travel: (to: AreaId, from: AreaId, arrive: Crossing, trial?: Trial) => void;
  /** Builds an area's map ahead of a crossing, so the rebuild behind the cover finds it made. */
  warm: (to: AreaId) => void;
  /** In an area's map, in dev mode: the free camera over the whole map; off, it holds on the hero. */
  freeCamera: (on: boolean) => void;
  /** In a talk: the next page, or the end of it. */
  next: () => void;
  /** At a bonfire just rested at: sit by it, the camera drawn in, or stand again; sitting gives the bonfire's name. */
  sit: (on: boolean) => string | null;
  /** The task the compass follows, by the area it heads for; null puts the compass away. */
  track: (to: AreaId | null) => void;
  /** Sat at a bonfire: the levels bought, the gold the next one costs, the gold carried and the numbers they raise. */
  levels: () => LevelView;
  /** Sat at a bonfire: buy a level in `stat`, if the gold is there. */
  levelUp: (stat: keyof Levels) => boolean;
  /** In the sack: put a charm, weapon or coat on, or take it off. */
  wear: (item: ItemName) => void;
  /** After the prologue: the gifts on offer, as the sack shows a good. */
  gifts: () => SackItem[];
  /** After the prologue: the gift and the name picked, kept for the run; the hero numbered for them. */
  begin: (gift: ItemName, name: string) => void;
  /** After the prologue: open on the whole area, hold, then fly in to the hero; play starts when it lands. */
  intro: (hold: number, fly: number, done: () => void) => void;
  /** In a menu with someone who hires out: pick an option, as E on it would. */
  choose: (i: number) => void;
  /** In a menu: mark an option picked without choosing it, as the pointer over it does. */
  hover: (i: number) => void;
  /** In a menu: out of the goods to the menu, or out of the menu. */
  back: () => void;
  /** Stop the scene while another game (the bonfire map) runs on the page, or go on; that game swaps the shared walk grid. */
  pause: (on: boolean) => void;
  /** On the atlas: fly to a land on its own tier. */
  select: (id: AreaId | null) => void;
  devState: () => DevState;
  /** Dev: their talk, or their menu if they have one, wherever the hero stands; the free camera flies to them.
   *  `anew`, as if never met: their talks unheard, and what they threw down taken back. */
  devTalk: (npcId: string, anew?: boolean) => void;
  /** Dev: a boss felled where it stands, in view, with all that follows. */
  devFell: (kind: string) => void;
  /** Dev: a boss made never met nor felled; it stands again once the map is next entered. */
  devRaise: (kind: string) => void;
  /** Dev: the free camera, on, flown in on a cell at the play zoom, over `ms` (900 by default). */
  devLook: (col: number, row: number, ms?: number) => void;
  /** Dev: writes the save and the live scene. */
  devSet: (patch: DevPatch) => void;
  /** Dev: the hero set down on the open cell nearest one, in play. */
  devPut: (col: number, row: number) => void;
  /** Dev: the way out at a cell gone through, barred or not, or the lever there pulled, its boulders heaped up again
   *  first; the free camera is back once it is over. */
  devCross: (col: number, row: number) => void;
  /** Dev: a boss's opening scene, met or fallen, with nothing of it saved; the free camera is back once it is over. */
  devMeet: (kind: string) => void;
  /** Dev: the hero rested at this area's bonfire nearest them, as E there would. */
  devRest: () => void;
  /** Dev: the hero killed where they stand. */
  devKill: () => void;
  /** Dev: the Lane House notices, wherever the hero stands. */
  devBoard: () => void;
}

export interface DevPatch {
  gold?: number;
  flags?: WorldFlag[];
  keys?: string[];
  slain?: string[];
  god?: boolean;
  heal?: true;
  flasks?: number;
  levels?: Levels;
}

export interface DevNpc {
  id: string;
  name: string;
  col: number;
  row: number;
  shop: boolean;
  here: boolean;
}
export interface DevExit {
  name: string;
  to: AreaId;
  col: number;
  row: number;
  barred: boolean;
}
export interface DevState {
  area: AreaId;
  hero: { col: number; row: number } | null;
  district: string | null;
  gold: number;
  flags: WorldFlag[];
  keys: string[];
  slain: string[];
  /** "area:col,row" */
  kindled: string[];
  heard: string[];
  /** The folk standing on this area's map. */
  npcs: DevNpc[];
  exits: DevExit[];
  /** This area's bonfires, bosses and notes. */
  spots: { kind: "fire" | "boss" | "note"; name: string; col: number; row: number; /** A boss's kind. */ boss?: string }[];
  free: boolean;
  god: boolean;
  flasks: number;
  levels: Levels;
}

/** How a crossing feels: walking out over a gate, falling down a drop, riding a lift, or going down a stair into the deep. */
export type Crossing = "walk" | "fall" | "ride" | "stair" | "rest";

/** One way out of an area's map, as the page needs it to play the crossing. */
export interface Departure {
  to: AreaId;
  name: string;
  kind: Crossing;
  /** The way the traveller goes: across the screen for a walk, up or down for a ride. */
  dir: "left" | "right" | "up" | "down";
  /** The boss playtest: the fight, or its hub, this leads to; unset, the same one again. */
  trial?: Trial;
  /** Where the exit stands on screen, 0 to 1, for a crossing that closes in on it. */
  x: number;
  y: number;
}

export interface AtlasHooks {
  /** An area's own map instead of the atlas: the camera kept inside it. */
  area?: AreaId;
  /** The area travelled in from: the map opens at its exit back there. */
  from?: AreaId;
  /** How the traveller arrived: set on a scene rebuilt by a crossing, which then opens without the veil. A rest wakes at
   *  the bonfire last rested at. */
  arrive?: Crossing;
  /** The boss playtest: the Proving Ground, or the one boss fought. The captain is kept to its room, and E does nothing else. */
  trial?: Trial;
  /** Dev: this crossing was played from the panel, which comes back once it is over. */
  tour?: boolean;
  /** The hero's health, embers and spirit carried across a crossing; a rest or a reload starts whole. */
  carry?: { hp: number; flasks: number; spirit: number; band: number[] };
  /** Dev mode: the tools, on the dev route only. */
  dev?: boolean;
  /** Dev mode: the free camera was on when the last area was left, so this one opens in it too. */
  free?: boolean;
  /** Asks the page to travel through an exit to another area. */
  onExit?: (exit: Departure) => void;
  /** Asks the page to show an area's card, or with null (a click on no land) to close it. */
  onArea: (id: AreaId | null) => void;
  onRegion?: (id: AreaId) => void;
  /** Tells the page which tier is in view, after a lift or a tab. */
  onTier: (id: TierId) => void;
  /** The share of the screen's width a panel covers at the left: the camera centres what it flies to in the rest. */
  inset?: () => number;
  ready: (api: AtlasApi) => void;
  /** Once the veil has lifted and the map is in view. */
  opened?: () => void;
  /** A page of a talk to show, or null when it ends. */
  onSay?: (say: Say | null) => void;
  /** A page still typing out: lays it down whole and says so, so the press does not turn the page. */
  typing?: () => boolean;
  /** The menu of someone who hires out, or null when it closes. */
  onMenu?: (menu: MenuView | null) => void;
  /** The Lane House notices, or null when they close. */
  onBoard?: (board: BoardView | null) => void;
  /** E in a sanctuary of the boss playtest: its foes shown, this one first. */
  onChoose?: (foes: readonly Trial[]) => void;
  /** The goods bought and kept, and the captain's numbers with them: the sack. */
  onSack?: (sack: SackView) => void;
  /** What E would do where the captain stands, other than swing: talk, or rest at a bonfire; `more` when W/S switch among several. */
  onNear?: (action: string | null, more?: boolean) => void;
  /** The embers left. */
  onFlasks?: (n: number, most: number) => void;
  /** The captain's health and stamina, a few times a second while they change. */
  onVitals?: (v: Vitals) => void;
  /** The gold carried. */
  onGold?: (n: number) => void;
  /** The band: its order, and each companion's health, 0 for one fallen. */
  onBand?: (band: BandView) => void;
  /** A boss in the fight, by name, its health for the bar; null once there is none. */
  onBoss?: (boss: BossView | null) => void;
  /** The Grey Warlord has fallen, or the playtest's boss: the epilogue, once the body is down and the banner read. */
  onEnding?: () => void;
  /** Rested at a bonfire, in place: the page sits the captain at it. */
  onRest?: (area: AreaId) => void;
  /** Died: the page darkens and wakes the captain at the bonfire last rested at, in `area`. */
  onDeath?: (area: AreaId) => void;
  /** A word across the screen in gold, on the area name's banner: a bonfire lit, a boss fallen, a thing gained. */
  onHerald?: (text: string) => void;
  /** A boss's first meeting playing out: the screen's black bars in, or out. */
  onCinema?: (on: boolean, name?: string) => void;
  /** A boss's reckoning: the row to press and how much of it is right, or null once it is over. */
  onReckoning?: (r: { name: string; row: string[]; done: number; slips: number; ms: number } | null) => void;
  /** Dev mode toggled, or the dev state changed. */
  onDev?: (s: DevState) => void;
}

export interface Say {
  name: string;
  text: string;
  /** A note on the ground, read off its paper, not spoken. */
  note?: boolean;
  /** Laid down whole, not typed: a line the world says, not a talk. */
  whole?: boolean;
  /** More pages follow. */
  more: boolean;
  voice?: Voice;
  /** The talk ends here on a choice: what the wanderer can do, and the one picked. */
  deeds?: { labels: string[]; pick: number };
}

/** A good's picture in a menu: the top left of its 32 px cell in the icon sheet. */
export interface ShopIcon {
  x: number;
  y: number;
}

/** One of the captain's numbers in words: `after`, what a good would make it. */
export interface StatLine {
  label: string;
  now: string;
  after?: string;
}

/** One good in the captain's sack. */
export interface SackItem<L extends string = ItemName> {
  label: L;
  /** Its name on screen, where that is not its label. */
  title?: string;
  icon: ShopIcon;
  gives: string;
  /** How many are carried, drawn on the icon; a good kept for good has none. */
  count?: number;
  /** One line of what it is, after a Souls item's description. */
  about?: string;
  /** A trade good's gold each, at its buyer. */
  worth?: number;
  /** A good worn rather than kept: where, and whether it is on. */
  slot?: Slot;
  worn?: boolean;
  /** The numbers putting it on would move, and whether for the better. */
  change?: { key: keyof Kit; after: string; better: boolean }[];
}

/** The sack: the goods kept, and every number of the captain's. */
export interface SackView {
  /** What the captain was called at the start; an old save's has none. */
  name: string | null;
  items: SackItem<ItemName | LootName>[];
  stats: (StatLine & { key: keyof Kit })[];
  level: number;
  /** The level XP has reached, and how far into the next. */
  xp: { level: number; into: number; need: number };
  /** Each attribute as it stands: the start and the levels bought on it. */
  attributes: Levels;
  /** Each hold's standing: its name, its rank's word, the share off its merchants' prices, points to the next rank. */
  standing: { hold: Hold; name: string; rank: string; level: number; off: number; next: number | null }[];
}

/** After the Souls games' merchants: a name over a short list, one option picked; a good says what it gives. */
/** The Lane House notices: each note, and whether its foes have fallen and its gold been taken. */
export interface BoardView {
  name: string;
  notes: { title: string; from: string; text: string; reward: number; state: NoticeState; contract: boolean }[];
  pick: number;
  gold: number;
}

export interface MenuView {
  name: string;
  role: string;
  /** What they called out as the captain came near. */
  greet: string;
  /** The merchant's hold's standing and what it takes off their prices, once it is more than a stranger's. */
  standing?: { rank: number; text: string };
  options: { label: string; note?: string; icon?: ShopIcon; gives?: string; sold?: boolean; about?: string; afford?: boolean; change?: StatLine[]; held?: string }[];
  pick: number;
  /** Gold carried. */
  gold: number;
  /** A merchant's goods, opened from Shop: drawn as cards rather than a list. */
  shop?: boolean;
  /** The captain's trade goods this merchant buys, opened from Sell: the goods' cards, priced as an offer. */
  sell?: boolean;
}

export interface BossView {
  name: string;
  hp: number;
  max: number;
  /** How near it is to a stagger, 0 to 1, for a boss that can be staggered. */
  stagger?: number;
}

export interface Vitals {
  hp: number;
  max: number;
  stamina: number;
  staminaMax: number;
  /** Spirit for the skills. */
  spirit: number;
  /** The compass: the bearing to the tracked task's way on, in degrees clockwise from up the screen, to the nearest 5. */
  way?: number;
  /** The minimap: the area drawn `px` pixels a tile, its size in tiles, its bonfires and ways out, where the captain
   *  stands on it to the half tile, and the tracked task's goal, all in the chart's own tiles. */
  chart?: { url: string; px: number; cols: number; rows: number; marks: ChartMark[]; col: number; row: number; goal?: Cell; heading: number };
  /** Writes to the save so far. */
  saves: number;
}

export interface ChartMark {
  col: number;
  row: number;
  kind: "fire" | "cold" | "exit" | "back";
}

export interface LevelView {
  levels: Levels;
  /** Levels earned by XP and not yet spent on an attribute. */
  points: number;
  gold: number;
  /** The captain's numbers, the embers with those the bosses gave. */
  kit: Kit;
  /** The numbers the captain would have at `levels`. */
  with: (levels: Levels) => Kit;
  /** The class's attributes at a new game, under the levels bought. */
  start: Levels;
}

export interface BandView {
  order: BandOrder;
  members: { kind: CompanionKind; name: string; hp: number; max: number }[];
}

/** A sheet: its file, frame width (and height, when not square), and the ground's height in the frame, 0 to 1. */
interface Sheet {
  file: string;
  frame: number;
  frameH?: number;
  anchor: number;
  scale?: number;
}

const COLOR_DIR = { blue: "Blue", red: "Red", yellow: "Yellow", purple: "Purple", black: "Black" } as const;
type Color = keyof typeof COLOR_DIR;
const BUILDING_FILE: Record<string, string> = {
  castle: "Castle.png",
  tower: "Tower.png",
  barracks: "Barracks.png",
  archery: "Archery.png",
  monastery: "Monastery.png",
  house1: "House1.png",
  house2: "House2.png",
  house3: "House3.png",
};

/** Everything that is not a faction's building, by the engine's names. */
const PROP: Record<string, Sheet> = {
  goblinHut: { file: "Enemy Pack/Extra/Goblin Hut/Goblin Hut.png", frame: 192, frameH: 256, anchor: 240 / 256, scale: 0.85 },
  gnomeHut: { file: "Enemy Pack/Extra/Gnome Buildings/Gnome Hut.png", frame: 128, frameH: 192, anchor: 147 / 192 },
  gnomeTower: { file: "Enemy Pack/Extra/Gnome Buildings/Gnome Tower.png", frame: 128, frameH: 256, anchor: 229 / 256 },
  cave: { file: "Enemy Pack/Extra/Cave/Cave_Idle.png", frame: 192, anchor: 172 / 192, scale: 1.3 },
  fishHut: { file: "Enemy Pack/Extra/Fish Hut/Fish Hut.png", frame: 192, anchor: 177 / 192 },
  pirateTowerWater: { file: "Enemy Pack/Extra/Pirate Tower/Pirate Tower_Water.png", frame: 128, frameH: 192, anchor: 187 / 192 },
  skullSpike: { file: "Enemy Pack/Extra/Skull decorations/Skull Spike_01.png", frame: 64, frameH: 128, anchor: 94 / 128 },
  hornTotem: { file: "Enemy Pack/Extra/Skull decorations/Skull Spike_02.png", frame: 64, frameH: 128, anchor: 94 / 128 },
  bones: { file: "Enemy Pack/Extra/Skull decorations/Bones_02.png", frame: 64, anchor: 0.7 },
  deadTree: { file: "Enemy Pack/Extra/Dead Tree/Dead Tree.png", frame: 384, frameH: 320, anchor: 314 / 320, scale: 0.6 },
  pine: { file: "Terrain/Resources/Wood/Trees/Tree1.png", frame: 192, frameH: 256, anchor: 0.9, scale: 0.85 },
  fir: { file: "Terrain/Resources/Wood/Trees/Tree2.png", frame: 192, frameH: 256, anchor: 0.92, scale: 0.8 },
  trollDead: { file: "Enemy Pack/Extra/Troll Dead/Troll_Dead.png", frame: 384, anchor: 0.77 },
  goldMine: { file: "Resources/Gold Mine/GoldMine_Active.png", frame: 192, frameH: 128, anchor: 0.9, scale: 0.9 },
  goldStone: { file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 4_Highlight.png", frame: 128, anchor: 0.75, scale: 0.6 },
  // A heap's pieces, smallest first: scenery, not gold to pick up.
  ore1: { file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 1_Highlight.png", frame: 128, anchor: 0.75 },
  ore2: { file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 2_Highlight.png", frame: 128, anchor: 0.75 },
  ore3: { file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 3_Highlight.png", frame: 128, anchor: 0.75 },
  ore4: { file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 4_Highlight.png", frame: 128, anchor: 0.75 },
  ore5: { file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 5_Highlight.png", frame: 128, anchor: 0.75 },
  ore6: { file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 6_Highlight.png", frame: 128, anchor: 0.75 },
  cannon: { file: "Enemy Pack/Extra/Cannon/Cannon_Down.png", frame: 128, anchor: 93 / 128, scale: 1.5 },
  cannonSide: { file: "Enemy Pack/Extra/Cannon/Cannon_Right.png", frame: 128, anchor: 85 / 128, scale: 1.5 },
  watchtower: { file: "Enemy Pack/Extra/Pirate Tower/Pirate Tower_Ground.png", frame: 128, frameH: 192, anchor: 179 / 192, scale: 0.9 },
  woodPile: { file: "Terrain/Resources/Wood/Wood Resource/Wood Resource.png", frame: 64, anchor: 46 / 64, scale: 1.2 },
  tools: { file: "Terrain/Resources/Tools/Tool_01.png", frame: 64, anchor: 45 / 64 },
  meat: { file: "Terrain/Resources/Meat/Meat Resource/Meat Resource.png", frame: 64, anchor: 52 / 64 },
  feedTrough: { file: "/art/props/feed-trough.png", frame: 128, frameH: 64, anchor: 52 / 64 },
  dryingRack: { file: "/art/props/drying-rack.png", frame: 128, frameH: 96, anchor: 84 / 96 },
  stump: { file: "Terrain/Resources/Wood/Trees/Stump 2.png", frame: 192, frameH: 256, anchor: 244 / 256, scale: 0.6 },
  boat: { file: "Enemy Pack/Extra/Boat/Boat_Idle.png", frame: 256, anchor: 0.7, scale: 0.7 },
  // The Ingle's, drawn for it in the pack's palette.
  // A cliff pillar cut whole from the tile sheet.
  stone: { file: "/art/ingle/stone.png", frame: 64, frameH: 128, anchor: 1 },
  statue: { file: "/art/ingle/statue.png", frame: 80, frameH: 152, anchor: 144 / 152 },
  brazier: { file: "/art/ingle/brazier.png", frame: 56, frameH: 76, anchor: 70 / 76 },
  brazierLit: { file: "/art/ingle/brazier.png", frame: 56, frameH: 76, anchor: 70 / 76 },
  column: { file: "/art/ingle/column.png", frame: 60, frameH: 148, anchor: 140 / 148 },
  anvil: { file: "/art/ingle/anvil.png", frame: 64, frameH: 60, anchor: 54 / 60 },
  furnace: { file: "/art/ingle/furnace.png", frame: 104, frameH: 132, anchor: 124 / 132 },
};

/** A solid's base in world pixels, as the hero's feet meet it. */
/** The mark cut in each of the Proving Ground's stones and the light in it: a crown, a tower, a tree, a skull. */
const RUNE: Record<(typeof SANCTUARIES)[number]["name"], { colour: number; cut: readonly string[] }> = {
  "The High Halls": { colour: 0xffd860, cut: ["..#..", "#.#.#", "#####", "#####", ".....", "#####"] },
  Highward: { colour: 0x8fd0ff, cut: ["#.#.#", "#####", ".###.", ".###.", ".#.#.", "##.##"] },
  "The Wilds": { colour: 0xd0f070, cut: ["..#..", ".###.", "#####", ".###.", "#####", "..#.."] },
  "The Underneath": { colour: 0xd49cff, cut: [".###.", "#####", "#.#.#", "#####", ".###.", ".#.#."] },
};

type Hall = { name: keyof typeof RUNE; stone: Cell; foes: readonly Trial[] };

/** Something E does on the ground besides swing. */
type FogEntry = NonNullable<ReturnType<typeof fogEntry>>;
type ETarget = { hall: Hall } | { folk: Folk } | { fire: Cell } | { note: Note } | { board: true } | { exit: Exit } | { fog: FogEntry } | { lock: string } | { unbar: Lock } | { horn: Lock } | { loot: Pile };

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Each solid prop's base in source pixels, measured off the art: the ink's width at its foot and that ink's offset from
 *  the frame's middle. Unlisted art falls back to its footprint's tiles. */
const BASE: Record<string, { w: number; dx: number }> = {
  castle: { w: 242, dx: 0 },
  tower: { w: 87, dx: -1.5 },
  barracks: { w: 170, dx: 0 },
  archery: { w: 177, dx: -4.5 },
  house1: { w: 98, dx: 0 },
  house2: { w: 66, dx: -7 },
  house3: { w: 118, dx: 0 },
  monastery: { w: 146, dx: 0 },
  goblinHut: { w: 98, dx: -2 },
  gnomeHut: { w: 96, dx: 0 },
  gnomeTower: { w: 89, dx: -0.5 },
  cave: { w: 133, dx: 6.5 },
  fishHut: { w: 113, dx: 0.5 },
  skullSpike: { w: 28, dx: 3 },
  hornTotem: { w: 28, dx: 3 },
  deadTree: { w: 85, dx: 23.5 },
  pine: { w: 40, dx: 0 },
  fir: { w: 40, dx: 0 },
  trollDead: { w: 140, dx: 2 },
  goldMine: { w: 163, dx: 0.5 },
  cannon: { w: 42, dx: 0 },
  cannonSide: { w: 44, dx: 4 },
  watchtower: { w: 42, dx: -2 },
  woodPile: { w: 47, dx: 0.5 },
  logPile: { w: 80, dx: 0 },
  logStack: { w: 200, dx: 0 },
  tools: { w: 28, dx: 2 },
  feedTrough: { w: 58, dx: 0 },
  dryingRack: { w: 96, dx: 0 },
  meat: { w: 46, dx: 0 },
  rock1: { w: 32, dx: -1 },
  rock2: { w: 50, dx: 0 },
  rock3: { w: 39, dx: 1.5 },
  rock4: { w: 59, dx: -0.5 },
  stump: { w: 43, dx: -1.5 },
};

/** The hero's feet: half their width, and how far they reach up and down from the point it stands on. */
const FEET = { w: 12, up: 8, down: 4 } as const;


/** A knight of any colour, by class: idle, run, feet. */
const KNIGHT: Record<string, { idle: string; move: string; frame: number; anchor: number }> = {
  warrior: { idle: "Warrior/Warrior_Idle.png", move: "Warrior/Warrior_Run.png", frame: 192, anchor: 136 / 192 },
  archer: { idle: "Archer/Archer_Idle.png", move: "Archer/Archer_Run.png", frame: 192, anchor: 135 / 192 },
  monk: { idle: "Monk/Idle.png", move: "Monk/Run.png", frame: 192, anchor: 133 / 192 },
  lancer: { idle: "Lancer/Lancer_Idle.png", move: "Lancer/Lancer_Run.png", frame: 320, anchor: 197 / 320 },
  pawn: { idle: "Pawn/Pawn_Idle.png", move: "Pawn/Pawn_Run.png", frame: 192, anchor: 134 / 192 },
};
/** A knight at drill (`act: "drill"`) idles at its post and, at each muster, walks to its spot to practise this blow. */
const DRILL: Partial<Record<string, string>> = { warrior: "Warrior/Warrior_Attack1.png", lancer: "Lancer/Lancer_Right_Attack.png", archer: "Archer/Archer_Shoot.png" };
/** How often the drill is called, and how long it runs, in ms. */
type Tower = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
const TOWER_BOW: Dweller = { kind: "archer", color: "yellow", act: "drill", col: 0, row: 0 };
const DRILL_EVERY = 30000;
const DRILL_FOR = 10000;
/** A block of logs `wide` across and `high` rows up, all lying one way, each row laid square on the one below: px off its
 *  foot, in the order they go on, so it fills a row at a time from the ground up. */
const logBlock = (wide: number, high: number, across: number, up: number): readonly [number, number][] =>
  Array.from({ length: wide * high }, (_, n) => [((n % wide) - (wide - 1) / 2) * across, -Math.floor(n / wide) * up]);
/** The cabins' piles, three by two, and the woodyard's stack, five by three. */
const LOGS: Record<string, readonly [number, number][]> = { logPile: logBlock(3, 2, 29, 17), logStack: logBlock(5, 3, 34, 20) };
/** How large each pile's logs are drawn. */
const LOG_SCALE: Record<string, number> = { logPile: 0.85, logStack: 1 };

/** A pile of logs as it stands: its tile, its logs, and how many of them are stacked. */
interface LogPile {
  at: Cell;
  logs: Phaser.GameObjects.Image[];
  n: number;
  stack: boolean;
}

/** A unit sheet: its texture key and its file under the pack. */
type Art = { key: string; file: string };

/** A pawn at work: what it plays standing, and walking; a woodcutter also chops at the far end and hauls back. */
const PAWN_ACT: Record<string, { idle: string; move?: string; work?: string; haul?: string; inside?: boolean }> = {
  axe: { idle: "Pawn/Pawn_Idle Axe.png", move: "Pawn/Pawn_Run Axe.png" },
  carry: { idle: "Pawn/Pawn_Idle.png", move: "Pawn/Pawn_Run.png", work: "Pawn/Pawn_Idle Wood.png", haul: "Pawn/Pawn_Run Wood.png" },
  fell: { idle: "Pawn/Pawn_Idle.png", move: "Pawn/Pawn_Run Axe.png", work: "Pawn/Pawn_Interact Axe.png", haul: "Pawn/Pawn_Run Wood.png" },
  pickaxe: { idle: "Pawn/Pawn_Interact Pickaxe.png" },
  // A digger into its mine and out with the gold; a carrier out to the stockpile, loading, and back with it.
  dig: { idle: "Pawn/Pawn_Idle Pickaxe.png", move: "Pawn/Pawn_Run Pickaxe.png", work: "Pawn/Pawn_Interact Pickaxe.png", haul: "Pawn/Pawn_Run Gold.png", inside: true },
  fetch: { idle: "Pawn/Pawn_Idle.png", move: "Pawn/Pawn_Run.png", work: "Pawn/Pawn_Idle Gold.png", haul: "Pawn/Pawn_Run Gold.png" },
  hammer: { idle: "Pawn/Pawn_Interact Hammer.png" },
  knife: { idle: "Pawn/Pawn_Interact Knife.png" },
  meat: { idle: "Pawn/Pawn_Idle Meat.png", move: "Pawn/Pawn_Run Meat.png" },
  wood: { idle: "Pawn/Pawn_Idle Wood.png", move: "Pawn/Pawn_Run Wood.png" },
  gold: { idle: "Pawn/Pawn_Idle Gold.png", move: "Pawn/Pawn_Run Gold.png" },
};

/** Trees by area: the big animated pines in the Emberwood, dead wood on the moor and in the grey. */
const BIG_TREE: Sheet[] = [
  { file: "Terrain/Resources/Wood/Trees/Tree1.png", frame: 192, frameH: 256, anchor: 0.87, scale: 0.85 },
  { file: "Terrain/Resources/Wood/Trees/Tree2.png", frame: 192, frameH: 256, anchor: 0.87, scale: 0.85 },
];

/** Ms a common foe's spring takes, the last of its wind-up. */
const SPRING = 280;
/** What a thrower or a shooter lets fly: a spinning bone, a hex bolt; a companion archer's arrow. */
const MISSILE: Record<string, { key: string; file: string; frame?: number }> = {
  gnoll: { key: "missile_gnoll", file: `${EP}Gnoll/Gnoll_Bone.png`, frame: 64 },
  shaman: { key: "missile_shaman", file: `${EP}Hex Shaman/Hex Shaman_Projectile.png`, frame: 128 },
  archer: { key: "arrow", file: "Units/Blue Units/Archer/Arrow.png" },
};
/** What a thrown or shot missile cannot pass: anything built, a hut, a cave mouth, a dead tree. Woods are cover too. */
const COVER_ART: ReadonlySet<string> = new Set(["castle", "monastery", "barracks", "archery", "tower", "watchtower", "house1", "house2", "house3", "goblinHut", "gnomeHut", "gnomeTower", "cave", "fishHut", "goldMine", "trollDead", "deadTree"]);
/** The minimap's scale, in pixels a tile. */
const CHART_PX = 5;
/** Tiles the minimap runs on past the area's edge, each the edge tile's colour, as the game draws on its woods or sea. */
const CHART_PAD = 20;
const CHART_BASE: Record<AreaMap["base"], string> = { sea: "#203e49", sky: "#45556c", rock: "#1c2431" };
// Shadow and highlight from each building set's roof.
const ROOFS = {
  blue: ["#4c5c8b", "#4795a7"],
  red: ["#924159", "#de5454"],
  yellow: ["#98694e", "#dcaa46"],
  purple: ["#5c547e", "#a37096"],
  black: ["#413e52", "#54667e"],
} as const;

function chart(local: AreaMap, ground: (tileset: number) => string): HTMLCanvasElement {
  const k = CHART_PX;
  const P = CHART_PAD;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [(STRAT_COLS + 2 * P) * k, (STRAT_ROWS + 2 * P) * k];
  const g = canvas.getContext("2d")!;
  g.translate(P * k, P * k);
  const rock = local.base === "rock";
  const open = (c: number, r: number): boolean => isLand(c, r) && !isForest(c, r);
  const pen = new Phaser.Math.RandomDataGenerator(["chart"]);
  const bar = (x: number, y: number, w: number, h: number, colour: string) => {
    g.fillStyle = colour;
    g.fillRect(x, y, w, h);
  };
  const disc = (x: number, y: number, radius: number, colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
  };
  g.fillStyle = CHART_BASE[local.base];
  g.fillRect(-P * k, -P * k, canvas.width, canvas.height);
  const shade = groundColours(local);
  // Reading a texture back from the GPU is expensive. Sample each tileset just once.
  const tones = new Map<number, string>();
  const tone = (i: number): string => tones.get(i) ?? tones.set(i, ground(i)).get(i)!;
  const floor: { x: number; y: number; colour: string }[] = [];
  for (let r = -P; r < STRAT_ROWS + P; r++) {
    for (let c = -P; c < STRAT_COLS + P; c++) {
      const col = Phaser.Math.Clamp(c, 0, STRAT_COLS - 1);
      const row = Phaser.Math.Clamp(r, 0, STRAT_ROWS - 1);
      const x = (c + 0.5) * k;
      const y = (r + 0.5) * k;
      if (open(col, row)) {
        floor.push({ x, y, colour: tone(shade[row]?.[col] ?? 4) });
        continue;
      }
      if (rock) {
        // Short strata follow the cavern walls, leaving the depths unmarked.
        const wall = open(col - 1, row) || open(col + 1, row) || open(col, row - 1) || open(col, row + 1);
        if (!wall) continue;
        g.strokeStyle = "#454452";
        g.beginPath();
        g.moveTo(x - 5, y + 6);
        g.lineTo(x + 5, y - 6);
        g.stroke();
      } else if (isForest(col, row)) {
        const u = x + pen.between(-1, 1);
        const v = y + pen.between(-1, 1);
        disc(u, v, 5, "#233d35");
        disc(u - 1, v - 1, 3.5, "#426146");
        bar(u - 2.5, v - 3.5, 3, 1, "#668051");
      } else if (local.base === "sea" && pen.between(0, 18) === 0) {
        bar(x - 2.5, y - 0.5, 5, 1, "#365965");
        bar(x + 0.5, y + 1.5, 3, 1, "#2c4c59");
      }
    }
  }
  // Round exposed corners but keep long banks straight and narrow paths connected.
  const wash = (x: number, y: number, margin: number, colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x - k / 2 - margin, y - k / 2 - margin, k + 2 * margin, k + 2 * margin, margin + 1);
    g.fill();
  };
  if (local.base === "sea") {
    for (const { x, y } of floor) wash(x, y, 5, "#336573");
  }
  for (const { x, y } of floor) wash(x, y, 3, rock ? "#526473" : "#abc9aa");
  for (const { x, y, colour } of floor) wash(x, y, 1, colour);
  if (local.streets) {
    for (const t of local.roads) wash((t.col + 0.5) * k, (t.row + 0.5) * k, 0, "#e4c38b");
  }
  // Mark the centre of a three-tile causeway only where both banks run straight.
  const crossing = (c: number, r: number, dx: number, dy: number) =>
    local.island.rows[r - 2 * dy]?.[c - 2 * dx] === "~" && local.island.rows[r + 2 * dy]?.[c + 2 * dx] === "~" &&
    open(c - dx, r - dy) && open(c, r) && open(c + dx, r + dy);
  // Dark scarps stop at a stair, a plain sand ramp, so the way up reads even on pale ground.
  for (let r = 0; r < STRAT_ROWS; r++) {
    for (let c = 0; c < STRAT_COLS; c++) {
      if (!open(c, r)) continue;
      if (isSlope(c, r)) {
        bar(c * k, r * k, k, k, "#e4c38b");
        continue;
      }
      if (local.base === "sea") {
        const vertical = crossing(c, r, 1, 0) && crossing(c, r - 1, 1, 0) && crossing(c, r + 1, 1, 0);
        const horizontal = crossing(c, r, 0, 1) && crossing(c - 1, r, 0, 1) && crossing(c + 1, r, 0, 1);
        if (vertical || horizontal) bar(c * k, r * k, k, k, "#e4c38b");
      }
      g.fillStyle = "rgba(35, 26, 23, 0.68)";
      const cliff = (x: number, y: number) => open(x, y) && !isSlope(x, y) && level(x, y) !== level(c, r);
      if (cliff(c + 1, r)) g.fillRect((c + 1) * k - 1, r * k, 2, k);
      if (cliff(c, r + 1)) g.fillRect(c * k, (r + 1) * k - 1, k, 2);
    }
  }
  for (const { col, row, planks } of local.decks) {
    if (isSlope(col, row)) continue;
    const x = col * k;
    const y = row * k;
    bar(x, y, k, k, planks ? "#cb965d" : "#bcb09a");
    bar(x, y, planks === "east" ? 1 : k, planks === "east" ? k : 1, "#766051");
  }
  const ink = "#292638";
  for (const p of local.props) {
    const feet = ["tree", "rock", "bush", "waterRock"].includes(p.art);
    g.save();
    g.translate(Math.round((p.col + (feet ? 0 : 0.5)) * k), Math.round((p.row + (feet ? 0 : 0.95)) * k));
    const roof = p.color ? ROOFS[p.color] : ["#74514b", "#bd8a59"] as const;
    if (p.art === "boat") {
      g.scale(p.flip ? -1 : 1, 1);
      bar(-5, -2, 10, 2, ink);
      bar(-4, 0, 7, 1, ink);
      bar(-4, -2, 8, 2, "#bc7950");
      bar(-2, -6, 1, 4, ink);
      bar(-1, -6, 1, 4, "#f8dfac");
      bar(0, -5, 1, 3, "#f8dfac");
      bar(1, -4, 1, 2, "#d8b57d");
      bar(2, -3, 1, 1, "#d8b57d");
    } else if (["tree", "pine", "fir", "deadTree", "bush"].includes(p.art)) {
      const r = p.art === "bush" ? 2 : 4;
      bar(-1, -2, 2, 3, "#573e2f");
      disc(0, -r, r, "#233d35");
      disc(0, -r - 1, r - 0.7, "#426146");
      bar(-r + 1, -r - 2, r, 2, "#82984f");
    } else if (p.art === "cave" || p.art === "goldMine") {
      disc(0, -2, 4, "#5b4b39");
      disc(0, -1, 3, "#332a21");
    } else if (/tower|castle/i.test(p.art)) {
      bar(-4, -9, 8, 10, ink);
      bar(-3, -5, 6, 5, "#dac79c");
      bar(-1, -4, 2, 2, ink);
      bar(-3, -8, 6, 3, roof[0]);
      bar(-3, -8, 6, 1, roof[1]);
      for (const x of [-4, -1, 2]) bar(x, -10, 2, 2, ink);
    } else if (COVER_ART.has(p.art) && p.art !== "trollDead") {
      const w = p.art === "house1" || p.art.endsWith("Hut") ? 4 : 5;
      bar(1 - w, -7, 2 * w - 2, 8, ink);
      bar(2 - w, -3, 2 * w - 4, 3, "#e9cb93");
      bar(-1, -2, 2, 2, ink);
      bar(-w, -5, 2 * w, 2, ink);
      bar(1 - w, -5, 2 * w - 2, 1, roof[0]);
      bar(2 - w, -6, 2 * w - 4, 1, roof[1]);
    } else if (p.art === "sconce" || p.art === "flame") {
      disc(0, -1, 1.5, "#e3aa59");
    } else if (p.art !== "steam" && p.art !== "goldStone") {
      disc(0, -1, 1.7, feet ? "#55534a" : "#644832");
    }
    g.restore();
  }
  return canvas;
}
/** Space, after Hollow Knight: the press rolls (or backsteps, standing still), kept held it runs on into a sprint. A press
 *  the hero is too busy for is kept `buffer` ms. */
// Untouchable only `safe` ms into it, as Dark Souls' i-frames: a heavy load's longer roll ends open.
const ROLL = { tiles: 2.2, ms: 320, safe: 240, back: { tiles: 1.1, ms: 220 }, recover: 200, buffer: 250 } as const;
/** Milliseconds a staggered boss reels, open. */
const REEL = 2000;
/** How far above its feet a flyer hangs, as a share of its frame. */
const HOVER = 0.28;

const FIRE: Sheet = { file: "Effects/Fire/Fire.png", frame: 128, anchor: 0.8 };
const FENCE = "Enemy Pack/Extra/Wooden Fence/Wooden Fence_64x64 tile.png";

const FONT = '"EB Garamond", serif';
const BOOK = '"EB Garamond", serif';

/** The area a sea tile takes its light from: the nearest within this many tiles. */
const MOOD_REACH = 6;
/** How far from a way out its far side's light reaches in, in tiles. */
const LEAN_REACH = 12;

/** Ground under the rock of the Underneath: dark, and darker than the caverns. */
const ROCK_MOOD = 0x1e1e2a;
/** Slate, not teal: the floor is grey stone the cavern's light colours, and the water takes that light the same way. */
const CAVE_WATER = 0x46545c;
/** How far past its grid the Underneath's rock runs, in tiles, lake and mood alike, so no zoom out sees its edge. */
const ROCK_PAD = 128;

/** An area map's view in play: this many rows tall, held on the hero. */
const AREA_ROWS = 15;
/** The companions' strike sheets: the Lancer's thrust (it is drawn facing right), the Archer's draw and loose. */
const COMPANION_ATTACK: Record<CompanionKind, { key: string; file: string }> = {
  lancer: { key: "blue_Lancer/Lancer_Right_Attack.png", file: "Units/Blue Units/Lancer/Lancer_Right_Attack.png" },
  archer: { key: "blue_Archer/Archer_Shoot.png", file: "Units/Blue Units/Archer/Archer_Shoot.png" },
  monk: { key: "blue_Monk/Heal.png", file: "Units/Blue Units/Monk/Heal.png" },
};
/** The captain, drawn from the blue knight's sheets. */
const HERO_LOOK: Dweller = { kind: "warrior", col: 0, row: 0, color: "blue" };
const heroSheet = (name: string): Art => ({ key: `blue_Warrior/Warrior_${name}.png`, file: `Units/Blue Units/Warrior/Warrior_${name}.png` });
const HERO_ART = { attack: heroSheet("Attack1"), attack2: heroSheet("Attack2"), guard: heroSheet("Guard"), parry: heroSheet("Parry") };
/** A strong attack's frames, strung from the blade's sheets, and the one it lands on: the sword drawn low and back, raised
 *  overhead, then brought down. */
const STRONG = { frames: [[HERO_ART.attack2.key, 0], [HERO_ART.attack2.key, 1], [HERO_ART.attack.key, 0], [HERO_ART.attack.key, 1], [HERO_ART.attack.key, 2], [HERO_ART.attack.key, 3]] as [string, number][], hit: 4 };
/** A combo's third swing: the rising cut run on into the overhead one, landing on the third frame as a plain swing does. */
const FINISHER: [string, number][] = [[HERO_ART.attack2.key, 2], [HERO_ART.attack2.key, 3], [HERO_ART.attack.key, 2], [HERO_ART.attack.key, 3]];
/** The skills' fire. */
const EMBER = 0xff9a4c;
/** A note teaching R, left off the ground while there is no ember to burn. */
const HEAL_NOTE = /^R:/;
/** The Monk's healing swirl, green for a monk's mending and tinted amber for an ember burned. */
const HEAL_FX = { key: "healFx", file: "Units/Blue Units/Monk/Heal_Effect.png" };
/** An ember rising off the hero: the Ember Shard's stone, cropped and tinted the same. */
const EMBER_ICON = { key: "emberIcon", file: "Terrain/Resources/Gold/Gold Stones/Gold Stone 1.png" };

/** One body in a fight on an area map: the hero or a monster. */
interface Body {
  s: Phaser.GameObjects.Sprite;
  at: Cell;
  hp: number;
  max: number;
  /** When it may strike again, and until when a swing holds it still, in scene ms. */
  next: number;
  busy: number;
  /** Tiles a second. */
  speed: number;
  /** The points it is walking through, in world px: straight legs at a steady speed, not a hop a cell. */
  way: { x: number; y: number }[];
  /** When its route was last worked out, so a chase re-plans a few times a second rather than every frame. */
  planned: number;
  idle: string;
  move?: string;
  attack?: string;
  /** How far its health bar floats above its feet, in px. */
  lift: number;
  bar: Phaser.GameObjects.Graphics;
  dead: boolean;
}
interface Foe extends Body {
  kind: string;
  home: Cell;
  /** The contract this beast was laid for, felled only against it. */
  contract?: string;
  stats: FoeStats;
  /** A blow drawn back: when it lands, and on whom; a boss's, which blow and the cells it falls on. */
  windup: { at: number; mark: Body; move?: string; aim?: Cell[]; facing?: number; dazed?: boolean; body?: boolean; parry?: number; ms?: number; second?: SecondBlow } | null;
  /** Its next blow is its other one, `SECOND`. */
  second?: boolean;
  /** A boss's last blow, so it does not repeat one at range. */
  last?: string;
  recent?: string[];
  repositioning?: boolean;
  food?: number;
  final?: boolean;
  /** Its reckonings so far, and when it may call the next. */
  reckoned?: number;
  reckonAt?: number;
  /** Until when a boss stands open after a blow: a stone one is hurt in full only then. */
  open?: number;
  /** The boss that raised it, which raises no more while its cap of them stands. */
  raisedBy?: Foe;
  /** A boss past its rage line has turned to its second phase; until `turning`, it takes no harm. */
  turned?: boolean;
  turning?: number;
  /** Until when a parried blow leaves it open to a riposte. */
  riposte?: number;
  /** Blows taken toward its stagger, and until when it reels from the last one. */
  hits?: number;
  /** When it next shakes one of them off. */
  easeAt?: number;
  reeling?: number;
  /** Blows taken on its feet with no lull, and when the last was; until when a run or a daze holds it from answering them; and whether it is about to. */
  pressed?: number;
  pressedAt?: number;
  held?: number;
  answering?: boolean;
  /** Which way its last cut went. */
  cut?: number;
  /** Asleep at its post, until struck. */
  asleep?: Phaser.Time.TimerEvent;
  /** Sitting to eat: until when, and health a second. */
  feeding?: { until: number; rate: number };
}
/** Ground left burning by a boss's blow (the troll's embers, the king's grave fire), or by the Archer's fire arrow: it
 *  hurts whoever of the other side stands in it every `every` ms until it dies down. */
interface Ember {
  at: Cell;
  until: number;
  tick: number;
  every: number;
  damage: number;
  /** A web: whoever stands in it walks at this share of their pace. */
  snare?: number;
  from: Body;
  s: Phaser.GameObjects.Sprite;
}
/** A companion in the band, and the spot it keeps on hold. */
interface Companion extends Body {
  kind: CompanionKind;
  post: Cell;
}
function companionName(kind: CompanionKind): string {
  const n = NPCS.find((n) => n.id === COMPANIONS[kind].who)!;
  return n.short ?? n.name;
}
/** The goods bought, by name. */
const BOUGHT = "greyfall.bought";
/** The staff in a lancer's own idle frame. */
const STAFF = { x: 114, y: 40, w: 23, h: 125 };
/** How far over a boat's waterline the captain stands in it, px. */
const SEAT = 26;
/** How far over a lift's landing its winch wheel turns and its platform's ring hangs, px. */
const WHEEL = 134;
const RING = 95;
/** The angle it comes to rest at. */
const STAFF_LIES = 78;
/** The Atlas's own sheets, not the pack's: lifts, travel gates and the fields' wheat, drawn in the pack's palette. */
const ATLAS_ART = {
  liftFrame: "/art/lifts/frame.png",
  liftCar: "/art/lifts/car.png",
  liftWheel: "/art/lifts/wheel.png",
  gateClosed: "/art/gates/gate-closed.png",
  gateOpen: "/art/gates/gate-open.png",
  keepOpen: "/art/gates/keep-open.png",
  exitSteps: "/art/gates/steps.png",
  ladderDown: "/art/ladders/down.png",
  ladderUp: "/art/ladders/up.png",
  wheat: "/art/props/wheat.png",
} as const;
const LESS_IS_BETTER: ReadonlySet<keyof Kit> = new Set(["block", "roll", "swing", "weight"]);
/** Each of the captain's numbers, named and in words, as the sack and a good's card show it. */
const STATS: Record<keyof Kit, { label: string; words: (n: number) => string }> = {
  hp: { label: "Health", words: String },
  attack: { label: "Attack", words: String },
  flasks: { label: "Embers", words: String },
  flask: { label: "Ember heal", words: String },
  block: { label: "Block cost", words: (n) => `${Math.round((n / STAMINA.block) * 100)}%` },
  greed: { label: "Gold from kills", words: (n) => `${Math.round(n * 100)}%` },
  stamina: { label: "Stamina", words: String },
  swing: { label: "Swing wait", words: (n) => `${Math.round(n * 100)}%` },
  roll: { label: "Roll cost", words: String },
  find: { label: "Trade goods", words: (n) => `${Math.round(n * 100)}%` },
  reach: { label: "Reach", words: String },
  weight: { label: "Weight", words: (n) => `${Math.round(n * 100)}%` },
};
const BAND = "greyfall.band";
const ORDER_WORD: Record<BandOrder, string> = { follow: "Follow me", attack: "Attack my target", hold: "Hold here" };
/** One of the folk who talk, standing at their spot. */
interface Folk {
  npc: Npc;
  at: Cell;
  talks: readonly Talk[];
  s: Phaser.GameObjects.Sprite;
  near: boolean;
  bubble: Phaser.GameObjects.Text | null;
  tag: Phaser.GameObjects.Text;
  /** Walking the captain somewhere: not to be talked to, nor turned to face them. */
  leading?: boolean;
}

/** A lift at a way out: its platform on a rope, let into the ground at its upper end (`top`), under a winch tower but
 *  where it hangs from the sky. `feet` is the y stood at on it. */
interface Hoist {
  exit: Exit;
  top: boolean;
  x: number;
  feet: number;
  car: Phaser.GameObjects.Image;
  rope: Phaser.GameObjects.Graphics;
  frame?: Phaser.GameObjects.Image;
  wheel?: Phaser.GameObjects.Image;
}

/** What the captain has heard and done, kept on this browser; a blocked store only means folk repeat themselves. */
function remembered<T extends string>(key: string): Set<T> {
  try {
    return new Set(JSON.parse(journeyStorage().getItem(key) ?? "[]") as T[]);
  } catch {
    return new Set();
  }
}
/** Bumped on every write to the save, so the HUD reads the quest log again on a talk heard or a gate opened. */
let saves = 0;
function remember(key: string, set: ReadonlySet<string>): void {
  saves++;
  try {
    journeyStorage().setItem(key, JSON.stringify([...set]));
  } catch {}
}
const HEARD = "greyfall.heard";
/** The bonfire last rested at; until one is, the Harbour square's. */
const REST = "greyfall.rest";
/** Every bonfire rested at, `area:col,row`, the places the map can travel to. */
const KINDLED = "greyfall.kindled";
const INGLE_FIRES = FIRES.filter((f) => f.area === "ingle").map((f) => `${f.area}:${f.col},${f.row}`);
/** Every area entered, for the quest log's places reached; a save from before it counts its bonfires' areas. */
const VISITED = "greyfall.visited";
/** The bonfire last rested at; none yet, and the captain wakes at the Landing's entry, by the boat. */
function restPoint(): { area: AreaId; col: number; row: number } | null {
  try {
    const r = JSON.parse(journeyStorage().getItem(REST) ?? "null") as { area: AreaId; col: number; row: number } | null;
    if (r && areaMap(r.area).fires.some((f) => f.col === r.col && f.row === r.row)) return r;
  } catch {}
  return null;
}
/** Gold carried, the gold stones already taken, and the gold left where the captain last died: kept on this browser. */
const GOLD = "greyfall.gold";
/** Each notice's foes felled so far, or "paid" once its gold is taken. */
const NOTICED = "greyfall.notices";
/** Each hold's rank as last told, so a rise is told once. */
const STANDING = "greyfall.standing";
/** Each kind felled, how many times: the bestiary's pages. */
const BESTIARY = "greyfall.bestiary";
const noticed = (): Record<string, number | "paid"> => stored(NOTICED, {});
/** A contract's clues read since it was taken, kept beside its tally; absent until it is taken. */
const readKey = (n: Notice): string => `${n.id}.read`;
const stateOf = (n: Notice, done: Record<string, number | "paid">): NoticeState => noticeState(n, done[n.id], done[readKey(n)] as number | undefined);
/** Bosses slain, which never come back, and the keys they drop, by the boss's kind. */
const SLAIN = "greyfall.slain";
const KEYS = "greyfall.keys";
/** Bosses met, whose first-meeting scene has played; it plays once, as in the Souls games. */
const MET = "greyfall.met";
const BOSS_KEY: Partial<Record<string, string>> = { minotaur: "Ember Key", barrowKing: "Horned Key", weaver: "Silk Key", sunSentinel: "Sun Key" };
/** The old kings' crown, a piece to every hold, each dropped with its lord's key: docs/world/purpose.md. */
const PIECE: Partial<Record<string, string>> = { minotaur: "Highward's Piece", barrowKing: "Kingsrest's Piece", weaver: "Lanternport's Piece", oldBamboo: "Citadel's Piece", sunSentinel: "Stiltwater's Piece" };
/** All a boss drops, key and piece, as one name; empty for one that drops neither. */
const dropName = (kind: string): string => [BOSS_KEY[kind], PIECE[kind]].filter(Boolean).join(" and ");
/** What a boss's fall proves, raised from SLAIN on each entry so old saves have it too. */
const BOSS_FLAG: Partial<Record<string, WorldFlag>> = { stoneWarden: "wardenDead", minotaur: "trollKey", barrowKing: "hornedKey", weaver: "weaverDead", warlord: "warlordDead", shellBelow: "shellDead", oldBamboo: "bambooDead", sunSentinel: "sentinelDead" };
const BOSSES = new Set(["troll", "minotaur", "rampartBull", "stoneWarden", "barrowKing", "weaver", "shellBelow", "warlord", "oldBamboo", "sunSentinel"]);
/** What a boss's cry throws out round it. */
/** The skills with keys of their own, paid in spirit; the flourishes play out in the running fight. */
type Flourish = "emberStep" | "cinderStorm" | "fallingStar";
const SPECIALS: Record<Special, { key: string; name: string }> = {
  emberwave: { key: "U", name: "Ember Wave" },
  lastEmber: { key: "I", name: "Last Ember" },
  emberStep: { key: "J", name: "Ember Step" },
  cinderStorm: { key: "P", name: "Cinder Storm" },
  fallingStar: { key: "M", name: "Falling Star" },
};
type Burst = "cracks" | "web" | "rays" | "leaves" | "gust" | "wisps";
type Entrance = "rise" | "descend" | "charge" | "kindle" | "drink" | "shine" | "stamp";
/** How a boss comes into its opening scene, over `ms`, and its cry: the sound, its volume and its pitch. One with no
 *  `how` has just dropped in. Who each is: docs/world, their land's bosses.md. */
const ENTRANCE: Partial<Record<string, { how?: Entrance; ms: number; burst: Burst; cry: [string | readonly string[], number, number] }>> = {
  minotaur: { how: "kindle", ms: 1500, burst: "cracks", cry: [TROLL_ROAR, 0.8, 1.1] },
  rampartBull: { how: "charge", ms: 1100, burst: "gust", cry: [TROLL_CHARGE, 0.9, 1.1] },
  stoneWarden: { ms: 0, burst: "gust", cry: [TROLL_ROAR, 0.6, 1.6] },
  barrowKing: { how: "rise", ms: 1700, burst: "wisps", cry: [TROLL_ROAR, 0.7, 0.7] },
  weaver: { how: "descend", ms: 1700, burst: "web", cry: [TROLL_ROAR, 0.6, 1.8] },
  warlord: { how: "drink", ms: 1700, burst: "cracks", cry: [TROLL_LAND, 1, 0.8] },
  oldBamboo: { how: "stamp", ms: 1800, burst: "leaves", cry: [TROLL_ROAR, 0.8, 0.85] },
  sunSentinel: { how: "shine", ms: 1500, burst: "rays", cry: [CLASH, 1, 0.8] },
};
/** Not on their ground until their entrance. */
const UNSEEN: ReadonlySet<Entrance | undefined> = new Set(["rise", "descend", "charge"]);
/** The exit last gone through, so a crossing lands at the way of the same name when two ways join the same areas. */
const VIA = "greyfall.via";
/** Where a way within one area was taken from, so the crossing lands at its other end. */
const VIA_AT = "greyfall.viaAt";
/** How long an arena's ground rumbles and cracks before a shift breaks it, in ms. */
const SHIFT_WARN = 1000;

/** A boss's turn to its second phase: the colour the room flashes, and the words across the screen. */
const TURN: Partial<Record<string, { colour: number; herald: string }>> = {
  minotaur: { colour: 0xff6a2a, herald: "The Ash Takes Fire" },
  rampartBull: { colour: 0xc8b0a0, herald: "The Chief Is Thrown" },
  stoneWarden: { colour: 0xa8acb4, herald: "Its Mate Wakes" },
  barrowKing: { colour: 0x8cf0b4, herald: "The Dirge Begins" },
  weaver: { colour: 0xf0ece0, herald: "The Web Closes" },
  shellBelow: { colour: 0x6ab0c8, herald: "The Isle Shakes" },
  warlord: { colour: 0x9c9fa8, herald: "The Crown Drinks Deep" },
  oldBamboo: { colour: 0x8cd080, herald: "The Cubs Come Back" },
  sunSentinel: { colour: 0xffe080, herald: "The Shield Is Cast Down" },
};
/** Stone the Belfry's bell dazes when struck. */
const STONE: ReadonlySet<string> = new Set(["stoneWarden", "gargoyle"]);
/** A boss whose fall is worth an ember more, for good: the Landing's troll, the reward for going back to him. */
const BOSS_FLASK: ReadonlySet<string> = new Set(["troll"]);
/** A hit flash over: back to the sprite's own colour, its base tint if it has one. */
function untint(s: Phaser.GameObjects.Sprite): void {
  const tint = s.getData("tint") as number | undefined;
  if (tint) s.setTint(tint);
  else s.clearTint();
}
/** What the captain was called at the start. Not `greyfall.name`, the duel's name, which a new game keeps. */
const NAME = "greyfall.hero";
/** The goods in the sack: those the save holds, and on a dev page every weapon too, never saved, as both share one save. */
function owned(): Set<string> {
  const dev = location.pathname.startsWith("/atlas/dev") ? (Object.keys(ITEMS) as ItemName[]).filter((i) => slotOf(i) === "weapon") : [];
  return new Set([...remembered(BOUGHT), ...dev]);
}
/** The captain's numbers from the goods owned and the levels bought. */
function gearNow(): Kit {
  return kit(owned(), levels(), worn());
}
/** The charms, weapon and coat on; a save from before them wears the charms it owns. */
const WORN = "greyfall.worn";
function worn(): Worn {
  const was = stored<Worn | null>(WORN, null);
  return was ?? [...remembered(BOUGHT)].reduce(wearIfFree, { charms: [] } as Worn);
}
function levels(): Levels {
  return savedLevels(stored<Record<string, unknown>>(LEVELS, {}));
}
/** XP earned from kills; an old save, whose levels were bought with gold, starts at the XP of the level it bought. */
function xp(): number {
  return stored<number>(XP, xpAt(heroLevel(levels())));
}
/** Embers carried at full: the base once Ferrow has given it, the shards bought, and one for each boss that gives one. */
function maxFlasks(): number {
  return gearNow().flasks - ungiven() + bossFlasks();
}
/** The base embers held back until the Harbour's fire is lit; only a gift's ember goes through Tidewake. */
function ungiven(): number {
  return remembered<WorldFlag>(FLAGS).has("embersGiven") ? 0 : HERO.flasks;
}
function bossFlasks(): number {
  return [...remembered(SLAIN)].filter((k) => BOSS_FLASK.has(k)).length;
}
/** One of the captain's numbers in words, with `gear`: the embers with those the bosses gave. */
function statWords(k: keyof Kit, gear: Kit): string {
  return STATS[k].words(k === "flasks" ? gear.flasks - ungiven() + bossFlasks() : gear[k]);
}
/** A way out shut until its guarding boss falls, or the captain has already rested on the far side; or a shortcut not
 *  yet opened from the far side. */
/** The keys a locked way still wants, by the names they carry. */
function missingKeys(e: Exit): string[] {
  const keys = remembered(KEYS);
  return (e.keys ?? []).filter((k) => !keys.has(k)).map((k) => (e.crown ? PIECE[k] : BOSS_KEY[k]) ?? "key");
}
/** Whether a way out of `here` is shut. A guarded one is open once a fire past it is lit, but a way to another spot of
 *  the same area has none past it. */
function barred(e: Exit, here?: AreaId): boolean {
  if (e.shut && !remembered(FLAGS).has(e.shut)) return true;
  if (missingKeys(e).length) return true;
  return !!e.guard && !remembered(SLAIN).has(e.guard) && (e.to === here || ![...remembered(KINDLED)].some((k) => k.startsWith(`${e.to}:`)));
}
const TAKEN = "greyfall.taken";
const LOST = "greyfall.lost";
const LEVELS = "greyfall.levels";
const XP = "greyfall.xp";
/** Trade goods carried, by count. */
const HELD = "greyfall.loot";
const held = (): Partial<Record<LootName, number>> => stored(HELD, {});
type Lost = { area: AreaId; col: number; row: number; gold: number; xp?: number };
function stored<T>(key: string, empty: T): T {
  try {
    return (JSON.parse(journeyStorage().getItem(key) ?? "null") as T | null) ?? empty;
  } catch {
    return empty;
  }
}
function store(key: string, value: unknown): void {
  saves++;
  try {
    if (value === null) journeyStorage().removeItem(key);
    else journeyStorage().setItem(key, JSON.stringify(value));
  } catch {}
}
/** How many of the engine's map moves (MOVED) this browser's save has followed; New game keeps it, its save being new. */
const MOVES = "greyfall.moves";
/** Every saved cell moved with its map, once a move: the fires lit, the gold stones taken, the rest and the gold left. */
function rehome(): void {
  for (const m of MOVED.slice(stored(MOVES, 0))) {
    const inside = (c: number, r: number): boolean => !m.box || (c >= m.box.x && c < m.box.x + m.box.w && r >= m.box.y && r < m.box.y + m.box.h);
    const key = (k: string): string => {
      const [area, at] = k.split(":");
      if (area !== m.from || !at) return k;
      const [c, r] = at.split(",").map(Number);
      return inside(c!, r!) ? `${m.to}:${c! + m.dc},${r! + m.dr}` : k;
    };
    const cell = <T extends { area: string; col: number; row: number }>(x: T | null): T | null => (x?.area === m.from && inside(x.col, x.row) ? { ...x, area: m.to as AreaId, col: x.col + m.dc, row: x.row + m.dr } : x);
    remember(KINDLED, new Set([...remembered(KINDLED)].map(key)));
    store(TAKEN, stored<string[]>(TAKEN, []).map(key));
    store(REST, cell(stored<{ area: string; col: number; row: number } | null>(REST, null)));
    store(LOST, cell(stored<Lost | null>(LOST, null)));
  }
  store(MOVES, MOVED.length);
}
/** Goods thrown down by the folk and not picked up yet, kept on this browser so they wait there. */
const THROWN = "greyfall.thrown";
type Thrown = { item: ItemName; area: AreaId; col: number; row: number };
/** Goods that changed their name, old to new, so a save from before keeps them. */
const RENAMED: Record<string, ItemName> = { "Brine Flask": "Tinder Tin", "Salt-Glass Flask": "Salt-Glass Lantern" };
function renameGoods(): void {
  const bought = remembered(BOUGHT);
  if ([...bought].some((i) => i in RENAMED)) remember(BOUGHT, new Set([...bought].map((i) => RENAMED[i] ?? i)));
  const thrown = stored<Thrown[]>(THROWN, []);
  if (thrown.some((t) => t.item in RENAMED)) store(THROWN, thrown.map((t) => ({ ...t, item: RENAMED[t.item] ?? t.item })));
}
/** Gold on the ground: a monster's drop, a gold stone, or the gold left at the last death; or a good thrown down. */
interface Pile {
  at: Cell;
  gold: number;
  item?: ItemName;
  /** A trade good, taken only with E. */
  loot?: LootName;
  /** The kind of the boss whose key this is. */
  key?: string;
  s: Phaser.GameObjects.Image;
  stone?: string;
  lost?: boolean;
  /** The XP left with it, at a death. */
  xp?: number;
  /** A stone's glow in the dark of the Underneath. */
  shine?: Phaser.GameObjects.Image;
}
const FLAGS = "greyfall.flags";
const npcLook = (n: Npc): Dweller => ({ kind: n.kind, col: n.at.col, row: n.at.row, color: n.kind === "gnome" ? undefined : (n.color ?? "blue"), act: n.act });
/**
 * Each underground map lit its own way: the rock's own dark, how much the open floor shows unlit, the colour its
 * lights cast. The Undercroft is torchlit masonry, the Deeps the darkest and lit ghost-green, the Hollow the
 * brightest, a vast cave in pale blue where the gold glows far. `fire` is the colour of the ground by a flame, where a
 * cold `glow` would turn the flame's own light green.
 */
const UNDER: Partial<Record<AreaId, { rock: number; ambient: number; glow: number; gold: number; fire: number }>> = {
  undercroft: { rock: 0x19202a, ambient: 0.46, glow: 0xadc4dd, gold: 4, fire: 0xffd0a0 },
  deeps: { rock: 0x0e1214, ambient: 0.38, glow: 0x76d6b0, gold: 4, fire: 0xffd2a6 },
  hollow: { rock: 0x16202e, ambient: 0.34, glow: 0x78bcff, gold: 8, fire: 0xffd0a0 },
  shellisle: { rock: 0x100f21, ambient: 0.32, glow: 0xd8adff, gold: 6, fire: 0xffc8a0 },
  barrow: { rock: 0x1b1521, ambient: 0.55, glow: 0xe1b8dc, gold: 4, fire: 0xffcaa0 },
  web: { rock: 0x181520, ambient: 0.48, glow: 0xb69cde, gold: 4, fire: 0xffc8a0 },
  // The tutorial's sea cave: dark, in cool sea-grey light, and warm only by the torches that show the way.
  landing: { rock: 0x182029, ambient: 0.4, glow: 0x98bdd0, gold: 4, fire: 0xffc890 },
  // The Ring at its end is a fight, so its floor is lit through: a dark centre hid the troll's warnings.
  ring: { rock: 0x1e2226, ambient: 0.75, glow: 0xffca86, gold: 4, fire: 0xffca86 },
};

type Exit = AreaMap["exits"][number];
type Lock = NonNullable<AreaMap["locks"]>[number];

interface Tracked {
  s: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  b: Phaser.Geom.Rectangle;
  tier: TierId;
}

export class AtlasScene extends Phaser.Scene {
  private hooks!: AtlasHooks;
  private map!: AtlasMap;
  /** The tier being built, while it is. */
  private building: TierId = "surface";
  private view: TierId = "surface";
  private cams!: Record<TierId, Phaser.Cameras.Scene2D.Camera>;
  // `rows`: shown only while no more than that many rows are in view.
  private names: { text: Phaser.GameObjects.Text; px: number; tier: TierId; rows?: number }[] = [];
  private live: Tracked[] = [];
  /** The room the playtest's fight is kept to. */
  private trialRoom: District | undefined;
  /** The unlit bonfires of this area, by `area:col,row`, each with what lights it. */
  private unlit = new Map<string, () => void>();
  /** Paints the dark of this underground map again, as a bonfire in it catches. */
  private hoists: Hoist[] = [];
  private tour = false;
  /** Dev: the boss whose opening is being shown. */
  private staged: string | null = null;
  /** The leap into a drop, held until the page has let it go ahead. */
  private plunge: (() => void) | null = null;
  private relight: ((ms?: number) => void) | null = null;
  private drag: { x: number; y: number; sx: number; sy: number; moved: boolean } | null = null;
  /** In an area's own map: that map. */
  private local: AreaMap | null = null;
  private built = new Set<TierId>();
  /** In an area's map: the hero, where it rises again, what it is walking to or fighting, the monsters. */
  private hero: Body | null = null;
  /** The right button held in play: the shield up, as F. */
  private shieldUp = false;
  private keys: Record<"up" | "down" | "left" | "right" | "w" | "a" | "s" | "d", Phaser.Input.Keyboard.Key> | null = null;
  private stamina: number = STAMINA.max;
  /** When stamina was last spent: it comes back only after a pause. */
  private spentAt = -1e9;
  /** Space is down: past the roll, a sprint. */
  private spaceDown = false;
  /** When a roll was asked for and not yet made. */
  private rollAsked = -1e9;
  /** An ember burned whose health has not landed yet: the shield stays down for it, and a whole blow puts it out. */
  private mending: { land: Phaser.Time.TimerEvent; drop: Phaser.GameObjects.Image } | null = null;
  /** A swing's tail, its blow landed or missed: a roll may cut it short. */
  private tail = { from: 0, until: 0 };
  /** Until when a hero just struck cannot be struck again; 0 once that has worn off. */
  private mercyUntil = 0;
  /** A roll under way: until when it moves, until when nothing can hurt, which way, how fast, and when it last left an echo. */
  private roll = { until: 0, safe: 0, dx: 0, dy: 0, speed: 0, trail: 0, back: false, slipped: false };
  /** Until when a blow slipped makes the next one land harder. */
  private slipUntil = 0;
  /** Whose blow was slipped: the next blow goes back at it. */
  private slipped: Foe | null = null;
  /** Until when a blow held on the shield can be answered with a guard counter. */
  private counterUntil = 0;
  /** A guard broken by a blow it could not pay for holds nothing up until then. */
  private guardBroken = 0;
  /** When O last threw the shield out into a parry, and when it was last pressed at all. */
  private parryAt = -1e9;
  private pressAt = -1e9;
  /** Until when a strong attack's wind-up shrugs off a blow. */
  private armoured = 0;
  /** A swing's blow still to land, undone by a flinch. */
  private swingHit: Phaser.Time.TimerEvent | null = null;
  private vitalsAt = 0;
  private vitalsKey = "";
  /** The way the captain last moved, in degrees clockwise from up the screen, and where it was last measured from. */
  private heading = { deg: 90, x: 0, y: 0 };
  private bossKey = "";
  /** A boss room's fog: the cells no one crosses, and the clouds drawn on them. */
  private sealed = new Set<string>();
  /** An arena's ground shifted this fight: the cells given way or heaped with rubble, the shifts done, and their art. */
  private broken = new Set<string>();
  private shifted = new Set<string>();
  private rubble: Phaser.GameObjects.GameObject[] = [];
  /** Ways shut until their key is carried, apart from the fog so a boss's fall never opens them. */
  private locked = new Set<string>();
  /** The posts barring each locked way, taken down when a shortcut is unbarred. */
  private lockPosts: { lock: Lock; s: Phaser.GameObjects.Image }[] = [];
  private exitBars: { exit: Exit; rail: Phaser.GameObjects.Image[] }[] = [];
  /** Emberwood torchlight follows the goblin. */
  private torchGlows: { s: Phaser.GameObjects.Sprite; glow: Phaser.GameObjects.Image }[] = [];
  /** What no one walks through: buildings, heaps, fence posts, and the boulders and trees standing in open ground. */
  private solid = new Set<string>();
  /** The area drawn small for the minimap, as an image url. */
  private chart: { url: string; marks: ChartMark[] } | undefined;
  /** The solid tiles that are a prop's or a rock's: the hero's feet meet the art's base there, not the whole tile. */
  private boxed = new Set<string>();
  private bases: Box[] = [];
  /** The townsfolk and creatures afoot, who block the hero where they stand. */
  private walkers: Phaser.GameObjects.Sprite[] = [];
  private logPiles: LogPile[] = [];
  /** The last quarter's former place the captain was counted as reaching. */
  private ward?: string;
  /** Each living boss's fog, by its kind. */
  private fog = new Map<string, Phaser.GameObjects.Sprite[]>();
  /** Mist over each boss room, by its boss's kind, hiding it until the captain is inside. */
  private mist = new Map<string, { veil: Phaser.GameObjects.Container; mask: Path2D }>();
  private chartBase?: HTMLCanvasElement;
  /** F held: the hero stands behind its shield. */
  private guarding = false;
  /** A blow pressed before the last swing was through: it goes the moment it can, not never. */
  /** The Cinder Storm's fires, while they burn. */
  private storm: { fires: Phaser.GameObjects.Sprite[]; from: number; tick: number; until: number } | null = null;
  private queued: false | Special | "swing" | "swingStrong" | "strong" | "bash" = false;
  /** Whether the hero ran this frame, and a running slash's lunge: until when, and which way. */
  private sprinting = false;
  private lunge: { until: number; dx: number; dy: number; speed: number; on?: Foe } = { until: 0, dx: 0, dy: 0, speed: 0 };
  /** Spirit for L's skills; until when a parry or a slip leaves the skybreaker open, and until when a skill earns none. */
  private spirit = 0;
  private openUntil = 0;
  private skillUntil = 0;
  /** Which skill is under way: one cut short by the next drops what it had still to do. */
  private skills = 0;
  /** L is down; a strong attack held back: since when, when the blade is up, how far on, and its light. Until when the next fills quicker. */
  private strongDown = false;
  private charge: { from: number; up: number; level: 0 | 1 | 2; quick: boolean; glow: Phaser.GameObjects.Image } | null = null;
  private flowUntil = 0;
  /** The hero's place in its three-swing combo. */
  private combo = 0;
  private spawn: Cell = { col: 0, row: 0 };
  private towerBows: Phaser.GameObjects.Sprite[] = [];
  private foes: Foe[] = [];
  /** The Ring's troll, overhead until the hero reaches the middle. */
  private aloft: Dweller | null = null;
  /** The ring a warmth-drinking crown draws round its boss, and when the next wisp leaves the hero for it. */
  private aura?: Phaser.GameObjects.Ellipse;
  private wisped = 0;
  /** When the next mote drifts up off a living boss's arena. */
  private stirred = 0;
  /** When the Belfry's bell may ring again. */
  private tolled = 0;
  private embers: Ember[] = [];
  /** Notes on the ground here, and the one being read. */
  private notes: Note[] = [];
  /** The contracts' clues laid on this map, by their words. */
  private clues = new Map<string, { notice: Notice; i: number; note: Note }>();
  private reading: Note | null = null;
  private folk: Folk[] = [];
  /** Ground walked since the last footstep sounded. */
  private stepped = 0;
  /** Till when the drill ground's clash of blades is already sounding. */
  private drillUntil = 0;
  /** Stops the bonfire's crackle, while the captain sits by one. */
  private crackle: (() => void) | null = null;
  /** Ground the Ring's troll has walked since his last footfall sounded. */
  private trollStepped = 0;
  /** Stops the boss music, while a boss's bar is up. */
  private bossTune: (() => void) | null = null;
  /** A boss's first meeting playing out: the camera is the scene's, and no boss bar shows. */
  private cinema = false;
  /** MET, read once an area is entered. */
  private met = new Set<string>();
  private talk: { folk: Folk; lines: readonly string[]; key: string; sets?: WorldFlag; gives?: ItemName; throws?: ItemName; page: number; deeds?: readonly Deed[]; pick: number } | null = null;
  /** The flags as the area was entered: who stands where, and what they say, holds until the captain leaves and comes back. */
  private seen = new Set<WorldFlag>();
  private nearName: string | null = null;
  /** How many things E could do here, and which one W/S has picked. */
  private eCount = 0;
  private ePick = 0;
  /** When W/S last picked among them: a tap picks, only a hold walks. */
  private ePickAt = -Infinity;
  /** Open with someone who hires out: Talk, Hire, Leave. */
  /** `shopping`: a merchant's goods are open, picked from the menu's Shop. */
  private menu: { folk: Folk; pick: number; shopping?: boolean; selling?: boolean } | null = null;
  /** Where the captain stood as a talk or menu opened: stepping off it, out of talk range, walks away from it. */
  private stood: Cell = { col: 0, row: 0 };
  private board: { pick: number } | null = null;
  /** The camera in close: at a bonfire, or on a merchant through their menu and the talks it opens. */
  private close: "fire" | "folk" | null = null;
  private seaTook: ItemName[] = [];
  private flasks: number = HERO.flasks;
  /** The captain's numbers with the goods bought. */
  private gear: Kit = kit(new Set());
  private gold = 0;
  private band: Companion[] = [];
  private bandOrder: BandOrder = "follow";
  /** The monster the captain last struck: on "attack my target", the band goes for it. */
  private lastHit: Foe | null = null;
  private piles: Pile[] = [];
  /** When the banner on screen goes, so the next waits its turn. */
  private heraldUntil = 0;
  /** The tiles under what a missile cannot pass, as "col,row". */
  private cover = new Set<string>();
  private readonly blocks = (c: Cell): boolean => this.cover.has(`${c.col},${c.row}`) || isForest(c.col, c.row);
  /** The captain stepping to their seat by a bonfire. */
  private settling: Phaser.Tweens.Tween | null = null;
  /** Resting or dead: the page is darkening and nothing more is done here. */
  private gone = false;
  private crossingFog = false;
  private heard = new Set<string>();
  private flags = new Set<WorldFlag>();
  /** The tracked task's area, kept across crossings (the page sets it), and the compass's goal cached for this area. */
  private wayTo: AreaId | null = null;
  private wayKey = "";
  private wayAt: Cell | null = null;
  private wayExit: Exit | null = null;
  private dev = false;
  private free = false;
  private devGod = false;
  private devKey = "";
  private devText: Phaser.GameObjects.Text[] = [];
  /** Where the free camera (dev mode, the world map) is kept, in px: the island with a margin, or the whole atlas. */
  private freeBox: Phaser.Geom.Rectangle | null = null;

  constructor() {
    super("atlas");
  }

  init(data: AtlasHooks): void {
    rehome();
    this.hooks = data;
    // A crossing restarts this same scene as the next area: start clean.
    this.hoists = [];
    this.trialRoom = undefined;
    this.tour = false;
    this.staged = null;
    this.plunge = null;
    this.building = "surface";
    this.view = "surface";
    this.names = [];
    this.live = [];
    this.unlit.clear();
    this.drag = null;
    this.local = null;
    this.built = new Set();
    this.hero = null;
    this.sealed = new Set();
    this.broken = new Set();
    this.shifted = new Set();
    this.rubble = [];
    this.locked = new Set();
    this.lockPosts = [];
    this.exitBars = [];
    this.torchGlows = [];
    this.solid = new Set();
    this.chart = undefined;
    this.chartBase = undefined;
    this.boxed = new Set();
    this.bases = [];
    this.walkers = [];
    this.logPiles = [];
    this.fog = new Map();
    this.crossingFog = false;
    this.mist = new Map();
    // The page keeps the last area's bar through a crossing; clear it, or a key of "" never sends the null.
    this.bossKey = "";
    this.hooks.onBoss?.(null);
    this.shieldUp = false;
    this.keys = null;
    this.towerBows = [];
    this.foes = [];
    this.aloft = null;
    this.embers = [];
    this.storm = null;
    this.notes = [];
    this.reading = null;
    this.guarding = false;
    this.mending = null;
    this.queued = false;
    this.spentAt = -1e9;
    this.spaceDown = false;
    this.rollAsked = -1e9;
    this.tail = { from: 0, until: 0 };
    this.mercyUntil = 0;
    this.openUntil = this.skillUntil = this.flowUntil = 0;
    this.strongDown = false;
    this.charge = null;
    this.spirit = this.hooks.trial ? SPIRIT.max : (this.hooks.carry?.spirit ?? 0);
    this.roll = { until: 0, safe: 0, dx: 0, dy: 0, speed: 0, trail: 0, back: false, slipped: false };
    this.slipUntil = this.counterUntil = 0;
    this.guardBroken = 0;
    this.parryAt = this.pressAt = -1e9;
    this.armoured = 0;
    this.vitalsKey = "";
    this.combo = 0;
    this.folk = [];
    this.talk = null;
    this.crackle?.();
    this.crackle = null;
    this.bossTune?.();
    this.bossTune = null;
    this.cinema = false;
    this.hooks.onCinema?.(false);
    this.nearName = null;
    this.menu = null;
    this.board = null;
    this.close = null;
    this.heard = remembered(HEARD);
    this.met = remembered(MET);
    this.flags = remembered(FLAGS);
    // A save from before standing starts where its deeds already put it, with no word of a rise.
    if (stored<Record<string, number> | null>(STANDING, null) === null) this.heedStanding(true);
    renameGoods();
    // Ashore anywhere past the Ring, whatever was lent on the Landing is gone: by the boat, or washed up off the troll.
    this.seaTook = data.area && data.area !== "landing" && data.area !== "ring" ? this.returnLoans() : [];
    this.gear = gearNow();
    this.stamina = this.gear.stamina;
    // What a crossing proves: down the well, the Watch Lift ridden down, the Moor Gate come through from the moor, the Greyfall reached.
    if (data.area === "undercroft") this.flag("wellDescended");
    if (data.area === "burg" && data.from === "steps") this.flag("watchLiftOpen");
    if (data.area === "harbour" && data.from === "barrowmoor") this.flag("moorGateOpen");
    if (data.area === "greyfall") this.flag("greyfallReached");
    if (data.area && AREAS.some((a) => a.id === data.area && a.tier !== "below")) this.flag("lanternportReached");
    // The one fire that never went out: nobody has to light it.
    if (data.area === "ingle") remember(KINDLED, new Set([...remembered(KINDLED), ...INGLE_FIRES]));
    if (data.area) remember(VISITED, new Set([...remembered<string>(VISITED), ...[...remembered<string>(KINDLED)].map((k) => k.split(":")[0]!), data.area]));
    for (const k of remembered<string>(SLAIN)) if (BOSS_FLAG[k]) this.flag(BOSS_FLAG[k]);
    // A save from before the flag, with Wren walking along.
    if (stored<string[]>(BAND, []).includes("archer")) this.flag("wrenJoined");
    // A save from before Ferrow gave the embers: lit the Harbour's fire, so carries them.
    if ([...remembered<string>(KINDLED)].some((k) => k.startsWith("harbour:"))) this.flag("embersGiven");
    this.seen = new Set(this.flags);
    this.flasks = data.carry?.flasks ?? maxFlasks();
    this.gold = stored(GOLD, 0);
    this.band = [];
    this.bandOrder = "follow";
    this.lastHit = null;
    this.piles = [];
    this.heraldUntil = 0;
    this.cover = new Set();
    this.gone = false;
    this.dev = !!data.dev;
    if (this.dev || !data.area) runOff();
    else runEnter(data.area, this.gold, heroLevel(levels()));
    this.free = false;
    this.devKey = "";
    this.devText = [];
    this.freeBox = null;
  }

  preload(): void {
    if (this.hooks.area) {
      // One area's map stands in for every tier; only its own is built.
      this.local = this.gated(playMap(this.hooks.area));
      this.map = { tiers: { sky: this.local, surface: this.local, below: this.local }, areas: [...AREAS], lifts: [] };
    } else {
      const { tiers, ...m } = atlasMap();
      this.map = { ...m, tiers: { sky: this.gated(tiers.sky), surface: this.gated(tiers.surface), below: this.gated(tiers.below) } };
    }
    loadTerrain(this);
    loadGroundColours(this);
    this.load.image("tilesetRoad", packUrl("Terrain/Tileset/Tilemap_color4.png"));
    if (!this.textures.exists("note")) this.load.image("note", packUrl("ui/paper.png"));
    if (!this.textures.exists("gold")) this.load.image("gold", packUrl("Terrain/Resources/Gold/Gold Resource/Gold_Resource.png"));
    if (!this.textures.exists("icons")) this.load.spritesheet("icons", "/icons/shikashi.png", { frameWidth: 32, frameHeight: 32 });
    const sheet = (key: string, s: Sheet): void => {
      if (this.textures.exists(key)) return;
      this.load.spritesheet(key, s.file.startsWith("/") ? s.file : packUrl(s.file), { frameWidth: s.frame, frameHeight: s.frameH ?? s.frame });
    };
    for (const tier of new Set(Object.values(this.map.tiers))) {
      for (const p of tier.props) {
        if (p.color) this.load.image(this.buildingKey(p), packUrl(`Buildings/${COLOR_DIR[p.color]} Buildings/${BUILDING_FILE[p.art]}`));
        else if (PROP[p.art]) sheet(`prop_${p.art}`, PROP[p.art]!);
      }
      for (const d of tier.dwellers) {
        const { idle, move, work, haul, frame } = this.look(d);
        for (const a of [idle, move, work, haul]) if (a) sheet(a.key, { file: a.file, frame, anchor: 0 });
      }
    }
    if (this.local) {
      if (this.arenaOf("sunSentinel")) {
        const { idle, work, frame } = this.look(TOWER_BOW);
        for (const a of [idle, work!]) sheet(a.key, { file: a.file, frame, anchor: 0 });
      }
      const { idle, move, frame } = this.look(HERO_LOOK);
      for (const a of [idle, move!, ...Object.values(HERO_ART)]) sheet(a.key, { file: a.file, frame, anchor: 0 });
      sheet(HEAL_FX.key, { file: HEAL_FX.file, frame: 192, anchor: 0 });
      if (!this.textures.exists(EMBER_ICON.key)) this.load.image(EMBER_ICON.key, packUrl(EMBER_ICON.file));
      for (const kind of ["lancer", "archer", "monk"] as const) {
        const l = this.look({ kind, col: 0, row: 0, color: "blue" });
        sheet(l.idle.key, { file: l.idle.file, frame: l.frame, anchor: 0 });
        if (l.move) sheet(l.move.key, { file: l.move.file, frame: l.frame, anchor: 0 });
        sheet(COMPANION_ATTACK[kind].key, { file: COMPANION_ATTACK[kind].file, frame: l.frame, anchor: 0 });
      }
      for (const m of Object.values(MISSILE)) {
        if (this.textures.exists(m.key)) continue;
        if (m.frame) this.load.spritesheet(m.key, packUrl(m.file), { frameWidth: m.frame, frameHeight: m.frame });
        else this.load.image(m.key, packUrl(m.file));
      }
      for (const [n] of this.folkHere()) {
        const l = this.look(npcLook(n));
        sheet(l.idle.key, { file: l.idle.file, frame: l.frame, anchor: 0 });
      }
      for (const d of this.local.dwellers) {
        const b = BEAST[d.kind];
        if (FOES[d.kind] && b?.attack) sheet(`beast_${d.kind}_attack`, { file: b.attack, frame: b.frame, anchor: 0 });
        for (const k of ["windup", "recovery"] as const) if (b?.[k]) sheet(`beast_${d.kind}_${k}`, { file: b[k]!, frame: b.frame, anchor: 0 });
        const turned = BOSS_KITS[d.kind]?.rage?.look;
        if (turned) {
          const { idle, move, frame } = this.look({ kind: turned, col: 0, row: 0 });
          sheet(idle.key, { file: idle.file, frame, anchor: 0 });
          if (move) sheet(move.key, { file: move.file, frame, anchor: 0 });
        }
        for (const m of Object.values(BOSS_KITS[d.kind]?.moves ?? {})) {
          if (!m.summon) continue;
          const { idle, move, frame } = this.look({ kind: m.summon.kind, col: 0, row: 0 });
          sheet(idle.key, { file: idle.file, frame, anchor: 0 });
          if (move) sheet(move.key, { file: move.file, frame, anchor: 0 });
          const b = BEAST[m.summon.kind];
          if (b?.attack) sheet(`beast_${m.summon.kind}_attack`, { file: b.attack, frame: b.frame, anchor: 0 });
        }
      }
      sheet("blast", { file: "Particle FX/Explosion_01.png", frame: 192, anchor: 0 });
    }
    for (const k of ["deadTree", "stump", "bones", "skullSpike", "goldStone", "woodPile"]) sheet(`prop_${k}`, PROP[k]!);
    for (const n of [3, 4]) sheet(`stump${n}`, { file: `Terrain/Resources/Wood/Trees/Stump ${n}.png`, frame: 192, frameH: 256, anchor: 0 });
    BIG_TREE.forEach((t, i) => sheet(`bigTree${i}`, t));
    sheet("fire", FIRE);
    if (!this.textures.exists("blast")) sheet("blast", { file: "Particle FX/Explosion_01.png", frame: 192, anchor: 0 });
    sheet("kindle", { file: "Particle FX/Fire_03.png", frame: 64, anchor: 0.9 });
    if (!this.textures.exists("log")) this.load.image("log", packUrl("Terrain/Resources/Wood/Wood Resource/Wood Resource.png"));
    this.load.spritesheet("fence", packUrl(FENCE), { frameWidth: 64, frameHeight: 64 });
    for (const [key, file] of Object.entries(ATLAS_ART)) if (!this.textures.exists(key)) this.load.image(key, file);
    // The pack's dust puffs: the fog gates are banked from their first frame, and wisps off them play the rest.
    this.load.spritesheet("fogPuff", packUrl("Particle FX/Dust_02.png"), { frameWidth: 64, frameHeight: 64 });
  }

  /** The sheets a dweller plays, keyed so a colour and a job load once. */
  private look(d: Dweller): { idle: Art; move?: Art; work?: Art; haul?: Art; frame: number; anchor: number; scale: number; fly: boolean; swim: boolean } {
    if (d.color) {
      const k = KNIGHT[d.kind]!;
      const dir = `Units/${COLOR_DIR[d.color]} Units/`;
      const act = d.kind === "pawn" && d.act ? PAWN_ACT[d.act] : undefined;
      const drill = d.act === "drill" ? DRILL[d.kind] : undefined;
      const back = d.returnAct && PAWN_ACT[d.returnAct];
      const work = d.returnAct ? back?.idle ?? k.idle : act?.work ?? drill;
      const haul = d.returnAct ? back?.move ?? k.move : act?.haul;
      const art = (file: string): Art => ({ key: `${d.color}_${file}`, file: dir + file });
      return {
        idle: art(act?.idle ?? k.idle),
        move: art(act?.move ?? k.move),
        ...(work && { work: art(work) }),
        ...(haul && { haul: art(haul) }),
        frame: k.frame,
        anchor: k.anchor,
        scale: d.scale ?? 1,
        fly: false,
        swim: false,
      };
    }
    const b = BEAST[d.kind]!;
    // A beast at a hammer swings its attack on the spot: a gnome at its mallet.
    const swing = d.act === "hammer" && b.attack;
    return {
      idle: swing ? { key: `beast_${d.kind}_attack`, file: swing } : { key: `beast_${d.kind}_idle`, file: b.idle },
      move: b.move ? { key: `beast_${d.kind}_move`, file: b.move } : undefined,
      frame: b.frame,
      anchor: b.anchor,
      scale: (b.scale ?? 1) * (d.scale ?? 1),
      fly: b.fly ?? false,
      swim: b.swim ?? false,
    };
  }

  private buildingKey(p: Placed): string {
    return `bld_${p.color}_${p.art}`;
  }

  create(): void {
    prepareTerrain(this);
    this.makeAnims();
    this.glowTextures();

    // Each tier is built on its own island and kept to its own camera, the first time it is shown.
    const main = this.cameras.main;
    this.cams = {
      surface: main,
      below: this.cameras.add(0, 0, main.width, main.height).setBackgroundColor(0x101018),
      sky: this.cameras.add(0, 0, main.width, main.height),
    };
    const resize = (size: Phaser.Structs.Size): void => {
      for (const c of Object.values(this.cams)) c.setSize(size.width, size.height);
      if (this.playing) this.active.setZoom(this.playZoom());
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, resize));

    if (this.local) {
      // The camera stays inside the area, and opens on where a traveller arrives.
      const local = this.local;
      const cam = this.cams[local.id];
      // Bounds after show(): it builds the map, and only then is the grid this area's size.
      this.show(local.id);
      for (const c of Object.values(this.cams)) c.setBounds(0, 0, STRAT_COLS * CELL, STRAT_ROWS * CELL);
      // A traveller arrives at the exit back the way they came, not the area's front door, on the nearest open tile.
      // Woken from a rest or a death, beside the bonfire rested at, not on the fire itself; washed up off the troll, at the pier.
      const washedUp = this.hooks.from === "ring" && local.area === "harbour";
      const rest = this.hooks.arrive === "rest" && !washedUp ? restPoint() : null;
      const fire = rest?.area === local.area ? mapCell(rest.area, rest) : null;
      const via = stored<string>(VIA, "");
      const left = stored<string | null>(VIA_AT, null);
      const back = local.exits.find((e) => e.to === this.hooks.from && e.name === via && `${e.at.col},${e.at.row}` !== left) ?? local.exits.find((e) => e.to === this.hooks.from);
      const foe = local.dwellers.find((d) => d.kind === this.hooks.trial);
      this.trialRoom = foe && districtOf(local, Math.round(foe.col), Math.round(foe.row));
      const at = foe ? { col: Math.round(foe.col), row: Math.round(foe.row) + (BOSS_KITS[foe.kind]?.drops ? 1 : 4) } : (fire ?? (this.hooks.trial === "hub" ? local.fires[1] : undefined) ?? back?.arrive ?? back?.at ?? local.entry);
      const open = (c: Cell): boolean => (!this.trialRoom || districtOf(local, c.col, c.row) === this.trialRoom) && isWalkable(c.col, c.row) && !isSlope(c.col, c.row) && !(fire && c.col === fire.col && c.row === fire.row);
      const near = open(at) ? at : (findRoute(at, open)?.at(-1) ?? local.entry);
      this.spawn = near;
      for (const p of local.props) if (COVER_ART.has(p.art)) for (const c of footprint(p)) this.cover.add(`${c.col},${c.row}`);
      for (const k of solidCells(local)) this.solid.add(k);
      const ground = (i: number) => `#${(this.textures.getPixel(80, 80, `tilesetC${i}`, "__BASE")?.color ?? 0x5a8a3a).toString(16).padStart(6, "0")}`;
      this.chartBase = chart(local, ground);
      this.chart = { url: "", marks: [...local.fires.map((f) => ({ col: f.col + CHART_PAD, row: f.row + CHART_PAD, kind: "fire" as const })), ...local.exits.map((e) => ({ col: e.at.col + CHART_PAD, row: e.at.row + CHART_PAD, kind: e === back && !rest ? "back" as const : "exit" as const }))] };
      for (const p of local.props) this.baseOf(p);
      const healing = maxFlasks() > 0;
      this.notes = (this.hooks.trial ? [] : (local.notes ?? [])).filter((n) => healing || !HEAL_NOTE.test(n.text));
      for (const n of this.notes) this.addNote(n);
      this.clues.clear();
      this.placeContracts();
      this.spawnHero(near);
      if (this.hooks.carry) this.hero!.hp = Math.max(1, Math.min(this.hero!.max, this.hooks.carry.hp));
      for (const item of this.seaTook) this.time.delayedCall(1200, () => this.float(this.hero!.s.x, this.hero!.s.y - this.hero!.lift - 30, `The sea took ${item}`, "#9fc8d8", 2600));
      this.hooks.onFlasks?.(this.flasks, maxFlasks());
      this.hooks.onGold?.(this.gold);
      this.emitSack();
      this.walking().forEach((kind, i) => this.addCompanion(kind, this.hooks.carry?.band[i]));
      this.emitBand();
      this.fogGate();
      if (foe) {
        this.clearMist(foe.kind, 1);
        this.fogMouths();
      }
      this.refreshChart();
      this.lockGates();
      if (this.hooks.dev && new URLSearchParams(window.location.search).has("walls")) this.showWalls();
      const k = this.input.keyboard;
      k?.on("keydown-ONE", () => this.command("follow"));
      k?.on("keydown-TWO", () => this.command("attack"));
      k?.on("keydown-THREE", () => this.command("hold"));
      for (const [key, d, across] of [["W", -1, false], ["UP", -1, false], ["A", -1, true], ["LEFT", -1, true], ["S", 1, false], ["DOWN", 1, false], ["D", 1, true], ["RIGHT", 1, true]] as const) k?.on(`keydown-${key}`, (e: KeyboardEvent) => this.movePick(d, across, e.repeat));
      for (const key of ["Q", "ESC"]) k?.on(`keydown-${key}`, (e: KeyboardEvent) => !e.repeat && this.back());
      k?.on("keydown-SPACE", (e: KeyboardEvent) => !e.repeat && ((this.spaceDown = true), (this.rollAsked = this.time.now), this.dodge(this.time.now)));
      k?.on("keyup-SPACE", () => (this.spaceDown = false));
      // The gold left at the last death waits where it fell, glowing, until it is picked up or the captain dies again.
      const lost = stored<Lost | null>(LOST, null);
      if (lost && this.onMap(lost.area)) this.dropGold(mapCell(lost.area, lost), lost.gold, { lost: true, xp: lost.xp });
      for (const t of stored<Thrown[]>(THROWN, [])) if (this.onMap(t.area)) this.piles.push({ at: mapCell(t.area, t), gold: 0, item: t.item, s: this.drawStaff(mapCell(t.area, t)) });
      for (const f of FINDS) if (this.onMap(f.area) && !remembered(BOUGHT).has(f.item)) this.layFind(mapCell(f.area, f.at), f.item);
      for (const { boss } of local.arenas ?? []) {
        const at = local.bosses.find((b) => local.dwellers.some((d) => d.kind === boss && Math.abs(d.col - b.col) + Math.abs(d.row - b.row) < 2)) ?? local.bosses[0];
        if (dropName(boss) && remembered(SLAIN).has(boss) && !remembered(KEYS).has(boss) && at) this.dropKey(at, boss);
      }
      this.input.keyboard?.on("keydown-R", (e: KeyboardEvent) => !e.repeat && this.quaff());
      // K strikes the way the hero faces, L strikes strong; O held raises the shield; a bow draws while K is held, and O
      // aims a fire arrow.
      k?.on("keydown-K", (e: KeyboardEvent) => {
        if (e.repeat) return;
        this.attack(this.time.now);
      });
      for (const [skill, { key }] of Object.entries(SPECIALS)) k?.on(`keydown-${key}`, (e: KeyboardEvent) => !e.repeat && this.cast(skill as Special, this.time.now));
      k?.on("keydown-L", (e: KeyboardEvent) => !e.repeat && ((this.strongDown = true), this.heavy(this.time.now)));
      k?.on("keyup-L", () => (this.strongDown = false));
      k?.on("keydown-O", (e: KeyboardEvent) => (!e.repeat && this.parry(this.time.now), (this.shieldUp = true)));
      k?.on("keyup-O", () => (this.shieldUp = false));
      for (const [n, w] of this.folkHere()) this.addFolk(n, w);
      this.input.keyboard?.on("keydown-E", (e: KeyboardEvent) => this.interact(e.repeat));
      this.setFree(false, this.hero!.at, true);
      if (this.hooks.free) this.setFree(true);
      if (this.hooks.arrive === "fall") {
        // Dropped in: the hero comes down onto the spot and lands with a jolt.
        const s = this.hero!.s;
        const y = s.y;
        s.setY(y - 3 * CELL);
        this.tweens.add({ targets: s, y, duration: 650, ease: "Bounce.easeOut", onComplete: () => cam.shake(140, 0.004) });
      } else if (this.hooks.arrive && this.hooks.arrive !== "rest" && !this.hooks.free) {
        const hoist = this.hoists.find((l) => l.exit === back);
        if (via === "The Boat") this.disembark();
        else if (hoist) this.alight(hoist);
        else if (back) this.enter(back);
      }
    } else {
      this.show("surface");
      this.fitTier();
    }
    this.controls();
    this.hooks.ready({
      focus: (id) => {
        const a = AREAS.find((x) => x.id === id)!;
        this.show(a.tier);
        this.flyTo(this.centre(id), 24);
      },
      travel: (to, from, arrive, trial = this.hooks.trial) => {
        const carry = arrive === "rest" || !this.hero ? undefined : { hp: this.hero.hp, flasks: this.flasks, spirit: this.spirit, band: this.band.map((c) => (c.dead ? 0 : c.hp)) };
        this.scene.restart({ ...this.hooks, area: to, from, arrive, carry, trial, free: this.free, tour: this.tour });
      },
      warm: (to) => (this.plunge?.(), (this.plunge = null), void areaMap(to)),
      freeCamera: (on) => this.setFree(on),
      next: () => (this.reading ? this.read(null) : this.nextPage()),
      sit: (on) => this.sit(on),
      track: (to) => void (this.wayTo = to),
      levels: () => ({ levels: levels(), points: xpLevel(xp()).level - heroLevel(levels()), gold: this.gold, kit: { ...this.gear, flasks: maxFlasks() }, with: (lv) => ({ ...kit(owned(), lv, worn()), flasks: maxFlasks() }), start: attributes() }),
      levelUp: (stat) => this.levelUp(stat),
      wear: (item) => {
        const was = worn();
        const now = toggleWorn(was, item);
        const slot = slotOf(item);
        if ((slot === "weapon" || slot === "oil") && now[slot] === item && was[slot] !== item) play(slot === "oil" ? WHET : UNSHEATHE, 0.6);
        store(WORN, now);
        this.regear();
      },
      gifts: () => GIFTS.map(sackItem),
      begin: (gift, name) => this.begin(gift, name),
      intro: (hold, fly, done) => this.intro(hold, fly, done),
      pause: (on) => {
        // The whole loop, not the scene: a paused scene still draws every frame under the other game.
        // Phaser still hands keys to a sleeping loop's scene, so E would rest or talk under a menu.
        this.game.input.keyboard!.enabled = !on;
        if (on) return this.game.loop.sleep();
        this.input.keyboard?.resetKeys();
        useIsland(this.map.tiers[this.view].island);
        this.game.loop.wake();
      },
      select: (id) => this.select(id),
      choose: (i) => {
        if (this.choosing()) return this.doDeed(i);
        if (this.board) return this.chooseNotice(i);
        if (!this.menu) return;
        this.menu.pick = i;
        this.choose();
      },
      hover: (i) => {
        if (this.choosing()) return void (this.talk!.pick !== i && ((this.talk!.pick = i), this.say()));
        if (this.board) return void ((this.board.pick = i), this.showBoard());
        if (!this.menu || this.menu.pick === i) return;
        this.menu.pick = i;
        this.showMenu();
      },
      back: () => this.back(),
      devState: () => this.devState(),
      devTalk: (id, anew) => this.devTalk(id, anew),
      devFell: (kind) => this.devFell(kind),
      devRaise: (kind) => {
        const flag = BOSS_FLAG[kind];
        if (flag) this.flags.delete(flag);
        remember(FLAGS, this.flags);
        this.met.delete(kind);
        for (const key of [SLAIN, MET, KEYS]) {
          const kinds = remembered<string>(key);
          kinds.delete(kind);
          remember(key, kinds);
        }
      },
      devLook: (col, row, ms) => {
        if (!this.free) this.setFree(true);
        this.flyTo({ col: col + 0.5, row: row + 0.5 }, AREA_ROWS, ms);
      },
      devSet: (patch) => this.devSet(patch),
      devPut: (col, row) => this.setFree(false, { col, row }),
      devCross: (col, row) => {
        const e = this.local?.exits.find((x) => x.at.col === col && x.at.row === row);
        const heap = this.local?.locks?.find((l) => l.lever?.at.col === col && l.lever.at.row === row);
        if ((!e && !heap) || !this.hero || this.hero.dead || this.gone) return;
        if (heap) return this.devPull(heap);
        if (!e) return;
        this.setFree(false, e.at);
        this.tour = true;
        // Once the camera is back on the hero.
        this.time.delayedCall(350, () => this.traverse(e, true));
      },
      devMeet: (kind) => this.devMeet(kind),
      devRest: () => {
        const fires = this.local?.fires ?? [];
        const hero = this.hero;
        if (!hero || !fires.length || this.gone) return;
        const fire = fires.reduce((a, f) => (tileDistance(f, hero.at) < tileDistance(a, hero.at) ? f : a));
        this.setFree(false, fire);
        this.kindle(fire);
        this.rest(fire);
      },
      devBoard: () => this.hero && !this.hero.dead && !this.gone && !this.menu && !this.talk && this.openBoard(),
      devKill: () => {
        if (!this.hero || this.hero.dead || this.gone) return;
        this.hero.hp = 0;
        this.fall(this.hero);
      },
      tier: (id) => this.show(id),
    });
    if (this.hooks.tour) {
      const over = this.time.addEvent({ delay: 1000, loop: true, callback: () => !this.gone && (over.remove(), this.setFree(true)) });
    }
    // The playtest opens on its boss: the camera is on it before the page's cover lifts, and its entrance plays as it does.
    const star = this.trialRoom && this.foes.find((f) => f.kind === this.hooks.trial && !this.met.has(f.kind));
    if (this.trialRoom) this.gone = this.crossingFog = true;
    if (star) this.active.stopFollow().centerOn(star.s.x, star.s.y - star.lift * 0.4);
    const opened = (): void => {
      this.hooks.opened?.();
      if (!this.trialRoom) return;
      this.crossingFog = false;
      // A crossing's cover is only starting to lift now; a first load's is already off.
      if (star) return this.meet(star, this.hooks.arrive ? 450 : 60);
      this.gone = false;
    };
    // A crossing's own cover is the page's, and the bonfire map fades in on its own; only a first arrival opens on the veil.
    if (this.hooks.arrive || !this.hooks.area) this.time.delayedCall(0, opened);
    else pageVeil(this, "open", opened, this.active);
  }

  /** Leaves through an exit: works out how the crossing feels and where it stands on screen, and asks the page. */
  private depart(e: Exit): void {
    const cam = this.active;
    const v = cam.worldView;
    const [wx, wy] = [(e.at.col + 0.5) * CELL, (e.at.row + 0.5) * CELL];
    const x = Phaser.Math.Clamp((wx - v.x) / v.width, 0, 1);
    const y = Phaser.Math.Clamp((wy - v.y) / v.height, 0, 1);
    store(VIA, e.name);
    // A way to another spot of this same area lands at the other end of the same name, not back on this one.
    store(VIA_AT, e.to === this.local!.area ? `${e.at.col},${e.at.row}` : null);
    if (e.opens) this.flag(e.opens as WorldFlag);
    const how = this.crossing(e);
    this.plunge = how.kind === "fall" ? () => this.leap(e) : null;
    this.hooks.onExit?.({ to: e.to, name: e.name, ...how, x, y });
  }

  /** How a crossing feels: a fall or a ride between tiers, else a walk (a stair underground) out across its edge. */
  private crossing(e: Exit): { kind: Crossing; dir: Departure["dir"] } {
    const here = AREAS.find((a) => a.id === this.local!.area)!.tier;
    const there = AREAS.find((a) => a.id === e.to)!.tier;
    if (here !== there) return { kind: e.kind === "drop" ? "fall" : e.name === "The Boat" || e.name.includes("Lift") ? "ride" : "stair", dir: TIERS.indexOf(there) < TIERS.indexOf(here) ? "up" : "down" };
    const [dx, dy] = [e.at.col / STRAT_COLS - 0.5, e.at.row / STRAT_ROWS - 0.5];
    return { kind: here === "below" ? "stair" : "walk", dir: Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down" };
  }

  /** What E at a way out is called. */
  private exitWord(e: Exit): string {
    const { kind, dir } = this.crossing(e);
    if (kind === "fall") return "Drop";
    if (kind === "ride") return e.name === "The Boat" ? `Take the boat to ${AREAS.find((a) => a.id === e.to)?.name ?? "the far shore"}` : `Ride the lift ${dir}`;
    if (barred(e, this.local?.area) && e.name.includes("Lift")) return "Activate";
    if (barred(e, this.local?.area)) {
      const missing = missingKeys(e);
      if (missing.length && e.crown) return "Too cold to go on: the crown is not whole";
      return missing.length ? `Locked: the ${missing.join(" and the ")} ${missing.length > 1 ? "open" : "opens"} it` : "Barred";
    }
    if (e.name.includes("Lift")) return `Ride the lift ${this.hoists.find((l) => l.exit === e)?.top ? "down" : "up"}`;
    if (e.to === this.local!.area) return `Take ${e.name.replace(/^The /, "the ")}`;
    const there = AREAS.find((a) => a.id === e.to)?.name;
    return there ? `Walk on to ${there.replace(/^The /, "the ")}` : "Walk on";
  }

  /** E at a way out: a slow walk off the edge; a lift or a drop goes at once (a drop still warns). */
  private traverse(e: Exit, force = false): void {
    // A lift not yet sent down from its far end can be stood on, but it goes nowhere.
    if (!force && barred(e, this.local?.area) && e.name.includes("Lift")) return this.read({ at: e.at, text: "That contraption doesn't move." }, true);
    if (!force && barred(e, this.local?.area)) return;
    const hoist = this.hoists.find((l) => l.exit === e);
    if (hoist) return this.mount(hoist);
    if (e.name === "The Boat" && this.embark(e)) return;
    const { kind } = this.crossing(e);
    if (kind !== "walk" && kind !== "stair") return this.depart(e);
    const hero = this.hero!;
    this.gone = true;
    hero.way = [];
    // On out past the gate the way it leads, wherever the captain stood: never back onto its tile from beyond it. A door
    // or an arch in the map's middle is gone into, up from its step.
    const [dc, dr] = this.goesIn(e) ? [0, -0.6] : this.outward(e);
    const [x, y] = [(e.at.col + 0.5 + 2 * dc) * CELL, (e.at.row + 0.75 + 2 * dr) * CELL];
    if (Math.abs(x - hero.s.x) > 2) hero.s.setFlipX(x < hero.s.x);
    play(ONWARD);
    this.play(hero.s, hero.move ?? hero.idle);
    this.tweens.add({ targets: hero.s, x, y, alpha: 0.1, duration: 1100, ease: "Sine.easeIn", onComplete: () => this.depart(e) });
  }

  /** Whether a way out is gone into, up from its step, and not walked off the edge: a door, an arch, a cave or a stair. */
  private goesIn(e: Exit): boolean {
    const tierOf = (id: AreaId) => AREAS.find((a) => a.id === id)!.tier;
    return !!this.inward(e) || tierOf(e.to) !== tierOf(this.local!.area);
  }

  /** In by the way just come through, a few steps out of it. */
  private enter(e: Exit): void {
    const hero = this.hero!;
    const { x, y } = hero.s;
    const [dc, dr] = this.goesIn(e) ? [0, -0.8] : this.outward(e);
    this.gone = true;
    hero.s.setPosition(x + 1.6 * dc * CELL, y + 1.6 * dr * CELL).setAlpha(0.1);
    if (dc) hero.s.setFlipX(dc > 0);
    this.play(hero.s, hero.move ?? hero.idle);
    this.tweens.add({ targets: hero.s, x, y, alpha: 1, duration: 800, ease: "Sine.easeOut", onComplete: () => (this.play(hero.s, hero.idle), (this.gone = false)) });
  }

  /** Up off the edge of a drop and down into it, smaller as they fall. */
  private leap(e: Exit): void {
    const hero = this.hero!;
    if (hero.dead || tileDistance(hero.at, e.at) > 2) return;
    this.gone = true;
    hero.way = [];
    this.play(hero.s, hero.idle);
    this.hop((e.at.col + 0.5) * CELL, (e.at.row + 0.6) * CELL, 260, () =>
      this.tweens.add({ targets: hero.s, y: hero.s.y + 16, scale: 0.15, alpha: 0, angle: 40, duration: 260, ease: "Quad.easeIn" }),
    );
  }

  /** The lift at a way out. */
  private addHoist(e: Exit): void {
    const x = (e.at.col + 0.5) * CELL;
    const feet = (e.at.row + 0.75) * CELL;
    const top = e.name === "The Old Lift" ? e.to === "harbour" : this.crossing(e).dir === "down";
    const depth = standing(feet - CELL / 2);
    const towered = top || e.name === "The Old Lift";
    if (top) {
      const pit = this.add.graphics().setDepth(depth);
      pit.fillStyle(0x161c2e).fillRoundedRect(x - 50, feet - 24, 100, 46, 6);
      pit.fillStyle(0x5b4b45).fillRect(x - 46, feet - 20, 92, 9);
      pit.fillStyle(0x0a0d16).fillRect(x - 46, feet - 11, 92, 29);
    }
    // One long rope, drawn a unit high and stretched to where the platform hangs; from the sky, it fades out up there.
    const rope = this.add.graphics().setDepth(depth);
    const faint = towered ? 1 : 0;
    rope.fillGradientStyle(0x161c2e, 0x161c2e, 0x161c2e, 0x161c2e, faint, faint, 1, 1).fillRect(-4, 0, 8, 100);
    rope.fillGradientStyle(0xe1dca3, 0xe1dca3, 0xbbae93, 0xbbae93, faint, faint, 1, 1).fillRect(-2, 0, 4, 100);
    const frame = towered ? this.add.image(x, feet, "liftFrame").setOrigin(0.5, 250 / 276).setDepth(depth) : undefined;
    const wheel = towered ? this.add.image(x, feet - WHEEL, "liftWheel").setDepth(depth + 1) : undefined;
    const car = this.add.image(x, feet, "liftCar").setOrigin(0.5, 103 / 128).setDepth(depth + 1);
    for (const s of [car, ...(frame && wheel ? [frame, wheel] : [])]) this.track(s);
    const hoist: Hoist = { exit: e, top, x, feet, car, rope, frame, wheel };
    this.hoists.push(hoist);
    this.hang(hoist, 0);
  }

  /** A lift's platform `down` px off its landing, its rope let out to it, and whatever is under the ground out of sight. */
  private hang({ x, feet, car, rope, frame, wheel }: Hoist, down: number, rider?: Phaser.GameObjects.Sprite): void {
    const from = frame ? feet - WHEEL : feet + Math.min(0, down) - 14 * CELL;
    car.setY(feet + down);
    rope.setPosition(x, from).setScale(1, Math.max(0, feet + down - RING - from) / 100).setVisible(down < RING);
    wheel?.setRotation(down / 20);
    rider?.setPosition(x, feet + down);
    for (const s of rider ? [car, rider] : [car]) {
      if (down > 0) s.setCrop(0, 0, s.width, Math.max(0, feet + 20 - (s.y - s.displayOriginY)));
      else s.setCrop();
    }
  }

  /** The captain on a lift's platform, from one height to another. */
  private haul(l: Hoist, from: number, to: number, ms: number, ease: string, done?: () => void): void {
    const hero = this.hero!.s;
    hero.setDepth(standing(l.feet));
    // Going up, behind the winch tower's roof.
    l.frame?.setDepth(standing(l.feet) + (l.top ? -CELL / 2 : 2));
    l.wheel?.setDepth(standing(l.feet) + (l.top ? 1 - CELL / 2 : 3));
    this.hang(l, from, hero);
    this.tweens.addCounter({ from, to, duration: ms, ease, onUpdate: (tw) => this.hang(l, tw.getValue() ?? to, hero), onComplete: () => done?.() });
  }

  /** How far off its landing a lift is once out of sight: under the ground, up in its tower, or away up in the sky. */
  private away(l: Hoist): number {
    return l.top ? 190 : l.frame ? -170 : -7 * CELL;
  }

  /** Onto a lift's platform and off, the page's cover drawing in on the way. */
  private mount(l: Hoist): void {
    const hero = this.hero!;
    this.gone = true;
    hero.way = [];
    const far = Math.hypot(l.x - hero.s.x, l.feet - hero.s.y);
    if (Math.abs(l.x - hero.s.x) > 2) hero.s.setFlipX(l.x < hero.s.x);
    if (far > 4) this.play(hero.s, hero.move ?? hero.idle);
    this.tweens.add({
      targets: hero.s,
      x: l.x,
      y: l.feet,
      duration: Math.max(1, (far / CELL / hero.speed) * 1000),
      onComplete: () => {
        this.play(hero.s, hero.idle);
        play(LATCH);
        // The platform gives under their weight before the winch takes it up.
        this.haul(l, 0, l.top ? 5 : -5, 180, "Sine.easeInOut", () =>
          this.time.delayedCall(260, () => {
            this.haul(l, l.top ? 5 : -5, this.away(l), l.frame ? 1900 : 2600, "Sine.easeIn");
            this.time.delayedCall(l.frame ? 1000 : 1300, () => this.depart(l.exit));
          }),
        );
      },
    });
  }

  /** In on a lift's platform, down out of its tower or the sky, or up out of the ground. */
  private alight(l: Hoist): void {
    const hero = this.hero!;
    const { x, y, depth } = hero.s;
    this.gone = true;
    this.haul(l, this.away(l), 0, l.frame ? 2200 : 2600, "Quad.easeOut", () => {
      play(LATCH);
      this.tweens.add({
        targets: hero.s,
        x,
        y,
        duration: 200,
        onComplete: () => {
          hero.s.setDepth(depth);
          l.frame?.setDepth(standing(l.feet - CELL / 2));
          l.wheel?.setDepth(standing(l.feet - CELL / 2) + 1);
          this.gone = false;
        },
      });
    });
    this.active.startFollow(hero.s, true, 0.15, 0.15);
  }

  /** The boat moored by a cell, one off its own row counted further. */
  private moored(by: Cell): Phaser.GameObjects.Sprite | undefined {
    const far = (s: Phaser.GameObjects.Sprite): number => Math.abs(s.x / CELL - 0.5 - by.col) + 3 * Math.abs(s.y / CELL - 0.95 - by.row);
    return this.children.list
      .filter((o): o is Phaser.GameObjects.Sprite => o instanceof Phaser.GameObjects.Sprite && o.texture.key === "prop_boat")
      .sort((a, b) => far(a) - far(b))[0];
  }

  /** The last ground on a cell's row before the water, toward `dir`. */
  private shore(from: Cell, dir: number): number {
    let c = from.col;
    while (isWalkable(c + dir, from.row)) c += dir;
    return c;
  }

  /** The captain's leap to a spot, over `ms`. */
  private hop(x: number, y: number, ms: number, done: () => void): void {
    const s = this.hero!.s;
    const [x0, y0] = [s.x, s.y];
    s.setDepth(standing(Math.max(y0, y)) + 1);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: ms,
      onUpdate: (tw) => {
        const k = tw.getValue() ?? 1;
        s.setPosition(x0 + (x - x0) * k, y0 + (y - y0) * k - Math.sin(Math.PI * k) * 44);
      },
      onComplete: () => (play(STEP), done()),
    });
  }

  /** The captain carried in a boat to `x`, a wake behind it. */
  private sail(boat: Phaser.GameObjects.Sprite, x: number, ms: number, ease: string, done?: () => void): void {
    const hero = this.hero!.s;
    const dir = x < boat.x ? -1 : 1;
    boat.setFlipX(dir < 0);
    hero.setFlipX(dir < 0).setDepth(standing(boat.y));
    // The boat's near side again, over the captain's feet.
    const side = this.add.image(boat.x, boat.y, boat.texture.key, 0).setOrigin(boat.originX, boat.originY).setScale(boat.scaleX, boat.scaleY).setFlipX(boat.flipX).setCrop(0, 148, 256, 26).setDepth(standing(boat.y) + 1);
    const ride = (): void => {
      side.setPosition(boat.x, boat.y);
      hero.setPosition(boat.x, boat.y - SEAT);
      // The boat lies under the cave's light and this side over it: shaded as the captain is, less what brightens them.
      const c = Phaser.Display.Color.IntegerToColor(hero.tintTopLeft);
      const dim = (v: number): number => Phaser.Math.Clamp((v - 80) / 0.68, 0, 255);
      side.setTint(Phaser.Display.Color.GetColor(dim(c.red), dim(c.green), dim(c.blue)));
    };
    ride();
    swell(ms, 0.14);
    const wake = this.time.addEvent({
      delay: 70,
      loop: true,
      callback: () => {
        const ripple = this.add.ellipse(boat.x - dir * 38, boat.y - 2, 30, 8).setStrokeStyle(3, 0xd8f2ea, 0.4).setDepth(DEPTH.foam + 1);
        this.tweens.add({ targets: ripple, scaleX: 2.6, scaleY: 2.2, alpha: 0, duration: 1100, ease: "Quad.easeOut", onComplete: () => ripple.destroy() });
      },
    });
    this.tweens.add({ targets: boat, x, duration: ms, ease, onUpdate: ride, onComplete: () => (wake.remove(), side.destroy(), done?.()) });
  }

  /** Into the boat moored by a way out and off over the water, the page's dark drawing in on the way. False with none there. */
  private embark(e: Exit): boolean {
    const boat = this.moored(e.at);
    if (!boat) return false;
    const hero = this.hero!;
    this.gone = true;
    hero.way = [];
    const dir = boat.x < (e.at.col + 0.5) * CELL ? -1 : 1;
    const [x, y] = [(this.shore(e.at, dir) + 0.5) * CELL, (e.at.row + 0.75) * CELL];
    if (Math.abs(x - hero.s.x) > 2) hero.s.setFlipX(x < hero.s.x);
    this.play(hero.s, hero.move ?? hero.idle);
    this.tweens.add({
      targets: hero.s,
      x,
      y,
      duration: (Math.hypot(x - hero.s.x, y - hero.s.y) / CELL / hero.speed) * 1000,
      onComplete: () => {
        this.play(hero.s, hero.idle);
        hero.s.setFlipX(dir < 0);
        this.hop(boat.x, boat.y - SEAT, 460, () => {
          this.sail(boat, boat.x + dir * 6 * CELL, 3600, "Sine.easeIn");
          this.time.delayedCall(1300, () => this.depart(e));
        });
      },
    });
    return true;
  }

  /** In off the water in the boat moored by where the captain lands, which is left at the shore. */
  private disembark(): void {
    const hero = this.hero!;
    const boat = this.moored(hero.at);
    if (!boat) return;
    const { x, y, depth } = hero.s;
    const dir = boat.x < x ? 1 : -1;
    const berth = (this.shore(hero.at, -dir) + 0.5 - dir * 1.4) * CELL;
    this.gone = true;
    boat.setX(berth - dir * 9 * CELL);
    this.sail(boat, berth, 3800, "Quad.easeOut", () =>
      this.hop(x, y, 480, () => {
        hero.s.setDepth(depth);
        this.gone = false;
      }),
    );
    // Followed afresh, so the view opens on the boat and does not slide out to it.
    this.active.startFollow(hero.s, true, 0.15, 0.15);
  }

  /** Each boss room's fog across its ways in, after the Souls games, while its boss lives. */
  private fogGate(): void {
    // An arena with no gate is walked straight into: no fog, no mist.
    for (const arena of this.local?.arenas ?? []) {
      if (arena.gate.length === 0 || remembered(SLAIN).has(arena.boss)) continue;
      for (const c of arena.gate) this.sealed.add(`${c.col},${c.row}`);
      // One gate for each run of fog cells: the Bull's Wall is fogged at both its ends.
      const left = [...arena.gate];
      const approach: Cell[] = [];
      const fog: Phaser.GameObjects.Sprite[] = [];
      while (left.length > 0) {
        const run = [left.shift()!];
        for (let i = 0; i < run.length; i++) {
          for (let j = left.length - 1; j >= 0; j--) if (Math.abs(left[j]!.col - run[i]!.col) + Math.abs(left[j]!.row - run[i]!.row) === 1) run.push(...left.splice(j, 1));
        }
        fog.push(...this.fogVeil(run));
        const horizontal = run[0]!.row === run[1]?.row;
        for (const { col, row } of run) {
          approach.push({
            col: col + (horizontal ? 0 : Math.sign(arena.inside.col - col)),
            row: row + (horizontal ? Math.sign(arena.inside.row - row) : 0),
          });
        }
      }
      this.fog.set(arena.boss, fog);
      const room = this.roomOf(arena);
      if (!room) continue;
      // The Gun Bridge bends between its fog and the boss district.
      const bridge = new Set<string>();
      for (const cell of approach) {
        const { col, row } = cell;
        const key = `${col},${row}`;
        if (bridge.has(key) || this.sealed.has(key) || districtOf(this.local!, col, row) === room) continue;
        bridge.add(key);
        approach.push(...stepsFrom(cell));
      }
      const covered = (c: number, r: number) => {
        const key = `${c},${r}`;
        return bridge.has(key) || (!this.sealed.has(key) && districtOf(this.local!, c, r) === room);
      };
      const veil = this.add.container().setDepth(DEPTH.clouds - 1);
      const bank = this.add.graphics().fillStyle(0x8e9695);
      const rng = new Phaser.Math.RandomDataGenerator([arena.boss]);
      veil.add(bank);
      const mask = new Path2D();
      const rows = this.local!.island.rows;
      // Clouds have transparent edges. Back each run of room tiles with solid mist on both maps.
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r]!.length;) {
          const start = c;
          while (c < rows[r]!.length && covered(c, r)) c++;
          if (c === start) {
            c++;
            continue;
          }
          bank.fillRect(start * CELL, r * CELL, (c - start) * CELL, CELL);
          mask.rect(start, r, c - start, 1);
          for (let x = start; x < c; x++) {
            if (x !== start && x !== c - 1 && covered(x, r - 1) && covered(x, r + 1)) continue;
            const atDoor = arena.gate.some((g) => Math.abs(g.col - x) + Math.abs(g.row - r) === 1);
            const fringe = this.add.image((x + rng.realInRange(0.3, 0.7)) * CELL, (r + rng.realInRange(0.25, 0.75)) * CELL, "fogPuff", 0);
            veil.add(fringe.setScale(rng.realInRange(1.9, 2.5)).setFlipX(rng.frac() < 0.5)
              .setTint(atDoor ? 0xf2f0ea : 0xb8c1c2).setAlpha(atDoor ? 0.8 : rng.realInRange(0.26, 0.52)));
          }
          for (let x = start; x < c; x += rng.between(2, 4)) {
            const cloud = this.add.image((x + rng.frac()) * CELL, (r + rng.frac()) * CELL, `cloud${rng.between(1, 8)}`);
            veil.add(cloud.setScale(rng.realInRange(0.7, 1.1)).setTint(0xdee6ef).setAlpha(0.24));
          }
        }
      }
      this.mist.set(arena.boss, { veil, mask });
    }
  }

  private refreshChart(): void {
    const base = this.chartBase;
    if (!base || !this.chart) return;
    if (!this.mist.size) {
      this.chart.url = base.toDataURL();
      this.chartBase = undefined;
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = base.width;
    canvas.height = base.height;
    const g = canvas.getContext("2d")!;
    g.drawImage(base, 0, 0);
    g.scale(CHART_PX, CHART_PX);
    g.translate(CHART_PAD, CHART_PAD);
    g.fillStyle = "#979e94";
    for (const { mask } of this.mist.values()) g.fill(mask);
    this.chart.url = canvas.toDataURL();
  }

  /** The quarter a boss room's boss stands in. */
  private roomOf(arena: Arena) {
    const home = this.local!.dwellers.find((d) => d.kind === arena.boss);
    return home && districtOf(this.local!, home.col, home.row);
  }

  /** The boss room a boss of this kind holds here. */
  private arenaOf(kind: string): Arena | undefined {
    return this.local?.arenas?.find((a) => a.boss === kind);
  }

  /** The boss room the captain stands in, else the one nearest. */
  private arenaHere(): Arena | undefined {
    const hero = this.hero;
    const arenas = this.local?.arenas ?? [];
    if (!hero) return arenas[0];
    const room = districtOf(this.local!, hero.at.col, hero.at.row);
    return arenas.find((a) => this.roomOf(a) === room) ?? arenas.slice().sort((a, b) => tileDistance(a.inside, hero.at) - tileDistance(b.inside, hero.at))[0];
  }

  private returnLoans(): ItemName[] {
    const bought = remembered<ItemName>(BOUGHT);
    const taken = LENT.filter((item) => bought.has(item));
    if (taken.length) remember(BOUGHT, new Set([...bought].filter((item) => !LENT.includes(item))));
    store(THROWN, stored<Thrown[]>(THROWN, []).filter((t) => !LENT.includes(t.item)));
    return taken;
  }

  /** A quarter that was a place of its own before it was grown onto this area counts that place reached, as walking into
   *  it once did (`keepReached`). */
  private reachWard(): void {
    const hero = this.hero;
    if (hero && this.local?.regions) {
      const area = savedCell(this.local, hero.at).area;
      if (area !== this.local.area) {
        if (this.local.area === "ring" && area === "undercroft") {
          const taken = this.returnLoans();
          this.piles = this.piles.filter((p) => {
            if (!p.item || !LENT.includes(p.item)) return true;
            p.s.destroy();
            return false;
          });
          if (taken.length) this.regear();
          for (const item of taken) this.float(hero.s.x, hero.s.y - hero.lift - 30, `The sea took ${item}`, "#9fc8d8", 2600);
        }
        this.local.area = area;
        this.hooks.onRegion?.(area);
        remember(VISITED, remembered(VISITED).add(area));
        if (area === "undercroft") this.flag("wellDescended");
        if (area === "greyfall") this.flag("greyfallReached");
      }
    }
    const ward = hero && this.local ? districtOf(this.local, hero.at.col, hero.at.row)?.ward : undefined;
    if (!ward || ward === this.ward) return;
    this.ward = ward;
    remember(VISITED, new Set([...remembered<string>(VISITED), ward]));
  }

  /** Once the captain stands in a boss room, by the fog or by the road from the far side, its mist parts. */
  private partMist(): void {
    if (this.mist.size === 0 || this.gone) return;
    const hero = this.hero!;
    const room = districtOf(this.local!, hero.at.col, hero.at.row);
    for (const boss of this.mist.keys()) {
      const arena = this.arenaOf(boss);
      if (arena && room === this.roomOf(arena)) this.clearMist(boss, 1400);
    }
  }

  private clearMist(boss: string, duration: number, dc = 0, dr = 0): void {
    const mist = this.mist.get(boss);
    if (!mist) return;
    this.tweens.add({
      targets: mist.veil, x: dc * CELL * 2, y: dr * CELL * 2, alpha: 0, duration, ease: "Sine.easeInOut",
      onComplete: () => {
        mist.veil.destroy();
        this.refreshChart();
      },
    });
    this.mist.delete(boss);
  }

  /** Fog over every open way off the playtest's room, so its edge is seen, not walked into. */
  private fogMouths(): void {
    const mouths = new Map<string, Cell>();
    this.local!.districtAt.forEach((line, row) => {
      for (let col = 0; col < line.length; col++) {
        if (this.shut({ col, row })) continue;
        for (const c of stepsFrom({ col, row })) if (this.outside(c) && !this.sealed.has(`${c.col},${c.row}`) && !this.solid.has(`${c.col},${c.row}`)) mouths.set(`${c.col},${c.row}`, c);
      }
    });
    if (mouths.size) this.fogVeil([...mouths.values()]);
  }

  private outside(c: Cell): boolean {
    return !!this.trialRoom && districtOf(this.local!, c.col, c.row) !== this.trialRoom;
  }

  private shut(c: Cell): boolean {
    const k = `${c.col},${c.row}`;
    return this.outside(c) || this.sealed.has(k) || this.locked.has(k) || this.solid.has(k) || this.broken.has(k);
  }

  /** A gate across each locked way, until its key is carried or the captain has come through from the far side. */
  private lockGates(locks = this.local?.locks ?? []): void {
    const keys = remembered(KEYS);
    for (const l of locks) {
      const gate = l.name === "Keep Gate";
      const at = l.cells[0]!;
      // A gatehouse stands in its wall open or shut, and is walked through under its arch.
      const arch = (key: "gateClosed" | "keepOpen"): void => void this.track(this.add.image((at.col + 0.5) * CELL, (at.row + 1.75) * CELL, key).setOrigin(0.5, 0.92).setDepth(standing((at.row + 1.75) * CELL)));
      if (gate) arch(l.key && keys.has(l.key) ? "keepOpen" : "gateClosed");
      if ((l.crown && l.crown.every((k) => keys.has(k))) || (l.guard && remembered(SLAIN).has(l.guard)) || (l.key && keys.has(l.key)) || (l.flag && this.flags.has(l.flag as WorldFlag))) continue;
      for (const c of l.cells) {
        this.locked.add(`${c.col},${c.row}`);
        if (gate) continue;
        // A lever's way is heaped shut: two boulders a tile, big enough to stand over the captain, set at odd angles.
        if (l.lever) {
          for (const [dx, dy, k] of [[0.3, 0.55, 2.4], [0.75, 0.95, 2.1]] as const) {
            const s = addDecor(this, "rock", (c.col + dx) * CELL, (c.row + dy) * CELL, k, `pile${c.col},${c.row},${dx}`);
            this.lockPosts.push({ lock: l, s: s.setAngle(((c.col * 7 + c.row * 13 + dx * 10) % 21) - 10) });
          }
        } else this.lockPosts.push(...this.fence(c.col, c.row, 1, 1).map((s) => ({ lock: l, s })));
      }
    }
  }

  /** Dev, with ?walls: every tile nobody can walk on, tinted, to check that what looks like a wall is one. */
  private showWalls(): void {
    for (let r = 0; r < STRAT_ROWS; r++) {
      for (let c = 0; c < STRAT_COLS; c++) {
        if (isLand(c, r) && (!isWalkable(c, r) || this.shut({ col: c, row: r }))) this.add.rectangle((c + 0.5) * CELL, (r + 0.5) * CELL, CELL, CELL, 0xff2040, 0.3).setDepth(DEPTH.fx);
      }
    }
  }

  /** E at a shortcut's gate from its far side: the bar comes down for good, and the way opens. */
  private unbar(l: Lock): void {
    play(LATCH);
    if (l.flag) this.flag(l.flag as WorldFlag);
    for (const c of l.cells) this.locked.delete(`${c.col},${c.row}`);
    for (const p of this.lockPosts.filter((p) => p.lock === l)) this.tweens.add({ targets: p.s, alpha: 0, y: p.s.y + 8, duration: 500, ease: "Sine.easeIn", onComplete: () => p.s.destroy() });
    this.lockPosts = this.lockPosts.filter((p) => p.lock !== l);
  }

  /** E at a lock's lever, away from it: the way opens for good, and the camera leaves the captain to watch it go, as
   *  a boss is met; nothing strikes or is hurt meanwhile. */
  private pullLever(l: Lock): void {
    const hero = this.hero!;
    const [pan, hold] = [1200, 3000];
    const end = this.time.now + 2 * pan + hold;
    if (l.flag) this.flag(l.flag as WorldFlag);
    // It tolls as the Belfry's bell does: a clang and rings of gold out over the hill.
    play(CLASH, 1);
    const [bx, by] = [(l.lever!.at.col + 0.5) * CELL, (l.lever!.at.row + 0.5) * CELL];
    for (const delay of [0, 300, 600]) {
      this.time.delayedCall(delay, () => {
        const wave = this.add.ellipse(bx, by, 2 * CELL, CELL).setStrokeStyle(6, 0xd8b060, 0.9).setDepth(DEPTH.fx);
        this.tweens.add({ targets: wave, scale: 12, alpha: 0, duration: 1100, ease: "Quad.easeOut", onComplete: () => wave.destroy() });
      });
    }
    this.cinema = true;
    this.gone = true;
    this.shieldUp = false;
    hero.way = [];
    this.play(hero.s, hero.idle);
    for (const o of this.foes) Object.assign(o, { windup: null, way: [], busy: Math.max(o.busy, end) });
    this.hooks.onCinema?.(true);
    const cam = this.active;
    const mid = l.cells[Math.floor(l.cells.length / 2)]!;
    cam.stopFollow();
    cam.pan((mid.col + 0.5) * CELL, (mid.row + 0.5) * CELL, pan, "Sine.easeInOut", true);
    this.time.delayedCall(pan, () => {
      // Shoved from the far bank, the boulders lurch, tip off the bridge's sides one after another and go under the Run.
      for (const c of l.cells) this.locked.delete(`${c.col},${c.row}`);
      const mid = (Math.min(...l.cells.map((c) => c.col)) + Math.max(...l.cells.map((c) => c.col)) + 1) / 2;
      this.lockPosts.filter((p) => p.lock === l).forEach((p, i) => {
        const side = p.s.x / CELL < mid ? -1 : 1;
        const delay = 800 + i * 160;
        this.tweens.add({ targets: p.s, x: p.s.x - side * 6, duration: 90, yoyo: true, repeat: 2, delay: 300 + i * 40 });
        this.tweens.add({
          targets: p.s,
          x: p.s.x + side * (1.6 + (i % 3) * 0.3) * CELL,
          y: p.s.y + 0.4 * CELL,
          angle: p.s.angle + side * 100,
          delay,
          duration: 520,
          ease: "Quad.easeIn",
          onStart: () => i % 2 === 0 && play(TROLL_ROCK, 0.5),
          onComplete: () => {
            cam.shake(160, 0.004);
            const ring = this.add.ellipse(p.s.x, p.s.y, CELL * 0.9, CELL * 0.4).setStrokeStyle(4, 0xd8f4ff, 0.9).setDepth(DEPTH.foam + 1);
            this.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 700, ease: "Quad.easeOut", onComplete: () => ring.destroy() });
            this.tweens.add({ targets: p.s, y: p.s.y + 0.3 * CELL, scaleY: 0.2, alpha: 0, duration: 380, ease: "Sine.easeIn", onComplete: () => p.s.destroy() });
          },
        });
      });
      this.lockPosts = this.lockPosts.filter((p) => p.lock !== l);
      this.time.delayedCall(2300, () => play(TROLL_ROAR, 0.3));
    });
    this.time.delayedCall(pan + hold, () => {
      this.hooks.onCinema?.(false);
      cam.pan(hero.s.x, hero.s.y, pan, "Sine.easeInOut", true);
    });
    this.time.delayedCall(2 * pan + hold, () => {
      this.cinema = false;
      if (!this.hero || this.free) return;
      cam.startFollow(this.hero.s, true, 0.15, 0.15);
      this.gone = false;
    });
  }

  /** The locked way beside the captain, if any. */
  private lockNear(): Lock | undefined {
    const at = this.hero!.at;
    return this.local?.locks?.find((l) => l.cells.some((c) => this.locked.has(`${c.col},${c.row}`) && tileDistance(c, at) <= 1));
  }

  private enterFog({ boss, gate, first, end }: FogEntry): void {
    const hero = this.hero!;
    if (this.time.now < this.roll.until || this.time.now < hero.busy) return;
    this.gone = this.crossingFog = true;
    this.queued = false;
    const walk = (b: Body, route: Cell[], hiddenAt: number) => {
      b.way = [];
      this.play(b.s, b.move ?? b.idle);
      b.s.anims.timeScale = 0.65;
      const xs = [b.s.x, ...route.map((c) => (c.col + 0.5) * CELL)];
      const ys = [b.s.y, ...route.map((c) => (c.row + 0.75) * CELL)];
      return (t: number) => {
        const x = Phaser.Math.Interpolation.CatmullRom(xs, t);
        const y = Phaser.Math.Interpolation.CatmullRom(ys, t);
        if (Math.abs(x - b.s.x) > 1) b.s.setFlipX(x < b.s.x);
        const fade = Phaser.Math.SmoothStep(Math.abs(t * route.length - hiddenAt), 0, 1);
        b.s.setPosition(x, y).setDepth(standing(y)).setAlpha(hiddenAt === 0 ? fade : 0.4 + 0.6 * fade);
      };
    };
    const lead = walk(hero, [gate, first, end], 1);
    const ally = this.band.find((c) => !c.dead);
    const distant = ally && tileDistance(ally.at, hero.at) > 1;
    let follow = ally && !distant ? walk(ally, [hero.at, gate, first], 2) : undefined;
    if (ally && distant) {
      ally.way = [];
      this.tweens.add({
        targets: ally.s, alpha: 0, duration: 300,
        onComplete: () => {
          ally.s.setPosition((gate.col + 0.5) * CELL, (gate.row + 0.75) * CELL);
          const emerge = walk(ally, [first], 0);
          follow = (t) => {
            if (t >= 2 / 3) emerge(t * 3 - 2);
          };
        },
      });
    }
    const duration = 1950;
    this.tweens.addCounter({
      from: 0, to: 1, duration, ease: "Sine.easeInOut",
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        lead(t);
        follow?.(t);
        if (t >= 0.25 && this.mist.has(boss)) this.clearMist(boss, duration * 0.6, first.col - gate.col, first.row - gate.row);
      },
      onComplete: () => {
        hero.at = { ...end };
        hero.s.anims.timeScale = 1;
        if (ally) {
          ally.s.anims.timeScale = 1;
          this.play(ally.s, ally.idle);
          ally.at = { ...first };
          ally.post = { ...first };
          this.bandOrder = "follow";
          this.emitBand();
        }
        this.crossingFog = false;
        // The far end of the arena can be well outside the camera at the gate.
        const foe = this.foes.find((f) => f.kind === boss && !f.dead && this.isBoss(f));
        if (foe && !this.met.has(boss)) return this.meet(foe);
        this.gone = false;
        if (this.aloft?.kind === boss) this.drop();
      },
    });
  }
  /** A boss down: its fog thins away, and its room is open. */
  private liftFog(kind: string): void {
    for (const c of this.arenaOf(kind)?.gate ?? []) this.sealed.delete(`${c.col},${c.row}`);
    for (const f of this.fog.get(kind) ?? []) {
      this.tweens.killTweensOf(f);
      this.tweens.add({ targets: f, alpha: 0, duration: 1600, onComplete: () => f.destroy() });
    }
    this.fog.delete(kind);
  }

  private zoomFor(rows: number): number {
    return this.cameras.main.height / (rows * CELL);
  }

  /** The play view: AREA_ROWS tall, but never under 1, where the pixel art would be drawn below its own size. */
  private playZoom(): number {
    return Math.max(this.zoomFor(AREA_ROWS), 1);
  }

  /** The camera of the tier in view drives; the others follow, nearer or further. */
  private get active(): Phaser.Cameras.Scene2D.Camera {
    return this.cams[this.view];
  }

  /**
   * One tier in view, alone, its camera taking over where the last one looked.
   */
  /** Builds a tier on first sight: baking all three up front was most of the load. */
  private ensure(id: TierId): void {
    if (this.built.has(id)) return;
    this.built.add(id);
    const made = this.buildTier(this.map.tiers[id]);
    for (const other of TIERS) if (other !== id) this.cams[other].ignore(made);
  }

  private show(id: TierId): void {
    this.ensure(id);
    const from = this.active;
    const centre = { x: from.scrollX + from.width / 2, y: from.scrollY + from.height / 2 };
    const zoom = from.zoom;
    const was = this.view;
    this.view = id;
    for (const t of ["sky", "surface", "below"] as const) this.cams[t].setVisible(t === id);
    const to = this.active;
    to.setZoom(zoom);
    to.centerOn(centre.x, centre.y);
    if (!this.local) {
      // Each tier's lands lie in their own part of the grid: the camera keeps to them, and a new tier opens on all of them.
      this.freeBox = this.landBox(this.map.tiers[id]);
      if (id !== was) this.fitTier();
    }
    this.hooks.onTier(id);
  }

  private flyTo(c: Cell, rows: number, ms = 900): void {
    const cam = this.active;
    const zoom = this.zoomFor(rows);
    const shift = ((this.hooks.inset?.() ?? 0) * cam.width) / 2 / zoom;
    cam.pan(c.col * CELL - shift, c.row * CELL, ms, "Sine.easeInOut", true);
    cam.zoomTo(zoom, ms, "Sine.easeInOut", true);
  }

  private controls(): void {
    this.input.setDefaultCursor(HAND);
    this.input.mouse?.disableContextMenu();
    this.input.on("wheel", (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      if (this.playing) return;
      const cam = this.active;
      const widest = this.freeBox ? this.freeFit() : Math.max(this.zoomFor(STRAT_ROWS), cam.width / (STRAT_COLS * CELL));
      cam.zoomTo(Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.85 : 1.18), widest, this.zoomFor(9)), 160, "Sine.easeOut", true);
    });
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (!this.game.loop.running) return;
      const cam = this.active;
      if (this.playing) return;
      this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false };
    });
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      const d = this.drag;
      if (!d || !p.isDown) return;
      if (Math.abs(p.x - d.x) + Math.abs(p.y - d.y) > 8) d.moved = true;
      const cam = this.active;
      if (d.moved) cam.setScroll(d.sx - (p.x - d.x) / cam.zoom, d.sy - (p.y - d.y) / cam.zoom);
    });
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => {
      const d = this.drag;
      this.drag = null;
      if (!d || d.moved) return;
      const w = this.active.getWorldPoint(p.x, p.y);
      const cell = { col: Math.floor(w.x / CELL), row: Math.floor(w.y / CELL) };
      // An exit travels, else the area under the pointer.
      const folk = this.free && this.hero ? this.folk.filter((f) => tileDistance(f.at, cell) <= 1).sort((a, b) => tileDistance(a.at, cell) - tileDistance(b.at, cell))[0] : undefined;
      if (folk) return this.devTalk(folk.npc.id);
      const note = this.free && this.hero ? this.notes.find((n) => tileDistance(n.at, cell) <= 1) : undefined;
      if (note) return this.devRead(note);
      if (this.free && this.hero) {
        // Set down beside an exit rather than through it, so its own crossing is the one walked.
        const exit = this.local?.exits.find((e) => tileDistance(e.at, cell) <= 2);
        return this.setFree(false, exit?.at ?? cell);
      }
      const ch = this.map.tiers[this.view].areaAt[cell.row]?.[cell.col];
      this.hooks.onArea(ch && ch !== "-" ? AREAS[AREA_CODE.indexOf(ch)]!.id : null);
    });
  }

  /** Flies to a land on its own tier. */
  private select(id: AreaId | null): void {
    if (!id) return;
    this.show(AREAS.find((x) => x.id === id)!.tier);
    this.flyTo(this.centre(id), 24);
  }

  /** A solid prop's base for the hero's feet: its art's measured ink at the foot, its footprint's rows deep less half a tile. */
  private baseOf(p: Placed): void {
    const tiles = [...solidCells({ props: [p], fences: [] })];
    if (tiles.length === 0) return;
    for (const k of tiles) this.boxed.add(k);
    const cells = tiles.map((k) => k.split(",").map(Number) as [number, number]);
    const b = BASE[p.art];
    const scale = (p.scale ?? 1) * (p.color ? 1 : (PROP[p.art]?.scale ?? 1));
    // Scenery set by hand stands at its feet, as addProp draws it; the rest on its tile's middle, near its foot.
    const feet = p.art === "tree" || p.art === "rock" || p.art === "waterRock";
    const cx = (p.col + (feet ? 0 : 0.5)) * CELL + (b?.dx ?? 0) * (p.flip ? -1 : 1) * scale;
    const half = b ? (b.w * scale) / 2 : ((Math.max(...cells.map(([c]) => c)) - Math.min(...cells.map(([c]) => c)) + 1) * CELL) / 2;
    const y1 = (p.row + (feet ? 0 : 0.95)) * CELL;
    // A house's or a mine's walls stand a full row deep, not half: the feet stop at them, not under the eaves behind.
    const deep = new Set(cells.map(([, r]) => r)).size - (p.art.startsWith("house") || p.art === "goldMine" ? 0 : 0.5);
    this.bases.push({ x0: cx - half, x1: cx + half, y0: y1 - deep * CELL, y1 });
  }

  /** In play: an area map with the hero on it and the free camera off. */
  private get playing(): boolean {
    return !!this.hero && !this.free;
  }

  /** The open cell nearest `c` the hero can stand on, or null with none within a dozen cells. */
  private standNear(c: Cell): Cell | null {
    let best: Cell | null = null;
    for (let dr = -12; dr <= 12; dr++)
      for (let dc = -12; dc <= 12; dc++) {
        const n = { col: c.col + dc, row: c.row + dr };
        const fire = this.local?.fires.some((f) => f.col === n.col && f.row === n.row);
        if (!fire && isWalkable(n.col, n.row) && !isSlope(n.col, n.row) && !this.shut(n) && (!best || tileDistance(n, c) < tileDistance(best, c))) best = n;
      }
    return best;
  }

  /** The free camera over the whole map, the hero stood still; off, the hero set down at `at` or the view's middle. */
  private setFree(on: boolean, at?: Cell, snap = false): void {
    on &&= this.dev;
    this.free = on;
    for (const { veil } of this.mist.values()) veil.setVisible(!on);
    this.shieldUp = false;
    this.devLabels();
    this.devKey = "";
    this.emitDev();
    const cam = this.active;
    if (!this.hero) return;
    this.hero.s.setVisible(!on);
    if (on) {
      this.hooks.onNear?.((this.nearName = null));
      for (const f of this.folk) {
        f.near = false;
        f.bubble?.destroy();
        f.bubble = null;
      }
    }
    // A fly-in still running would carry on over the new view.
    cam.zoomEffect.reset();
    cam.panEffect.reset();
    if (on) {
      cam.stopFollow();
      // Unbounded, so a map smaller than the screen sits in its middle rather than against an edge.
      cam.removeBounds();
      this.freeBox ??= this.landBox(this.local!);
      // Out from the hero to the whole island; clampFree draws the view over it as it widens.
      cam.zoomTo(this.freeFit(), 300, "Sine.easeOut", true);
    } else {
      const mid = cam.midPoint;
      const to = this.standNear(at ?? { col: Math.floor(mid.x / CELL), row: Math.floor(mid.y / CELL) });
      const hero = this.hero;
      if (to) {
        const y = (to.row + 0.75) * CELL;
        hero.s.setPosition((to.col + 0.5) * CELL, y).setDepth(standing(y));
        hero.at = to;
        hero.way = [];
      }
      // On the hero first, so only the zoom eases; bounds after it lands, as at the whole-map zoom they clamp the view
      // to the area's middle and the follow slides back.
      const bound = (): void => void cam.setBounds(0, 0, STRAT_COLS * CELL, STRAT_ROWS * CELL);
      if (snap) {
        cam.setZoom(this.playZoom());
        bound();
      }
      cam.startFollow(hero.s, true, 0.15, 0.15);
      if (!snap) cam.zoomTo(this.playZoom(), 300, "Sine.easeInOut", true, (_c, p) => p === 1 && this.playing && bound());
    }
  }

  private body(s: Phaser.GameObjects.Sprite, at: Cell, hp: number, speed: number, look: { idle: string; move?: string; attack?: string }): Body {
    return { s, at, hp, max: hp, next: 0, busy: 0, speed, way: [], planned: -1e9, ...look, lift: s.displayHeight * s.originY * 0.78, bar: this.add.graphics().setDepth(DEPTH.fx), dead: false };
  }

  private spawnHero(at: Cell): void {
    const look = this.look(HERO_LOOK);
    const y = (at.row + 0.75) * CELL;
    const s = this.add.sprite((at.col + 0.5) * CELL, y, look.idle.key).setOrigin(0.5, look.anchor).setDepth(standing(y));
    this.play(s, look.idle.key);
    this.hero = { ...this.body(s, at, this.gear.hp, HERO.speed, { idle: look.idle.key, move: look.move?.key, attack: HERO_ART.attack.key }) };
    const k = this.input.keyboard;
    if (k) this.keys = k.addKeys({ up: "UP", down: "DOWN", left: "LEFT", right: "RIGHT", w: "W", a: "A", s: "S", d: "D" }, false) as typeof this.keys;
    // Captured, so Space never scrolls the page or presses a focused button.
    k?.addCapture("SPACE");
  }

  /** A monster at its post: it waits there until it notices the hero. */
  private addFoe(d: Dweller, landed = false, stats: FoeStats = this.local ? weighed(d.kind, FOES[d.kind]!, savedCell(this.local, d).area, districtOf(this.local, Math.round(d.col), Math.round(d.row))?.weight) : FOES[d.kind]!): void {
    const kit = this.arenaOf(d.kind) ? BOSS_KITS[d.kind] : undefined;
    if (!landed && kit?.drops) {
      this.aloft = d;
      return;
    }
    const look = this.look(d);
    const y = (d.row + 0.75) * CELL;
    const s = this.add
      .sprite((d.col + 0.5) * CELL, y, look.idle.key)
      .setOrigin(0.5, look.anchor + (stats.flies ? HOVER : 0))
      .setScale(look.scale)
      .setDepth(standing(y))
      .setFlipX(Math.random() < 0.5);
    const tint = BEAST[d.kind]?.tint;
    if (tint) s.setTint(tint).setData("tint", tint);
    if (kit && !this.met.has(d.kind) && UNSEEN.has(ENTRANCE[d.kind]?.how)) s.setAlpha(0);
    this.play(s, look.idle.key);
    const at = { col: d.col, row: d.row };
    const attack = BEAST[d.kind]?.attack ? `beast_${d.kind}_attack` : undefined;
    this.foes.push({ ...this.body(s, at, stats.hp, stats.speed, { idle: look.idle.key, move: look.move?.key, attack }), kind: d.kind, home: at, stats, windup: null });
    if (d.kind === "torch" && this.local?.area === "emberwood") {
      const glow = this.add.image(s.x, s.y, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd2a0).setAlpha(0.35).setScale(1.1).setDepth(this.lightDepth());
      this.tweens.add({ targets: glow, alpha: 0.5, duration: 500 + Math.random() * 400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.torchGlows.push({ s, glow });
    }
    if (kit?.sleeps) {
      const f = this.foes.at(-1)!;
      s.anims.timeScale = 0.4;
      // Asleep: slow breath, and its snores rising off it.
      f.asleep = this.time.addEvent({ delay: 1600, loop: true, callback: () => this.float(s.x + 30, s.y - f.lift - 60, "z", "#cfe0ea") });
    }
  }

  /** A boss that drops (the Ring's troll, the Belfry's warden) comes down where the hero stands, the ground red under
   *  it: off it in time, or take its landing's blow. */
  private drop(): void {
    const d = this.aloft!;
    this.aloft = null;
    // Dust sifts down first, and he is heard above, so the fall comes as no blind blow.
    const rumble = 800;
    if (d.kind === "troll") play(TROLL_GROWL, 0.7);
    if (!this.anims.exists("fogPuff_fade")) this.anims.create({ key: "fogPuff_fade", frames: this.anims.generateFrameNumbers("fogPuff"), frameRate: 9, repeat: 0 });
    const from = this.hero!.at;
    for (let i = 0; i < 8; i++) {
      const x = (from.col + 0.5 + Phaser.Math.FloatBetween(-6, 6)) * CELL;
      const y = (from.row + Phaser.Math.FloatBetween(-5, 5)) * CELL;
      const dust = this.add.sprite(x, y - 2 * CELL, "fogPuff", 0).setScale(0.4).setTint(0xb8ab94).setAlpha(0).setDepth(DEPTH.fx);
      this.tweens.add({ targets: dust, y, alpha: { from: 0.7, to: 0 }, duration: 700, delay: Phaser.Math.Between(0, rumble - 300), onStart: () => dust.play("fogPuff_fade"), onComplete: () => dust.destroy() });
    }
    this.time.delayedCall(rumble, () => this.hero && !this.hero.dead && this.fallOn(d));
  }

  /** The fall itself, onto where the hero stands now. */
  private fallOn(d: Dweller): void {
    const at = { ...this.hero!.at };
    const aim = [-1, 0, 1].flatMap((dr) => [-1, 0, 1].map((dc) => ({ col: at.col + dc, row: at.row + dr }))).filter((c) => isWalkable(c.col, c.row));
    const ms = 1000;
    const g = this.add.graphics().setDepth(DEPTH.unit - 1);
    for (const c of aim) g.fillStyle(0xe03a2a, 0.45).fillRect(c.col * CELL + 2, c.row * CELL + 2, CELL - 4, CELL - 4);
    this.tweens.add({ targets: g, alpha: { from: 0.3, to: 1 }, duration: ms, onComplete: () => g.destroy() });
    // Its shadow grows as it comes down.
    const y = (at.row + 0.75) * CELL;
    const shadow = this.add.ellipse((at.col + 0.5) * CELL, y, 2.4 * CELL, 1.1 * CELL, 0x000000, 0.45).setScale(0.2).setDepth(DEPTH.unit - 1);
    this.tweens.add({ targets: shadow, scale: 1, duration: ms, ease: "Quad.easeIn", onComplete: () => shadow.destroy() });
    if (d.kind === "troll") play(TROLL_FALL, 0.8);
    const look = this.look(d);
    const s = this.add.sprite((at.col + 0.5) * CELL, y - 12 * CELL, look.idle.key).setOrigin(0.5, look.anchor).setScale(look.scale).setDepth(DEPTH.fx);
    const tint = BEAST[d.kind]?.tint;
    if (tint) s.setTint(tint);
    this.tweens.add({
      targets: s,
      y,
      duration: ms,
      ease: "Quad.easeIn",
      onComplete: () => {
        s.destroy();
        this.addFoe({ ...d, col: at.col, row: at.row }, true);
        const f = this.foes.at(-1)!;
        f.home = { col: d.col, row: d.row };
        f.busy = this.time.now + 1100;
        this.active.shake(360, 0.016);
        play(TROLL_LAND);
        if (d.kind === "troll") this.time.delayedCall(350, () => play(TROLL_ROAR));
        for (const c of aim) this.blast(c, 0xc8b898);
        this.quake(at);
        const on = new Set(aim.map((c) => `${c.col},${c.row}`));
        for (const b of [this.hero!, ...this.band]) if (!b.dead && on.has(`${b.at.col},${b.at.row}`)) this.hurt(f, b, BOSS_KITS[d.kind]!.drops!, true);
      },
    });
  }

  /** A heavy landing felt round the room: a shockwave, a wall of dust rolling out, rubble shaken off the roof. */
  private quake(at: Cell): void {
    const x = (at.col + 0.5) * CELL;
    const y = (at.row + 0.75) * CELL;
    this.shock(x, y);
    if (!this.anims.exists("fogPuff_fade")) this.anims.create({ key: "fogPuff_fade", frames: this.anims.generateFrameNumbers("fogPuff"), frameRate: 9, repeat: 0 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const puff = this.add.sprite(x + Math.cos(a) * CELL, y + Math.sin(a) * 0.5 * CELL, "fogPuff", 0).setScale(0.8).setTint(0xb8ab94).setAlpha(0.8).setDepth(DEPTH.fx - 1);
      puff.play("fogPuff_fade");
      this.tweens.add({ targets: puff, x: x + Math.cos(a) * 6 * CELL, y: y + Math.sin(a) * 3 * CELL, scale: 1.6, alpha: 0, duration: 900, ease: "Quad.easeOut", onComplete: () => puff.destroy() });
    }
    for (let i = 0; i < 10; i++) {
      const c = { col: at.col + Phaser.Math.Between(-9, 9), row: at.row + Phaser.Math.Between(-7, 7) };
      if (!isWalkable(c.col, c.row) || tileDistance(c, at) < 3) continue;
      const ty = (c.row + 0.6) * CELL;
      const rock = this.add.rectangle((c.col + 0.5) * CELL, ty - 8 * CELL, 10, 10, 0x6e665c).setAngle(Phaser.Math.Between(0, 90)).setDepth(DEPTH.fx);
      const ms = Phaser.Math.Between(400, 900);
      this.tweens.add({ targets: rock, y: ty, angle: rock.angle + 180, duration: ms, delay: Phaser.Math.Between(0, 500), ease: "Quad.easeIn", onComplete: () => (rock.destroy(), this.blast(c, 0x8a8070)) });
    }
  }

  /** A shockwave along the ground, in broken strokes that taper at their ends and thin as it spreads.
   *  Drawn anew each frame: a scaled ring thickens as it grows. */
  private shock(x: number, y: number): void {
    // Each stroke's middle, half its length, how far behind the front it runs, and its weight.
    const strokes = Array.from({ length: 22 }, (_, i) => ({
      a: ((i + Math.random() * 0.7) / 22) * Math.PI * 2,
      half: Phaser.Math.FloatBetween(0.07, 0.2),
      lag: i % 3 === 0 ? Phaser.Math.FloatBetween(0.1, 0.22) : Phaser.Math.FloatBetween(0, 0.05),
      weight: Phaser.Math.FloatBetween(0.5, 1),
    }));
    const g = this.add.graphics().setDepth(DEPTH.unit - 1);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 900,
      ease: "Cubic.easeOut",
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        g.clear().fillStyle(0xe8dcc0, 0.85 * (1 - t) ** 0.8);
        for (const { a, half, lag, weight } of strokes) {
          const reach = (0.8 + 5.7 * t) * CELL * (1 - lag);
          const thick = 11 * weight * (1 - 0.7 * t);
          const edge = (side: number) => (k: number): Phaser.Math.Vector2 => {
            const b = a + half * (k / 4 - 1) * side;
            const d = reach + side * thick * Math.sin((k / 8) * Math.PI);
            return new Phaser.Math.Vector2(x + Math.cos(b) * d, y + Math.sin(b) * d * 0.5);
          };
          const along = [0, 1, 2, 3, 4, 5, 6, 7, 8];
          g.fillPoints([...along.map(edge(1)), ...along.map(edge(-1))], true);
        }
      },
      onComplete: () => g.destroy(),
    });
  }

  /** Plays a sheet's loop, unless it is already playing: a body stepping cell to cell keeps its stride. */
  private play(s: Phaser.GameObjects.Sprite, key: string): void {
    // A swing's own return to idle comes due after a held L has already taken over from it.
    if (this.charge && s === this.hero!.s && key === this.hero!.idle) return;
    if (s.anims.currentAnim?.key === `${key}_loop` && s.anims.isPlaying) return;
    if (this.anims.exists(`${key}_loop`)) s.play(`${key}_loop`);
    else s.setTexture(key, 0);
  }

  /** Sets a body walking a grid route, pulled into straight legs. */
  private walk(b: Body, route: readonly Cell[]): void {
    b.way = smoothPath(b.at, route).map((c) => ({ x: (c.col + 0.5) * CELL, y: (c.row + 0.75) * CELL }));
  }

  /** Walks a body along its way for one frame at its speed; true while it moves. */
  private advance(b: Body, dt: number): boolean {
    const full = (b.speed * CELL * dt) / 1000;
    let left = full;
    while (left > 0 && b.way.length > 0) {
      const to = b.way[0]!;
      const [dx, dy] = [to.x - b.s.x, to.y - b.s.y];
      const d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) b.s.setFlipX(dx < 0);
      if (d <= left) {
        b.s.setPosition(to.x, to.y);
        b.way.shift();
        left -= d;
      } else {
        b.s.setPosition(b.s.x + (dx / d) * left, b.s.y + (dy / d) * left);
        left = 0;
      }
    }
    b.at = { col: Math.floor(b.s.x / CELL), row: Math.round(b.s.y / CELL - 0.75) };
    b.s.setDepth(standing(b.s.y));
    if ((b as Foe).kind === "troll" && (this.trollStepped += full - left) >= 0.9 * CELL) (this.trollStepped = 0, play(TROLL_STEP, 0.7));
    const moving = b.way.length > 0;
    this.play(b.s, moving && b.move ? b.move : b.idle);
    return moving;
  }

  /** A swing, at a body or at the air; `hold` keeps the follow-through until it can swing again. */
  private swing(from: Body, to: Body | null, every: number, time: number, anim = from.attack, hold = false): void {
    from.next = time + every * 1000;
    from.busy = time + 350;
    from.way = [];
    if (to && to.at.col !== from.at.col) from.s.setFlipX(to.at.col < from.at.col);
    if (anim && this.anims.exists(`${anim}_once`)) {
      from.s.play(`${anim}_once`);
      // Held, a chained swing follows from the last pose instead of out of idle; walking off breaks the hold.
      const idle = (): void => void (!from.dead && !from.s.anims.isPlaying && from.s.anims.currentAnim?.key === `${anim}_once` && this.play(from.s, from.idle));
      from.s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => (hold ? this.time.delayedCall(Math.max(0, from.next - this.time.now), idle) : idle()));
    } else if (to) this.tweens.add({ targets: from.s, x: from.s.x + (to.s.x - from.s.x) * 0.25, duration: 90, yoyo: true });
  }

  /** Whether `b` faces `other`: a shield turns only to the side it looks. */
  private facing(b: Body, other: Body): boolean {
    return b.s.flipX ? other.s.x <= b.s.x + 0.25 * CELL : other.s.x >= b.s.x - 0.25 * CELL;
  }

  /** A blow: the striker's swing, the target's flash and the number off it; a guarding hero takes little from the front. */
  private strike(from: Body, to: Body, attack: number, every: number, time: number, anim = from.attack): void {
    this.swing(from, to, every, time, anim);
    this.hurt(from, to, attack);
  }

  /** A blow landing: the target's flash and the number off it; a guarding hero takes little from the front. */
  private hurt(from: Body, to: Body, attack: number, open = false, heavy = false, pressure: number = heavy ? HEAVY.stagger : 1, breaks = false): void {
    const now = this.time.now;
    if (this.crossingFog && (to === this.hero || this.band.includes(to as Companion))) return;
    // Mid-roll nothing lands, as in Dark Souls.
    if (to === this.hero && now < this.roll.safe) return void (!open && this.slip(now, from as Foe));
    if (to === this.hero && !open && now < this.mercyUntil) return;
    if (to === this.hero && (this.devGod || this.staged)) return;
    let blocked = !open && to === this.hero && this.guarding && this.facing(to, from);
    if (blocked) {
      const b = breaks ? { stamina: 0, broken: true } : block(this.stamina, attack, this.gear.block);
      this.stamina = b.stamina;
      this.spentAt = now;
      if (b.broken) {
        // Too little stamina to take it on the shield: the guard breaks, the blow lands whole, the captain staggers.
        blocked = false;
        this.guardBroken = now + 900;
        to.busy = Math.max(to.busy, now + 900);
        play(GUARD_BREAK, 0.6);
        this.float(to.s.x, to.s.y - to.lift - 40, "Guard broken", "#fdfaf0");
      } else this.counterUntil = now + COUNTER.open * 1000;
    }
    const foe = this.foes.includes(to as Foe) ? (to as Foe) : undefined;
    const kit = foe && BOSS_KITS[foe.kind];
    if (foe?.stats.flees) return this.flee(foe, from);
    if (foe && now < (foe.turning ?? 0)) return;
    if (kit?.wards && this.foes.some((o) => o.kind === kit.wards && !o.dead)) {
      contact(this, to.s.x, to.s.y - to.lift * 0.5, 0x8cf0b4, "ward", 1);
      this.float(to.s.x, to.s.y - to.lift - 40, "Warded", "#8cf0b4");
      return;
    }
    if (foe?.feeding) {
      foe.feeding = undefined;
      foe.busy = foe.open = now + 600;
      this.float(to.s.x, to.s.y - to.lift - 70, "Startled", "#fdfaf0");
    }
    const asleep = !!foe?.asleep;
    if (asleep) this.wake(foe!);
    const stone = kit?.stone !== undefined && !foe?.final && !asleep && now >= (foe!.open ?? 0) ? kit.stone : 1;
    if (stone === 0) {
      this.float(to.s.x, to.s.y - to.lift - 40, "Shelled", "#9cc0b0");
      return;
    }
    // A burn spends neither opening: both are for the next blow struck.
    const riposte = from === this.hero && !!foe && !open && now < (foe.riposte ?? 0);
    const slipped = from === this.hero && !!foe && !open && !riposte && now < this.slipUntil;
    if (riposte) (foe!.riposte = 0), this.float(to.s.x, to.s.y - to.lift - 70, now < (foe!.reeling ?? 0) ? "Critical" : "Riposte", "#ffe080");
    if (slipped) (this.slipUntil = 0), this.float(to.s.x, to.s.y - to.lift - 70, "Punished", "#ffe080");
    const bane = from === this.hero && foe && !open ? baneOf(worn(), remembered(BOUGHT)) : undefined;
    const oiled = !!foe && bites(bane, foe.kind);
    if (oiled) attack = Math.round(attack * (1 + bane!.share));
    if (riposte || slipped) {
      const more = Math.round(attack * (riposte ? PARRY.riposte : SLIP.blow));
      // A skill or a charge gains no more from an opening than a strong attack does, or one blow ends a boss.
      attack = Math.max(attack, Math.min(more, Math.round(heavyBlow(this.gear.attack) * PARRY.riposte)));
    }
    const shield = foe && kit?.shield && !open && !(kit.rage?.bare && foe.turned)
      ? kit.shield(attack, this.facing(to, from), now < (foe.open ?? 0), heavy && pressure >= HEAVY.stagger) : undefined;
    const whole = shield?.damage ?? (blocked ? throughGuard(attack) : attack);
    blocked ||= !!shield?.guarded;
    const bite = foe?.stats.hide !== undefined && !heavy && !open ? foe.stats.hide : 1;
    const dealt = stone * bite < 1 ? Math.max(1, Math.round(whole * stone * bite)) : whole;
    if (bite < 1) this.float(to.s.x, to.s.y - to.lift - 70, "Glanced off", "#c8c2b8");
    to.hp = struck(to.hp, dealt);
    if (blocked || to === this.hero || from === this.hero) play(blocked ? BLOCK : to === this.hero ? HURT : HIT, 0.6);
    to.s.setTintFill(blocked ? 0x9cc4e8 : 0xffffff);
    this.time.delayedCall(90, () => untint(to.s));
    const color = blocked ? "#9cc4e8" : to === this.hero ? "#ff8a7a" : oiled ? "#ffd27a" : "#fdfaf0";
    const n = this.add.text(to.s.x, to.s.y - to.lift - 10, `${dealt}`, { fontFamily: FONT, fontSize: "28px", fontStyle: "bold", color, stroke: "#1c2634", strokeThickness: 6 }).setOrigin(0.5).setDepth(DEPTH.fx + 1);
    this.tweens.add({ targets: n, y: n.y - 40, alpha: 0, duration: 700, ease: "Sine.easeOut", onComplete: () => n.destroy() });
    if (!open && (from === this.hero || to === this.hero)) {
      const away = to.s.x < from.s.x ? -1 : 1;
      this.hitStop([from, to], heavy ? 120 : blocked ? 50 : 70);
      const boss = kit ? foe : BOSSES.has((from as Foe).kind) ? from as Foe : undefined;
      const ink = blocked ? 0x9cc4e8 : to === this.hero ? 0xff8a7a : 0xffe080;
      const x = to.s.x - away * 0.2 * CELL, y = to.s.y - to.lift * 0.5;
      if (boss) {
        const hit = blocked ? "guard" : stone < 1 ? "glance" : heavy || riposte || slipped ? "heavy" : "hit";
        contact(this, x, y, blocked || stone < 1 ? 0x9cc4e8 : TURN[boss.kind]?.colour ?? ink, hit, away);
      }
      this.sparks(x, y, away, boss ? 3 : heavy ? 10 : 6, ink);
      if (!blocked && to !== this.hero) this.tweens.add({ targets: to.s, x: to.s.x + away * 0.12 * CELL, duration: 70, yoyo: true, ease: "Quad.easeOut" });
      if (to === this.hero && !blocked) this.active.shake(140, 0.005);
    }
    if (to === this.hero && !blocked && !open) this.mercyUntil = now + HERO.mercy * 1000;
    if (to === this.hero && !blocked && !open && this.mending) {
      this.mending.land.remove();
      this.mending.drop.destroy();
      this.mending = null;
      this.float(to.s.x, to.s.y - to.lift - 70, "Ember lost", "#ffc078");
    }
    // A blow taken whole stops the captain's swing short, unless a strong attack is winding up.
    if (to === this.hero && !blocked && !open && to.hp > 0 && now >= this.armoured) {
      this.swingHit?.remove();
      this.swingHit = null;
      this.queued = false;
      this.lunge.until = this.tail.until = 0;
      to.busy = Math.max(to.busy, now + HERO.flinch * 1000);
      this.play(to.s, to.idle);
    }
    if (from === this.hero && foe && !open && now >= this.skillUntil) this.inspire(SPIRIT.hit);
    // Burns count for no stagger: it is earned blade in hand.
    if (to.hp > 0 && !open && kit?.stagger && this.isBoss(foe!)) {
      const weight = shield?.guarded ? shield.pressure : pressure;
      if (weight) this.reel(foe!, kit.stagger, now, weight);
    }
    if (to.hp > 0 && !open && from === this.hero && kit && this.isBoss(foe!)) this.press(foe!, now);
    if (to.hp === 0) this.fall(to, from);
    else if (this.band.includes(to as Companion)) this.emitBand();
    // A burn hurts, but breaks no wind-up: else a monster stood in fire could never strike.
    else if (this.foes.includes(to as Foe) && !open) this.flinch(to as Foe, now, 400, heavy && !this.isBoss(to as Foe));
  }

  /** An archer's shot: the draw, then the arrow across, landing if the mark still stands. */
  private shoot(from: Body, to: Body, attack: number, every: number, time: number, missile: (typeof MISSILE)[string]): void {
    this.swing(from, to, every, time);
    this.loose(from, to, attack, missile);
  }

  /** A missile let fly at `to`: it lands if they still stand and the line is still clear. */
  private loose(from: Body, to: Body, attack: number, missile: (typeof MISSILE)[string], landed?: () => void): Phaser.GameObjects.Sprite {
    const launch = { ...from.at };
    const [x, y] = [from.s.x, from.s.y - 40];
    const [tx, ty] = [to.s.x, to.s.y - to.lift * 0.5];
    // A monster's throw flies at where its mark stood, slow enough to see coming: step or roll off that spot and it misses.
    // The band's arrows stay quick and sure.
    const hostile = this.foes.includes(from as Foe);
    // An arrow flies point first; a bone, an acorn or a bolt tumbles.
    const m = this.add.sprite(x, y, missile.key).setDepth(DEPTH.fx);
    if (missile.frame) this.loop(m, missile.key);
    else m.setRotation(Math.atan2(ty - y, tx - x));
    this.tweens.add({
      targets: m,
      x: tx,
      y: ty,
      duration: Math.max(120, Math.hypot(tx - x, ty - y) / (hostile ? 0.55 : 0.9)),
      onComplete: () => {
        m.destroy();
        if (to.dead) return;
        // Dodged: no longer where it was aimed.
        if (hostile && Math.hypot(to.s.x - tx, to.s.y - to.lift * 0.5 - ty) > 0.65 * CELL) return;
        // Stepped behind cover while it flew: it strikes the wall, not them.
        if (!clearShot(launch, to.at, this.blocks)) return;
        this.hurt(from, to, attack);
        landed?.();
      },
    });
    return m;
  }

  /** Blades at drill, heard from up to 14 tiles off and louder the nearer the captain stands. */
  private clash(at: Phaser.GameObjects.Sprite): void {
    const hero = this.hero;
    const near = hero && at.active ? 1 - Math.hypot(at.x - hero.s.x, at.y - hero.s.y) / (14 * CELL) : 0;
    if (near > 0) play(CLASH, 0.5 * near);
  }

  /** A body at nothing: a monster is gone; the hero rises again where it arrived, whole. */
  private fall(b: Body, by?: Body): void {
    b.dead = true;
    play(this.foes.includes(b as Foe) ? BONES : FALL, 0.6);
    b.bar.clear();
    this.tweens.killTweensOf(b.s);
    if (this.band.includes(b as Companion)) {
      // A fallen companion lies where it fell until the captain rests.
      b.way = [];
      b.s.stop();
      b.s.setTexture(b.idle, 0).setAngle(b.s.flipX ? -90 : 90).setAlpha(0.6).setTint(0x8a8f99);
      this.emitBand();
      return;
    }
    if (this.lastHit === b) this.lastHit = null;
    if (b !== this.hero) {
      if (this.isBoss(b as Foe)) this.perish(b as Foe);
      else this.tweens.add({ targets: b.s, alpha: 0, duration: 500, onComplete: () => b.s.destroy() });
      runKill();
      this.tally((b as Foe).kind, (b as Foe).contract);
      this.learn((b as Foe).kind);
      this.gainXp((b as Foe).kind);
      const gold = (b as Foe).stats?.gold;
      if (gold) this.dropGold(b.at, Math.round(gold * this.gear.greed));
      const loot = lootDrop((b as Foe).kind, Math.random(), this.gear.find);
      if (loot) this.dropLoot(b.at, loot);
      if (this.isBoss(b as Foe)) this.felled(b as Foe);
      if (this.isBoss(b as Foe) && dropName((b as Foe).kind)) this.dropKey(b.at, (b as Foe).kind);
      return;
    }
    const hero = this.hero!;
    this.flag("died");
    runDeath((by as Foe | undefined)?.kind ?? "unknown");
    this.gone = true;
    // All the gold carried and the XP into the next level stay where the captain fell, never a level reached; whatever
    // was left at the last death is gone.
    const { into } = xpLevel(xp());
    store(LOST, this.gold > 0 || into > 0 ? { ...savedCell(this.local!, hero.at), gold: this.gold, xp: into } : null);
    this.setGold(0);
    store(XP, xp() - into);
    this.emitSack();
    hero.way = [];
    this.tweens.add({ targets: b.s, alpha: 0.25, duration: 600 });
    // Felled by the boss guarding a way out, as at the Landing's end: the captain wakes past it, at the far side's first fire.
    const kind = (by as Foe | undefined)?.kind;
    const past = kind === "troll" && this.local!.area === "ring" && this.local!.exits.find((e) => e.guard === kind);
    if (past) {
      // Lost, not over, after Elden Ring's Grafted Scion: the troll keeps the Ring and waits to be come back for.
      this.flag("bullWon");
      // Woken there, but washed up at the boat's pier, the fire still cold for Maren to light.
      store(REST, { area: past.to, ...areaMap(past.to).fires[0]! });
    }
    // The page says so, darkens, and wakes the captain at the bonfire last rested at, the monsters back at their posts.
    this.time.delayedCall(900, () => this.hooks.onDeath?.(restPoint()?.area ?? "landing"));
  }

  /** Everything E could do here besides swing, first the one it does unpicked: someone right beside, a bonfire, a note...
   *  Someone near but not beside only when nothing else is in reach. */
  private eTargets(): ETarget[] {
    const at = this.hero!.at;
    if (this.hooks.trial) {
      if (this.hooks.trial !== "hub") return [];
      const hall = this.halls().find((s) => tileDistance(s.stone, at) <= 2);
      return hall ? [{ hall }] : [];
    }
    const all: ETarget[] = this.halls().filter((s) => tileDistance(s.stone, at) <= 2).map((hall) => ({ hall }));
    const folk = this.folk.filter((f) => f.near && !f.leading).sort((a, b) => tileDistance(a.at, at) - tileDistance(b.at, at))[0];
    if (folk && tileDistance(folk.at, at) <= 1) all.push({ folk });
    const fire = this.fireNear();
    if (fire) all.push({ fire });
    const note = this.notes.find((n) => tileDistance(n.at, at) <= 1);
    if (note) all.push({ note });
    if (this.local?.area === LANE_HOUSE.area && tileDistance(LANE_HOUSE.at, at) <= 1) all.push({ board: true });
    for (const loot of this.piles) if ((loot.loot || loot.item) && tileDistance(loot.at, at) <= 1) all.push({ loot });
    const exit = this.local?.exits.find((e) => tileDistance(e.at, at) <= 1);
    if (exit) all.push({ exit });
    for (const arena of this.local?.arenas ?? []) {
      if (!this.fog.has(arena.boss)) continue;
      const fog = fogEntry(arena, at, (c) => this.shut(c) || this.foes.some((f) => !f.dead && tileDistance(f.at, c) === 0));
      if (fog) all.push({ fog });
    }
    const horn = this.local?.locks?.find((l) => l.lever && tileDistance(l.lever.at, at) <= 1 && l.cells.some((c) => this.locked.has(`${c.col},${c.row}`)));
    if (horn) all.push({ horn });
    const lock = this.lockNear();
    if (lock?.lever) all.push({ lock: `${lock.name}: shut` });
    // A shortcut opens only from its far side: nearer `from` than the gate is.
    else if (lock?.from) all.push(tileDistance(at, lock.from) < tileDistance(lock.cells[0]!, lock.from) ? { unbar: lock } : { lock: `${lock.name}: barred from the other side` });
    else if (lock?.crown) all.push({ lock: "Too cold to go on: the crown is not whole" });
    else if (lock) all.push({ lock: `${lock.name}: locked. The ${(lock.key && BOSS_KEY[lock.key]) ?? "key"} opens it` });
    if (!all.length && folk) all.push({ folk });
    return all;
  }

  /** The one E does: the first, or the one W/S picked while the same number stay in reach. */
  private eTarget(): ETarget | undefined {
    const all = this.eTargets();
    if (all.length !== this.eCount) [this.eCount, this.ePick] = [all.length, 0];
    return all[this.ePick];
  }

  /** What the prompt says E does. */
  private eWord(t: ETarget): string {
    return "hall" in t ? "Rest at the stone" : "folk" in t ? "Talk" : "fire" in t ? (this.unlit.has(this.fireKey(t.fire)) ? "Light the bonfire" : "Rest at the bonfire") : "note" in t ? "Read" : "board" in t ? "Enter the Lane House" : "fog" in t ? "Traverse the fog" : "lock" in t ? t.lock : "unbar" in t ? `Unbar the ${t.unbar.name}` : "horn" in t ? t.horn.lever!.verb : "loot" in t ? `Pick up ${t.loot.item ?? t.loot.loot}` : this.exitWord(t.exit);
  }

  /** Gold on the ground at a cell: a nugget that pops out, or the glowing heap left at a death. */
  private dropGold(at: Cell, gold: number, more: { lost?: boolean; xp?: number } = {}): void {
    const x = (at.col + 0.5) * CELL;
    const y = (at.row + 0.75) * CELL;
    const s = this.add.image(x, y, "gold").setOrigin(0.5, 0.62).setScale(more.lost ? 0.8 : 0.5).setDepth(standing(y) - 1);
    if (more.lost) {
      const glow = this.add.image(x, y - 10, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd65a).setAlpha(0.6).setDepth(DEPTH.clouds - 2);
      this.tweens.add({ targets: [s, glow], scale: "*=1.12", duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      s.once(Phaser.GameObjects.Events.DESTROY, () => glow.destroy());
    } else this.tweens.add({ targets: s, y: { from: y - 30, to: y }, duration: 420, ease: "Bounce.easeOut" });
    this.piles.push({ at: { ...at }, gold, s, ...more });
  }

  /** A trade good where a monster fell, waiting for E. */
  private dropLoot(at: Cell, loot: LootName): void {
    const [x, y] = [(at.col + 0.6) * CELL, (at.row + 0.6) * CELL];
    const s = this.add.image(x, y, "icons", (ITEM_ICON[loot].y / 32) * 16 + ITEM_ICON[loot].x / 32).setScale(1.3).setDepth(standing(y) - 1);
    this.tweens.add({ targets: s, y: { from: y - 30, to: y }, duration: 420, ease: "Bounce.easeOut" });
    this.piles.push({ at: { ...at }, gold: 0, loot, s });
  }

  /** E by a trade good or a good thrown down: into the sack. */
  private pickUp(p: Pile): void {
    this.piles.splice(this.piles.indexOf(p), 1);
    if (p.item) {
      store(THROWN, stored<Thrown[]>(THROWN, []).filter((t) => t.item !== p.item));
      p.s.destroy();
      play(LEATHER);
      return this.gain(p.item);
    }
    const loot = p.loot!;
    const h = held();
    store(HELD, { ...h, [loot]: (h[loot] ?? 0) + 1 });
    play(LEATHER);
    this.tweens.add({ targets: p.s, y: p.s.y - 24, alpha: 0, duration: 300, ease: "Sine.easeOut", onComplete: () => p.s.destroy() });
    this.float(p.s.x, p.s.y - 50, loot, "#f4cf6b");
    this.emitSack();
  }

  /** A boss's key on the ground where it fell, glowing until it is picked up. */
  private dropKey(at: Cell, kind: string): void {
    const [x, y] = [(at.col + 0.5) * CELL, (at.row + 0.75) * CELL];
    const s = this.add.image(x, y, "gold").setOrigin(0.5, 0.62).setScale(0.6).setTint(0xfff0b0).setDepth(standing(y) - 1);
    const shine = this.add.image(x, y - 10, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff0b0).setAlpha(0.7).setDepth(DEPTH.clouds - 2);
    this.tweens.add({ targets: [s, shine], scale: "*=1.15", duration: 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.tweens.add({ targets: s, y: { from: y - 40, to: y }, duration: 500, ease: "Bounce.easeOut" });
    this.piles.push({ at: { ...at }, gold: 0, key: kind, s, shine });
  }

  /** A thrown good lying on the ground: Hollis's gaff is the only one so far, the staff out of his own hand. */
  private drawStaff(at: Cell): Phaser.GameObjects.Image {
    const [x, y] = [(at.col + 0.5) * CELL, (at.row + 0.6) * CELL];
    const { idle, frame } = this.look({ kind: "lancer", col: 0, row: 0, color: "blue" });
    return this.add
      .image(x, y, idle.key, 0)
      .setCrop(STAFF.x, STAFF.y, STAFF.w, STAFF.h)
      .setOrigin((STAFF.x + STAFF.w / 2) / frame, (STAFF.y + STAFF.h / 2) / frame)
      .setAngle(STAFF_LIES)
      .setDepth(standing(y) - 1);
  }

  /** A good lying where the land left it, as its own picture over a pale glow that shows from a way off. */
  private layFind(at: Cell, item: ItemName): void {
    const [x, y] = [(at.col + 0.5) * CELL, (at.row + 0.6) * CELL];
    const s = this.add.image(x, y, "icons", (ITEM_ICON[item].y / 32) * 16 + ITEM_ICON[item].x / 32).setScale(1.3).setDepth(standing(y) - 1);
    const glow = this.add.image(x, y - 4, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0x7fb0ff).setAlpha(0.6).setScale(0.8).setDepth(DEPTH.clouds - 2);
    this.tweens.add({ targets: glow, alpha: 0.95, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    s.once(Phaser.GameObjects.Events.DESTROY, () => glow.destroy());
    this.piles.push({ at: { ...at }, gold: 0, item, s });
  }

  /** One of the folk leans back and throws a good to land on bare ground two tiles from the captain, away from them and
   *  off any fire or note. */
  private throwDown(f: Folk, item: ItemName): void {
    const hero = this.hero!;
    const open = (c: Cell): boolean =>
      isWalkable(c.col, c.row) && !isSlope(c.col, c.row) && !this.solid.has(`${c.col},${c.row}`) && !this.local!.fires.some((fire) => tileDistance(fire, c) <= 1) && !this.notes.some((n) => tileDistance(n.at, c) <= 1);
    const ring: Cell[] = [];
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (Math.max(Math.abs(dc), Math.abs(dr)) === 2) ring.push({ col: hero.at.col + dc, row: hero.at.row + dr });
    const at = ring.filter(open).sort((a, b) => tileDistance(b, f.at) - tileDistance(a, f.at))[0] ?? hero.at;
    store(THROWN, [...stored<Thrown[]>(THROWN, []), { item, ...savedCell(this.local!, at) }]);
    const side = f.s.flipX ? -1 : 1;
    const land = (s: Phaser.GameObjects.Image, y: number): void => {
      play(CLASH, 0.35);
      this.dust(at, 5, 0.7);
      this.tweens.chain({
        targets: s,
        tweens: [
          { y: y - 12, angle: side * (STAFF_LIES - 10), duration: 110, ease: "Quad.easeOut" },
          { y, angle: side * STAFF_LIES, duration: 130, ease: "Quad.easeIn" },
        ],
        onComplete: () => this.piles.push({ at: { ...at }, gold: 0, item, s: s.setDepth(standing(y) - 1) }),
      });
    };
    const loose = (): void => {
      play(SWING);
      const s = this.drawStaff(at);
      const [x1, y1] = [s.x, s.y];
      // Out of his hand where the frame drew it.
      const x0 = f.s.x + side * (STAFF.x + STAFF.w / 2 - f.s.width / 2);
      const y0 = f.s.y + STAFF.y + STAFF.h / 2 - f.s.displayOriginY;
      s.setPosition(x0, y0).setAngle(0).setFlipX(f.s.flipX).setDepth(DEPTH.fx);
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 700,
        onUpdate: (tw) => {
          const k = tw.getValue() ?? 1;
          s.setPosition(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(Math.PI * k) * 80).setAngle(side * k * (360 + STAFF_LIES));
        },
        onComplete: () => land(s, y1),
      });
    };
    this.tweens.chain({
      targets: f.s,
      tweens: [
        { angle: -12 * side, duration: 320, ease: "Sine.easeOut" },
        { angle: 9 * side, duration: 120, ease: "Quad.easeIn", onComplete: loose },
        { angle: 0, duration: 320, ease: "Sine.easeOut" },
      ],
    });
  }

  private setGold(n: number): void {
    this.gold = n;
    store(GOLD, n);
    this.hooks.onGold?.(n);
  }

  /** Once a frame: gold within a tile of the captain is picked up. */
  private gather(): void {
    const hero = this.hero!;
    if (hero.dead || this.gone) return;
    // A key is walked onto; the rest is swept up from a tile off.
    for (const p of this.piles.filter((p) => !p.loot && !p.item && tileDistance(p.at, hero.at) <= (p.key ? 0 : 1))) {
      this.piles.splice(this.piles.indexOf(p), 1);
      if (p.key) {
        remember(KEYS, remembered(KEYS).add(p.key));
        for (const l of this.local?.locks ?? []) {
          if ((l.key === p.key || l.crown?.every((k) => remembered(KEYS).has(k))) && l.cells.some((c) => this.locked.has(`${c.col},${c.row}`))) this.unbar(l);
        }
        p.shine?.destroy();
        p.s.destroy();
        play(LATCH);
        this.herald(`${dropName(p.key)} gained`);
        continue;
      }
      this.setGold(this.gold + p.gold);
      play(COINS);
      if (p.stone) store(TAKEN, [...stored<string[]>(TAKEN, []), p.stone]);
      if (p.lost) store(LOST, null);
      p.shine?.destroy();
      this.tweens.add({ targets: p.s, y: p.s.y - 24, alpha: 0, duration: 300, ease: "Sine.easeOut", onComplete: () => p.s.destroy() });
      if (p.gold) this.float(p.s.x, p.s.y - 50, `+${p.gold} gold`, "#ffd65a");
      if (p.xp) (this.float(p.s.x, p.s.y - 78, `+${p.xp} XP`, "#f4cf6b"), this.addXp(p.xp));
    }
  }

  /** The bonfire the captain stands beside, if any, and only with no monster near it: by a camp still held, E fights. */
  private fireNear(): Cell | undefined {
    const at = this.hero!.at;
    const fire = this.local?.fires.find((f) => tileDistance(f, at) <= 1);
    return fire && !this.foes.some((f) => !f.dead && tileDistance(f.at, fire) <= REST_CLEAR) ? fire : undefined;
  }

  /** E at a bonfire: rest, in place. Resting saves the spot, makes the captain and the band whole, and the monsters come back. */
  private rest(fire: Cell): void {
    const hero = this.hero!;
    try {
      setRest(journeyStorage(), savedCell(this.local!, fire));
    } catch {}
    remember(KINDLED, remembered(KINDLED).add(this.fireKey(fire)));
    this.gone = true;
    hero.way = [];
    hero.hp = hero.max;
    this.flasks = maxFlasks();
    this.hooks.onFlasks?.(this.flasks, maxFlasks());
    for (const b of [...this.foes, ...this.band]) {
      // Marked dead first, so a blow still in flight finds no one.
      b.dead = true;
      this.tweens.killTweensOf(b.s);
      b.s.destroy();
      b.bar.destroy();
    }
    this.foes = [];
    this.band = [];
    this.lastHit = null;
    this.restore();
    for (const d of this.local!.dwellers) if (FOES[d.kind] && !this.slain(d)) this.addFoe(d);
    this.placeContracts();
    this.walking().forEach((kind) => this.addCompanion(kind));
    this.emitBand();
    this.hooks.onRest?.(this.local!.area);
  }

  /** A level bought by the fire, after the Souls games' level up: gold for health, attack or stamina. */
  private levelUp(stat: keyof Levels): boolean {
    const now = levels();
    if (xpLevel(xp()).level <= heroLevel(now)) return (play(ERROR), false);
    play(CONFIRM);
    store(LEVELS, { ...now, [stat]: now[stat] + 1 });
    this.regear();
    return true;
  }

  /** Where the captain sits by a fire: level with it on its nearer open side, or null with neither open or in easy reach. */
  private seat(fire: Cell): { x: number; y: number } | null {
    const { x: hx, y: hy } = this.hero!.s;
    const others = [...this.walkers, ...[...this.folk, ...this.foes, ...this.band].map((b) => b.s)];
    return [-1, 1]
      .filter((side) => {
        const c = { col: fire.col + side, row: fire.row };
        return canStep(fire, c) && !this.shut(c);
      })
      .map((side) => ({ x: (fire.col + 0.5 + side * 1.25) * CELL, y: (fire.row + 0.75) * CELL }))
      .filter((p) => Math.hypot(p.x - hx, p.y - hy) < 2 * CELL && !others.some((s) => Math.hypot(p.x - s.x, p.y - s.y) < 0.8 * CELL))
      .sort((a, b) => Math.hypot(a.x - hx, a.y - hy) - Math.hypot(b.x - hx, b.y - hy))[0] ?? null;
  }

  /** Sat by the bonfire last rested at, after the Souls games: still, beside the fire and turned to it, the camera drawn in close. */
  private sit(on: boolean): string | null {
    const hero = this.hero;
    if (!hero || !this.local) return null;
    this.gone = on;
    hero.way = [];
    this.crackle?.();
    this.crackle = on ? loop(CRACKLE, 0.7) : null;
    const rest = restPoint();
    const fire = rest ? mapCell(rest.area, rest) : hero.at;
    this.play(hero.s, hero.idle);
    this.settling?.remove();
    this.settling = null;
    const seat = on ? this.seat(fire) : null;
    const { x, y } = seat ?? hero.s;
    if (on) hero.s.setFlipX((fire.col + 0.5) * CELL < x);
    if (seat) {
      hero.at = { col: Math.floor(x / CELL), row: fire.row };
      this.settling = this.tweens.add({ targets: hero.s, x, y, duration: 450, ease: "Sine.easeInOut", onUpdate: () => hero.s.setDepth(standing(hero.s.y)) });
    }
    // The pair framed, the captain's middle and the flames', not the feet.
    this.closeUp(on ? { x: (x + (fire.col + 0.5) * CELL) / 2, y: (y - hero.lift / 2 + (fire.row + 0.5) * CELL) / 2 } : null, undefined, { x, y, near: 1.5 });
    return fireName(this.local, fire) || null;
  }

  /**
   * The camera in close, for a rest or a merchant: a whole-number zoom so the pixel art lands crisp, `at` in the middle of
   * what the side panel on the left leaves clear. The folk step out of the shot, all but `keep`. `from` is where the
   * captain will stand in it, and how near it draws in.
   */
  private closeUp(at: { x: number; y: number } | null, keep?: Folk, from: { x: number; y: number; near?: number } = this.hero!.s): void {
    const cam = this.active;
    const base = this.playZoom();
    const zoom = at ? Math.ceil(base * (from.near ?? 2.2)) : base;
    cam.zoomTo(zoom, 900, "Sine.easeInOut", true);
    // The rest panel takes the left 40%: the shot sits at 70% across.
    const shift = at && cam.width > 640 ? (cam.width * 0.2) / zoom : 0;
    this.easeOffset(at ? from.x - at.x + shift : 0, at ? from.y - at.y : 0, 900);
    for (const f of this.folk) {
      const out = !!at && f !== keep;
      if (out) f.bubble?.destroy();
      if (out) f.bubble = null;
      this.tweens.add({ targets: [f.s, f.tag], alpha: out ? 0 : 1, duration: 500 });
    }
    this.close = at ? (keep ? "folk" : "fire") : null;
  }

  /** Where the compass points for the tracked task: the way out that starts its road, its guard while that way is
   *  barred, or its keeper once there. The way out is worked out again only when the area, the task or the flags change. */
  private wayGoal(): Cell | null {
    const local = this.local;
    if (!local || !this.wayTo) return null;
    if (local.area === this.wayTo) {
      if (local.area === "harbour" && !this.flags.has("embersGiven")) {
        const fire = local.fires.find((f) => this.unlit.has(this.fireKey(f)));
        if (fire) {
          // The troll can leave the captain beside the fire instead of on Ferrow's pier.
          if (this.heard.has("ferrow.first") || tileDistance(this.hero!.at, fire) <= 3) return fire;
          return this.folk.find((f) => f.npc.id === "ferrow")?.at ?? fire;
        }
      }
      const hunt = this.huntGoal();
      if (hunt !== undefined) return hunt;
      const folk = this.questFolk();
      if (folk) return folk.at;
      const ward = this.questWard();
      if (ward) return ward.at;
    }
    const key = `${local.area}|${this.wayTo}|${this.flags.size}`;
    if (key !== this.wayKey) {
      this.wayKey = key;
      this.wayExit = wayOn(local.area, this.wayTo, new Set([...this.flags, ...remembered<string>(SLAIN)]));
      const gate = local.locks?.find((l) => l.name === this.wayExit?.name);
      if (gate) this.wayAt = gate.cells[Math.floor(gate.cells.length / 2)]!;
      else if (this.wayExit) this.wayAt = mapCell(local.area, this.wayExit.at);
      else this.wayAt = local.area === this.wayTo ? (local.bosses.find((b) => b.area === local.area) ?? null) : null;
    }
    // Once on the crown, point along the high road instead of back to the old doorway.
    if (local.area === "gilded" && this.wayExit?.to === "sunhall" && level(this.hero!.at.col, this.hero!.at.row) === 4) {
      return local.fires.find((f) => savedCell(local, f).area === "sunhall") ?? this.wayAt;
    }
    const guard = this.wayExit?.guard;
    // An arena boss that drops in is not among the foes until its room is entered: its place, until then.
    if (guard && barred(this.wayExit!, local.area)) return this.foes.find((f) => f.kind === guard && !f.dead && this.isBoss(f))?.at ?? local.bosses[0] ?? this.wayAt;
    return this.wayAt;
  }

  /** A quarter grown onto this area that a task here is done by reaching, not reached yet, the first by the quests' order. */
  private questWard(): District | undefined {
    const seen = remembered<string>(VISITED);
    const due = QUESTS.flatMap((q) => q.tasks.filter((t) => t.to === this.wayTo).flatMap((t) => t.done)).filter((f) => f.endsWith("Reached") && !seen.has(f.slice(0, -"Reached".length)));
    for (const f of due) {
      const d = this.local!.districts.find((x) => x.ward === f.slice(0, -"Reached".length));
      if (d) return d;
    }
    return undefined;
  }

  /** Someone a task here is done by hearing out, not yet heard: the way on points at them, not at a boss. */
  private questFolk(): Folk | undefined {
    const due = new Set(QUESTS.flatMap((q) => q.tasks.filter((t) => t.to === this.wayTo).flatMap((t) => t.done)));
    return this.folk.find((f) => due.has(`${f.npc.id}.first`) && !this.heard.has(`${f.npc.id}.first`));
  }

  /** The follow camera's offset eased with its zoom, so the shot moves as one rather than sliding at the follow's pace. */
  private easeOffset(x: number, y: number, duration: number): void {
    const o = this.active.followOffset;
    this.tweens.killTweensOf(o);
    this.tweens.add({ targets: o, x, y, duration, ease: "Sine.easeInOut" });
  }

  /** The opening shot: in close on the captain waking, then easing back to the play view; the map is never shown whole. */
  private intro(hold: number, fly: number, done: () => void): void {
    const hero = this.hero;
    if (!hero || !this.local || this.free) return done();
    const cam = this.active;
    this.gone = true;
    hero.way = [];
    this.play(hero.s, hero.idle);
    cam.stopFollow();
    cam.removeBounds();
    cam.setZoom(this.zoomFor(5));
    cam.centerOn(hero.s.x, hero.s.y - CELL / 2);
    // Onto where the bounded follow camera will sit, so nothing jumps when play takes it over.
    const zoom = this.playZoom();
    const [w, h] = [cam.width / zoom / 2, cam.height / zoom / 2];
    const x = Phaser.Math.Clamp(hero.s.x, w, STRAT_COLS * CELL - w);
    const y = Phaser.Math.Clamp(hero.s.y, h, STRAT_ROWS * CELL - h);
    this.time.delayedCall(hold, () => {
      cam.pan(x, y, fly, "Sine.easeInOut", true);
      cam.zoomTo(zoom, fly, "Sine.easeInOut", true);
    });
    this.time.delayedCall(hold + fly, () => {
      cam.setBounds(0, 0, STRAT_COLS * CELL, STRAT_ROWS * CELL);
      cam.startFollow(this.hero!.s, true, 0.15, 0.15);
      this.gone = false;
      done();
    });
  }

  /** R: an ember, if there is one and anything to heal; the hero stands still a moment to burn it, and it mends
   *  `HERO.mend` s in. */
  private quaff(): void {
    const hero = this.hero!;
    const time = this.time.now;
    if (!this.playing || hero.dead || this.gone || this.guarding || time < hero.busy) return;
    const d = drink(hero.hp, hero.max, this.flasks, this.gear.flask);
    if (d.flasks === this.flasks) return (play(ERROR), this.float(hero.s.x, hero.s.y - hero.lift - 30, this.flasks ? "Unhurt" : "No embers", "#fdfaf0"));
    play(GLASS);
    Object.assign(hero, { way: [], busy: time + 600 });
    this.flasks = d.flasks;
    this.hooks.onFlasks?.(this.flasks, maxFlasks());
    this.play(hero.s, hero.idle);
    const [x, y] = [hero.s.x, hero.s.y];
    const drop = this.add.image(x, y - hero.lift - 6, EMBER_ICON.key).setCrop(44, 44, 40, 40).setTint(0xff7a3c).setScale(0.9).setDepth(DEPTH.fx + 1);
    this.tweens.add({ targets: drop, y: drop.y - 34, alpha: { from: 1, to: 0 }, duration: 650, ease: "Sine.easeOut", onComplete: () => drop.destroy() });
    const land = this.time.delayedCall(HERO.mend * 1000, () => {
      this.mending = null;
      if (!hero.dead) this.emberLands();
    });
    this.mending = { land, drop };
  }

  /** The burned ember's health, landing. */
  private emberLands(): void {
    const hero = this.hero!;
    const was = hero.hp;
    hero.hp = Math.min(hero.max, was + this.gear.flask);
    const [x, y] = [hero.s.x, hero.s.y];
    // The swirl rises from the ground round the feet, in front of the hero.
    const fx = this.add.sprite(x, y + 14, HEAL_FX.key).setOrigin(0.5, 0.72).setDepth(standing(y) + 1).setTint(0xffa050);
    fx.play(`${HEAL_FX.key}_once`).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    hero.s.setTint(0xffc078).setData("held", true);
    this.time.delayedCall(300, () => untint(hero.s.setData("held", false)));
    this.float(x, y - hero.lift - 10, `+${hero.hp - was}`, "#ffc078");
  }

  /** A companion beside the captain, at `hp` (carried across a crossing; 0 lies fallen), else whole. */
  private addCompanion(kind: CompanionKind, hp?: number): void {
    const hero = this.hero!;
    const free = (c: Cell): boolean =>
      isWalkable(c.col, c.row) && !isSlope(c.col, c.row) && !(c.col === hero.at.col && c.row === hero.at.row) && !this.band.some((o) => o.at.col === c.col && o.at.row === c.row);
    const at = findRoute(hero.at, free)?.at(-1) ?? hero.at;
    const look = this.look({ kind, col: at.col, row: at.row, color: "blue" });
    const y = (at.row + 0.75) * CELL;
    const s = this.add.sprite((at.col + 0.5) * CELL, y, look.idle.key).setOrigin(0.5, look.anchor).setDepth(standing(y));
    this.play(s, look.idle.key);
    const stats = COMPANIONS[kind];
    const c: Companion = { ...this.body(s, at, stats.hp, stats.speed, { idle: look.idle.key, move: look.move?.key, attack: COMPANION_ATTACK[kind].key }), kind, post: { ...at } };
    this.band.push(c);
    if (hp !== undefined) c.hp = Math.min(c.max, hp);
    if (hp === 0) this.fall(c);
  }

  /** The band, once a frame: each companion fights, follows or holds, as the order and its plan say. */
  private lead(time: number, dt: number): void {
    const hero = this.hero!;
    const live = this.foes.filter((f) => !f.dead);
    const aim = this.lastHit && !this.lastHit.dead ? this.lastHit : null;
    const target = this.bandOrder === "attack" && aim ? live.indexOf(aim) : -1;
    for (const c of this.band) {
      if (c.dead || time < c.busy) continue;
      if (hero.dead || this.gone) {
        c.way = [];
        this.advance(c, dt);
        continue;
      }
      const stats = COMPANIONS[c.kind];
      if (c.kind === "monk" && time >= c.next && this.mend(c, stats, time)) continue;
      // A lancer cannot reach what flies: it fights only what walks, and leaves the rest to the bows. The Monk fights nothing.
      const mine = c.kind === "monk" ? [] : live.filter((f) => canReach(stats.range, f.stats));
      let plan = companionPlan(c.at, c.kind, this.bandOrder, hero.at, target >= 0 ? mine.indexOf(live[target]!) : -1, mine.map((f) => f.at), c.post);
      // An archer with no clear line moves for one.
      if (plan.do === "strike" && c.kind === "archer" && !clearShot(c.at, mine[plan.foe]!.at, this.blocks)) plan = { do: "close", foe: plan.foe };
      if (plan.do === "strike") {
        const foe = mine[plan.foe]!;
        c.way = [];
        if (time >= c.next) {
          if (c.kind === "archer") this.shoot(c, foe, stats.attack, stats.every, time, MISSILE.archer!);
          else this.strike(c, foe, stats.attack, stats.every, time);
        } else {
          this.play(c.s, c.idle);
          if (Math.abs(foe.s.x - c.s.x) > 4) c.s.setFlipX(foe.s.x < c.s.x);
        }
        continue;
      }
      if (plan.do === "stay") c.way = [];
      else if (time - c.planned > 400) {
        c.planned = time;
        // Not onto the captain or another companion: a band stands round its captain, not on them.
        const taken = (cell: Cell): boolean =>
          (cell.col === hero.at.col && cell.row === hero.at.row) || this.shut(cell) || this.band.some((o) => o !== c && !o.dead && o.at.col === cell.col && o.at.row === cell.row);
        const goal =
          plan.do === "close"
            ? (cell: Cell) => tileDistance(cell, mine[plan.foe]!.at) <= stats.range && (c.kind !== "archer" || clearShot(cell, mine[plan.foe]!.at, this.blocks))
            : this.bandOrder === "hold"
              ? (cell: Cell) => cell.col === plan.to.col && cell.row === plan.to.row
              : (cell: Cell) => tileDistance(cell, plan.to) <= 1;
        const way = findRoute(c.at, goal, taken);
        if (way) this.walk(c, way);
      }
      this.advance(c, dt);
    }
  }

  /** The Monk's prayer over whoever is lowest and in reach: their health back, under the heal's swirl. */
  private mend(c: Companion, stats: CompanionStats, time: number): boolean {
    const bodies = [this.hero!, ...this.band].filter((b) => !b.dead);
    const i = mendTarget(c.at, stats.range, bodies);
    if (i < 0) return false;
    const to = bodies[i]!;
    this.swing(c, to, stats.every, time);
    c.busy = time + 900;
    const was = to.hp;
    to.hp = Math.min(to.max, to.hp + stats.attack);
    const fx = this.add.sprite(to.s.x, to.s.y + 14, HEAL_FX.key).setOrigin(0.5, 0.72).setDepth(standing(to.s.y) + 1);
    fx.play(`${HEAL_FX.key}_once`).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    this.float(to.s.x, to.s.y - to.lift - 10, `+${to.hp - was}`, "#8fe08a");
    if (to !== this.hero) this.emitBand();
    return true;
  }

  /** 1, 2, 3: the band's order; on hold, each keeps the spot it stands on. */
  private command(order: BandOrder): void {
    const hero = this.hero!;
    if (!this.playing || hero.dead || this.gone || this.band.length === 0) return;
    this.bandOrder = order;
    for (const c of this.band) c.post = { ...c.at };
    this.float(hero.s.x, hero.s.y - hero.lift - 30, ORDER_WORD[order], "#9cc4e8");
    this.emitBand();
  }

  private emitBand(): void {
    this.hooks.onBand?.({ order: this.bandOrder, members: this.band.map((c) => ({ kind: c.kind, name: companionName(c.kind), hp: c.dead ? 0 : c.hp, max: c.max })) });
  }

  /** The goods a merchant shows now. */
  private stock(f: Folk): ItemName[] {
    return f.npc.shop ? onOffer(f.npc.shop.stock, remembered(BOUGHT), remembered(SLAIN), this.seen).map((s) => s.item) : [];
  }

  /** At a merchant's menu: a good, for gold, once, and kept; what it gives is the captain's at once. */
  private buyHere(item: ItemName): void {
    const f = this.menu!.folk;
    const shop = f.npc.shop!;
    const bought = remembered(BOUGHT);
    if (bought.has(item)) return (play(ERROR), this.callOut(f, shop.sold));
    const cost = this.priceAt(f, item);
    if (this.gold < cost) return (play(ERROR), this.callOut(f, shop.poor));
    this.setGold(this.gold - cost);
    play(COINS);
    this.gain(item);
    this.menu!.pick = this.stock(f).indexOf(item);
    this.showMenu();
  }

  /** A good bought or given: kept, and the captain's at once. */
  private gain(item: ItemName): void {
    const bought = remembered(BOUGHT);
    if (bought.has(item)) return;
    store(WORN, wearIfFree(worn(), item));
    remember(BOUGHT, bought.add(item));
    this.regear();
    const hero = this.hero!;
    this.float(hero.s.x, hero.s.y - hero.lift - 30, `${titleOf(item)} gained`, "#f4cf6b");
  }

  /** The captain with `gift` in the sack and called `name`, kept for the run. */
  private begin(gift: ItemName, name: string): void {
    store(NAME, name);
    remember(BOUGHT, remembered<ItemName>(BOUGHT).add(gift));
    store(WORN, wearIfFree(worn(), gift));
    if (this.hero) this.regear();
  }

  /** The numbers again after a good or a level: a shard's ember comes lit, a haunch's health with it. */
  private regear(): void {
    const was = this.gear;
    this.gear = gearNow();
    const hero = this.hero!;
    this.flasks += this.gear.flasks - was.flasks;
    this.hooks.onFlasks?.(this.flasks, maxFlasks());
    hero.max = this.gear.hp;
    hero.hp += this.gear.hp - was.hp;
    this.stamina += this.gear.stamina - was.stamina;
    this.emitSack();
  }

  private emitSack(): void {
    const bought = owned();
    const items = (Object.keys(ITEMS) as ItemName[]).filter((item) => bought.has(item));
    const on = worn();
    const isOn = (item: ItemName) => (slotOf(item) === "charm" ? on.charms.includes(item) : on[slotOf(item) as "weapon" | "armour"] === item);
    const stats = (Object.keys(STATS) as (keyof Kit)[]).map((k) => ({ key: k, label: STATS[k].label, now: statWords(k, this.gear) }));
    const lv = levels();
    const level = heroLevel(lv);
    const change = (item: ItemName) => {
      const after = kit(bought, lv, toggleWorn(on, item));
      return (Object.keys(STATS) as (keyof Kit)[]).filter((k) => statWords(k, after) !== statWords(k, this.gear)).map((k) => ({ key: k, after: statWords(k, after), better: LESS_IS_BETTER.has(k) ? after[k] < this.gear[k] : after[k] > this.gear[k] }));
    };
    const goods = (Object.entries(held()) as [LootName, number][]).filter(([, n]) => n > 0).map(([loot, n]) => ({ label: loot, icon: ITEM_ICON[loot], count: n, worth: LOOT[loot].worth, gives: `${LOOT[loot].worth} gold each to ${NPCS.find((m) => m.id === LOOT[loot].buyer)?.name}`, about: LOOT[loot].about }));
    const standing = standings(this.deeds()).map((h) => ({ hold: h.hold, name: h.name, rank: RANKS[h.rank]!, level: h.rank, off: OFF[h.rank]!, next: h.next }));
    this.hooks.onSack?.({ name: stored<string | null>(NAME, null), items: [...items.map((i) => ({ ...sackItem(i), ...(slotOf(i) && { slot: slotOf(i), worn: isOn(i), ...(!isOn(i) && { change: change(i) }) }) })), ...goods], stats, level, xp: xpLevel(xp()), attributes: attributes(lv), standing });
  }

  /** Who walks with the captain: the one companion stored, while their questline still lets them (older saves kept three). */
  private walking(): CompanionKind[] {
    return stored<CompanionKind[]>(BAND, []).filter((k) => willWalk(k, this.flags)).slice(-1);
  }

  /** The companion `npc` would walk as, if asked now. */
  private walker(npc: Npc): CompanionKind | undefined {
    const kind = companionOf(npc.id);
    return kind && willWalk(kind, this.flags) && !this.walking().includes(kind) ? kind : undefined;
  }

  /** `kind` walks with the captain, or no one does: whoever walked before goes home, and stands there if it is here. */
  private walkWith(kind: CompanionKind | null): void {
    const hero = this.hero!;
    const left = this.band.map((c) => c.kind);
    for (const c of this.band) {
      c.dead = true;
      this.tweens.killTweensOf(c.s);
      c.s.destroy();
      c.bar.destroy();
    }
    this.band = [];
    store(BAND, kind ? [kind] : []);
    if (kind === "archer") this.flag("wrenJoined");
    for (const f of this.folk.filter((f) => kind && f.npc.id === COMPANIONS[kind].who)) {
      f.s.destroy();
      f.tag.destroy();
      f.bubble?.destroy();
      this.folk.splice(this.folk.indexOf(f), 1);
    }
    for (const [n, w] of this.folkHere()) if (left.some((k) => COMPANIONS[k].who === n.id)) this.addFolk(n, w);
    if (kind) this.addCompanion(kind);
    this.emitBand();
    const word = kind ? `${companionName(kind)} walks with you` : left.map((k) => `${companionName(k)} goes on alone`).join(", ");
    if (word) this.float(hero.s.x, hero.s.y - hero.lift - 30, word, "#9cc4e8", 1800);
  }

  /** At a companion's Take along: they walk with the captain. */
  private joinHere(): void {
    const kind = this.menu && this.walker(this.menu.folk.npc);
    if (!kind) return;
    this.walkWith(kind);
    this.closeMenu(false);
  }

  /** The trade goods carried that `f` buys. */
  private wares(f: Folk): LootName[] {
    return (Object.entries(held()) as [LootName, number][]).filter(([loot, n]) => n > 0 && LOOT[loot].buyer === f.npc.id).map(([loot]) => loot);
  }

  /** At a merchant's Sell: one of a good, for its worth. */
  private sellHere(loot: LootName): void {
    const h = held();
    store(HELD, { ...h, [loot]: (h[loot] ?? 1) - 1 });
    this.setGold(this.gold + LOOT[loot].worth);
    play(COINS);
    this.emitSack();
    const m = this.menu!;
    if (!this.wares(m.folk).length) this.menu = { folk: m.folk, pick: 2 };
    else m.pick = Math.min(m.pick, this.wares(m.folk).length - 1);
    this.showMenu();
  }

  private menuOptions(f: Folk): MenuView["options"] {
    if (this.menu?.selling) {
      const h = held();
      const goods = this.wares(f).map((loot) => ({ label: loot, note: `${LOOT[loot].worth}`, icon: ITEM_ICON[loot], about: LOOT[loot].about, held: `${h[loot]}` }));
      return [...goods, { label: "Back" }];
    }
    if (this.menu?.shopping) {
      const bought = remembered(BOUGHT);
      const goods = this.stock(f).map((item) => {
        const sold = bought.has(item);
        const after = kit(new Set([...owned(), item]), levels(), wearIfFree(worn(), item));
        const changed: (keyof Kit)[] = slotOf(item) === "weapon" ? ["attack", "swing", "reach"] : (Object.keys(ITEMS[item].adds) as (keyof Kit)[]);
        const change = changed.map((k) => ({ label: STATS[k].label, now: statWords(k, this.gear), after: statWords(k, after) }));
        const cost = this.priceAt(f, item);
        return { label: titleOf(item), note: `${cost}`, icon: ITEM_ICON[item], gives: gives(item), sold, about: ITEMS[item].about, afford: !sold && this.gold >= cost, change };
      });
      return [...goods, { label: "Back" }];
    }
    const talk = { label: "Talk", note: "Hear them out" };
    const leave = { label: "Leave", note: "Go on your way" };
    if (f.npc.shop) return [talk, { label: "Shop", note: "See the goods" }, ...(this.wares(f).length ? [{ label: "Sell", note: "Trade goods for gold" }] : []), leave];
    const now = this.band[0];
    return [talk, { label: "Take along", note: now ? `${companionName(now.kind)} goes home` : "Walks with you" }, leave];
  }

  private showMenu(): void {
    const m = this.menu;
    this.hooks.onMenu?.(
      m
        ? {
            name: m.folk.npc.name,
            role: m.folk.npc.shop ? "Merchant" : "Companion",
            greet: this.greetOf(m.folk.npc),
            standing: this.standingWord(m.folk.npc.shop?.hold),
            options: this.menuOptions(m.folk),
            pick: m.pick,
            shop: m.shopping || m.selling,
            sell: m.selling,
            gold: this.gold,
          }
        : null,
    );
  }

  private showBoard(): void {
    const b = this.board;
    const done = noticed();
    this.hooks.onBoard?.(
      b && {
        name: "Lane House",
        notes: NOTICES.map((n) => {
          const state = stateOf(n, done);
          return { title: n.title, from: n.from, text: state === "paid" && n.contract ? `${n.text} ${n.contract.after}` : n.text, reward: n.reward, state, contract: !!n.contract };
        }),
        pick: b.pick,
        gold: this.gold,
      },
    );
  }

  private openBoard(): void {
    this.hero!.way = [];
    this.board = { pick: 0 };
    // The door framed beside the hero; opened from afar in dev mode, the hero alone.
    const at = this.local?.area === LANE_HOUSE.area && tileDistance(LANE_HOUSE.at, this.hero!.at) <= 1;
    this.closeUp(at ? { x: (LANE_HOUSE.at.col + 0.5) * CELL, y: (LANE_HOUSE.at.row + 0.5) * CELL } : { x: this.hero!.s.x, y: this.hero!.s.y });
    play(PAGE);
    this.showBoard();
  }

  private closeBoard(): void {
    this.board = null;
    this.closeUp(null);
    this.showBoard();
  }

  /** E on a contract still up: taken, its trail laid. E on a note whose foes have fallen: its gold, and the note marked paid. */
  private chooseNotice(i: number): void {
    const n = NOTICES[i];
    if (!n) return;
    this.board!.pick = i;
    const done = noticed();
    if (n.contract && stateOf(n, done) === "up") {
      store(NOTICED, { ...done, [readKey(n)]: 0 });
      play(PAGE);
      this.placeContracts();
      return this.showBoard();
    }
    if (stateOf(n, done) !== "fallen") return this.showBoard();
    store(NOTICED, { ...done, [n.id]: "paid" });
    this.heedStanding();
    this.setGold(this.gold + n.reward);
    play(LEATHER);
    this.showBoard();
  }

  /** The taken contracts' trails in this area, each clue read so far and the next, and a beast whose trail is read at
   *  its den. Laid on arriving, on resting, and as each clue is read. */
  private placeContracts(): void {
    const done = noticed();
    for (const n of NOTICES) {
      const c = n.contract;
      if (!c || !this.onMap(n.area)) continue;
      const read = done[readKey(n)] as number | undefined;
      if (read === undefined) continue;
      const shown = clueShown(n, read) ?? (stateOf(n, done) === "taken" ? c.clues.length - 1 : -1);
      for (let i = 0; i <= shown; i++) {
        const clue = c.clues[i]!;
        if (this.clues.has(clue.text)) continue;
        const spot = mapCell(n.area, clue.at);
        const note = { at: this.standNear(spot) ?? spot, text: clue.text };
        this.clues.set(clue.text, { notice: n, i, note });
        this.notes.push(note);
        this.addNote(note);
      }
      if (beastOut(n, read, done[n.id]) && !this.foes.some((f) => !f.dead && f.contract === n.id)) {
        const den = mapCell(n.area, c.beast.at);
        const at = this.standNear(den) ?? den;
        this.addFoe({ kind: n.kind, col: at.col, row: at.row, scale: c.beast.scale }, false, c.beast.stats);
        this.foes.at(-1)!.contract = n.id;
      }
    }
  }

  /** A tracked contract's mark in its own land: the clue to read next, the beast once out, then the Lane House door.
   *  Undefined when the task tracked is no contract. */
  private huntGoal(): Cell | null | undefined {
    let id: string | null = null;
    try {
      id = journeyStorage().getItem("greyfall.tracked");
    } catch {}
    const n = NOTICES.find((m) => m.contract && m.id === id);
    if (!n?.contract) return undefined;
    const done = noticed();
    const read = done[readKey(n)] as number | undefined;
    const state = stateOf(n, done);
    if (state === "fallen") return this.local?.area === LANE_HOUSE.area ? LANE_HOUSE.at : null;
    const next = clueShown(n, read);
    if (next !== null) return [...this.clues.values()].find((c) => c.notice === n && c.i === next)?.note.at ?? mapCell(n.area, n.contract.clues[next]!.at);
    return this.foes.find((f) => !f.dead && f.contract === n.id)?.at ?? mapCell(n.area, n.contract.beast.at);
  }

  /** A contract's clue read: the next laid, or with the last, the beast at its den. */
  private readClue(note: Note): void {
    const clue = [...this.clues.values()].find((c) => c.note === note);
    if (!clue) return;
    const done = noticed();
    if ((done[readKey(clue.notice)] as number) !== clue.i) return;
    store(NOTICED, { ...done, [readKey(clue.notice)]: clue.i + 1 });
    this.placeContracts();
  }

  /** Everything done that a hold weighs: the flags, the keepers felled, the talks heard, the notices paid. */
  private deeds(): Set<string> {
    return new Set<string>([...this.flags, ...remembered<string>(SLAIN), ...this.heard, ...noticeFacts(noticed())]);
  }

  /** A good's price at this merchant, by their hold's standing. */
  private priceAt(f: Folk, item: ItemName): number {
    return price(ITEMS[item].cost, rankIn(standings(this.deeds()), f.npc.shop?.hold));
  }

  /** What a merchant calls out, by their hold's standing. */
  private greetOf(npc: Npc): string {
    return greeting(npc, rankIn(standings(this.deeds()), npc.shop?.hold));
  }

  /** A merchant's hold's standing, as the shop shows it: none at Stranger or for one with no hold. */
  private standingWord(hold: Hold | undefined): { rank: number; text: string } | undefined {
    const rank = rankIn(standings(this.deeds()), hold);
    return hold && rank ? { rank, text: `${RANKS[rank]} in ${HOLDS[hold]}: ${Math.round(OFF[rank]! * 100)}% off` } : undefined;
  }

  /** A hold's standing risen since last told: the banner says so, once. `quiet` records it without a word. */
  private heedStanding(quiet = false): void {
    const told = stored<Record<string, number>>(STANDING, {});
    const now = standings(this.deeds());
    store(STANDING, Object.fromEntries(now.map((h) => [h.hold, h.rank])));
    if (quiet) return;
    const risen = now.filter((h) => h.rank > (told[h.hold] ?? 0));
    for (const h of risen) this.herald(`${RANKS[h.rank]} in ${h.name}`, 1500);
    if (risen.length) this.emitSack();
  }

  /** XP for a foe felled, its level told once it rises. */
  private gainXp(kind: string): void {
    const stats = statsOf(kind);
    if (stats) this.addXp(killXp(stats));
  }

  private addXp(n: number): void {
    const was = xpLevel(xp()).level;
    store(XP, xp() + n);
    const now = xpLevel(xp()).level;
    const hero = this.hero;
    if (now > was && hero) this.float(hero.s.x, hero.s.y - hero.lift - 80, `Level ${now}: rest to spend it`, "#f4cf6b", 2600);
    this.emitSack();
  }

  /** A kind felled, counted in the bestiary: told on its first fall, and again on the one its numbers are learned on. */
  private learn(kind: string): void {
    const kills = stored<Record<string, number>>(BESTIARY, {});
    const n = (kills[kind] ?? 0) + 1;
    store(BESTIARY, { ...kills, [kind]: n });
    const was = bestiaryPage(kind, n - 1);
    const now = bestiaryPage(kind, n);
    const hero = this.hero;
    if (!now || !hero || (was && was.known === now.known)) return;
    this.float(hero.s.x, hero.s.y - hero.lift - 60, now.known ? `Bestiary: ${now.name} learned` : `Bestiary: ${now.name}`, "#e8d8a8", 2200);
  }

  /** A foe felled: counted against every unpaid notice for its kind in this area. */
  private tally(kind: string, contract?: string): void {
    const area = this.local?.area;
    const done = noticed();
    let changed = false;
    for (const n of NOTICES) {
      const was = done[n.id] ?? 0;
      if (n.area !== area || n.kind !== kind || was === "paid" || was >= n.count || (n.contract ? n.id !== contract : !!contract)) continue;
      done[n.id] = was + 1;
      changed = true;
    }
    if (changed) store(NOTICED, done);
  }

  private openMenu(f: Folk): void {
    const hero = this.hero!;
    hero.way = [];
    f.bubble?.destroy();
    f.bubble = null;
    f.s.setFlipX(hero.s.x < f.s.x);
    hero.s.setFlipX(f.s.x < hero.s.x);
    this.stood = hero.at;
    this.menu = { folk: f, pick: 0 };
    this.closeUp({ x: (hero.s.x + f.s.x) / 2, y: (hero.s.y + f.s.y) / 2 }, f);
    this.showMenu();
  }

  private closeMenu(part: boolean): void {
    const m = this.menu;
    if (!m) return;
    this.menu = null;
    this.showMenu();
    if (part) this.callOut(m.folk, m.folk.npc.part);
  }

  /** Q or Esc in a menu: out of the goods to the menu, or out of the menu. */
  private back(): void {
    // Over a talk's deeds, it leaves it undecided: nothing done, and the whole talk waits for the next time.
    if (this.choosing()) return void ((this.talk = null), this.say());
    if (this.board) return this.closeBoard();
    const m = this.menu;
    if (!m) return;
    if (!m.shopping && !m.selling) return this.closeMenu(true);
    this.menu = { folk: m.folk, pick: m.selling ? 2 : 1 };
    this.showMenu();
  }

  private movePick(d: number, across = false, repeat = false): void {
    if (this.choosing()) return void (!across && !repeat && !this.hooks.typing?.() && this.pickDeed(d));
    if (this.board) {
      this.board.pick = stepNotice(this.board.pick, NOTICES.length, across ? d : 0, across ? 0 : d);
      return this.showBoard();
    }
    const m = this.menu;
    if (!m) {
      // Several things in reach on the ground, after the Souls games: up and down pick the one E does.
      if (across || repeat || this.eCount < 2 || !this.playing || this.talk || this.reading) return;
      this.ePick = (this.ePick + d + this.eCount) % this.eCount;
      this.ePickAt = this.time.now;
      return play(CLICK);
    }
    const n = this.menuOptions(m.folk).length;
    m.pick = (m.pick + d + n) % n;
    this.showMenu();
  }

  /** E in a menu: talk (and back to the menu after), take along, or leave. */
  private choose(): void {
    const m = this.menu!;
    const last = m.pick === this.menuOptions(m.folk).length - 1;
    if (m.shopping) {
      if (!last) return this.buyHere(this.stock(m.folk)[m.pick]!);
      this.menu = { folk: m.folk, pick: 1 };
      return this.showMenu();
    }
    if (m.selling) {
      if (!last) return this.sellHere(this.wares(m.folk)[m.pick]!);
      this.menu = { folk: m.folk, pick: 2 };
      return this.showMenu();
    }
    if (m.pick === 0) {
      const f = m.folk;
      this.menu = null;
      this.showMenu();
      this.talkTo(f);
    } else if (last) this.closeMenu(true);
    else if (m.folk.npc.shop) {
      this.menu = { folk: m.folk, pick: 0, ...(this.menuOptions(m.folk)[m.pick]!.label === "Sell" ? { selling: true } : { shopping: true }) };
      this.showMenu();
    } else this.joinHere();
  }

  /** A word or a number over a body: up and gone. */
  private float(x: number, y: number, text: string, color: string, ms = 900): void {
    const n = this.add.text(x, y, text, { fontFamily: FONT, fontSize: "26px", fontStyle: "bold", color, stroke: "#1c2634", strokeThickness: 6 }).setOrigin(0.5).setDepth(DEPTH.fx + 1);
    this.tweens.add({ targets: n, y: y - 40, alpha: 0, duration: ms, ease: "Sine.easeOut", onComplete: () => n.destroy() });
  }

  /**
   * Keys in play: WASD or the arrows walk the hero freely, at its own speed, the way they point. Each axis is tried on
   * its own, so it slides along what blocks; a cliff is crossed only at a ramp, by the same step rule as any walk.
   */
  private steer(dt: number): boolean {
    const hero = this.hero!;
    if (!this.keys || hero.dead || this.menu || this.board) return false;
    const [dx, pushed] = this.keyDir();
    const dy = this.time.now - this.ePickAt < 220 ? 0 : pushed;
    if (!dx && !dy) return false;
    hero.way = [];
    this.slide(dx, dy, (hero.speed * CELL * dt) / 1000, true);
    this.play(hero.s, hero.move ?? hero.idle);
    return true;
  }

  /** The way the movement keys point, each axis -1, 0 or 1; none while the sack is open, where they walk its goods. */
  private keyDir(): [number, number] {
    const k = this.keys;
    if (!k || this.menu || this.board) return [0, 0];
    const across = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    // Over a talk's deeds, W/S pick one; A/D still walk, and walking off leaves the choice for another time.
    if (this.choosing()) return [across, 0];
    return [across, (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0)];
  }

  /** Moves the hero `px` the way (dx, dy) points, each axis on its own so it slides along what blocks. */
  private slide(dx: number, dy: number, px: number, face: boolean): void {
    const hero = this.hero!;
    const step = px / Math.hypot(dx, dy);
    const cellAt = (x: number, y: number): Cell => ({ col: Math.floor(x / CELL), row: Math.round(y / CELL - 0.75) });
    // Felt for a little ahead of the feet, so the hero stops short of a wall instead of half inside it.
    const ahead = 0.3 * CELL;
    const open = (x: number, y: number, mx = 0, my = 0): boolean => {
      const to = cellAt(x, y);
      const k = `${to.col},${to.row}`;
      return (to.col === hero.at.col && to.row === hero.at.row) || ((canStep(hero.at, to) || climbsStair(hero.at, to, mx, my)) && (this.boxed.has(k) ? !this.outside(to) && !this.sealed.has(k) && !this.locked.has(k) && !this.broken.has(k) : !this.shut(to)));
    };
    // A prop or a rock stops the feet at its art's base, not at its tile's edge; feet already in one can always step out.
    const hit = (b: Box, x: number, y: number): boolean => x + FEET.w > b.x0 && x - FEET.w < b.x1 && y + FEET.down > b.y0 && y - FEET.up < b.y1;
    let { x, y } = hero.s;
    // Everyone afoot stands as solid as a prop, but the hero's own band, who would hem them in, and a foe rolled through.
    const feet = (s: Phaser.GameObjects.Sprite): Box => ({ x0: s.x - 0.3 * CELL, x1: s.x + 0.3 * CELL, y0: s.y - 12, y1: s.y });
    const others = [...this.walkers, ...this.folk.map((f) => f.s), ...(this.time.now < this.roll.until ? [] : this.foes.filter((f) => !f.dead).map((f) => f.s))].filter((s) => s.active).map(feet);
    const clear = (nx: number, ny: number): boolean => ![...this.bases, ...others].some((b) => hit(b, nx, ny) && !hit(b, x, y));
    const canX = !!dx && open(x + Math.sign(dx) * ahead + dx * step, y) && clear(x + dx * step, y);
    const canY = !!dy && open(x, y + Math.sign(dy) * ahead + dy * step) && clear(x, y + dy * step);
    // A stair is taken along its slope, both axes at once: a push that snags on it is turned up or down the slope.
    const lean = (dx && !canX) || (dy && !canY) ? stairLean(hero.at, dx, dy) : null;
    if (lean) {
      const [vx, vy] = lean;
      const s = px / Math.SQRT2;
      const go = (nx: number, ny: number): boolean => open(nx, ny, vx, vy) && clear(nx, ny);
      if (go(x + vx * s, y + vy * s)) {
        x += vx * s;
        y += vy * s;
      } else {
        if (go(x + vx * s, y)) x += vx * s;
        if (go(x, y + vy * s)) y += vy * s;
      }
    } else {
      if (canX) x += dx * step;
      if (dy && open(x, y + Math.sign(dy) * ahead + dy * step) && clear(x, y + dy * step)) y += dy * step;
    }
    hero.s.setPosition(x, y).setDepth(standing(y));
    hero.at = cellAt(x, y);
    const fx = lean ? lean[0] : dx;
    if (face && Math.abs(fx) > 0.01) hero.s.setFlipX(fx < 0);
  }

  /** Space pressed: a roll the way the hero walks, or a backstep standing still, out of a swing's tail too. Pressed a
   *  little early it is kept, and `fight` asks again. */
  private dodge(time: number): void {
    const hero = this.hero!;
    if (!this.playing || hero.dead || this.gone || this.menu || this.board || this.talk || !canAct(this.stamina)) return void (this.rollAsked = -1e9);
    const tail = !!this.charge || this.inTail(time);
    if (time < this.roll.until || (time < hero.busy && !tail)) return;
    this.rollAsked = -1e9;
    this.unbrace();
    let [dx, dy] = this.keyDir();
    const next = hero.way[0];
    if (!dx && !dy && next) [dx, dy] = [next.x - hero.s.x, next.y - hero.s.y];
    const back = !dx && !dy;
    if (back) dx = hero.s.flipX ? 1 : -1;
    const len = Math.hypot(dx, dy);
    const { tiles } = back ? ROLL.back : ROLL;
    const ms = (back ? ROLL.back : ROLL).ms * (1 + this.gear.weight * WEIGHT.roll);
    const slipped = this.foes.find((f) => this.landing(f, time));
    this.stamina = spend(this.stamina, this.gear.roll);
    play(DASH, 0.5);
    this.spentAt = time;
    this.queued = false;
    this.roll = { until: time + ms, safe: time + Math.min(ms, ROLL.safe), dx: dx / len, dy: dy / len, speed: (tiles * CELL) / (ms / 1000), trail: 0, back, slipped: false };
    Object.assign(hero, { way: [], busy: time + ms + ROLL.recover });
    if (!back) hero.s.setFlipX(dx < 0);
    this.play(hero.s, hero.move ?? hero.idle);
    // Ghostly for just as long as nothing lands, so a roll through a foe reads as one.
    hero.s.setAlpha(0.55);
    this.time.delayedCall(this.roll.safe - time, () => hero.s.setAlpha(1));
    if (slipped) this.slip(time, slipped);
  }

  /** Whether a K swing's blow has landed or missed and only its follow-through holds the hero. */
  private inTail(time: number): boolean {
    return !this.swingHit && this.hero!.busy === this.tail.until && time >= this.tail.from;
  }

  /** Whether `f`'s blow is about to land where the hero stands. A missile, a charge or a wave reaches the hero later, so
   *  it is slipped in `hurt`, passing through the roll. */
  private landing(f: Foe, time: number): boolean {
    const w = f.windup;
    const hero = this.hero!;
    if (f.dead || !w || !slips((w.at - time) / 1000)) return false;
    if (!w.move) return w.mark === hero && !MISSILE[f.kind] && this.inReach(f, hero);
    const move = BOSS_KITS[f.kind]!.moves[w.move]!;
    return move.damage > 0 && !move.burn && move.shape !== "line" && move.shape !== "wave" && w.aim!.some((c) => c.col === hero.at.col && c.row === hero.at.row);
  }

  /** A blow slipped, once a roll: its stamina back, its recovery waived, and the next blow the heavier, back at `foe`. */
  private slip(time: number, foe: Foe): void {
    if (this.roll.slipped) return;
    this.roll.slipped = true;
    this.slipUntil = time + SLIP.open * 1000;
    this.slipped = foe;
    this.hero!.busy = Math.min(this.hero!.busy, this.roll.until);
    this.inspire(SPIRIT.slip, true);
    this.stamina = Math.min(this.gear.stamina, this.stamina + this.gear.roll);
    const { s, lift } = this.hero!;
    play(UNSHEATHE, 0.5);
    this.echo(s, 0xffe080, 0.8);
    this.float(s.x, s.y - lift - 40, "Evaded", "#ffe080");
  }

  private echo(s = this.hero!.s, tint = 0xdfe8ff, alpha = 0.45): void {
    const g = this.add.image(s.x, s.y, s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setAngle(s.angle).setScale(s.scaleX, s.scaleY).setDepth(s.depth - 1).setTintFill(tint).setAlpha(alpha);
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }

  /** The fight, once a frame: the hero walks or strikes, each monster near enough strikes, chases or goes home. */
  private fight(time: number, dt: number): void {
    if (this.crossingFog) return;
    const hero = this.hero!;
    if (time - this.rollAsked < ROLL.buffer) this.dodge(time);
    if (this.charge) this.hold(time);
    if (this.mercyUntil) {
      const left = hero.dead ? 0 : (this.mercyUntil - time) / (HERO.mercy * 1000);
      // Struck, the hero burns red and cools as the mercy runs out, after the white flash; a skill's own mercy shows nothing.
      if (left <= 0) (this.mercyUntil = 0), hero.s.getData("held") || untint(hero.s);
      else if (time >= this.armoured && left < 0.87 && !hero.s.getData("held")) {
        const { r, g, b } = Phaser.Display.Color.IntegerToRGB((hero.s.getData("tint") as number | undefined) ?? 0xffffff);
        hero.s.setTint(Phaser.Display.Color.GetColor(r + (255 - r) * left, g + (90 - g) * left, b + (90 - b) * left));
      }
    }
    const rolling = time < this.roll.until;
    // A roll's recovery holds back the next act, not the feet.
    const afoot = time >= hero.busy || hero.busy === this.roll.until + ROLL.recover;
    if (!hero.dead) hero.s.setAngle(0);
    this.sprinting = false;
    this.guarding = !rolling && !hero.dead && !this.gone && this.playing && !this.mending && this.shieldUp && time >= this.guardBroken && time >= this.armoured;
    if (rolling) {
      hero.s.setAngle(this.roll.dx * 14);
      this.slide(this.roll.dx, this.roll.dy, (this.roll.speed * dt) / 1000, !this.roll.back);
      if (time - this.roll.trail > 45) {
        this.roll.trail = time;
        this.echo();
      }
    } else if (this.guarding) {
      // Behind the shield it stands its ground, once any swing is through, the shield kept to the nearest monster.
      hero.way = [];
      if (this.queued === "strong" && time < Math.max(this.counterUntil, this.openUntil)) this.heavy(time);
      else if (this.queued !== "bash") this.queued = false;
      else if (time >= hero.busy && time >= hero.next) this.attack(time);
      if (time >= hero.busy) {
        const foe = this.foes.filter((f) => !f.dead && tileDistance(f.at, hero.at) <= 3).sort((a, b) => tileDistance(a.at, hero.at) - tileDistance(b.at, hero.at))[0];
        if (foe && Math.abs(foe.s.x - hero.s.x) > 4) hero.s.setFlipX(foe.s.x < hero.s.x);
        this.play(hero.s, HERO_ART.guard.key);
      }
    } else if (!hero.dead && !this.gone) {
      // Space still held past the roll, while moving: a sprint, for as long as the stamina lasts.
      const [kx, ky] = this.keyDir();
      const sprinting = this.sprinting = this.spaceDown && !!(kx || ky || hero.way.length > 0) && canAct(this.stamina) && afoot;
      const web = this.embers.find((e) => e.snare && e.at.col === hero.at.col && e.at.row === hero.at.row);
      hero.speed = HERO.speed * (sprinting ? HERO.sprint : 1) * (web?.snare ?? 1);
      if (sprinting) {
        this.stamina = spend(this.stamina, (STAMINA.sprint * dt) / 1000);
        this.spentAt = time;
      }
      // A press made during a swing is kept, and swings the moment the hero is ready.
      if (this.queued === "strong") this.heavy(time);
      else if (this.queued && this.queued in SPECIALS) this.cast(this.queued as Special, time);
      else if (this.queued && (time >= hero.busy || this.inTail(time)) && time >= hero.next) {
        const strong = this.queued === "swingStrong";
        this.attack(time);
        if (strong) this.queued = "strong";
      }
      const [x0, y0] = [hero.s.x, hero.s.y];
      const steering = afoot && this.steer(dt);
      if (steering) {
        // Walked by the keys this frame.
      } else if (time < hero.busy) {
        // Mid-swing: it holds still, but for a running slash.
        if (time < this.lunge.until) {
          const { on, until } = this.lunge;
          // Back at a foe slipped: kept on it as it moves, there as the blow lands.
          if (on) {
            const [dx, dy] = [on.s.x - hero.s.x, on.s.y - hero.s.y];
            Object.assign(this.lunge, { dx, dy, speed: (Math.max(0, Math.hypot(dx, dy) - 0.9 * CELL) * 1000) / Math.max(dt, until - time) });
          }
          if (this.lunge.speed) this.slide(this.lunge.dx, this.lunge.dy, (this.lunge.speed * dt) / 1000, false);
          if (this.lunge.speed && time - this.roll.trail > 45) (this.roll.trail = time), this.echo();
        }
      } else this.advance(hero, dt);
      this.stepped += Math.hypot(hero.s.x - x0, hero.s.y - y0);
      if (this.stepped >= 1.1 * CELL) (this.stepped = 0, play(STEP, 0.6));
    }
    this.stamina = recover(this.stamina, dt / 1000, (time - this.spentAt) / 1000, this.guarding, this.gear.stamina, this.gear.weight);
    // Nothing to strike in the practice's hub, so spirit comes back by itself there.
    if (this.hooks.trial === "hub") this.spirit = Math.min(SPIRIT.max, this.spirit + (SPIRIT.max * dt) / 2500);
    this.lead(time, dt);
    this.burn(time);
    this.drain(time, dt);
    this.astir(time);
    if (this.aloft && !hero.dead && tileDistance(hero.at, this.aloft) <= 2) this.drop();
    this.foes.forEach((f, i) => {
      if (f.dead) return;
      if (f.windup && time >= f.windup.at) this.land(f, time);
      if (f.feeding) {
        if (time >= f.feeding.until) f.feeding = undefined;
        else this.feed(f, f.feeding.rate * (dt / 1000), time);
      }
      if (f.asleep) return;
      // A boss not yet met waits for its scene: no wind-up drawn before the camera has shown it.
      if (f.kind !== "troll" && !this.met.has(f.kind) && this.isBoss(f)) return;
      const kit = BOSS_KITS[f.kind];
      if (kit?.rage && !f.turned && !f.windup && time >= (f.open ?? 0) && this.isBoss(f) && this.raging(f)) return this.turn(f, time);
      if (this.arenaOf(f.kind) && this.isBoss(f) && time >= (f.turning ?? 0)) this.shift(f);
      if (f.hits && time >= (f.easeAt ?? 0)) (f.hits--, (f.easeAt = time + poiseBack(f.hp / f.max) * 1000));
      if (time < f.busy) return;
      if (kit?.final && !f.final && f.hp <= f.max * kit.final.at && this.isBoss(f)) {
        f.final = true;
        return this.turn(f, time);
      }
      if (kit && this.reckon(f, time)) return;
      if (f.repositioning && f.way.length) {
        this.advance(f, dt);
        return;
      }
      // Far from the hero and at home, a monster rests.
      if (tileDistance(f.at, hero.at) > 14 && f.at.col === f.home.col && f.at.row === f.home.row && f.way.length === 0) return;
      // Its mark: the captain or a companion it can see, a Lancer first.
      const marks: Body[] = [...(hero.dead || this.gone ? [] : [hero]), ...this.band.filter((c) => !c.dead)];
      const m = foeTarget(f.at, f.stats.aggro, marks.map((b) => ({ at: b.at, draws: (b as Companion).kind === "lancer" })));
      const mark = marks[m] ?? hero;
      const intent = foeIntent(f.at, f.home, m >= 0 ? mark.at : null, f.stats);
      // A foe that notices nothing (a grave totem) only stands.
      if (f.stats.aggro === 0) return;
      if (kit && m >= 0 && intent !== "return" && time >= f.next) {
        const distance = tileDistance(f.at, mark.at);
        const behind = !this.facing(f, mark);
        const flurry = this.isBoss(f) ? flurryFor(kit, distance, kit.rage ? !!f.turned : f.hp <= f.max * FLURRY.at, f.recent ?? [], !!f.answering) : undefined;
        f.answering = false;
        if (flurry) return this.bossWindUp(f, mark, flurry, time);
        if (!behind && !f.repositioning && f.last && f.last !== "cleave" && !f.feeding) {
          const options = stepsFrom(f.at).filter(c => !this.shut(c) && tileDistance(c, mark.at) > 0 &&
            !this.foes.some(o => !o.dead && tileDistance(c, o.at) === 0));
          const step = bossStep(f.kind, f.at, mark.at, options, !!f.turned);
          if (step) {
            f.repositioning = true;
            this.walk(f, [step]);
            return;
          }
        }
        const sees = {
          hp: f.hp / f.max,
          behind,
          recent: f.recent ?? [],
          food: f.food ?? 3,
          burning: this.embers.some(e => e.from === f && !e.snare && e.until > time),
          snared: this.embers.some((e) => e.snare && e.at.col === mark.at.col && e.at.row === mark.at.row),
          adds: this.foes.filter((o) => o.raisedBy === f && !o.dead).length,
          fallen: kit.wards ? this.foes.filter((o) => o.kind === kit.wards && o.dead).length : 0,
        };
        let move = kit.pick(distance, f.last ?? null, this.raging(f), sees);
        const raise = move && kit.moves[move]!.summon;
        if (raise && sees.adds >= raise.cap) move = Object.keys(kit.moves).find((k) => !kit.moves[k]!.summon && k !== f.last && !Object.values(kit.moves).some((m) => m.then === k)) ?? null;
        if (move) return this.bossWindUp(f, mark, move, time);
      }
      if (f.raisedBy?.windup?.move && (f.kind === "gargoyle" || f.kind === "boarChief")) {
        this.play(f.s, f.idle);
        return;
      }
      const missile = MISSILE[f.kind];
      const sighted = missile ? clearShot(f.at, mark.at, this.blocks) : Math.hypot(mark.s.x - f.s.x, mark.s.y - f.s.y) < 1.5 * CELL;
      // Blades take turns at a mark: the first two beside it (in the order they stand on the map) fight, the rest wait.
      const melee = !missile && !f.stats.flies;
      const engaged = melee ? this.foes.filter((o, j) => j < i && !o.dead && !MISSILE[o.kind] && !o.stats.flies && tileDistance(o.at, mark.at) <= 1).length : 0;
      const turn = !melee || mayEngage(engaged);
      if (intent === "attack" && sighted && turn) {
        f.way = [];
        if (Math.abs(mark.s.x - f.s.x) > 4) f.s.setFlipX(mark.s.x < f.s.x);
        if (time >= f.next) this.windUp(f, mark, time, f.second && !SECOND[f.kind]!.lunge ? SECOND[f.kind] : undefined);
        else this.play(f.s, f.idle);
        return;
      }
      const spring = f.second ? SECOND[f.kind]?.lunge : undefined;
      if (spring && intent === "chase" && turn && time >= f.next && tileDistance(f.at, mark.at) <= spring && this.footing(f, mark)) {
        f.way = [];
        if (Math.abs(mark.s.x - f.s.x) > 4) f.s.setFlipX(mark.s.x < f.s.x);
        return this.windUp(f, mark, time, SECOND[f.kind]);
      }
      if (f.stats.flies) {
        // On the wing it goes straight over anything: at its mark, or home.
        if (intent !== "idle" && time - f.planned > 300) {
          f.planned = time;
          const to = intent === "return" ? f.home : mark.at;
          f.way = [{ x: (to.col + 0.5) * CELL, y: (to.row + 0.75) * CELL }];
        }
      } else if (intent === "attack" && turn && !missile && f.way.length === 0) {
        // Beside the hero by tile but stopped short of its tile's middle, mid-stride: it steps in rather than stand out of reach.
        f.way = [{ x: (f.at.col + 0.5) * CELL, y: (f.at.row + 0.75) * CELL }];
      } else if (intent !== "idle" && time - f.planned > 400) {
        f.planned = time;
        const taken = (c: Cell) => this.shut(c) || this.foes.some((o) => o !== f && !o.dead && o.at.col === c.col && o.at.row === c.row);
        // A thrower comes round for a clear line; a fighter comes beside.
        const goal =
          intent === "return"
            ? (c: Cell) => c.col === f.home.col && c.row === f.home.row
            : missile
              ? (c: Cell) => tileDistance(c, mark.at) <= (f.stats.range ?? 1) && clearShot(c, mark.at, this.blocks)
              : turn
                ? (c: Cell) => tileDistance(c, mark.at) <= 1
                : (c: Cell) => tileDistance(c, mark.at) === 2;
        const way = findRoute(f.at, goal, taken);
        if (way) this.walk(f, way);
      }
      this.advance(f, dt);
    });
  }

  /** A monster draws back: its attack at the sheet's own pace, started late enough that its strike frame has played
   *  out as the wind-up ends and the blow lands, so the swing is seen before it hurts. A sheet too long for its
   *  wind-up plays faster to fit. A parry's window closes as the blow lands, a glint opening it. */
  private windUp(f: Foe, mark: Body, time: number, second?: SecondBlow): void {
    const ms = (second?.windup ?? f.stats.windup) * 1000;
    const windup: NonNullable<Foe["windup"]> = (f.windup = { at: time + ms, mark, parry: 0, ms, second });
    // A spring not yet used is kept till its mark stands off.
    f.second = second ? false : f.second || (!!this.local && secondNext(f.kind, savedCell(this.local, f.home).area));
    if (second?.breaks) this.glint(f, ms * 0.7, 0xff2a1a, 3);
    if (second?.lunge) this.time.delayedCall(ms - SPRING, () => !f.dead && f.windup === windup && this.spring(f, mark));
    f.next = time + f.stats.every * 1000;
    f.busy = time + ms;
    const key = `${f.attack}_once`;
    if (!f.attack || !this.anims.exists(key)) return;
    const strike = BEAST[f.kind]?.strike;
    const sheet = this.anims.get(key);
    const contact = strike === undefined ? 0 : (strike + 1) * sheet.msPerFrame;
    const frameRate = contact > ms ? (sheet.frameRate * contact) / ms : sheet.frameRate;
    const lead = Math.max(0, ms - contact);
    windup.parry = strike === undefined || MISSILE[f.kind] ? 0 : Math.min(ms - lead, (f.stats.parry ?? PARRY.window) * 1000);
    if (windup.parry > 0) this.time.delayedCall(ms - windup.parry, () => !f.dead && f.windup === windup && this.glint(f, windup.parry!));
    const swing = (): void => {
      f.s.play({ key, frameRate });
      f.s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => !f.dead && this.play(f.s, f.idle));
    };
    if (!lead) return swing();
    this.play(f.s, f.idle);
    this.time.delayedCall(lead, () => !f.dead && f.windup === windup && swing());
  }

  /** The free cell beside `mark` that `f` can spring to in a straight line, if there is one. */
  private footing(f: Foe, mark: Body): Cell | undefined {
    if (!clearLine(f.at, mark.at)) return undefined;
    const free = (c: Cell): boolean => isWalkable(c.col, c.row) && !this.shut(c) && !this.foes.some((o) => o !== f && !o.dead && tileDistance(o.at, c) === 0);
    const to = bossAim({ shape: "line", windup: 0, damage: 0, tiles: tileDistance(f.at, mark.at) - 1 }, f.at, mark.at, free).at(-1);
    return to && tileDistance(to, mark.at) === 1 ? to : undefined;
  }

  /** `f` springs beside where its mark stands now: a step aside after that, and its blow falls short. */
  private spring(f: Foe, mark: Body): void {
    const to = this.footing(f, mark);
    if (!to || tileDistance(f.at, mark.at) > SECOND[f.kind]!.lunge!) return;
    this.echo(f.s, 0xc8b898, 0.5);
    this.dust(f.at, 6, 1);
    f.at = to;
    this.tweens.add({ targets: f.s, x: (to.col + 0.5) * CELL, y: (to.row + 0.75) * CELL, duration: SPRING * 0.8, ease: "Quad.easeIn", onUpdate: () => f.s.setDepth(standing(f.s.y)) });
  }

  /** The wind-up's end: a missile flies, or a blade lands if the mark is still in reach; a roll or a step away is a miss. */
  private land(f: Foe, time: number): void {
    const windup = f.windup!;
    const { mark, move, aim, dazed, body, second } = windup;
    f.windup = null;
    if (move) {
      const attack = BOSS_KITS[f.kind]!.moves[move]!;
      if (attack.damage && !attack.burn) release(this, attack, f.at, aim!, attack.colour ?? TURN[f.kind]?.colour ?? 0xc8b898, windup.facing!);
      this.bossLands(f, move, aim!, !!dazed, !!body, time);
      return this.string(f, move, aim!, mark, !!dazed);
    }
    f.busy = time + PACE.recover * 1000;
    if (mark.dead) return;
    const missile = MISSILE[f.kind];
    const blow = Math.round(f.stats.attack * (second?.blow ?? 1));
    if (missile) {
      this.loose(f, mark, blow, missile);
      if (!second?.again) return;
      const busy = (f.busy = time + (second.again + PACE.recover) * 1000);
      // A blow that staggers it in between has moved `busy`, and it throws no more.
      this.time.delayedCall(second.again * 1000, () => {
        if (f.dead || f.busy !== busy || mark.dead || this.gone || !clearShot(f.at, mark.at, this.blocks)) return;
        if (Math.abs(mark.s.x - f.s.x) > 4) f.s.setFlipX(mark.s.x < f.s.x);
        f.s.play(`${f.attack}_once`);
        f.s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => !f.dead && this.play(f.s, f.idle));
        this.loose(f, mark, blow, missile);
      });
      return;
    }
    if (!this.inReach(f, mark)) return;
    if (this.caught(f, windup)) return this.parried(f, time);
    this.hurt(f, mark, blow, false, false, 1, second?.breaks);
  }

  /** Whether `f`, beside its mark, can land a blade on it. */
  private inReach(f: Foe, mark: Body): boolean {
    return tileDistance(f.at, mark.at) <= 1 && Math.hypot(mark.s.x - f.s.x, mark.s.y - f.s.y) < 1.6 * CELL;
  }

  /** Whether the captain's parry caught `f`'s blow: pressed within its window before the strike frame, facing it, in reach. */
  private caught(f: Foe, w: NonNullable<Foe["windup"]>): boolean {
    const mark = w.mark;
    if (!w.parry || mark !== this.hero) return false;
    return parries((w.at - this.parryAt) / 1000, w.parry / 1000) && this.facing(mark, f) && this.inReach(f, mark);
  }

  /** O pressed: the shield thrown into a blow, then held as the guard. A catch is `parried`; a miss is only a guard.
   *  A plain blade is caught, and a boss's blow from the front; no missile. Pressed again too soon, as in Sekiro, it
   *  opens no window, so mashing O only guards. */
  private parry(time: number): void {
    const hero = this.hero!;
    const art = HERO_ART.parry;
    const mashed = time - this.pressAt < PARRY.mash * 1000;
    this.pressAt = time;
    if (mashed || !this.playing || hero.dead || this.gone || this.menu || this.board || this.talk || time < this.roll.until || time < hero.busy) return;
    this.parryAt = time;
    this.queued = false;
    hero.way = [];
    hero.busy = time + PARRY.window * 1000;
    const foe = this.foes.filter((f) => !f.dead && tileDistance(f.at, hero.at) <= 2).sort((a, b) => tileDistance(a.at, hero.at) - tileDistance(b.at, hero.at))[0];
    if (foe && Math.abs(foe.s.x - hero.s.x) > 4) hero.s.setFlipX(foe.s.x < hero.s.x);
    hero.s.play(`${art.key}_once`);
    hero.s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => !hero.dead && this.play(hero.s, hero.idle));
    play(GUARD, 0.6);
  }

  /** A glint off a monster's blade as the parry's window opens, a boss's `BLOW.tell` ahead, after Sekiro's: press O now. */
  private glint(f: Foe, ms: number, colour = 0xfff0b0, size = 1): void {
    const x = f.s.x + (f.s.flipX ? -1 : 1) * 0.3 * CELL;
    const big = this.isBoss(f) ? 4 : size;
    const star = this.add.star(x, f.s.y - f.lift * 0.6, 4, 4, 18, colour).setDepth(DEPTH.fx).setScale(0.4 * big);
    this.tweens.add({ targets: star, scale: 1.3 * big, angle: 45, alpha: 0, duration: ms, ease: size > 1 ? "Quad.easeIn" : "Quad.easeOut", onComplete: () => star.destroy() });
    play(CLICK, 0.35);
  }

  /** A blow caught on the shield: sparks, its striker knocked off its swing and open to a riposte, the captain free at
   *  once. A shield boss reels outright; other bosses count the parry toward their stagger. */
  private parried(f: Foe, time: number, running = false): void {
    const hero = this.hero!;
    const kit = BOSS_KITS[f.kind];
    if (this.isBoss(f)) {
      if (kit?.stagger) {
        const breaksGuard = kit.shield && !(kit.rage?.bare && f.turned);
        this.reel(f, kit.stagger, time, breaksGuard ? kit.stagger : PARRY.stagger);
      }
    } else {
      Object.assign(f, { windup: null, way: [], riposte: time + PARRY.open * 1000 });
      f.busy = Math.max(f.busy, f.riposte!);
      this.play(f.s, f.idle);
    }
    hero.busy = Math.min(hero.busy, time + 120);
    this.inspire(SPIRIT.parry, true);
    play(CLASH, 0.9);
    this.active.shake(120, 0.006);
    hero.s.setTintFill(0xfff0b0);
    f.s.setTintFill(0xffffff);
    this.time.delayedCall(90, () => (untint(hero.s), untint(f.s)));
    const away = f.s.x < hero.s.x ? -1 : 1;
    // A charge is mid-run: its own way carries it on.
    if (!running) this.tweens.add({ targets: f.s, x: f.s.x + away * 0.3 * CELL, duration: 110, yoyo: true, ease: "Quad.easeOut" });
    this.hitStop([hero, f], 110);
    this.sparks(hero.s.x + away * 0.45 * CELL, hero.s.y - hero.lift * 0.45, away, 12, 0xffe080);
    this.float(f.s.x, f.s.y - f.lift - 40, "Parried", "#ffe080");
  }

  /** A burst of `n` sparks off a meeting of blade and body, thrown toward `away`. */
  private sparks(x: number, y: number, away: number, n: number, colour: number): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const p = this.add.circle(x, y, i % 3 ? 3 : 5, i % 2 ? colour : 0xfdfaf0).setDepth(DEPTH.fx);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * 46 + away * 20, y: y + Math.sin(a) * 34, alpha: 0, duration: 320, ease: "Quad.easeOut", onComplete: () => p.destroy() });
    }
  }

  /** A sprite stopped for good: stopped while held by `hitStop`, the resume after would play its old swing over the next pose. */
  private still(s: Phaser.GameObjects.Sprite): void {
    s.anims.resume();
    s.anims.stop();
  }

  /** Hitstop: both bodies' frames held `ms` as a blow lands, so it reads as weight, not a pass through air. */
  private hitStop(bodies: Body[], ms: number): void {
    for (const b of bodies) b.s.anims.pause();
    this.time.delayedCall(ms, () => bodies.forEach((b) => !b.dead && b.s.anims.resume()));
  }

  /** A boss past its rage line turns. Its words go up and it stands spent a moment, breathing hard, then flares in its
   *  colour: the camera closes on it, rings go out, the room shakes, and it opens its second phase. It takes no harm
   *  from the first breath to the last ring. */
  private turn(f: Foe, time: number): void {
    const kit = BOSS_KITS[f.kind]!;
    const fx = f.final ? { colour: 0xf4ca80, herald: "" } : TURN[f.kind] ?? { colour: 0xffffff, herald: "" };
    const opener = f.final ? kit.final?.opener : kit.rage?.opener;
    const [rest, flare] = [1600, 1600];
    Object.assign(f, { turned: true, turning: Infinity, busy: Infinity, way: [], feeding: undefined });
    this.play(f.s, f.idle);
    if (fx.herald) this.herald(fx.herald);
    // Spent: slowed, bowed, its colour smouldering up off it.
    const [sx, sy] = [f.s.scaleX, f.s.scaleY];
    f.s.anims.timeScale = 0.4;
    this.tweens.add({ targets: f.s, scaleY: sy * 0.94, duration: 400, yoyo: true, repeat: Math.floor(rest / 800) - 1, ease: "Sine.easeInOut" });
    const smoulder = this.time.addEvent({
      delay: 120,
      repeat: Math.floor(rest / 120) - 1,
      callback: () => {
        if (f.dead) return;
        const p = this.add.circle(f.s.x + Phaser.Math.Between(-40, 40), f.s.y - Phaser.Math.Between(0, f.lift), 3, fx.colour).setDepth(DEPTH.fx).setAlpha(0.8);
        this.tweens.add({ targets: p, y: p.y - 60, alpha: 0, duration: 900, ease: "Sine.easeOut", onComplete: () => p.destroy() });
      },
    });
    this.time.delayedCall(rest, () => {
      smoulder.remove();
      if (f.dead) return;
      // The arena answers: the ground round it lifts in its colour, dust rolling off where it stands.
      for (let i = 0; i < 40; i++) {
        const c = { col: f.at.col + Phaser.Math.Between(-8, 8), row: f.at.row + Phaser.Math.Between(-6, 6) };
        if (isWalkable(c.col, c.row) && !this.shut(c)) this.time.delayedCall(Phaser.Math.Between(0, 900), () => this.mote(c, fx.colour, 2 * CELL));
      }
      this.dust(f.at, 12, 4);
      f.s.anims.timeScale = 1;
      f.s.setScale(sx, sy);
      const cam = this.active;
      const zoom = cam.zoom;
      const [r, g, b] = [(fx.colour >> 16) & 255, (fx.colour >> 8) & 255, fx.colour & 255];
      if (!this.free) cam.zoomTo(zoom * 1.18, 350, "Sine.easeOut", true);
      cam.flash(300, r, g, b);
      f.s.setTintFill(fx.colour);
      this.tweens.add({ targets: f.s, scaleX: sx * 1.12, scaleY: sy * 1.12, duration: 220, yoyo: true, repeat: 2, onComplete: () => !f.dead && (f.s.setScale(sx, sy), untint(f.s)) });
      const [x, y] = [f.s.x, f.s.y];
      for (const delay of [0, 450, 900]) {
        this.time.delayedCall(delay, () => {
          const wave = this.add.ellipse(x, y, 2 * CELL, CELL).setStrokeStyle(8, fx.colour, 0.9).setDepth(DEPTH.fx);
          this.tweens.add({ targets: wave, scale: 9, alpha: 0, duration: 900, ease: "Quad.easeOut", onComplete: () => wave.destroy() });
          cam.shake(260, 0.01);
        });
      }
      // Sparks of its colour drawn in to it, as if the room gives it what it has left.
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const p = this.add.circle(x + Math.cos(a) * 6 * CELL, y + Math.sin(a) * 3.5 * CELL, 5, fx.colour).setDepth(DEPTH.fx).setAlpha(0);
        this.tweens.add({ targets: p, x, y: y - f.lift * 0.5, alpha: { from: 0.9, to: 0.2 }, duration: 900, delay: i * 25, ease: "Quad.easeIn", onComplete: () => p.destroy() });
      }
      this.time.delayedCall(flare - 500, () => {
        if (f.dead) return;
        if (!this.free) cam.zoomTo(zoom, 500, "Sine.easeInOut", true);
        cam.flash(180, r, g, b);
        this.quake(f.at);
        const look = kit.rage?.look && this.look({ kind: kit.rage.look, col: 0, row: 0 });
        if (look) {
          // Drawn as it is now: the boar with its rider gone.
          Object.assign(f, { idle: look.idle.key, move: look.move?.key, attack: undefined });
          f.s.setOrigin(0.5, look.anchor).setScale(look.scale * 2).setData("tint", 0x8a7a70).setTint(0x8a7a70);
          this.play(f.s, f.idle);
        }
      });
      this.time.delayedCall(flare, () => {
        const hero = this.hero;
        // Held until here, not by the clock: dropped frames run these timers late, and the opener would cut a blow short.
        f.busy = f.turning = this.time.now;
        if (f.dead || !hero || hero.dead || !opener) return;
        this.bossWindUp(f, hero, opener, this.time.now);
      });
    });
  }

  /** A boss met for the first time, after the Souls games: the bars come in and the camera leaves the captain for it,
   *  the room dark round it while it makes its own entrance. Then its cry, with its name under it, and the fight opens.
   *  A sleeping one is only looked on. Nothing strikes or is hurt meanwhile. `pan` is the ms the camera takes to it. */
  private meet(f: Foe, pan = 1100): void {
    this.met.add(f.kind);
    if (!this.staged) remember(MET, this.met);
    const hero = this.hero!;
    const show = f.asleep ? undefined : ENTRANCE[f.kind];
    const [enter, hold, back] = [show?.ms ?? 0, 2300, 1000];
    const end = this.time.now + pan + enter + hold + back;
    this.cinema = true;
    this.gone = true;
    this.shieldUp = false;
    hero.way = [];
    this.play(hero.s, hero.idle);
    for (const o of this.foes) Object.assign(o, { windup: null, way: [], busy: Math.max(o.busy, end) });
    f.turning = Math.max(f.turning ?? 0, end);
    this.hooks.onCinema?.(true);
    const cam = this.active;
    const zoom = cam.zoom;
    cam.stopFollow();
    cam.pan(f.s.x, f.s.y - f.lift * 0.4, pan, "Sine.easeInOut", true);
    cam.zoomTo(zoom * 1.3, pan + enter, "Sine.easeInOut", true);
    const colour = TURN[f.kind]?.colour ?? 0xc8b898;
    const dark = this.add.rectangle(f.s.x, f.s.y, 80 * CELL, 80 * CELL, 0x05070c).setAlpha(0).setDepth(DEPTH.fx - 2);
    this.tweens.add({ targets: dark, alpha: 0.6, duration: pan });
    f.s.setDepth(DEPTH.fx - 1);
    if (f.s.x !== hero.s.x) f.s.setFlipX(hero.s.x < f.s.x);
    if (show?.how) this.entrance(f, show.how, pan, enter);
    this.time.delayedCall(pan + enter, () => {
      if (f.dead || f.asleep) return;
      const name = this.local?.bosses.find((b) => tileDistance(b, f.home) <= 2)?.name;
      this.hooks.onCinema?.(true, name);
      this.bossTune ??= loop(BOSS_MUSIC, 0.8, 1200);
      if (show) play(...show.cry);
      if (f.attack && this.anims.exists(`${f.attack}_once`)) {
        f.s.play(`${f.attack}_once`);
        f.s.anims.timeScale = 0.7;
        f.s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          f.s.anims.timeScale = 1;
          if (!f.dead) this.play(f.s, f.idle);
        });
      }
      cam.shake(600, 0.008);
      cam.zoomTo(zoom * 1.45, 220, "Back.easeOut", true);
      if (show) this.burst(f, show.burst, colour);
      this.tweens.add({ targets: dark, alpha: 0.25, duration: 120 });
      // Its colour rising off it through the hold.
      this.time.addEvent({ delay: 90, repeat: Math.floor(hold / 90) - 1, callback: () => !f.dead && this.spark(f, colour) });
    });
    this.time.delayedCall(pan + enter + hold, () => {
      this.hooks.onCinema?.(false);
      cam.pan(hero.s.x, hero.s.y, back, "Sine.easeInOut", true);
      cam.zoomTo(zoom, back, "Sine.easeInOut", true);
      this.tweens.add({ targets: dark, alpha: 0, duration: back, onComplete: () => dark.destroy() });
    });
    this.time.delayedCall(pan + enter + hold + back, () => {
      this.cinema = false;
      if (!f.dead) f.s.setDepth(standing(f.s.y));
      if (!this.hero || this.free) return;
      cam.startFollow(this.hero.s, true, 0.15, 0.15);
      this.gone = false;
    });
  }

  /** A fleck of a colour going up off a boss. */
  private spark(f: Foe, colour: number): void {
    const p = this.add.circle(f.s.x + Phaser.Math.Between(-50, 50), f.s.y - Phaser.Math.Between(0, f.lift), Phaser.Math.Between(2, 4), colour).setDepth(DEPTH.fx).setAlpha(0.8);
    this.tweens.add({ targets: p, y: p.y - Phaser.Math.Between(50, 100), alpha: 0, duration: 1100, ease: "Sine.easeOut", onComplete: () => p.destroy() });
  }

  /** What a boss's cry throws out, on the ground behind it or up into the air. */
  private burst(f: Body, how: Burst, colour: number): void {
    const { x, y } = f.s;
    // At a boss's entrance it lies over the dark; else on the ground, under everyone's feet.
    const ground = this.cinema ? DEPTH.fx - 1.5 : DEPTH.unit - 1;
    const glow = this.add.image(x, y, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(colour).setScale(2.4, 1.1).setAlpha(0.6).setDepth(ground);
    this.tweens.add({ targets: glow, alpha: 0, duration: 1400, ease: "Sine.easeIn", onComplete: () => glow.destroy() });
    const between = Phaser.Math.FloatBetween;
    /** Drawn as it grows from 0 to 1, then left to fade. */
    const drawn = (grow: number, fade: number, draw: (g: Phaser.GameObjects.Graphics, t: number) => void): Phaser.GameObjects.Graphics => {
      const g = this.add.graphics().setDepth(ground);
      this.tweens.addCounter({ from: 0, to: 1, duration: grow, ease: "Quad.easeOut", onUpdate: (tw) => draw(g.clear(), tw.getValue() ?? 0) });
      this.tweens.add({ targets: g, alpha: 0, delay: grow + 400, duration: fade, onComplete: () => g.destroy() });
      return g;
    };
    if (how === "cracks") {
      shatter(this, x, y, colour, ground);
    } else if (how === "web") {
      // Flung out over the floor, strand by strand.
      const spokes = Array.from({ length: 13 }, (_, i) => ({ a: ((i + between(-0.25, 0.25)) / 13) * Math.PI * 2, far: between(4, 6.5) * CELL }));
      const at = ({ a, far }: { a: number; far: number }, k: number) => ({ x: x + Math.cos(a) * far * k, y: y + Math.sin(a) * far * k * 0.55 });
      drawn(520, 1300, (g, t) => {
        g.lineStyle(3, colour, 0.85);
        for (const s of spokes) g.lineBetween(x, y, at(s, t).x, at(s, t).y);
        g.lineStyle(2, colour, 0.6);
        for (const k of [0.22, 0.42, 0.62, 0.82].filter((k) => k <= t))
          spokes.forEach((s, i) => {
            const [from, to] = [at(s, k), at(spokes[(i + 1) % spokes.length]!, k)];
            // Each strand sags in toward the middle.
            const mid = { x: x + ((from.x + to.x) / 2 - x) * 0.88, y: y + ((from.y + to.y) / 2 - y) * 0.88 };
            g.lineBetween(from.x, from.y, mid.x, mid.y).lineBetween(mid.x, mid.y, to.x, to.y);
          });
      });
    } else if (how === "rays") {
      const beams = Array.from({ length: 16 }, (_, i) => ({ a: (i / 16) * Math.PI * 2, far: (i % 2 ? 3.4 : 6) * CELL, wide: i % 2 ? 0.05 : 0.09 }));
      const g = drawn(450, 1300, (g, t) => {
        // Each widest halfway and drawn to a point.
        g.fillStyle(colour, 0.26);
        for (const { a, far, wide } of beams) {
          const at = (b: number, d: number) => new Phaser.Math.Vector2(Math.cos(b) * d * t, Math.sin(b) * d * t);
          g.fillPoints([at(a, 0), at(a - wide, far * 0.5), at(a, far), at(a + wide, far * 0.5)], true);
        }
      });
      g.setPosition(x, y - f.lift * 0.5).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: g, angle: 14, duration: 2150 });
    } else if (how === "leaves") {
      for (let i = 0; i < 34; i++) {
        const leaf = this.add.ellipse(x, y - f.lift * 0.6, between(14, 22), between(5, 8), [0x6fae45, 0xa9d15a, 0x3f7d47][i % 3]!).setAngle(between(0, 360)).setDepth(DEPTH.fx);
        const up = between(0.5, 3) * CELL;
        const ms = between(1100, 2000);
        this.tweens.add({ targets: leaf, x: x + between(-6, 6) * CELL, angle: leaf.angle + between(-540, 540), duration: ms, ease: "Quad.easeOut" });
        this.tweens.chain({
          targets: leaf,
          tweens: [
            { y: leaf.y - up, duration: ms * 0.35, ease: "Quad.easeOut" },
            { y: y + between(-1, 1.5) * CELL, duration: ms * 0.65, ease: "Sine.easeIn" },
            { alpha: 0, duration: 300 },
          ],
          onComplete: () => leaf.destroy(),
        });
      }
    } else if (how === "gust") {
      // Out to either side of it, low along the ground.
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1;
        const [sx, sy] = [x + side * between(0.5, 1.4) * CELL, y + between(-1.1, 0.7) * CELL];
        const o = i % 3 === 0 ? this.add.sprite(sx, sy, "fogPuff", 0).setScale(0.7).setTint(0xb8ab94) : this.add.rectangle(sx, sy, between(40, 110), between(2, 5), 0xe8dcc0);
        o.setAlpha(0.8).setDepth(ground);
        this.tweens.add({ targets: o, x: sx + side * between(3, 7) * CELL, scaleX: 1.5, alpha: 0, delay: between(0, 260), duration: between(500, 950), ease: "Quad.easeOut", onComplete: () => o.destroy() });
      }
    } else {
      // The dead going up out of the floor round it, each with its tail.
      for (let i = 0; i < 16; i++) {
        const [sx, sy, sway, tall] = [x + between(-5, 5) * CELL, y + between(-1.6, 1.4) * CELL, between(0, 6), between(2.5, 4.5) * CELL];
        const g = this.add.graphics().setDepth(sy < y ? ground : DEPTH.fx);
        this.tweens.addCounter({
          from: 0,
          to: 1,
          delay: between(0, 700),
          duration: between(1000, 1500),
          ease: "Sine.easeOut",
          onUpdate: (tw) => {
            const t = tw.getValue() ?? 0;
            g.clear();
            for (let k = 0; k < 9; k++) {
              const u = Math.max(0, t - k * 0.028);
              g.fillStyle(k ? colour : 0xe8fff0, (1 - t) * (1 - k / 10)).fillCircle(sx + Math.sin(u * 7 + sway) * 16, sy - u * tall, 8 - k * 0.8);
            }
          },
          onComplete: () => g.destroy(),
        });
      }
    }
  }

  /** A boss's own way into its opening scene, `ms` long and `delay` from now, once the camera is on its ground. */
  private entrance(f: Foe, how: Entrance, delay: number, ms: number): void {
    const s = f.s;
    const { x, y } = s;
    const colour = TURN[f.kind]!.colour;
    const every = (gap: number, go: (i: number) => void): void => {
      for (let i = 0; i * gap < ms; i++) this.time.delayedCall(delay + i * gap, () => !f.dead && go(i));
    };
    /** Runs `at` from 0 to 1 over the entrance. */
    const over = (ease: string, at: (t: number) => void, done?: () => void): void => {
      this.tweens.addCounter({ from: 0, to: 1, delay, duration: ms, ease, onUpdate: (tw) => at(tw.getValue() ?? 0), onComplete: () => (at(1), done?.()) });
    };
    /** A shape in the dark, its own colours coming up. */
    const kindle = (): void => {
      const own = Phaser.Display.Color.IntegerToColor((s.getData("tint") as number | undefined) ?? 0xffffff);
      const coal = Phaser.Display.Color.IntegerToColor(0x181416);
      s.setTint(coal.color);
      over("Quad.easeIn", (t) => {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(coal, own, 100, t * 100);
        s.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
      }, () => untint(s));
    };
    if (how === "rise") {
      // Up out of its grave: drawn only as far down as the ground it is coming through.
      const { width, height } = s.frame;
      const feet = height * s.originY + 12;
      s.setAlpha(0);
      over("Sine.easeInOut", (t) => {
        const under = feet * (1 - t);
        s.setAlpha(1).setY(y + under * s.scaleY).setCrop(0, 0, width, feet - under);
      }, () => s.setCrop());
      every(260, (i) => {
        if (i % 2 === 0) play(BONES, 0.5, 0.7);
        this.dust(f.at, 7, 1.6);
        this.active.shake(200, 0.003);
        for (let k = 0; k < 4; k++) this.mote({ col: f.at.col + Phaser.Math.Between(-2, 2), row: f.at.row + Phaser.Math.Between(-1, 1) }, colour, 2 * CELL, DEPTH.fx);
      });
    } else if (how === "descend") {
      const top = y - 11 * CELL;
      const thread = this.add.graphics().setDepth(DEPTH.fx - 2);
      s.setAlpha(1).setY(top);
      s.anims.timeScale = 0.6;
      over("Sine.easeInOut", (t) => {
        // It checks itself on the way down, as a spider does.
        s.setY(top + (y - top) * (t + Math.sin(t * Math.PI * 4) * 0.03));
        thread.clear().lineStyle(3, 0xe8e2d4, 0.8).lineBetween(x, top - 6 * CELL, x, s.y - f.lift * 0.6);
      }, () => {
        s.anims.timeScale = 1;
        this.tweens.add({ targets: thread, alpha: 0, duration: 500, onComplete: () => thread.destroy() });
      });
    } else if (how === "charge") {
      // In at a run from the far side, and a skid.
      const side = this.hero!.s.x < x ? 1 : -1;
      s.setAlpha(0).setFlipX(side > 0);
      if (f.move) this.play(s, f.move);
      over("Quad.easeOut", (t) => s.setX(x + side * 9 * CELL * (1 - t)).setAlpha(Math.min(1, t * 5)), () => {
        this.play(s, f.idle);
        this.dust(f.at, 12, 2);
      });
      every(140, () => {
        play(TROLL_STEP, 0.5, 1.3);
        this.dust({ col: Math.floor(s.x / CELL), row: f.at.row }, 5, 1);
      });
    } else if (how === "kindle") {
      kindle();
      play(CRACKLE, 0.6);
      every(40, () => this.mote({ col: f.at.col + Phaser.Math.Between(-3, 3), row: f.at.row + Phaser.Math.Between(-1, 1) }, colour, 3 * CELL, DEPTH.fx));
    } else if (how === "drink") {
      // The warmth of the hall goes in to the crown.
      kindle();
      every(35, () => {
        const a = Math.random() * Math.PI * 2;
        const p = this.add.circle(x + Math.cos(a) * 6 * CELL, y + Math.sin(a) * 3.5 * CELL, Phaser.Math.Between(3, 5), 0xf4ca80).setAlpha(0).setDepth(DEPTH.fx);
        this.tweens.add({ targets: p, x, y: y - f.lift, alpha: 0.9, duration: 800, ease: "Quad.easeIn", onComplete: () => p.destroy() });
      });
    } else if (how === "shine") {
      kindle();
      const shaft = this.add.graphics().setDepth(DEPTH.fx - 2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      for (const [w, a] of [[2.6, 0.16], [1.8, 0.2], [1, 0.24]] as const)
        shaft.fillStyle(colour, a).fillPoints([new Phaser.Math.Vector2(x - w * 0.4 * CELL, y - 12 * CELL), new Phaser.Math.Vector2(x + w * 0.4 * CELL, y - 12 * CELL), new Phaser.Math.Vector2(x + w * CELL, y), new Phaser.Math.Vector2(x - w * CELL, y)], true).fillEllipse(x, y, 2 * w * CELL, w * CELL * 0.8);
      this.tweens.add({ targets: shaft, alpha: 1, delay, duration: ms * 0.6, ease: "Sine.easeOut" });
      this.tweens.add({ targets: shaft, alpha: 0, delay: delay + ms + 1200, duration: 900, onComplete: () => shaft.destroy() });
    } else {
      // Three stamps, each heavier, the ground jumping under them.
      const [sx, sy] = [s.scaleX, s.scaleY];
      const beat = ms / 3;
      every(beat, (i) => {
        this.tweens.chain({
          targets: s,
          tweens: [
            { y: y - (14 + i * 12), scaleY: sy * 1.06, duration: beat * 0.45, ease: "Quad.easeOut" },
            { y, scaleY: sy * 0.86, scaleX: sx * 1.08, duration: beat * 0.2, ease: "Quad.easeIn" },
            { scaleX: sx, scaleY: sy, duration: beat * 0.25 },
          ],
        });
        this.time.delayedCall(beat * 0.65, () => {
          play(TROLL_SLAM, 0.4 + i * 0.2, 0.9);
          this.active.shake(180, 0.004 + i * 0.003);
          this.dust(f.at, 8 + i * 3, 1.5 + i);
        });
      });
    }
  }

  /** A boss's end, slow: it stops where it stands, its colour drains to grey, it sinks, and it goes up in ash of its
   *  own colour until nothing is left. */
  private perish(f: Foe): void {
    const ms = 3200;
    const colour = TURN[f.kind]?.colour ?? 0xc8b898;
    f.s.anims.timeScale = 0.25;
    this.time.delayedCall(600, () => f.s.anims.stop());
    this.active.shake(500, 0.006);
    const grey = { t: 0 };
    const from = Phaser.Display.Color.IntegerToColor((f.s.getData("tint") as number | undefined) ?? 0xffffff);
    const to = Phaser.Display.Color.IntegerToColor(0x5a5a5e);
    this.tweens.add({
      targets: grey,
      t: 100,
      duration: ms * 0.6,
      onUpdate: () => {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(from, to, 100, grey.t);
        f.s.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
      },
    });
    this.tweens.add({ targets: f.s, y: f.s.y + 12, alpha: 0, duration: ms, delay: ms * 0.3, ease: "Sine.easeIn", onComplete: () => f.s.destroy() });
    const ash = this.time.addEvent({
      delay: 70,
      repeat: Math.floor(ms / 70) - 1,
      callback: () => {
        if (!f.s.active) return ash.remove();
        const p = this.add.circle(f.s.x + Phaser.Math.Between(-50, 50), f.s.y - Phaser.Math.Between(0, f.lift), Phaser.Math.Between(2, 4), Math.random() < 0.5 ? colour : 0x8a8a8e).setDepth(DEPTH.fx).setAlpha(0.9);
        this.tweens.add({ targets: p, x: p.x + Phaser.Math.Between(-20, 20), y: p.y - Phaser.Math.Between(60, 120), alpha: 0, duration: 1400, ease: "Sine.easeOut", onComplete: () => p.destroy() });
      },
    });
  }

  /** Struck awake: it starts up with a shake of the ground and its name across the screen. */
  private wake(f: Foe): void {
    f.asleep?.remove();
    f.asleep = undefined;
    f.s.anims.timeScale = 1;
    f.next = 0;
    f.busy = this.time.now + 700;
    this.active.shake(400, 0.014);
    this.quake(f.at);
    const name = this.local?.bosses.find((b) => tileDistance(b, f.home) <= 2)?.name;
    if (name) this.herald(`${name} Wakes`);
  }

  /** Struck, it runs from whoever struck it and is gone, leaving nothing. */
  private flee(f: Foe, from: Body): void {
    Object.assign(f, { dead: true, windup: null, way: [] });
    f.bar.clear();
    if (this.lastHit === f) this.lastHit = null;
    this.tweens.killTweensOf(f.s);
    this.float(f.s.x, f.s.y - f.lift - 40, "Fled", "#fdfaf0");
    const away = Math.sign(f.s.x - from.s.x) || 1;
    f.s.setFlipX(away < 0);
    if (f.move) this.play(f.s, f.move);
    this.tweens.add({ targets: f.s, x: f.s.x + away * 10 * CELL, alpha: 0, duration: 1400, onComplete: () => f.s.destroy() });
  }

  /** Eating: health back, a green mark rising off it now and then. */
  private feed(f: Foe, hp: number, time: number): void {
    f.hp = Math.min(f.max, f.hp + hp);
    if (time - ((f.s.getData("fed") as number | undefined) ?? 0) < 500) return;
    f.s.setData("fed", time);
    this.float(f.s.x + Phaser.Math.Between(-30, 30), f.s.y - f.lift - 40, "+", "#8cd080", 700);
  }

  /** A crown that drinks warmth: a hero inside its ring loses stamina and gets none back there, wisps of it drawn off. */
  private drain(time: number, dt: number): void {
    const f = this.foes.find((o) => !o.dead && BOSS_KITS[o.kind]?.drains && this.isBoss(o));
    if (!f) return void this.aura?.setVisible(false);
    const d = BOSS_KITS[f.kind]!.drains!;
    const radius = f.final ? d.radius : f.turned ? (d.raging ?? d.radius) : d.radius;
    if (f.final && time < (f.open ?? 0)) return void this.aura?.setVisible(false);
    if (!this.aura?.active) this.aura = this.add.ellipse(0, 0, 1, 1).setDepth(DEPTH.unit - 1);
    const pulse = 0.35 + 0.15 * Math.sin(time / 250);
    this.aura
      .setVisible(true)
      .setPosition(f.s.x, f.s.y)
      .setSize((2 * radius + 1) * CELL, (2 * radius + 1) * CELL * 0.55)
      .setStrokeStyle(4, 0x9c9fa8, pulse)
      .setFillStyle(0x9c9fa8, pulse * 0.25);
    this.aura.setDisplayOrigin(this.aura.width / 2, this.aura.height / 2);
    const hero = this.hero!;
    if (hero.dead || this.gone || tileDistance(hero.at, f.at) > radius) return;
    this.stamina = spend(this.stamina, (d.rate * dt) / 1000);
    this.spentAt = time;
    if (time < this.wisped) return;
    this.wisped = time + 180;
    const w = this.add.circle(hero.s.x + Phaser.Math.Between(-12, 12), hero.s.y - 30, 4, 0xe8a060).setDepth(DEPTH.fx);
    this.tweens.add({ targets: w, x: f.s.x, y: f.s.y - f.lift * 0.6, alpha: { from: 0.9, to: 0.3 }, duration: 500, ease: "Quad.easeIn", onComplete: () => w.destroy() });
  }

  /** One of the king's raised dead goes to a broken ward and stands it up again; if they are all cut down, nothing. */
  private rouse(f: Foe, kind: string, at: Cell | undefined): void {
    const dead = this.foes.find((o) => o.raisedBy === f && !o.dead);
    const old = at && this.foes.find((o) => o.kind === kind && o.dead && o.home.col === at.col && o.home.row === at.row);
    if (!dead || !old || !at || this.foes.some(o => o !== old && o.kind === kind && o.dead)) return;
    const [tx, ty] = [(at.col + 0.5) * CELL, (at.row + 0.5) * CELL];
    const g = this.add.graphics().setDepth(DEPTH.fx).lineStyle(5, 0x8cf0b4, 0.9).lineBetween(dead.s.x, dead.s.y - 30, tx, ty);
    this.tweens.add({ targets: g, alpha: 0, duration: 700, onComplete: () => g.destroy() });
    Object.assign(dead, { dead: true, windup: null, way: [] });
    dead.bar.clear();
    this.tweens.add({ targets: dead.s, alpha: 0, scale: 0.2, x: tx, y: ty, duration: 500, onComplete: () => dead.s.destroy() });
    // The old ward's place is taken by the new: the one left broken counts no more.
    this.time.delayedCall(0, () => this.foes.splice(this.foes.indexOf(old), 1));
    this.addFoe({ kind, col: at.col, row: at.row });
    const ward = this.foes.at(-1)!;
    const y = ward.s.y;
    ward.s.setAlpha(0).setY(y + 30);
    this.tweens.add({ targets: ward.s, alpha: 1, y, duration: 700, ease: "Back.easeOut" });
    this.blast(at, 0x8cf0b4);
    this.active.shake(200, 0.008);
    this.float(tx, ty - 80, "Warded", "#8cf0b4");
  }

  /** The Belfry's bell, struck: its toll dazes all the stone in the loft, the roof shaken; it rings again after a while. */
  private toll(time: number): void {
    const bell = this.local?.arenas?.find((a) => a.bell)?.bell;
    if (!bell || tileDistance(this.hero!.at, bell) > 3 || time < this.tolled) return;
    this.tolled = time + 12000;
    play(CLASH, 1);
    const [x, y] = [(bell.col + 0.5) * CELL, (bell.row + 0.5) * CELL];
    for (const delay of [0, 300, 600]) {
      this.time.delayedCall(delay, () => {
        const wave = this.add.ellipse(x, y, 2 * CELL, CELL).setStrokeStyle(6, 0xd8b060, 0.9).setDepth(DEPTH.fx);
        this.tweens.add({ targets: wave, scale: 12, alpha: 0, duration: 1100, ease: "Quad.easeOut", onComplete: () => wave.destroy() });
      });
    }
    this.active.shake(600, 0.012);
    this.quake(bell);
    for (const f of this.foes) {
      if (f.dead || !STONE.has(f.kind)) continue;
      f.windup = null;
      f.busy = f.open = time + 3000;
      this.play(f.s, f.idle);
      this.float(f.s.x, f.s.y - f.lift - 40, "Dazed", "#fdfaf0");
    }
  }

  /** Struck its `hits`th time since it last reeled: its blow undone, it reels open, and the count starts over. */
  private reel(f: Foe, hits: number, now: number, weight: number): void {
    // Already down: nothing struck now goes toward the next, or a string holds it there for good.
    if (now < (f.reeling ?? 0)) return;
    f.hits = (f.hits ?? 0) + weight;
    f.easeAt = now + POISE.rest * 1000;
    if (f.hits < hits) return;
    f.hits = 0;
    Object.assign(f, { windup: null, way: [], reeling: now + REEL, riposte: now + REEL });
    f.busy = f.open = Math.max(f.busy, now + REEL);
    this.play(f.s, f.idle);
    this.active.shake(220, 0.008);
    this.dust(f.at, 8, 2);
    this.float(f.s.x, f.s.y - f.lift - 40, "Staggered", "#fdfaf0");
  }

  /** A blow taken by a boss on its feet: enough of them running and it stops standing there. Reeling, dazed or on the run, it
   *  answers nothing: those openings were earned. */
  private press(f: Foe, now: number): void {
    if (now < Math.max(f.reeling ?? 0, f.held ?? 0)) return void (f.pressed = 0);
    f.pressed = now - (f.pressedAt ?? 0) < FLURRY.lull * 1000 ? (f.pressed ?? 0) + 1 : 1;
    f.pressedAt = now;
    // Already drawing back: it lets that go first.
    if (f.pressed < FLURRY.pressed || f.windup) return;
    f.pressed = 0;
    f.answering = true;
    f.busy = f.open = f.next = Math.min(f.busy, now + FLURRY.wait * 1000);
    this.echo(f.s, TURN[f.kind]?.colour ?? 0xff9a4c, 0.9);
    this.dust(f.at, 8, 1.4);
  }

  /** A boss's reckoning, if one is due and it can reach the captain: the fight stands still, the boss is on them, and only a
   *  row of keys turns its blows. Whether it has begun. */
  private reckon(f: Foe, time: number): boolean {
    const hero = this.hero!;
    const kit = BOSS_KITS[f.kind]!;
    const r = RECKONINGS[f.kind];
    const met = f.reckoned ?? 0;
    if (!r || !this.playing || hero.dead || this.gone || this.menu || this.board || this.talk || (time < hero.busy && !this.inTail(time)) || time < (f.reckonAt ?? 0) || time < (f.reeling ?? 0)) return false;
    if (!this.isBoss(f) || (kit.rage && !f.turned) || !reckoningDue(f.hp / f.max, kit.rage?.at ?? 0.5, met)) return false;
    // Warded, the blow that answers it would be wasted.
    if (kit.wards && this.foes.some((o) => o.kind === kit.wards && !o.dead)) return false;
    const far = tileDistance(f.at, hero.at);
    const free = (c: Cell): boolean => isWalkable(c.col, c.row) && !this.shut(c);
    // Level with the captain if it can be, on its own side first, so neither hides the other.
    const level = [f.at.col < hero.at.col ? -1 : 1, f.at.col < hero.at.col ? 1 : -1].map((d) => ({ col: hero.at.col + d, row: hero.at.row })).find((c) => free(c) && clearLine(hero.at, c));
    const to = far > 1 && !clearShot(f.at, hero.at, (c) => !free(c)) ? undefined : level ?? (far > 1 ? bossAim({ shape: "line", windup: 0, damage: 0, tiles: far - 1 }, f.at, hero.at, free).at(-1) : f.at);
    if (!to || tileDistance(to, hero.at) > 1) return false;

    f.reckoned = met + 1;
    const row = reckoningRow(r.keys[Math.min(met, 1)]!);
    const ms = (RECKONING.lead + row.length * RECKONING.key) * 1000;
    const colour = TURN[f.kind]?.colour ?? 0xff9a4c;
    const way = to.col < hero.at.col || (to.col === hero.at.col && f.s.x < hero.s.x) ? -1 : 1;
    const cam = this.active;
    const zoom = this.playZoom();
    const strike = BEAST[f.kind]?.strike ?? 0;
    const attack = f.attack && this.textures.exists(f.attack) ? f.attack : null;
    const draw = (frame: number): void => void (attack && (f.s.anims.stop(), f.s.setTexture(attack, frame)));
    let [done, slips, open] = [0, 0, false];

    this.skills++;
    this.queued = false;
    this.cinema = this.gone = this.crossingFog = true;
    Object.assign(hero, { way: [], busy: Infinity });
    for (const o of this.foes) Object.assign(o, { windup: null, way: [] });
    this.hooks.onCinema?.(true);
    hero.s.setFlipX(way < 0).setAlpha(1).setAngle(0);
    this.play(hero.s, HERO_ART.guard.key);
    const dark = this.add.rectangle(hero.s.x, hero.s.y, 80 * CELL, 80 * CELL, 0x05070c).setAlpha(0).setDepth(DEPTH.fx - 2);
    this.tweens.add({ targets: dark, alpha: 0.66, duration: 300 });
    hero.s.setDepth(DEPTH.fx);
    f.s.setDepth(DEPTH.fx - 1).setFlipX(way > 0);
    const [cry, volume, pitch] = ENTRANCE[f.kind]?.cry ?? [TROLL_ROAR, 0.9, 1];
    play(cry, volume, pitch);
    cam.stopFollow();
    cam.pan((hero.s.x + (to.col + 0.5) * CELL) / 2, hero.s.y - hero.lift * 0.2, 450, "Sine.easeInOut", true);
    cam.zoomTo(zoom * 1.35, 600, "Sine.easeInOut", true);
    f.s.setTintFill(colour);
    this.time.delayedCall(160, () => untint(f.s));

    // The page's keys and the scene's own are held off till it is over; a key let go still counts as let go.
    const press = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      const key = e.key.toUpperCase();
      if (!open || e.repeat || !/^[A-Z]$/.test(key)) return;
      const next = reckoningStep(row, done, key);
      if (next > done) beat(next);
      else (slips++, play(ERROR, 0.7), cam.shake(90, 0.004));
      done = next;
      if (done < row.length) return void this.hooks.onReckoning?.({ name: r.name, row, done, slips, ms });
      end(true);
    };
    const off = (): void => {
      window.removeEventListener("keydown", press, true);
      this.hooks.onReckoning?.(null);
    };
    window.addEventListener("keydown", press, true);
    this.events.once("shutdown", off);

    // A key right: the boss's blow, and the shield there to meet it.
    const beat = (n: number): void => {
      draw(strike);
      this.time.delayedCall(110, () => open && draw(Math.max(0, strike - 1)));
      hero.s.play({ key: `${HERO_ART.parry.key}_once`, frameRate: 24 });
      play(CLASH, 0.8, 0.9 + n * 0.05);
      const [x, y] = [hero.s.x + way * 0.45 * CELL, hero.s.y - hero.lift * 0.5];
      this.sparks(x, y, -way, 10, 0xffe080);
      slash(this, x, y, (n % 2 ? -1 : 1) * (0.4 + (n % 3) * 0.25), 110, colour);
      cam.shake(80, 0.006);
    };

    this.time.delayedCall(320, () => {
      f.at = to;
      this.tweens.add({ targets: f.s, x: (to.col + 0.5) * CELL, y: (to.row + 0.75) * CELL, duration: 260, ease: "Quad.easeIn", onComplete: () => {
        this.dust(f.at, 10, 2);
        cam.shake(160, 0.008);
      } });
      this.echo(f.s, colour, 0.5);
      draw(Math.max(0, strike - 1));
    });
    this.time.delayedCall(700, () => {
      open = true;
      this.hooks.onReckoning?.({ name: r.name, row, done, slips, ms });
    });
    const late = this.time.delayedCall(700 + ms, () => end(false));

    const end = (won: boolean): void => {
      open = false;
      late.remove();
      this.events.off("shutdown", off);
      off();
      // A last beat held, then the blow that ends it.
      if (won) this.still(hero.s), hero.s.setTexture(HERO_ART.attack.key, 1);
      this.time.delayedCall(won ? 260 : 60, () => {
        const now = this.time.now;
        this.cinema = this.gone = this.crossingFog = false;
        this.hooks.onCinema?.(false);
        this.tweens.add({ targets: dark, alpha: 0, duration: 160, onComplete: () => dark.destroy() });
        f.s.setDepth(standing(f.s.y));
        hero.s.setDepth(Math.max(standing(hero.s.y), standing(f.s.y) + 1));
        cam.zoomTo(zoom, 700, "Sine.easeInOut", true);
        if (!this.free) cam.startFollow(hero.s, true, 0.15, 0.15);
        for (const o of this.foes) o.busy = Math.max(o.busy, now + 600);
        f.reckonAt = now + RECKONING.rest * 1000;
        hero.busy = hero.next = now + (won ? 350 : 700);
        this.time.delayedCall(won ? 350 : 700, () => !hero.dead && !this.gone && !hero.s.anims.isPlaying && this.play(hero.s, hero.idle));
        if (won) {
          hero.s.setTexture(HERO_ART.attack.key, 2);
          play(SWING[2]!, 0.9);
          cam.flash(130, 255, 225, 170);
          slash(this, f.s.x, f.s.y - f.lift * 0.5, way * -0.6, 230, EMBER);
          this.shock(f.s.x, f.s.y);
          this.fireRing(1.5, 12);
          // Reeling first, so a stone hide gives; its opening kept for the blow after this one.
          this.reel(f, 0, now, 1);
          f.riposte = 0;
          this.lastHit = f;
          this.hurt(hero, f, Math.round(this.gear.attack * RECKONING.blow), false, true, 0);
          if (!f.dead) f.riposte = f.reeling;
          return;
        }
        this.bossSwing(f);
        play(TROLL_SLAM, 1);
        this.burst(hero, ENTRANCE[f.kind]?.burst ?? "cracks", colour);
        this.shock(hero.s.x, hero.s.y);
        cam.shake(420, 0.018);
        this.still(hero.s);
        this.play(hero.s, hero.idle);
        this.hurt(f, hero, Math.round(hero.max * RECKONING.hurt), true);
      });
    };
    return true;
  }

  /** A shockwave rolls out from where the boss stood a ring a second `speed` times: only its front hurts, once each. */
  private wave(f: Foe, move: BossMove, aim: Cell[]): void {
    const from = { ...f.at };
    const radius = move.radius ?? 5;
    const step = 1000 / (move.speed ?? 6);
    const colour = move.colour ?? 0xffffff;
    this.active.shake(200, 0.006);
    const hit = new Set<Body>();
    for (let k = 1; k <= radius; k++)
      this.time.delayedCall(step * k, () => {
        if (f.dead) return;
        // The front is drawn on the cells it hurts, as it hurts them.
        const ring = aim.filter((c) => tileDistance(c, from) === k);
        const g = this.add.graphics().setDepth(DEPTH.unit - 1);
        for (const c of ring) g.fillStyle(colour, 0.7).fillRect(c.col * CELL + 2, c.row * CELL + 2, CELL - 4, CELL - 4);
        this.tweens.add({ targets: g, alpha: 0, duration: 2 * step, onComplete: () => g.destroy() });
        const on = new Set(ring.map((c) => `${c.col},${c.row}`));
        for (const b of [this.hero!, ...this.band]) if (!b.dead && !hit.has(b) && on.has(`${b.at.col},${b.at.row}`)) (hit.add(b), this.hurt(f, b, move.damage));
      });
  }

  /** Whether a boss is down past its kit's rage line, and winds up the quicker for it. */
  private raging(f: Foe): boolean {
    const rage = BOSS_KITS[f.kind]?.rage;
    return !!rage && (!!f.turned || f.hp <= f.max * rage.at);
  }

  private towerVolley(f: Foe, target: Cell, ms: number): void {
    const windup = f.windup;
    const tx = (target.col + 0.5) * CELL, ty = (target.row + 0.5) * CELL;
    const { idle, work } = this.look(TOWER_BOW);
    for (const bow of this.towerBows) {
      bow.setFlipX(tx < bow.x).play({ key: `${work!.key}_loop`, repeat: 0, frameRate: 8000 / ms }).chain(`${idle.key}_loop`);
    }
    // Only the marked cells deal damage, once per volley, even where all four arrows meet.
    this.time.delayedCall(ms / 2, () => {
      if (f.dead || f.windup !== windup) return;
      for (const bow of this.towerBows) {
        const x = bow.x + (bow.flipX ? -36 : 36), y = bow.y - 46;
        const arrow = this.add.image(x, y, MISSILE.archer!.key).setDepth(DEPTH.fx)
          .setRotation(Math.atan2(ty - y, tx - x)).setScale(1.5);
        this.tweens.add({ targets: arrow, x: tx, y: ty, duration: ms / 2, onComplete: () => arrow.destroy() });
      }
    });
  }

  /** A boss draws back for one of its moves. A blow of its body is told by its swing and a flash, and follows its mark; the
   *  rest by the cells it will fall on, glowing on the ground until it lands. */
  private bossWindUp(f: Foe, mark: Body, name: string, time: number, chained = false): void {
    const kit = BOSS_KITS[f.kind]!;
    const move = kit.moves[name]!;
    const ms = bossWindupMs(move.windup, this.raging(f) ? kit.rage!.haste : 1, chained);
    const fallen = move.revive && this.foes.find((o) => o.kind === move.revive && o.dead);
    // A slam called down from afar is out of its body's reach: the ground tells it.
    const body = bodily(move) && !(move.shape === "mark" && tileDistance(f.at, mark.at) > (move.leap ? BLOW.leap : BLOW.step));
    const open = (c: Cell): boolean => isWalkable(c.col, c.row) && !this.shut(c);
    const take = (radius = move.radius) => {
      const aim = move.erupts
        ? this.embers.filter(e => e.from === f && !e.snare && e.until > time).map(e => e.at)
        : fallen ? [fallen.home] : bossAim({ ...move, radius }, f.at, mark.at, open);
      // A charge that stops short of its full run has hit a wall.
      const reach = Math.min(move.tiles ?? 0, tileDistance(f.at, mark.at) + (move.past ?? Infinity));
      const dazed = !!move.stun && bossAim({ ...move, width: 1 }, f.at, mark.at, open).length < reach;
      if (Math.abs(mark.s.x - f.s.x) > 4) f.s.setFlipX(mark.s.x < f.s.x);
      return { aim, dazed, facing: Math.atan2(mark.at.row - f.at.row, mark.at.col - f.at.col) };
    };
    const windup = { at: time + ms, mark, move: name, body, ...take() };
    const { aim } = windup;
    f.recent = [name, ...(f.recent ?? [])].slice(0, 5);
    // Paced by each move's recover alone: `every` left it idle but armoured, the more so once raging.
    Object.assign(f, { last: name, repositioning: false, way: [], windup, next: time + ms, busy: time + ms });
    if (f.kind === "sunSentinel" && (name === "volley" || name === "crossfire")) this.towerVolley(f, mark.at, ms);
    if (body) {
      const lock = move.leap ? BLOW.air : BLOW.lock;
      this.time.delayedCall(Math.max(0, ms - lock * 1000), () => {
        if (f.dead || f.windup !== windup) return;
        // Stepped back from: it steps in after its mark, a tile inside its reach, so a walk does not carry the mark clear.
        const far = tileDistance(f.at, mark.at);
        const near = Math.min(far - 1, far - (move.radius ?? 1) + (move.shape === "mark" ? 0 : 1));
        const to = move.shape !== "line" && near > 0 ? bossAim({ ...move, shape: "line", width: 1, tiles: Math.min(near, move.leap ? BLOW.leap : BLOW.step) }, f.at, mark.at, open).at(-1) : undefined;
        if (move.leap) this.vault(lock * 1000, 130 / f.s.scaleY, f.s), this.dust(f.at, 8, 1.4);
        if (to) {
          this.echo(f.s, TURN[f.kind]?.colour ?? 0xc8b898, 0.5);
          f.at = to;
          this.tweens.add({ targets: f.s, x: (to.col + 0.5) * CELL, y: (to.row + 0.75) * CELL, duration: lock * 900, ease: "Quad.easeIn", onUpdate: () => f.s.setDepth(standing(f.s.y)) });
        }
        Object.assign(windup, take(move.shape === "line" ? move.radius : Math.max(move.radius ?? 1, move.shape === "mark" ? 1 : 2)));
      });
      if (mark === this.hero) this.time.delayedCall(Math.max(0, ms - BLOW.tell * 1000), () => {
        if (f.windup !== windup) return;
        // A charge lands when it gets here.
        const run = move.shape === "line" ? Math.max(0, tileDistance(f.at, mark.at) - 0.3) / (move.speed ?? 12) : 0;
        this.time.delayedCall(run * 1000, () => !f.dead && this.time.now >= (f.reeling ?? 0) && this.glint(f, BLOW.tell * 1000));
      });
    }
    const tell = f.kind === "troll" && TROLL_TELL[name];
    if (tell) play(tell, 0.8);
    // Its attack's frames up to the hit, `bossSwing` taking over from there as the blow lands; after its wind-up sheet, if
    // it has one and the time, which a charge holds till it runs.
    const swing = `${f.attack}_once`;
    const strike = BEAST[f.kind]?.strike ?? 0;
    const draw = (over: number): void => void (!f.dead && f.windup === windup && strike > 0 && f.s.play({ key: swing, frameRate: (strike * 1000) / over }));
    const lead = move.shape === "line" ? ms : ms - strike * 100;
    if (lead > 0 && this.anims.exists(`beast_${f.kind}_windup_once`)) {
      f.s.play(`beast_${f.kind}_windup_once`);
      if (lead < ms) this.time.delayedCall(lead, () => draw(ms - lead));
    } else if (f.attack && this.anims.exists(swing)) draw(ms);
    if (body) return;
    const colour = move.summon ? 0x9a6ae0 : move.snare ? 0xf0ece0 : move.erupts || move.burn ? 0xff9a3a : move.colour ?? 0xe03a2a;
    const g = this.add.graphics().setDepth(DEPTH.unit - 1);
    // A wave is told by where it starts; its front is drawn as it rolls.
    for (const c of move.shape === "wave" ? aim.filter((c) => tileDistance(c, f.at) === 1) : aim) g.fillStyle(colour, 0.45).fillRect(c.col * CELL + 2, c.row * CELL + 2, CELL - 4, CELL - 4);
    this.tweens.add({ targets: g, alpha: { from: 0.4, to: 1 }, duration: ms, onComplete: () => g.destroy() });
  }

  /** A boss's swing from the frame that hits, on into its recovery. */
  private bossSwing(f: Foe): void {
    const key = `${f.attack}_once`;
    if (!f.attack || !this.anims.exists(key)) return this.play(f.s, f.idle);
    const rest = (): void => void (!f.dead && !f.windup && this.play(f.s, f.idle));
    f.s.play({ key, startFrame: BEAST[f.kind]?.strike ?? 0 }).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      const out = `beast_${f.kind}_recovery_once`;
      if (f.dead || f.windup || !this.anims.exists(out)) return rest();
      f.s.play(out).once(Phaser.Animations.Events.ANIMATION_COMPLETE, rest);
    });
  }

  /** A boss's move lands on its cells: a blow, a charge carrying it down its line, ground left burning, or the dead raised. */
  private bossLands(f: Foe, name: string, aim: Cell[], dazed: boolean, body: boolean, time: number): void {
    const kit = BOSS_KITS[f.kind]!;
    const move = kit.moves[name]!;
    f.busy = time + (move.recover ?? kit.recover) * 1000;
    f.open = kit.dazedOnly ? 0 : f.busy;
    f.held = 0;
    if (move.shape !== "line" || !aim.length) this.bossSwing(f);
    // The Shell charges drawn into its shell; the rest at a run.
    else if (f.kind !== "shellBelow") this.play(f.s, f.move ?? f.idle);
    if (move.summon) {
      const alive = this.foes.filter(o => o.raisedBy === f && !o.dead).length;
      for (const at of aim.slice(0, Math.max(0, move.summon.cap - alive))) {
        this.addFoe({ kind: move.summon.kind, col: at.col, row: at.row });
        const raised = this.foes.at(-1)!;
        raised.raisedBy = f;
        if (kit.rage?.look && f.turned) {
          // Thrown: it comes off the boar's back in an arc and lands rolling.
          const [x, y] = [raised.s.x, raised.s.y];
          raised.s.setPosition(f.s.x, f.s.y - 40);
          raised.busy = time + 1200;
          this.tweens.add({ targets: raised.s, x, duration: 600, ease: "Sine.easeOut" });
          this.tweens.add({ targets: raised.s, y: { from: f.s.y - 40, to: y - 2 * CELL }, duration: 300, ease: "Quad.easeOut", yoyo: false, onComplete: () => this.tweens.add({ targets: raised.s, y, angle: 360, duration: 300, ease: "Quad.easeIn", onComplete: () => (raised.s.setAngle(0), this.blast(at, 0xc8b898), this.active.shake(120, 0.006)) }) });
          continue;
        }
        raised.s.setAlpha(0);
        this.tweens.add({ targets: raised.s, alpha: 1, duration: 500 });
        this.blast(at, move.colour ?? 0x9a6ae0);
      }
      return;
    }
    if (move.revive) return this.rouse(f, move.revive, aim[0]);
    if (move.feeds) {
      f.food = Math.max(0, (f.food ?? 3) - 1);
      f.feeding = { until: f.busy, rate: move.feeds };
      f.open = f.busy;
      this.float(f.s.x, f.s.y - f.lift - 70, "Eating", "#8cd080");
      return;
    }
    const on = new Set(aim.map((c) => `${c.col},${c.row}`));
    const hero = this.hero!;
    if (move.relief && !hero.dead) {
      this.stamina = Math.min(this.gear.stamina, this.stamina + move.relief);
      this.blast(hero.at, 0xf4ca80);
    }
    const parrying = (now: number): boolean => body && !hero.dead && parries((now - this.parryAt) / 1000) && this.facing(hero, f);
    const caught = move.shape !== "line" && on.has(`${hero.at.col},${hero.at.row}`) && parrying(time);
    if (caught) this.parried(f, time);
    const struck = (dmg: number) => {
      for (const b of [hero, ...this.band]) if (!b.dead && !(caught && b === hero) && on.has(`${b.at.col},${b.at.row}`)) this.hurt(f, b, dmg);
    };
    if (move.shape === "line") {
      const end = aim.at(-1);
      if (!end) return;
      if (f.kind === "troll") play(TROLL_CHARGE, 0.8);
      const ms = (tileDistance(f.at, end) / (move.speed ?? 12)) * 1000;
      f.busy += ms;
      // Cut short by a wall: dazed where it stopped.
      if (move.stun && dazed) {
        f.busy += move.stun * 1000;
        this.time.delayedCall(ms, () => {
          if (f.dead) return;
          this.active.shake(300, Math.min(0.016, 0.004 + move.damage * 0.0003));
          this.dust(f.at, 10, 3);
          this.float(f.s.x, f.s.y - f.lift - 40, "Dazed", "#fdfaf0");
          if (f.kind === "troll") (play(TROLL_ROCK), this.time.delayedCall(250, () => !f.dead && play(TROLL_DAZED, 0.7)));
        });
      }
      f.open = kit.dazedOnly && !dazed ? 0 : f.busy;
      f.held = move.stun && dazed ? f.busy : time + ms;
      if (move.wake) this.scorch(f, aim, ms, move.wake);
      f.at = end;
      // It hits whoever it runs into, once each, as it passes: not whoever stood on its line when it set off.
      const touch = ((move.width ?? 1) / 2 + 0.3) * CELL;
      const hit = new Set<Body>();
      let echoAt = 0;
      this.tweens.add({
        targets: f.s,
        x: (end.col + 0.5) * CELL,
        y: (end.row + 0.75) * CELL,
        duration: ms,
        onUpdate: () => {
          f.s.setDepth(standing(f.s.y));
          if (!f.dead && this.time.now >= echoAt) {
            echoAt = this.time.now + 75;
            this.echo(f.s, TURN[f.kind]?.colour ?? 0xc8b898, 0.24);
          }
          // Rolled aside from at the last moment, it is slipped as surely as rolled through.
          if (body && !f.dead && !hit.has(hero) && this.time.now < this.roll.safe && Math.hypot(hero.s.x - f.s.x, hero.s.y - f.s.y) < touch + CELL) this.slip(this.time.now, f);
          for (const b of [this.hero!, ...this.band])
            if (!f.dead && !b.dead && !hit.has(b) && Math.hypot(b.s.x - f.s.x, b.s.y - f.s.y) < touch) {
              if (!hit.size) this.bossSwing(f);
              hit.add(b);
              if (b === hero && parrying(this.time.now)) this.parried(f, this.time.now, true);
              else this.hurt(f, b, move.damage);
            }
        },
        onComplete: () => void (!f.dead && !hit.size && !f.windup && this.bossSwing(f)),
      });
      return;
    }
    if (move.shape === "wave") return this.wave(f, move, aim);
    if (move.burn) {
      for (const at of aim) {
        const y = (at.row + 0.75) * CELL;
        const s = this.add.sprite((at.col + 0.5) * CELL, y, "fire").setOrigin(0.5, FIRE.anchor).setScale(move.snare ? 0.4 : 0.55).setDepth(DEPTH.unit - 1);
        if (move.colour) s.setTint(move.colour);
        // A web is a thread strung on the ground, not a flame: drawn pale and still.
        if (move.snare) s.setAlpha(0.7);
        else this.loop(s, "fire");
        this.embers.push({ at, until: time + move.burn * 1000, tick: time, every: (move.tick ?? 0.5) * 1000, damage: move.damage, snare: move.snare, from: f, s });
      }
      return;
    }
    if (f.kind === "troll" && (name === "slam" || name === "late" || name === "sweep")) play(TROLL_SLAM, name === "sweep" ? 0.7 : 1);
    if (body && move.shape === "front") {
      f.cut = -(f.cut ?? -1);
      const way = f.s.flipX ? -1 : 1;
      slash(this, f.s.x + way * 0.8 * CELL, f.s.y - f.lift * 0.4, way * f.cut * 0.5, 90 + 40 * (move.radius ?? 1), TURN[f.kind]?.colour ?? 0xffb070);
    }
    if (move.leap) this.shock(f.s.x, f.s.y), this.burst(f, "cracks", TURN[f.kind]?.colour ?? 0xffb070);
    // Felt as hard as it lands.
    this.active.shake(120 + move.damage * 4, Math.min(0.016, 0.002 + move.damage * 0.0003));
    if (move.shape === "scatter" || move.shape === "mark") for (const at of aim) this.blast(at, move.colour ?? TURN[f.kind]?.colour ?? 0xffffff);
    struck(move.damage);
  }

  /** The next blow of a string, wound up as this one lands, a charge's as its run ends: never by a boss dazed, mid-turn
   *  or due to turn, and never open between blows. */
  private string(f: Foe, name: string, aim: Cell[], mark: Body, dazed: boolean): void {
    const kit = BOSS_KITS[f.kind]!;
    const move = kit.moves[name]!;
    if (!move.then || dazed || this.time.now < (f.reeling ?? 0)) return;
    f.open = 0;
    const run = move.shape === "line" && aim.length ? Math.max(0, f.busy - this.time.now - (move.recover ?? kit.recover) * 1000) : 0;
    this.time.delayedCall(run, () => {
      const now = this.time.now;
      if (f.dead || f.windup || mark.dead || now < (f.turning ?? 0) || now < (f.reeling ?? 0) || (kit.rage && !f.turned && this.raging(f))) return;
      this.bossWindUp(f, mark, move.then!, now, true);
    });
  }

  /** The arena gives way under the fight: past each shift's line, once, its ground drops away or heaps with rubble. */
  private shift(f: Foe): void {
    const kit = BOSS_KITS[f.kind];
    // A turn on the same line roars first.
    if (kit?.rage && !f.turned && this.raging(f)) return;
    (this.arenaOf(f.kind)!.shifts ?? []).forEach((s, i) => {
      if (this.shifted.has(`${f.kind}:${i}`) || f.hp > f.max * s.at) return;
      this.shifted.add(`${f.kind}:${i}`);
      // No reckoning till it has gone: held still for one, the captain could not step off.
      f.reckonAt = Math.max(f.reckonAt ?? 0, this.time.now + SHIFT_WARN + 300);
      const cells = [...(s.fall ?? []), ...(s.rise ?? [])];
      const art = this.rubble;
      // A long rumble first, the ground cracking alight where it will go: a moment to step off, as a wind-up gives.
      play(TROLL_ROCK, 0.6);
      this.active.shake(SHIFT_WARN, 0.004);
      // One graphics for every cell, and dust on a dozen cells at most: a whole lane or isle rim is ~50-100 cells.
      const cracks = this.add.graphics().setDepth(DEPTH.unit - 2);
      for (const c of s.fall ?? []) {
        const [x, y] = [c.col * CELL, c.row * CELL];
        cracks.fillStyle(0xff9a3a, 0.18).fillRect(x, y, CELL, CELL).lineStyle(3, 0xffb050, 0.95);
        cracks.strokePoints(([[0, 0.4], [0.25, 0.55], [0.45, 0.3], [0.65, 0.6], [0.8, 0.45], [1, 0.65]] as const).map(([u, v]) => ({ x: x + u * CELL, y: y + v * CELL })));
        cracks.lineBetween(x + 0.45 * CELL, y + 0.3 * CELL, x + 0.35 * CELL, y + 0.05 * CELL).lineBetween(x + 0.65 * CELL, y + 0.6 * CELL, x + 0.6 * CELL, y + 0.95 * CELL);
      }
      this.tweens.add({ targets: cracks, alpha: { from: 0.3, to: 1 }, duration: 150, yoyo: true, repeat: -1 });
      art.push(cracks);
      const some = (list: Cell[]) => list.filter((_, j) => j % Math.ceil(list.length / 12) === 0);
      for (const c of some(s.rise ?? [])) this.dust(c, 4, 1);
      this.time.delayedCall(SHIFT_WARN, () => {
        // Rested or left meanwhile: the fight is begun anew, the arena whole.
        if (this.rubble !== art) return;
        this.tweens.killTweensOf(cracks);
        cracks.destroy();
        if (f.dead) return;
        for (const c of cells) this.broken.add(`${c.col},${c.row}`);
        const pits = this.add.graphics().setDepth(DEPTH.unit - 2).setAlpha(0);
        for (const c of s.fall ?? []) {
          pits.fillStyle(0x4a443c).fillRect(c.col * CELL, c.row * CELL, CELL, CELL);
          pits.fillStyle(0x0b0a09).fillRect(c.col * CELL + 3, c.row * CELL + 8, CELL - 6, CELL - 8);
        }
        this.tweens.add({ targets: pits, alpha: 1, duration: 300 });
        art.push(pits);
        for (const c of some(s.fall ?? [])) this.dust(c, 6, 2);
        for (const c of s.rise ?? []) {
          for (const [dx, dy, k] of [[0.3, 0.55, 2.4], [0.75, 0.95, 2.1]] as const) {
            const rock = addDecor(this, "rock", (c.col + dx) * CELL, (c.row + dy) * CELL, k, `rubble${c.col},${c.row},${dx}`).setAngle(((c.col * 7 + c.row * 13 + dx * 10) % 21) - 10);
            this.tweens.add({ targets: rock, y: { from: rock.y - 3 * CELL, to: rock.y }, alpha: { from: 0, to: 1 }, duration: 600, delay: Phaser.Math.Between(0, 250), ease: "Bounce.easeOut" });
            art.push(rock);
          }
        }
        play(TROLL_LAND, 0.8);
        this.active.shake(500, 0.012);
        this.quake(cells[Math.floor(cells.length / 2)] ?? f.at);
        const on = (b: Body) => cells.some((c) => c.col === b.at.col && c.row === b.at.row);
        if (s.hurt) for (const b of [this.hero!, ...this.band]) if (!b.dead && on(b)) this.hurt(f, b, s.hurt, true);
        if (s.say) this.float(f.s.x, f.s.y - f.lift - 70, s.say, "#fdfaf0", 1800);
      });
    });
  }

  /** Dust rolled off the ground round a cell, kept under the wind-up's red cells. */
  private dust(at: Cell, n: number, reach: number): void {
    if (!this.anims.exists("fogPuff_fade")) this.anims.create({ key: "fogPuff_fade", frames: this.anims.generateFrameNumbers("fogPuff"), frameRate: 9, repeat: 0 });
    const [x, y] = [(at.col + 0.5) * CELL, (at.row + 0.75) * CELL];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const puff = this.add.sprite(x, y, "fogPuff", 0).setScale(0.6).setTint(0xb8ab94).setAlpha(0.7).setDepth(DEPTH.unit - 2);
      puff.play("fogPuff_fade");
      this.tweens.add({ targets: puff, x: x + Math.cos(a) * reach * CELL, y: y + Math.sin(a) * 0.5 * reach * CELL, scale: 1.2, alpha: 0, duration: 800, ease: "Quad.easeOut", onComplete: () => puff.destroy() });
    }
  }

  /** A mote lifting off a cell and fading, under the wind-up's red cells. */
  private mote(c: Cell, colour: number, rise: number, depth = DEPTH.unit - 3): void {
    const [x, y] = [(c.col + Math.random()) * CELL, (c.row + Math.random()) * CELL];
    const p = this.add.circle(x, y, Phaser.Math.Between(3, 4), colour).setDepth(depth);
    this.tweens.add({ targets: p, x: x + Phaser.Math.Between(-20, 20), y: y - rise, alpha: { from: 0.6, to: 0 }, duration: Phaser.Math.Between(1400, 2400), ease: "Sine.easeOut", onComplete: () => p.destroy() });
  }

  /** While an arena's boss lives, motes of its colour drift up off the ground in view, thicker once it has turned. */
  private astir(time: number): void {
    const arena = this.arenaHere();
    if (!arena || this.gone || time < this.stirred) return;
    const f = this.foes.find((o) => o.kind === arena.boss && !o.dead && this.isBoss(o) && (o.kind === "troll" || this.met.has(o.kind)));
    if (!f) return;
    this.stirred = time + (f.turned ? 80 : 160);
    const v = this.active.worldView;
    const c = { col: Math.floor((v.x + Math.random() * v.width) / CELL), row: Math.floor((v.y + Math.random() * v.height) / CELL) };
    if (isWalkable(c.col, c.row) && !this.shut(c)) this.mote(c, TURN[f.kind]?.colour ?? 0xc8b898, CELL);
  }

  /** The arena whole again, for a fight begun anew. */
  private restore(): void {
    for (const o of this.rubble) (this.tweens.killTweensOf(o), o.destroy());
    this.rubble = [];
    this.broken.clear();
    this.shifted.clear();
  }

  /** A charge's wake: each cell of its line set alight as the boss passes over it. */
  private scorch(f: Foe, aim: Cell[], ms: number, wake: { burn: number; damage: number }): void {
    aim.forEach((at, i) =>
      this.time.delayedCall(((i + 1) / aim.length) * ms, () => {
        if (f.dead) return;
        const now = this.time.now;
        const s = this.add.sprite((at.col + 0.5) * CELL, (at.row + 0.75) * CELL, "fire").setOrigin(0.5, FIRE.anchor).setScale(0.5).setDepth(DEPTH.unit - 1);
        this.loop(s, "fire");
        this.embers.push({ at, until: now + wake.burn * 1000, tick: now + 400, every: 600, damage: wake.damage, from: f, s });
      }),
    );
  }

  /** A burst on a cell: the pack's explosion, played once. */
  private blast(at: Cell, tint: number, scale = 0.5): void {
    if (!this.textures.exists("blast")) return;
    if (!this.anims.exists("blast_once")) this.anims.create({ key: "blast_once", frames: this.anims.generateFrameNumbers("blast"), frameRate: 16, repeat: 0 });
    const y = (at.row + 0.5) * CELL;
    const s = this.add.sprite((at.col + 0.5) * CELL, y, "blast").setScale(scale).setDepth(DEPTH.fx).setTint(tint);
    s.play("blast_once").once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  }

  /** Burning ground dies down in time, and burns whoever stands in it every tick; a shield is no help against the ground. */
  private burn(time: number): void {
    this.whirlFires(time);
    this.embers = this.embers.filter((e) => {
      if (time >= e.until) return void e.s.destroy();
      if (time >= e.tick) {
        e.tick = time + e.every;
        const prey: Body[] = e.from === this.hero ? this.foes : [this.hero!, ...this.band];
        if (e.damage) for (const b of prey) if (!b.dead && b.at.col === e.at.col && b.at.row === e.at.row) this.hurt(e.from, b, e.damage, true);
      }
      return true;
    });
  }

  // A boss kind counts only where the area places that boss: the Greyfall's own troll is rank and file.
  private isBoss(f: Foe): boolean {
    return BOSSES.has(f.kind) && !!this.local?.bosses.some((b) => tileDistance(b, f.home) <= 2);
  }

  /** A boss that has fallen; one of its kind elsewhere, like the Greyfall's troll, still stands. */
  private slain(d: Dweller): boolean {
    return remembered(SLAIN).has(d.kind) && !!this.local?.bosses.some((b) => tileDistance(b, d) <= 2);
  }

  /** A boss down: it stays down for good, and its key, if it has one, is the captain's. */
  private felled(boss: Foe): void {
    const kind = boss.kind;
    remember(SLAIN, remembered(SLAIN).add(kind));
    this.openRoads();
    if (kind === "sunSentinel") for (const bow of this.towerBows) bow.destroy();
    for (const l of this.local?.locks ?? []) {
      if (l.guard === kind && l.cells.some((c) => this.locked.has(`${c.col},${c.row}`))) this.unbar(l);
    }
    runFelled(kind);
    this.heedStanding();
    if (this.arenaOf(kind)) this.liftFog(kind);
    if (kind === "troll") this.relight?.(5000);
    const flask = BOSS_FLASK.has(kind);
    if (flask) {
      this.flasks += 1;
      this.hooks.onFlasks?.(this.flasks, maxFlasks());
    }
    // A beat for the body to go down before the word comes up.
    this.herald("Enemy fell", 1500);
    if (flask) this.herald("Ember gained");
    if (!this.hooks.trial) for (const [skill, { key, name }] of Object.entries(SPECIALS)) if (TAUGHT[skill as Special] === kind) (this.herald(`${name} learned`), this.herald(`Press ${key}`));
    if (kind === "warlord" || this.hooks.trial) this.time.delayedCall(6000, () => !this.hero?.dead && this.hooks.onEnding?.());
  }

  /** A word on the banner, `after` ms on at the soonest, and after any still showing: the banner holds 4.2 s. */
  private herald(text: string, after = 0): void {
    const wait = Math.max(after, this.heraldUntil - this.time.now);
    this.heraldUntil = this.time.now + wait + 4400;
    this.time.delayedCall(wait, () => (play(HERALD), this.hooks.onHerald?.(text)));
  }

  /** A hit breaks a monster's wind-up, unless it is one that does not flinch or its blow is committed; a heavy blow
   *  breaks either. Whether it holds its blow through the hit. */
  private flinch(f: Foe, time: number, ms: number, heavy = false): boolean {
    if (!f.windup) return false;
    const windup = f.windup.ms ? f.windup.ms / 1000 : f.stats.windup;
    if ((f.stats.poise && !heavy) || !breaksWindup(windup - (f.windup.at - time) / 1000, windup, heavy)) return true;
    f.windup = null;
    f.busy = Math.max(f.busy, time + ms);
    f.next = Math.min(f.next, time + PACE.retry * 1000);
    this.play(f.s, f.idle);
    return false;
  }

  /** A health bar over a companion or a monster once it is hurt; the captain's own health is in the HUD. */
  private drawBar(b: Body): void {
    b.bar.clear();
    if (b.dead || b === this.hero || b.hp === b.max) return;
    const ally = this.band.includes(b as Companion);
    const [w, h] = [56, 7];
    const [x, y] = [b.s.x - w / 2, b.s.y - b.lift - 4];
    b.bar.fillStyle(0x1c2634, 0.85).fillRect(x - 2, y - 2, w + 4, h + 4);
    b.bar.fillStyle(ally ? 0x6fb0e0 : 0xe05a4a).fillRect(x, y, (w * b.hp) / b.max, h);
  }

  /** Loops for every sheet with more than one frame: props, beasts, knights. */
  private makeAnims(): void {
    for (const [name, frames] of [["hero_strong", STRONG.frames], ["hero_finisher_once", FINISHER]] as const)
      if (!this.anims.exists(name) && frames.every(([key]) => this.textures.exists(key))) this.anims.create({ key: name, frames: frames.map(([key, frame]) => ({ key, frame })), frameRate: 10, repeat: 0 });
    for (const key of this.textures.getTextureKeys()) {
      const once = /_(attack|windup|recovery)$/.test(key) || [HERO_ART.attack.key, HERO_ART.attack2.key, HERO_ART.parry.key, COMPANION_ATTACK.lancer.key, COMPANION_ATTACK.archer.key, COMPANION_ATTACK.monk.key, HEAL_FX.key].includes(key);
      if (once && !this.anims.exists(`${key}_once`)) {
        // The hero's swings fill the wait to the next; a monster's attack plays out over its wind-up.
        const rate = key === HERO_ART.attack.key || key === HERO_ART.attack2.key || key === HERO_ART.parry.key || (key.startsWith("beast_") && /_(attack|windup|recovery)$/.test(key)) ? 10 : key === HEAL_FX.key ? 12 : 16;
        this.anims.create({ key: `${key}_once`, frames: this.anims.generateFrameNumbers(key), frameRate: rate, repeat: 0 });
      }
      const frames = this.textures.get(key).frameTotal - 1;
      if (frames < 2 || this.anims.exists(`${key}_loop`) || key.startsWith("tileset")) continue;
      this.anims.create({ key: `${key}_loop`, frames: this.anims.generateFrameNumbers(key), frameRate: 9, repeat: -1 });
    }
  }

  /** A soft round light, and a shaft of it for lifts going up. */
  private glowTextures(): void {
    // Made once per game: a scene restarted by a crossing finds them already there.
    if (this.textures.exists("glow")) return;
    const t = this.textures.createCanvas("glow", 256, 256)!;
    const g = t.context.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255, 200, 110, 0.9)");
    g.addColorStop(0.35, "rgba(255, 170, 80, 0.4)");
    g.addColorStop(1, "rgba(255, 150, 60, 0)");
    t.context.fillStyle = g;
    t.context.fillRect(0, 0, 256, 256);
    t.refresh();
    const b = this.textures.createCanvas("beam", 64, 256)!;
    const v = b.context.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, "rgba(255, 245, 200, 0)");
    v.addColorStop(0.6, "rgba(255, 240, 190, 0.55)");
    v.addColorStop(1, "rgba(255, 235, 180, 0.9)");
    const h = b.context.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, "rgba(0, 0, 0, 1)");
    h.addColorStop(0.5, "rgba(0, 0, 0, 0)");
    h.addColorStop(1, "rgba(0, 0, 0, 1)");
    b.context.fillStyle = v;
    b.context.fillRect(0, 0, 64, 256);
    b.context.globalCompositeOperation = "destination-out";
    b.context.fillStyle = h;
    b.context.fillRect(0, 0, 64, 256);
    b.refresh();
  }

  private loop(s: Phaser.GameObjects.Sprite, key: string): void {
    if (this.anims.exists(`${key}_loop`)) {
      s.play(`${key}_loop`, true);
      if (s.anims.currentAnim) s.anims.setProgress(Math.random());
    } else s.setTexture(key, 0);
  }

  private track<T extends Phaser.GameObjects.Sprite | Phaser.GameObjects.Image>(s: T, wide = 0): T {
    const b = s.getBounds();
    // Movers wander off their bounds; give them room.
    if (wide) b.setTo(b.x - wide, b.y - wide, b.width + 2 * wide, b.height + 2 * wide);
    this.live.push({ s, b, tier: this.building });
    return s;
  }

  /** Everything one tier draws, on its own island; returns what it made. */
  private buildTier(tier: AtlasTier): Phaser.GameObjects.GameObject[] {
    this.building = tier.id;
    useIsland(tier.island);
    const before = new Set(this.children.list);
    // An area map draws no roads, its ways open ground in the district's own colour (across the wilds a road
    // tile's other colour read as a stripe painted on), unless it is a town whose streets should read as streets.
    const roads = !this.local ? trailTiles(tier.roads) : this.local.streets ? trailTiles(tier.roads, true, solidCells(tier)) : new Set<number>();
    const local = this.local;
    // An area map's ground reads a shade lighter each height up; the engine works each tile's colour out.
    const cavern = local && tier.base === "rock";
    const shade = local && !cavern ? groundColours(local) : null;
    // High ground's layers under its own top show only where that top's edge is cut round: there they are the ground
    // beside it at that height, so a corner shows the floor's colour, not the plateau's own.
    const beside = (c: number, r: number, lv: number): number | null | undefined => {
      for (const [dc, dr] of [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]] as const) {
        if (level(c + dc, r + dr) === lv && !isSlope(c + dc, r + dr) && shade?.[r + dr]?.[c + dc] != null) return shade[r + dr]![c + dc];
      }
      return shade?.[r]?.[c];
    };
    const ground = buildMap(this, roads, (c, r, lv) => {
      // A stair stands on the lower ground at its foot: the art is see-through round the ramp, so that ground shows there.
      if (cavern) return "cavernStone";
      if (shade) return `tilesetC${(isSlope(c, r) && lv < level(c, r) ? shade[r + 1]?.[c] : lv < level(c, r) ? beside(c, r, lv) : shade[r]?.[c]) ?? 4}`;
      const ch = tier.areaAt[r]?.[c];
      // The rock of the Underneath, and anything outside an area, in the dustiest green.
      const p = ch && ch !== "-" ? AREAS[AREA_CODE.indexOf(ch)]!.palette : [4, 4, 4];
      return `tilesetC${p[Math.min(2, lv - 1)]}`;
    }, !!cavern);
    if (tier.base === "sky") this.skyBeneath();
    // Under the rock, black water: the Underneath's lakes. Rock draws no tile of its own, so this under the mood is
    // the rock too, and it runs ROCK_PAD past the grid with the mood.
    if (tier.base === "rock") {
      const [W, H, P] = [STRAT_COLS * CELL, STRAT_ROWS * CELL, ROCK_PAD * CELL];
      // In an area's own map the rock past the grid is its ground in the dark, as the rock tiles inside it are.
      const edge = shade ? this.textures.getPixel(80, 80, `tilesetC${shade[0]?.[0] ?? 4}`, "__BASE")?.color : undefined;
      this.add.rectangle(W / 2, H / 2, W + 2 * P, H + 2 * P, edge ?? CAVE_WATER).setDepth(DEPTH.water);
      if (edge !== undefined) this.add.rectangle(W / 2, H / 2, W, H, CAVE_WATER).setDepth(DEPTH.water);
      this.seaLight();
    }
    const sceneryStart = this.children.list.length;
    this.dress(tier, roads, ground);
    const towers: Tower[] = [];
    for (const p of tier.props) this.addProp(p, tier.base, towers);
    for (const f of tier.fences) this.fence(f.col, f.row, f.w, f.h, f.gate, f.gateW);
    for (const g of tier.gates) this.gatehouse(g.kind, g.cells);
    // Only standing scenery needs its own light. Boats and ground art are already under the light map.
    const scenery = cavern ? this.children.list.slice(sceneryStart).filter((o): o is Phaser.GameObjects.Sprite | Phaser.GameObjects.Image =>
      (o instanceof Phaser.GameObjects.Sprite || o instanceof Phaser.GameObjects.Image) &&
      o.depth >= DEPTH.unit && o.blendMode === Phaser.BlendModes.NORMAL && o.texture.key !== "fire",
    ) : [];
    for (const s of scenery) if (this.textures.exists(`${s.texture.key}Cavern`)) s.setTexture(`${s.texture.key}Cavern`);
    for (const hall of this.halls()) this.lightStone(hall);
    for (const f of tier.fires) this.bonfire(f, !!this.local && !this.hooks.trial && !remembered(KINDLED).has(this.fireKey(f)), true);
    // A walker goes round a building as round a fence: never through its walls, though into a cave. A house's or a mine's
    // art spans half of each tile beside its own and the row behind, wider than its footprint: a walker keeps off it all.
    const posts = solidCells({ props: tier.props.filter((p) => COVER_ART.has(p.art) && p.art !== "cave"), fences: tier.fences });
    for (const p of tier.props) {
      if (!p.art.startsWith("house") && p.art !== "goldMine") continue;
      const [col, row] = [Math.round(p.col), Math.round(p.row)];
      for (let r = row - 1; r <= row; r++) for (let c = col - 1; c <= col + 1; c++) posts.add(`${c},${r}`);
    }
    for (const d of tier.dwellers) this.addDweller(d, posts, towers);
    for (const e of this.local?.exits ?? []) this.exitMark(e);
    this.mood(tier, scenery);
    this.ambience(tier);
    this.labels(tier);
    const made = this.children.list.filter((o) => !before.has(o));
    if (tier.base === "sky") {
      // Foam round a sky isle is cloud clinging to its rim.
      for (const o of made) if (o instanceof Phaser.GameObjects.Sprite && o.texture.key === "foam") o.setTint(0xf4f8ff).setAlpha(0.85);
    }
    // A still cave lake barely laps: no surf glowing brighter than the lit floor.
    if (cavern) for (const o of made) if (o instanceof Phaser.GameObjects.Sprite && o.texture.key === "foam") o.setAlpha(0.35);
    return made;
  }

  /** Day on the open sea outside the landing's grotto, thinning to the cave's dark water inside its gate. */
  private seaLight(): void {
    const R = 9;
    if (!this.textures.exists("seaLight")) {
      const t = this.textures.createCanvas("seaLight", 256, 256)!;
      const g = t.context.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, "rgba(134, 196, 200, 1)");
      g.addColorStop(0.4, "rgba(104, 166, 176, 0.8)");
      g.addColorStop(1, "rgba(70, 84, 92, 0)");
      t.context.fillStyle = g;
      t.context.fillRect(0, 0, 256, 256);
      t.refresh();
    }
    this.add.image((SEA_MOUTH.col + 0.5) * CELL, (SEA_MOUTH.row + 0.5) * CELL, "seaLight").setDisplaySize(2.6 * R * CELL, 2 * R * CELL).setDepth(DEPTH.water);
  }

  /** In the sky: open blue, and a bank of cloud under the isles. */
  private skyBeneath(): void {
    const W = STRAT_COLS * CELL;
    const H = STRAT_ROWS * CELL;
    this.add.rectangle(W / 2, H / 2, W * 3, H * 3, 0xbfe0f0).setDepth(DEPTH.water);
    for (let i = 0; i < (this.dev ? 0 : 40); i++) {
      const x = ((i * 977) % 100) / 100 * W;
      const y = ((i * 613) % 100) / 100 * H;
      const cloud = this.add.image(x, y, `cloud${1 + (i % 8)}`).setAlpha(0.55).setScale(2 + (i % 3)).setDepth(DEPTH.water + 1);
      this.tweens.add({ targets: cloud, x: x + 400, duration: 40000 + (i % 7) * 6000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }

  /** Trees, undergrowth, rocks, bones and stumps, by each area's own taste. */
  private dress(tier: AtlasTier, roads: ReadonlySet<number>, ground: Phaser.GameObjects.RenderTexture[]): void {
    let seed = tier.id.length * 7919;
    const r01 = (): number => {
      // A fixed sequence, so the atlas is dressed the same every visit.
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const areaId = (c: number, r: number): AreaId | null => {
      if (this.local) return districtOf(this.local, c, r)?.dress ?? null;
      const ch = tier.areaAt[r]?.[c];
      return ch && ch !== "-" ? AREAS[AREA_CODE.indexOf(ch)]!.id : null;
    };
    const spot = (c: number, r: number, k: string, sheet: Sheet, frame?: number, square = false, low = false): Phaser.GameObjects.Sprite => {
      const x = (c + (square ? 0.5 : 0.25 + r01() * 0.5)) * CELL;
      const y = (r + (square ? 0.9 : 0.7 + r01() * 0.3)) * CELL;
      const s = this.add.sprite(x, y, k, frame).setOrigin(0.5, sheet.anchor).setScale((sheet.scale ?? 1) * (low ? 0.6 : square ? 0.85 : 0.85 + r01() * 0.3)).setDepth(standing(y));
      if (r01() < 0.5) s.setFlipX(true);
      if (frame === undefined) this.loop(s, k);
      this.track(s);
      return s;
    };
    const decor = (kind: "tree" | "bush" | "rock" | "waterRock", x: number, y: number, scale = 1): Phaser.GameObjects.Sprite => {
      const s = addDecor(this, kind, x, y, scale, `${tier.id}${Math.round(x)},${Math.round(y)}`);
      this.track(s);
      return s;
    };
    // Nothing grows in a building's base or the ground round it.
    const built = new Set(tier.props.flatMap((p) => footprint(p, true).map((c) => c.row * STRAT_COLS + c.col)));
    if (this.local && tier.base === "rock") drawCaverns(this, tier.island.rows, built);
    if (this.local && tier.base === "sky") drawSunhold(this, this.local, built, ground);
    if (this.local?.decks.some((d) => d.planks)) {
      const g = this.make.graphics({});
      const decks = this.local.decks.filter((d) => d.planks);
      const wood = new Set(decks.map(({ col, row }) => row * STRAT_COLS + col));
      for (const { col, row, planks } of decks) {
        const k = row * STRAT_COLS + col;
        built.add(k);
        plank(g, wood, col * CELL, row * CELL, k, planks === "north");
      }
      for (const band of ground) band.draw(g, -band.x, -band.y);
      g.destroy();
    }
    // No rock in the water under a moored boat.
    const boats = tier.props.filter((p) => p.art === "boat");
    // Nor on a fence's line or the tile outside it, so no bush or rock tangles with the posts.
    for (const f of tier.fences) for (let r = f.row - 1; r <= f.row + f.h; r++) for (let c = f.col - 1; c <= f.col + f.w; c++) if (r <= f.row || r >= f.row + f.h - 1 || c <= f.col || c >= f.col + f.w - 1) built.add(r * STRAT_COLS + c);
    // Nor on a fire or the ring round it, where a rock would block the way to it.
    for (const f of tier.fires) for (let r = f.row - 1; r <= f.row + 1; r++) for (let c = f.col - 1; c <= f.col + 1; c++) built.add(r * STRAT_COLS + c);
    // Nor on a note or the two rows south of it, whose art would stand over the paper; woods keep their trees.
    for (const n of this.local?.notes ?? []) for (let r = n.at.row; r <= n.at.row + 2; r++) for (let c = n.at.col - 1; c <= n.at.col + 1; c++) if (!isForest(c, r)) built.add(r * STRAT_COLS + c);
    // Nor round a stair or a way out, where even scenery reads as a block.
    const ways = (this.local?.exits ?? []).map((e) => e.at);
    for (let r = 0; r < STRAT_ROWS; r++) for (let c = 0; c < STRAT_COLS; c++) if (isSlope(c, r)) ways.push({ col: c, row: r });
    for (const w of ways) for (let r = w.row - 1; r <= w.row + 1; r++) for (let c = w.col - 1; c <= w.col + 1; c++) if (!isForest(c, r)) built.add(r * STRAT_COLS + c);
    // What a rock may not crowd: every solid prop and post, and each rock already set in the way.
    const shut = solidCells(tier);
    for (const d of tier.dwellers) shut.add(`${d.col},${d.row}`);
    // Nor on a woodcutter's way to its tree, or the row below it, whose trees would stand over the walker.
    for (const d of tier.dwellers) {
      if (d.act !== "fell" || !d.to) continue;
      for (const w of findPath({ col: d.col, row: d.row }, d.to) ?? []) for (const r of [w.row, w.row + 1]) built.add(r * STRAT_COLS + w.col);
    }
    // A worked wood, as the pack draws one: pine and birch in clumps where this field runs high, stumps round them.
    const groves = (c: number, r: number): boolean => !!this.local && !!districtOf(this.local, c, r)?.groves;
    const clump = (c: number, r: number): number => (Math.sin(c * 0.8 + Math.sin(r * 0.5) * 2) + Math.sin(r * 0.85 + Math.sin(c * 0.45) * 2) + 2) / 4;
    // Broader than a grove's clumps: a dead wood's stands of rock and of living pine, a few tiles across each.
    const stand = (c: number, r: number): number => (Math.sin(c * 0.6 + Math.sin(r * 0.45) * 2) + Math.sin(r * 0.65 + Math.sin(c * 0.37) * 2) + 2) / 4;
    // The Emberwood's trees are its walls: a wood's tile beside open ground stands its tree square in the tile, so no crown
    // reads as wall over a lane, and a tree means a wall wherever it stands.
    const walled = this.local?.area === "emberwood";
    const edge = (c: number, r: number): boolean => walled && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => isWalkable(c + dc!, r + dr!));
    // A tree's crown rises some three tiles over its own: with open ground that near to its north it would stand over the
    // way, so it grows low there.
    const low = (c: number, r: number): boolean => walled && (isWalkable(c, r - 1) || isWalkable(c, r - 2) || isWalkable(c - 1, r - 1) || isWalkable(c + 1, r - 1));
    // A rock or tree with two tiles of open level ground all round stands in the way; one nearer a cliff, a stair,
    // a building or another block would narrow a pass to one tile or seal it, so none stands there.
    const roomy = (c: number, r: number): boolean => {
      if (!this.local || walled) return false;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        const [x, y] = [c + dc, r + dr];
        if (!isWalkable(x, y) || isSlope(x, y) || level(x, y) !== level(c, r) || shut.has(`${x},${y}`)) return false;
      }
      return true;
    };
    const block = (c: number, r: number, s: Phaser.GameObjects.Sprite, art: string): void => {
      shut.add(`${c},${r}`);
      this.solid.add(`${c},${r}`);
      const b = BASE[art.replace(/^prop_/, "")];
      if (!b) return;
      this.boxed.add(`${c},${r}`);
      const cx = s.x + b.dx * (s.flipX ? -1 : 1) * s.scaleX;
      this.bases.push({ x0: cx - (b.w * s.scaleX) / 2, x1: cx + (b.w * s.scaleX) / 2, y0: s.y - 12, y1: s.y });
    };
    // A tree on open ground is a wall like any other; where it would choke a pass, undergrowth grows instead.
    const upright = (c: number, r: number, grow: () => Phaser.GameObjects.Sprite): void => {
      if (!roomy(c, r)) {
        if (tier.base !== "rock") decor("bush", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.8) * CELL, 0.9);
        return;
      }
      const s = grow();
      block(c, r, s, s.texture.key);
    };
    const woodTree = (c: number, r: number): Phaser.GameObjects.Sprite => {
      if (r01() < 0.55) {
        const pick = r01() < 0.5 ? 0 : 1;
        return spot(c, r, `bigTree${pick}`, BIG_TREE[pick]!);
      }
      return decor("tree", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.75 + r01() * 0.2) * CELL);
    };
    for (let r = 0; r < STRAT_ROWS; r++) {
      for (let c = 0; c < STRAT_COLS; c++) {
        // A thin line of woods is a hedgerow; a mass of them is a wood, whose trees take their kind from a spot a few
        // tiles off, so two districts' woods mingle rather than meet in a line.
        let woods = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if ((dc || dr) && isForest(c + dc, r + dr)) woods++;
        const hedge = !!this.local && tier.base !== "rock" && woods <= 3 && !walled && areaId(c, r) !== "burg";
        const k = (n: number): number => Math.round(((((Math.sin(c * 12.9898 + r * 78.233 + n) * 43758.5453) % 1) + 1) % 1) * 8 - 4);
        const id = (this.local && isForest(c, r) && !hedge && areaId(c + k(1), r + k(2))) || areaId(c, r);
        const burg = this.local?.area === "burg" && id === "burg";
        // A wood's tile always shows its tree: a bare one would be a wall nobody can see.
        if (built.has(r * STRAT_COLS + c) && isLand(c, r) && !isForest(c, r)) continue;
        // The rock of the Underneath is bare: its dark is the point.
        if (at(c, r) === "%") continue;
        if (!isLand(c, r)) {
          if (tier.base === "sky") continue;
          let coast = false;
          for (let d = -2; d <= 2; d++) coast ||= isLand(c + d, r) || isLand(c, r + d);
          if (coast && r01() < (c < 30 && tier.base === "sea" ? 0.1 : 0.05) && !boats.some((p) => tileDistance(p, { col: c, row: r }) <= 2)) {
            const [x, y] = [c + r01(), r + r01()];
            // Underground the shores are close: only in open water, or it lies over the bank or up a wall. The grotto's are set by hand.
            const open = [-1, 0, 1].every((dr) => [-1, 0, 1].every((dc) => at(c + dc, r + dr) === "~"));
            const grotto = r > 38 && r < 60 && c < 60;
            if ((tier.base !== "rock" && this.hooks.trial !== "hub") || (open && !grotto)) decor("waterRock", x * CELL, y * CELL);
          }
          continue;
        }
        if (isForest(c, r)) {
          if (hedge) {
            // Small trees along the line, not full ones piled into a wall; never bushes, which are walked over.
            decor("tree", (c + 0.4 + r01() * 0.2) * CELL, (r + 0.85) * CELL, 0.7);
          } else if (burg) {
            // Keep the tall canopy behind the verge so it cannot hide the road or the gate.
            const verge = isWalkable(c, r - 1) || isWalkable(c, r - 2) || isWalkable(c, r - 3);
            // Two trees a tile, crown over crown, so the wood's edge is a wall with no gap to try.
            const short = isWalkable(c, r - 1) ? 0.62 : 0.85;
            decor("tree", (c + 0.1 + r01() * 0.25) * CELL, (r + 0.5 + r01() * 0.2) * CELL, short);
            const grove = stand(c, r);
            if (!verge && grove > 0.43) {
              const pick = grove > 0.68 ? 1 : 0;
              spot(c, r, `bigTree${pick}`, BIG_TREE[pick]!, 0).setTint(0xffccae);
            } else {
              decor("tree", (c + 0.55 + r01() * 0.3) * CELL, (r + 0.8 + r01() * 0.2) * CELL, short + 0.2 * clump(c, r));
            }
          } else if (groves(c, r)) {
            woodTree(c, r);
            if (r01() < 0.35) decor("tree", (c + r01()) * CELL, (r + 0.45) * CELL);
          } else if (id === "emberwood") {
            const pick = r01() < 0.55 ? 0 : 1;
            const short = low(c, r);
            const square = edge(c, r) || short;
            if (stand(c, r) > 0.38) {
              const tree = DECOR.tree[pick]!;
              const crown = spot(c, r, tree.key, { ...tree, anchor: tree.anchorY / tree.frame, scale: 1.05 }, 0, square, short);
              crown.setTint(clump(c, r) > 0.5 ? 0xffab73 : 0xffffa8);
            } else {
              spot(c, r, `bigTree${pick}`, BIG_TREE[pick]!, 0, square, short);
            }
            if (!edge(c, r) && !low(c, r) && r01() < 0.3) decor("tree", (c + 0.2 + r01() * 0.6) * CELL, (r + 0.5) * CELL);
          } else if (tier.base === "rock" && this.local) {
            // An underground map's walls stay bare: a rock set on a wall tile draws on its face. The floor's scatter
            // puts the rubble at their foot.
          } else if (id === "barrowmoor" || id === "greyfall" || tier.base === "rock") {
            // Walled by dead trees, broken on a land's own map by clumps of outcrop and of pine the cold has not taken; a
            // bush is walked over, so one only ever stands at the foot of something that walls.
            const m = this.local ? stand(c, r) : 0.5;
            if (m > 0.7 && clearOfHigher(c, r)) {
              for (let i = 0; i < 3; i++) decor("rock", (c + 0.15 + r01() * 0.7) * CELL, (r + 0.4 + r01() * 0.5) * CELL, 1.1 + r01() * 0.5);
              if (r01() < 0.5) decor("bush", (c + r01()) * CELL, (r + 0.9) * CELL, 0.8);
            } else if (m < 0.34) {
              decor("tree", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.75 + r01() * 0.3) * CELL);
              if (r01() < 0.3) decor("tree", (c + r01()) * CELL, (r + 0.45) * CELL);
            } else {
              spot(c, r, "prop_deadTree", { ...PROP.deadTree!, scale: walled && !low(c, r) ? 0.55 : 0.42 }, 0, edge(c, r));
              if (this.local && r01() < 0.12) spot(c, r, "prop_stump", PROP.stump!, 0);
              else if (this.local && r01() < 0.15) decor("bush", (c + r01()) * CELL, (r + 0.95) * CELL, 0.7);
            }
          } else if (id === "crags" && this.local) {
            // The rock's foot: scree and outcrop, stands of pine, and the birch the gnomes cut over, stumps among it.
            const m = stand(c, r);
            if (m > 0.66 && clearOfHigher(c, r)) {
              for (let i = 0; i < 3; i++) decor("rock", (c + 0.15 + r01() * 0.7) * CELL, (r + 0.4 + r01() * 0.5) * CELL, 1.1 + r01() * 0.6);
              if (r01() < 0.4) decor("bush", (c + r01()) * CELL, (r + 0.9) * CELL, 0.8);
            } else if (m < 0.38) woodTree(c, r);
            else {
              decor("tree", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.75 + r01() * 0.3) * CELL);
              if (r01() < 0.15) spot(c, r, "prop_stump", PROP.stump!, 0);
            }
          } else if (id === "fen") {
            decor("tree", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.85) * CELL, 0.8);
            if (r01() < 0.5) decor("tree", (c + r01()) * CELL, (r + 0.5) * CELL, 0.6);
          } else {
            decor("tree", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.75 + r01() * 0.3) * CELL);
            if (r01() < 0.25) decor("tree", (c + r01()) * CELL, (r + 0.45) * CELL);
          }
          continue;
        }
        // Trees on the high ground, two tiles back from its rim: the engine leaves it open, so they are only dressing, and
        // a strip too narrow for that is a way across, kept clear.
        const byLift = this.map.lifts.some((l) => [l.up, l.down].some((e) => e.tier === tier.id && Math.abs(e.at.col - c) <= 1 && Math.abs(e.at.row - r) <= 2));
        if (level(c, r) >= 2 && isWalkable(c, r) && !isSlope(c, r) && tier.base !== "rock" && !byLift && !roads.has(r * STRAT_COLS + c)) {
          // A worked wood's groves come to a tile off the rim, or its ledges would stand bare.
          const back = groves(c, r) ? 1 : 2;
          let rim = false;
          for (let dr = -back; dr <= back; dr++) for (let dc = -back; dc <= back; dc++) rim ||= level(c + dc, r + dr) !== level(c, r) || isSlope(c + dc, r + dr);
          const own = (this.local && districtOf(this.local, c, r)?.trees);
          const odds = own ?? (id === "emberwood" ? 0.3 : id === "crags" && this.local ? 0.16 : id === "crags" || id === "saltreach" ? 0.08 : 0.03);
          const grove = !rim && groves(c, r);
          if (grove) {
            const g = clump(c, r);
            if (r01() < (g > 0.6 ? 0.75 : 0.03)) {
              upright(c, r, () => woodTree(c, r));
              continue;
            }
            if (g > 0.45 && r01() < 0.12) {
              spot(c, r, "prop_stump", PROP.stump!, 0);
              continue;
            }
          } else if (!rim && r01() < odds) {
            // No tree on the Emberwood's walkable high ground, where a tree means a wall: undergrowth instead.
            if (walled) decor("bush", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.8) * CELL, 0.9);
            else if (id === "emberwood") {
              const pick = r01() < 0.55 ? 0 : 1;
              upright(c, r, () => spot(c, r, `bigTree${pick}`, BIG_TREE[pick]!, 0));
            } else if (id === "barrowmoor" || id === "greyfall") upright(c, r, () => spot(c, r, "prop_deadTree", { ...PROP.deadTree!, scale: 0.42 }, 0));
            // The gnomes' rock is bare: boulders and scree on its ledges, no trees.
            // On the mountain, scrub on its lower slopes and boulders above.
            else if (id === "crags" && this.local) upright(c, r, () => decor(level(c, r) <= 2 ? "tree" : "rock", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.75) * CELL, level(c, r) <= 2 ? 1 : 1.3));
            else upright(c, r, () => decor("tree", (c + 0.3 + r01() * 0.4) * CELL, (r + 0.75) * CELL));
            continue;
          }
        }
        if (!isWalkable(c, r) || isSlope(c, r) || isSlope(c, r - 1) || roads.has(r * STRAT_COLS + c)) {
          continue;
        }
        if (this.local && districtOf(this.local, c, r)?.crops) {
          // A planted field: wheat on every tile of every row, two tufts a tile.
          for (const [dx, dy] of [[0.26, 0.6], [0.74, 0.95]] as const) this.track(this.add.image((c + dx) * CELL, (r + dy) * CELL, "wheat").setOrigin(0.5, 52 / 64).setDepth(standing((r + dy) * CELL)));
          continue;
        }
        let edgy = false;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) edgy ||= !isWalkable(c + dc, r + dr);
        const roll = r01();
        const thick = (this.local && districtOf(this.local, c, r)?.decor) ?? 1;
        const chance = (edgy ? 0.2 : 0.05) * (id === "fen" ? 2 : id === "greyfall" ? 0.6 : 1) * thick;
        // Underground, a rock under a wall stands up over its face: none there.
        if (roll < chance && !(tier.base === "rock" && !isWalkable(c, r - 1))) {
          const x = (c + 0.2 + r01() * 0.6) * CELL;
          // On the lip of high ground, kept back from the drop so nothing hangs over the edge.
          const lip = level(c, r + 1) < level(c, r);
          const y = (r + (lip ? 0.35 + r01() * 0.2 : 0.5 + r01() * 0.35)) * CELL;
          // Bones only where the dead lie: the moor, and a room dressed as it; elsewhere underground, bare floor.
          if ((id === "barrowmoor" || tier.base === "rock") && r01() < 0.5) {
            if (id === "barrowmoor" || (this.local && districtOf(this.local, c, r)?.dress === "barrowmoor")) spot(c, r, "prop_bones", PROP.bones!, 0);
          }
          // A stump is too small to read as in the way: scenery, never a block.
          else if (id === "emberwood" && r01() < 0.35) spot(c, r, "prop_stump", PROP.stump!, 0);
          // Nothing grows loose at a wood's edge: a bush there reads as more wall, and is walked through.
          else if (burg && edgy) continue;
          else if (burg && stand(c, r) < 0.85) decor("bush", x, y, 0.6 + clump(c, r) * 0.5);
          else if (roll < chance * 0.6 && tier.base !== "rock") decor("bush", x, y, 0.75);
          // No stone against higher ground's edge, where it reads as stuck to it.
          else if (tier.base !== "rock" && !clearOfHigher(c, r)) continue;
          // Walked over either way; in a tight pass only a pebble, so it does not read as shut.
          else decor("rock", x, y, roomy(c, r) ? 1 : PEBBLE);
        }
      }
    }
  }

  /** Stacks a pile to `n` logs, as many as it holds at most. */
  private heap(pile: LogPile, n: number): void {
    pile.n = Math.min(n, pile.logs.length);
    pile.logs.forEach((l, i) => l.setVisible(i < pile.n));
  }

  private towerArcher(tower: Tower, d: Dweller, flip: boolean): Phaser.GameObjects.Sprite {
    const { idle, anchor } = this.look(d);
    const { x, y, scaleY: scale } = tower;
    // Deck and front rim in source pixels, before the tower is scaled.
    const [deck, rim]: [number, number] = tower.texture.key === "prop_watchtower" ? [84, 94] : [108, 113];
    const bow = this.add.sprite(x, y + (deck - tower.displayOriginY) * scale, idle.key)
      .setOrigin(0.5, anchor).setScale(scale).setDepth(tower.depth + 0.1).setFlipX(flip);
    this.loop(bow, idle.key);
    this.add.image(x, y, tower.texture.key).setOrigin(0.5, tower.originY).setScale(scale)
      .setCrop(0, rim, tower.width, 44).setDepth(tower.depth + 0.2);
    return bow;
  }

  private addProp(p: Placed, base: AtlasTier["base"], towers: Tower[]): void {
    if (p.art === "tree" || p.art === "bush" || p.art === "rock" || p.art === "waterRock") {
      if (p.art === "rock" && base !== "rock" && !clearOfHigher(p.col, p.row)) return;
      // Scenery set by hand, at its feet as the title scene places it.
      const s = addDecor(this, p.art, p.col * CELL, p.row * CELL, p.scale ?? 1, `prop${p.col},${p.row}`);
      if (p.art === "waterRock") s.setDepth(DEPTH.foam);
      this.track(s);
      return;
    }
    const x = (p.col + 0.5) * CELL;
    const y = (p.row + 0.95) * CELL;
    if (p.art.startsWith("sky")) {
      this.track(skyLandmark(this, p.art, x, y));
      if (p.art === "skyVault" && this.local) {
        const stone = this.fireKey(p);
        if (!stored<string[]>(TAKEN, []).includes(stone)) {
          const s = this.track(skyLandmark(this, "skyHoard", x, y));
          this.piles.push({ at: p, gold: 2 * GOLD_STONE, s, stone });
        }
      }
      return;
    }
    if (p.color) {
      const spec = BUILDINGS[p.art as keyof typeof BUILDINGS];
      const building = this.add.image(x, y, this.buildingKey(p)).setOrigin(0.5, spec.anchorY / spec.h).setScale(p.scale ?? 1).setFlipX(p.flip ?? false).setDepth(standing(y));
      const hall = p.art === "tower" && this.arenaOf("sunSentinel");
      if (hall && districtOf(this.local!, p.col, p.row) === this.roomOf(hall) && !remembered(SLAIN).has(hall.boss)) {
        this.towerBows.push(this.towerArcher(building, TOWER_BOW, p.col > hall.inside.col));
      } else if (p.art === "tower") {
        towers.push(building);
      }
      return;
    }
    if (LOGS[p.art]) {
      // The pack's one log stacked, each row up drawn over the row below; a pile starts half full, a store's stack more.
      const logs = LOGS[p.art]!.map(([dx, dy], i) => this.add.image(x + dx, y + dy, "prop_woodPile").setOrigin(0.5, PROP.woodPile!.anchor).setScale(LOG_SCALE[p.art]!).setDepth(standing(y) + i * 0.1));
      const pile: LogPile = { at: { col: Math.round(p.col), row: Math.round(p.row) }, logs, n: 0, stack: p.art === "logStack" };
      this.logPiles.push(pile);
      this.heap(pile, pile.stack ? 8 + Math.floor(Math.random() * 5) : 2 + Math.floor(Math.random() * 3));
      return;
    }
    if (p.art === "sconce") {
      // A torch in its bracket on a crypt wall: a small flame and its pool of light, on the wall behind whoever passes.
      const flame = this.add.sprite(x, y - 30, "fire").setOrigin(0.5, FIRE.anchor).setScale(0.32).setDepth(DEPTH.unit - 1);
      this.loop(flame, "fire");
      this.track(flame);
      const glow = this.add.image(x, y - 40, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb870).setAlpha(0.45).setScale(0.8).setDepth(this.lightDepth());
      this.tweens.add({ targets: glow, alpha: 0.6, duration: 700 + Math.random() * 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      return;
    }
    if (p.art === "steam") {
      // Warm water breathing: a puff of steam off it now and then, rising and gone.
      const [x0, y0] = [p.col * CELL, (p.row + 0.4) * CELL];
      this.time.addEvent({
        delay: 650,
        loop: true,
        callback: () => {
          const puff = this.add.image(x0 + Phaser.Math.Between(-40, 40), y0, `cloud${Phaser.Math.Between(1, 8)}`).setScale(0.12).setAlpha(0.6).setDepth(DEPTH.clouds - 2);
          this.tweens.add({ targets: puff, y: y0 - 90, scale: 0.3, alpha: 0, duration: 2600, ease: "Sine.easeOut", onComplete: () => puff.destroy() });
        },
      });
      return;
    }
    if (p.art === "flame") {
      // A fire on bare ground, no stones round it and no rest by it: only its light.
      const flame = this.add.sprite(x, y, "fire").setOrigin(0.5, FIRE.anchor).setScale(0.32).setDepth(standing(y));
      this.loop(flame, "fire");
      this.track(flame);
      const glow = this.add.image(x, y - 12, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb870).setAlpha(0.45).setScale(0.8).setDepth(this.lightDepth());
      this.tweens.add({ targets: glow, alpha: 0.6, duration: 700 + Math.random() * 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      return;
    }
    // On an area map a gold stone is gold to pick up, once: taken, it is gone for good.
    const stone = p.art === "goldStone" && this.local ? this.fireKey(p) : undefined;
    if (stone && stored<string[]>(TAKEN, []).includes(stone)) return;
    const spec = PROP[p.art]!;
    const key = `prop_${p.art}`;
    const s = this.add
      .sprite(x, y, key, p.frame ?? 0)
      .setOrigin(0.5, spec.anchor)
      .setScale((p.scale ?? 1) * (spec.scale ?? 1))
      .setFlipX(p.flip ?? false)
      .setDepth(p.art === "boat" || p.art === "pirateTowerWater" ? DEPTH.foam + 2 : standing(y));
    if (p.art === "brazierLit") {
      const flame = this.add.sprite(x, y - 50, "fire").setOrigin(0.5, FIRE.anchor).setScale(0.38).setDepth(standing(y) + 0.1);
      this.loop(flame, "fire");
      this.track(flame);
      const glow = this.add.image(x, y - 56, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb870).setAlpha(0.3).setScale(0.7).setDepth(this.lightDepth());
      this.tweens.add({ targets: glow, alpha: 0.42, duration: 700 + Math.random() * 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    if (p.art === "watchtower") towers.push(s);
    // A dead troll lies as his last frame; a hut keeps its variant; the rest move.
    if (p.art === "trollDead") s.setFrame(this.textures.get(key).frameTotal - 2);
    else if (p.frame === undefined && ["cave", "fishHut", "pirateTowerWater", "boat", "goldMine"].includes(p.art)) this.loop(s, key);
    // Gold glints now and then, as the pack's highlight sheets play it, each stone at its own moment.
    else if (p.art === "goldStone" || p.art.startsWith("ore")) {
      if (!this.anims.exists(`${key}_glint`)) this.anims.create({ key: `${key}_glint`, frames: this.anims.generateFrameNumbers(key), frameRate: 10, repeat: -1, repeatDelay: 3000 });
      s.playAfterDelay(`${key}_glint`, Math.random() * 3600);
    }
    // Gold in the rock of the Underneath glows.
    const shine = p.art === "goldStone" && base === "rock" ? this.add.image(x, y - 20, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe27a).setAlpha(0.5).setScale(0.9).setDepth(DEPTH.clouds - 2) : null;
    this.track(s);
    if (stone) this.piles.push({ at: { col: p.col, row: p.row }, gold: GOLD_STONE, s, stone, ...(shine && { shine }) });
  }

  /** A fence pen: corners, rails and posts from the kit's 4x3 tile sheet. */
  private fence(col: number, row: number, w: number, h: number, gate?: number, gateW?: number): Phaser.GameObjects.Image[] {
    const made: Phaser.GameObjects.Image[] = [];
    /** One tile of the sheet; `crop` keeps only part of the frame, so an end piece shows no rail running off into nothing. */
    const piece = (c: number, r: number, frame: number, crop?: [number, number, number, number]): void => {
      const y = (r + 1) * CELL;
      const img = this.add.image(c * CELL + CELL / 2, y, "fence", frame).setOrigin(0.5, 1).setDepth(standing(y));
      if (crop) img.setCrop(...crop);
      made.push(img);
    };
    // The sheet is a pen's parts: corners, rails, sides. A straight run takes its ends from the corners, cut down to the
    // post and the rail that carries on along the run; a lone post is an end piece cut down to the post alone.
    if (w === 1 && h === 1) {
      piece(col, row, 10, [0, 0, 44, 64]);
      return made;
    }
    if (w === 1) {
      for (let r = row; r < row + h; r++) piece(col, r, r === row ? 0 : r === row + h - 1 ? 8 : 4, r === row || r === row + h - 1 ? [0, 0, 44, 64] : undefined);
      return made;
    }
    if (h === 1) {
      for (let c = col; c < col + w; c++) piece(c, row, c === col ? 0 : c === col + w - 1 ? 3 : 1 + (c % 2), c === col || c === col + w - 1 ? [0, 0, 64, 54] : undefined);
      return made;
    }
    for (let c = col; c < col + w; c++) {
      const first = c === col;
      const last = c === col + w - 1;
      piece(c, row, first ? 0 : last ? 3 : 1 + (c % 2));
      // The sheet's bottom row is a gate, each middle piece stopping at its post: a closed run takes the top's rails.
      const shut = (k: number) => !inGate({ col, gate, gateW }, k);
      // A corner beside the gate keeps its post but not the rail that would run on across the opening.
      if (shut(c)) piece(c, row + h - 1, first ? 8 : last ? 11 : !shut(c + 1) ? 9 : !shut(c - 1) ? 10 : 1 + (c % 2), first && !shut(c + 1) ? [0, 0, 50, 64] : last && !shut(c - 1) ? [16, 0, 48, 64] : undefined);
    }
    for (let r = row + 1; r < row + h - 1; r++) {
      piece(col, r, 4);
      piece(col + w - 1, r, 7);
    }
    return made;
  }

  /** A barred crossing on the tier overview. */
  private gatehouse(kind: GateKind, cells: readonly Cell[]): void {
    if (cells.length === 0) return;
    if (kind === "open" || kind === "high") return;
    const cols = cells.map((c) => c.col);
    const rows = cells.map((c) => c.row);
    const wide = Math.max(...cols) - Math.min(...cols) > Math.max(...rows) - Math.min(...rows);
    const mid = cells[Math.floor(cells.length / 2)]!;
    // The gate line runs at right angles to the way: the strip's long axis is the way's, its middle the gate.
    const across = wide ? cells.filter((c) => c.col === mid.col).map((c) => c.row) : cells.filter((c) => c.row === mid.row).map((c) => c.col);
    const [lo, hi] = [Math.min(...across), Math.max(...across)];
    const x = wide ? (mid.col + 0.5) * CELL : ((lo + hi + 1) / 2) * CELL;
    const y = wide ? (hi + 1) * CELL : (mid.row + 1) * CELL;
    const k = Phaser.Math.Clamp((hi - lo + 1) / 3, 0.85, 1.2);
    this.track(this.add.image(x, y, "gateClosed").setOrigin(0.5, 1).setScale(k).setDepth(standing(y - CELL / 2)));
  }

  /** Keep the glow under the cave light so it doesn't stain dark rock and water. */
  private lightDepth(): number {
    if (this.local?.base === "rock") return DEPTH.unit - 3;
    return this.local?.area === "emberwood" ? DEPTH.unit - 1 : DEPTH.clouds - 2;
  }

  /** A bonfire: flames, a warm light that breathes, and stones round it. Unlit, cold logs in the ring until E lights it. */
  private bonfire(f: Cell, unlit = false, rest = false): void {
    const x = (f.col + 0.5) * CELL;
    const y = (f.row + 0.8) * CELL;
    // In the Deeps the camps burn ghost-green, corpse-candles; a bonfire to rest at burns as any other.
    const ghost = !rest && this.local && savedCell(this.local, f).area === "deeps";
    // The Ingle's first is the great one: a pit ringed in the pack's own rocks, logs across it, three flames.
    const at = this.local && savedCell(this.local, f);
    const great = !!at && `${at.area}:${at.col},${at.row}` === INGLE_FIRES[0];
    const size = great ? 2 : 1;
    const glow = this.add.image(x, y - 24, "glow").setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55 / size).setScale(1.3 * size).setDepth(this.lightDepth());
    if (ghost) glow.setTint(0x7cf0b0);
    const breathe = (): void => void this.tweens.add({ targets: glow, scale: 1.5 * size, alpha: 0.75 / size, duration: 900 + Math.random() * 400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    for (let i = 0; i < 5 && !great; i++) {
      const a = (i / 5) * Math.PI * 2;
      this.add.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 12, 16, 10, 0x8b8f99).setStrokeStyle(2, 0x3a3f4a).setDepth(standing(y) - 1);
    }
    if (great) {
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) / 12) * Math.PI * 2;
        addDecor(this, "rock", x + Math.cos(a) * 74, y + Math.sin(a) * 40, i % 3 ? 0.8 : 1, `hearth${i}`);
      }
      for (const [dx, dy, a] of [[-24, 6, 0.3], [24, 6, -0.9], [0, 12, -0.3]] as const) this.add.image(x + dx, y + dy, "log").setRotation(a).setDepth(standing(y) - 1);
      for (const dx of [-26, 26]) this.loop(this.add.sprite(x + dx, y + 2, "fire").setOrigin(0.5, FIRE.anchor).setScale(0.7).setDepth(standing(y)), "fire");
    }
    const fire = this.add.sprite(x, y, "fire").setOrigin(0.5, FIRE.anchor).setScale(great ? 1 : 0.7).setDepth(standing(y));
    if (ghost) fire.setTint(0x8cffc0);
    this.loop(fire, "fire");
    // Tracked at full size, so the culling bounds hold once it is lit.
    this.track(fire);
    if (!unlit) return breathe();
    // Hidden by alpha, not visibility: the culling sets visibility every frame.
    fire.setAlpha(0).setScale(0.1);
    glow.setAlpha(0);
    const logs = [-0.45, 0.45].map((a) => this.add.image(x, y - 2, "log").setRotation(a).setScale(0.55).setTint(0x6a5444).setDepth(standing(y) - 1));
    this.unlit.set(this.fireKey(f), () => {
      if (!this.anims.exists("kindle_once")) this.anims.create({ key: "kindle_once", frames: this.anims.generateFrameNumbers("kindle"), frameRate: 9, repeat: 0 });
      const burst = this.add.sprite(x, y + 4, "kindle").setOrigin(0.5, 0.9).setScale(2.2).setDepth(standing(y) + 1);
      if (ghost) burst.setTint(0x8cffc0);
      burst.play("kindle_once").once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => burst.destroy());
      this.tweens.add({ targets: logs, alpha: 0, duration: 900, delay: 400, onComplete: () => logs.forEach((l) => l.destroy()) });
      this.tweens.add({ targets: fire, alpha: 1, scale: 0.7, duration: 1300, delay: 300, ease: "Back.easeOut" });
      this.tweens.add({ targets: glow, alpha: 0.55, scale: { from: 0.4, to: 1.3 }, duration: 1300, delay: 300, ease: "Sine.easeOut", onComplete: breathe });
      // Told as a new area is, in the big banner over the screen.
      this.time.delayedCall(500, () => (play(LIT), this.relight?.(), this.hooks.onHerald?.("Bonfire Lit")));
    });
  }

  /** A bonfire's key in KINDLED: `area:col,row`. */
  private fireKey(f: Cell): string {
    const { area, col, row } = savedCell(this.local!, f);
    return `${area}:${col},${row}`;
  }

  /** E at an unlit bonfire: it catches, and the map can travel to it. Resting there is the next E. */
  private kindle(fire: Cell): void {
    const key = this.fireKey(fire);
    remember(KINDLED, remembered(KINDLED).add(key));
    this.unlit.get(key)?.();
    this.unlit.delete(key);
    if (this.local!.area === "harbour" && !this.flags.has("embersGiven")) this.giveEmbers();
  }

  /** Ferrow's embers, off the Harbour's fire just lit: carried full, and the note on R set down beside it. */
  private giveEmbers(): void {
    this.flag("embersGiven");
    // Known at once, not on the next entry: Ferrow, met after, never asks for a fire already lit.
    this.seen.add("embersGiven");
    this.flasks = maxFlasks();
    this.hooks.onFlasks?.(this.flasks, maxFlasks());
    this.herald("Embers gained", 1500);
    for (const n of this.local!.notes ?? []) {
      if (!HEAL_NOTE.test(n.text) || this.notes.some((o) => o.at.col === n.at.col && o.at.row === n.at.row)) continue;
      this.notes.push(n);
      this.addNote(n);
    }
  }

  /**
   * An area map's exit: a lift's shaft of light or a well's dark mouth when it
   * goes up or down a tier, else a sign at the map's edge naming where the road goes.
   */
  private exitMark(e: Exit): void {
    const x = (e.at.col + 0.5) * CELL;
    const y = (e.at.row + 0.8) * CELL;
    const area = savedCell(this.local!, e.at).area;
    const ground = DEPTH.ground + 1;
    if (e.kind === "drop" && this.local!.area === "harbour") {
      // The Lookout Hill's cave is the way down: the map places it.
    } else if (e.kind === "drop") {
      // A sinkhole: the fen's black water drawing down into the ground, ringed in reed, a slow ripple on it.
      this.add.ellipse(x, y, 136, 62, 0x0e2226).setStrokeStyle(5, 0x2e4c3c).setDepth(ground);
      const ripple = this.add.ellipse(x, y, 70, 30).setStrokeStyle(2, 0x5a8a8a, 0.7).setDepth(ground + 1);
      this.tweens.add({ targets: ripple, scaleX: 0.3, scaleY: 0.3, alpha: 0, duration: 2600, repeat: -1, ease: "Sine.easeIn" });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        this.track(addDecor(this, "bush", x + Math.cos(a) * 78, y + Math.sin(a) * 38, 0.8, `sink${i}`));
      }
    } else if (e.name === "The Boat") {
      // A boat crossing: the map moors the boat itself in the water beside it, so nothing more is drawn.
    } else if ((e.name === "The Sisters' Stair" && area === "burg") || (e.kind === "lift" && area === "fen")) {
      this.track(this.add.image(x, y, "exitSteps").setOrigin(0.5, 0.75).setDepth(ground));
    } else if (e.name.includes("Lift")) {
      this.addHoist(e);
    } else if (e.kind === "lift") {
      // The Throne Stair and the surface cave already have a keep or a cave.
      if (area === "shellisle" || area === "barrow") this.exitGate(e);
    } else if (e.name.includes("Ladder")) {
      // One ladder for both its ends, drawn from the top one: hauled up on the rim till it is kicked down to the foot.
      if (!e.opens) return;
      const up = !this.flags.has(e.opens as WorldFlag);
      this.track(this.add.image(x, (e.at.row + 1.15) * CELL, up ? "ladderUp" : "ladderDown").setOrigin(0.5, 0).setDepth(standing((e.at.row + 1.15) * CELL)));
    } else if (this.inward(e) === "door") {
      return;
    } else if (this.inward(e)) {
      if (this.hasGate(e)) this.exitGate(e);
      else this.archway(e);
    } else {
      // A road on into the next land has no door: a lit post either side of its last tile, or just outside a way too
      // narrow for them, and a rail across it while it is barred.
      const way = this.doorway(e);
      const [a, b] = [way[0]!, way[way.length - 1]!];
      if (barred(e, this.local!.area)) this.exitBars.push({ exit: e, rail: this.fence(a.col, a.row, b.col - a.col + 1, b.row - a.row + 1) });
      const [dc, dr] = [Math.sign(b.col - a.col), Math.sign(b.row - a.row)];
      const ends = way.length >= 3 ? [a, b] : [{ col: a.col - dc, row: a.row - dr }, { col: b.col + dc, row: b.row + dr }];
      for (const c of ends) this.torchPost(c);
    }
  }

  private hasGate(e: Exit): boolean {
    return e.kind === "locked" || e.kind === "gate" || e.name === "Ring Gate" || e.name === "The Ingle" || !!(e.shut || e.keys?.length || e.guard);
  }

  private exitGate(e: Exit): void {
    const { col, row } = e.at;
    const area = savedCell(this.local!, e.at).area;
    const moor = e.name === "Moor Gate" && area === "harbour";
    const x = (col + 0.5) * CELL;
    // Tunnel mouths meet the north wall. On exposed causeways the whole arch must fit on land.
    const tunnel = e.name === "The Ingle" || e.name === "The Sisters' Stair" || e.name === "Ring Gate" || (area === "barrow" && e.name === "The King's Stair");
    const shore = e.name === "Grey Gate" || e.name === "The Postern" || e.name === "The Gilded Span";
    let foot = row + 0.75;
    if (moor || tunnel) foot = row;
    else if (area === "shellisle") foot = row + 0.25;
    else if (area === "barrow" && e.to === "barrowmoor") foot = row + 1.75;
    else if (shore) foot = row + 1;
    const y = foot * CELL;
    const key = barred(e, this.local!.area) ? "gateClosed" : "gateOpen";
    this.track(this.add.image(x, y, key).setOrigin(0.5, 0.92).setScale(shore ? 0.7 : 0.75).setDepth(standing(y - CELL / 8)));
  }

  /** What a way out goes into: a building's door, or an arch cut in the rock over it; none where a road walks on. */
  private inward(e: Exit): "door" | "arch" | undefined {
    const { col, row } = e.at;
    const door = this.local!.props.some((p) => ["castle", "tower", "monastery"].includes(p.art) && footprint(p).some((c) => c.col === col && c.row === row - 1));
    if (door) return "door";
    const rock = this.local!.base === "rock" || Math.max(level(col, row - 2), level(col, row + 1)) > level(col, row);
    return rock ? "arch" : undefined;
  }

  /** The way a road out leads: along it, to the side its ground ends first. */
  private outward(e: Exit): readonly [number, number] {
    const way = this.doorway(e);
    const sides = way[0]!.col === way[way.length - 1]!.col ? ([[-1, 0], [1, 0]] as const) : ([[0, -1], [0, 1]] as const);
    const ends = ([dc, dr]: readonly [number, number]): number => {
      let n = 1;
      while (n < 12 && isWalkable(e.at.col + dc * n, e.at.row + dr * n)) n++;
      return n;
    };
    return ends(sides[0]) <= ends(sides[1]) ? sides[0] : sides[1];
  }

  /** The rails come off every road a kill or a flag has just opened. */
  private openRoads(): void {
    const open = this.exitBars.filter((b) => !barred(b.exit, this.local?.area));
    this.exitBars = this.exitBars.filter((b) => !open.includes(b));
    for (const s of open.flatMap((b) => b.rail)) this.tweens.add({ targets: s, alpha: 0, y: s.y + 8, duration: 500, ease: "Sine.easeIn", onComplete: () => s.destroy() });
  }

  /** A gatepost from the pack's fence with a torch burning on it. */
  private torchPost(c: Cell): void {
    this.fence(c.col, c.row, 1, 1);
    const [x, y] = [(c.col + 0.5) * CELL, (c.row + 1) * CELL];
    const flame = this.add.sprite(x, y - 58, "fire").setOrigin(0.5, FIRE.anchor).setScale(0.3).setDepth(standing(y) + 1);
    this.loop(flame, "fire");
    this.track(flame);
    const glow = this.add.image(x, y - 66, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb870).setAlpha(0.4).setScale(0.7).setDepth(DEPTH.clouds - 2);
    this.tweens.add({ targets: glow, alpha: 0.55, duration: 700 + Math.random() * 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  /** A stair or postern cut in the rock: a low arch, a draught threading out of it one wisp at a time; dark and grey while
   *  the way is barred, candle-lit and gold once open. */
  private archway(e: Exit): void {
    const x = (e.at.col + 0.5) * CELL;
    // An arch just past a table's back edge stands over the lip, hiding the edge's line behind it.
    const y = (e.at.row + (level(e.at.col, e.at.row + 1) > level(e.at.col, e.at.row) ? 1.3 : 0.95)) * CELL;
    const lit = !barred(e, this.local?.area);
    const [w, h] = [0.62 * CELL, 1.15 * CELL];
    const arch = this.add.graphics().setDepth(standing(y) - 1);
    const radius = { tl: w / 2, tr: w / 2, bl: 0, br: 0 };
    arch.fillStyle(0x0e1218, 1).fillRoundedRect(x - w / 2, y - h, w, h, radius);
    arch.lineStyle(5, 0x161c2e, 1).strokeRoundedRect(x - w / 2, y - h, w, h, radius);
    if (lit) {
      const glow = this.add.image(x, y - h * 0.45, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb870).setAlpha(0.5).setScale(0.6).setDepth(standing(y));
      this.tweens.add({ targets: glow, alpha: 0.7, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    if (!this.anims.exists("fogPuff_fade")) this.anims.create({ key: "fogPuff_fade", frames: this.anims.generateFrameNumbers("fogPuff"), frameRate: 9, repeat: 0 });
    const incense = this.time.addEvent({
      delay: lit ? 700 : 1300,
      loop: true,
      callback: () => {
        if (!arch.active) return void incense.remove();
        const [sx, sy] = [x + (Math.random() - 0.5) * w * 0.5, y - h * 0.35];
        const wisp = this.add.sprite(sx, sy, "fogPuff", 0).setScale(0.45).setTint(lit ? 0xf3d9a6 : 0xb8b4ae).setAlpha(lit ? 0.7 : 0.45).setDepth(standing(y) + 1);
        wisp.play("fogPuff_fade");
        this.tweens.add({ targets: wisp, y: sy - 46, x: sx + (Math.random() - 0.5) * 20, scale: 0.7, duration: 1600, onComplete: () => wisp.destroy() });
      },
    });
  }

  /** The cells a gate spans: the walkable run on the exit's own level across the narrower way through it, so it fills the
   *  opening edge to edge and never hangs over water or cliff; open ground on both axes keeps three tiles, as before. */
  private doorway(e: Exit): Cell[] {
    const MAX = 4;
    const lv = level(e.at.col, e.at.row);
    const open = (c: Cell): boolean => isWalkable(c.col, c.row) && !isSlope(c.col, c.row) && level(c.col, c.row) === lv;
    const run = (dc: number, dr: number): Cell[] => {
      const cells = [e.at];
      for (const s of [-1, 1]) {
        for (let i = 1; i <= MAX; i++) {
          const c = { col: e.at.col + dc * s * i, row: e.at.row + dr * s * i };
          if (!open(c)) break;
          cells.push(c);
        }
      }
      return cells.sort((a, b) => a.col - b.col || a.row - b.row);
    };
    const [rowRun, colRun] = [run(1, 0), run(0, 1)];
    const wide = 2 * MAX + 1;
    if (rowRun.length < colRun.length && rowRun.length < wide) return rowRun;
    if (colRun.length < rowRun.length && colRun.length < wide) return colRun;
    const { dir } = this.crossing(e);
    const across = dir === "left" || dir === "right";
    if ((across ? colRun : rowRun).length < wide) return across ? colRun : rowRun;
    return [-1, 0, 1].map((i) => (across ? { col: e.at.col, row: e.at.row + i } : { col: e.at.col + i, row: e.at.row }));
  }

  /** After the Souls games' fog gates, from the pack's own dust: a bank of its white puffs packed close across the way,
   *  breathing, and now and then a wisp lifting off it and coming apart through the sheet's own frames. */
  private fogVeil(cells: readonly Cell[]): Phaser.GameObjects.Sprite[] {
    const made: Phaser.GameObjects.Sprite[] = [];
    for (const c of cells) {
      for (let j = 0; j < 4; j++) {
        const x = (c.col + 0.22 + (j % 2) * 0.56) * CELL + (Math.random() - 0.5) * 10;
        const y = (c.row + 0.3 + Math.floor(j / 2) * 0.45) * CELL;
        const puff = this.add.sprite(x, y, "fogPuff", 0).setScale(1.25 + Math.random() * 0.3).setTint(0xf2f0ea).setAlpha(0.94).setDepth(standing(y + 0.5 * CELL));
        this.tweens.add({ targets: puff, scale: puff.scale * 1.08, x: x + (Math.random() - 0.5) * 10, duration: 1400 + Math.random() * 1200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        made.push(puff);
      }
    }
    if (!this.anims.exists("fogPuff_fade")) this.anims.create({ key: "fogPuff_fade", frames: this.anims.generateFrameNumbers("fogPuff"), frameRate: 9, repeat: 0 });
    const wisps = this.time.addEvent({
      delay: 650,
      loop: true,
      callback: () => {
        if (!made[0]?.active) return void wisps.remove();
        const c = cells[Math.floor(Math.random() * cells.length)]!;
        const [x, y] = [(c.col + 0.2 + Math.random() * 0.6) * CELL, (c.row + 0.3) * CELL];
        const wisp = this.add.sprite(x, y, "fogPuff", 0).setTint(0xf2f0ea).setAlpha(0.85).setDepth(standing(y + 0.6 * CELL));
        wisp.play("fogPuff_fade");
        this.tweens.add({ targets: wisp, y: y - 34, x: x + (Math.random() - 0.5) * 24, duration: 1100, onComplete: () => wisp.destroy() });
      },
    });
    return made;
  }

  /** The standing stones here and what each calls up: every boss in the playtest, in the Ingle only those already felled. */
  private halls(): Hall[] {
    // The Ingle's map is framed three tiles deep.
    return this.local?.area === "ingle" ? SANCTUARIES.map((s) => ({ ...s, stone: { col: s.stone.col + 3, row: s.stone.row + 3 } })) : [];
  }

  /** The Proving Ground's stones: a rune cut in each face, lit in its land's colour, its light on the grass and
   *  motes off it, between two small stones with a ring of pebbles laid before them. */
  private lightStone({ name, stone }: Hall): void {
    const size = 6;
    const { colour, cut } = RUNE[name];
    const [x, y] = [(stone.col + 0.5) * CELL, (stone.row + 1.45) * CELL];
    const depth = standing((stone.row + 2) * CELL) - 1;
    for (const [dx, dy, k] of [[-0.85, 0.5, 0.9], [0.85, 0.5, 0.9], [-1.4, 1, 0.4], [-0.85, 1.4, 0.4], [0, 1.55, 0.4], [0.85, 1.4, 0.4], [1.4, 1, 0.4]] as const)
      addDecor(this, "rock", x + dx * CELL, y + dy * CELL, k, `stone${name}${dx}`);
    // Under the rune, whose colour it would wash out.
    const glow = this.add.image(x, y, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(colour).setAlpha(0.3).setScale(1.1).setDepth(depth);
    this.tweens.add({ targets: glow, alpha: 0.5, duration: 1700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    const rune = this.add.graphics().setDepth(depth);
    cut.forEach((line, r) => [...line].forEach((ch, c) => {
      if (ch !== "#") return;
      const [px, py] = [x + (c - 2.5) * size, y + (r - 3) * size];
      rune.fillStyle(0x16202c).fillRect(px - size / 2, py - size / 2, size * 2, size * 2);
    }));
    const lit = this.add.graphics().setDepth(depth);
    cut.forEach((line, r) => [...line].forEach((ch, c) => ch === "#" && lit.fillStyle(colour).fillRect(x + (c - 2.5) * size, y + (r - 3) * size, size, size)));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let i = 0; i < 6; i++) {
      const mote = this.add.rectangle(x + (i - 2.5) * 15, y + 14, 4, 4, colour).setDepth(depth).setAlpha(0);
      this.tweens.add({ targets: mote, y: y - 70 - (i % 3) * 14, alpha: { from: 0.9, to: 0 }, duration: 2300 + i * 170, delay: i * 420, repeat: -1 });
    }
  }

  /** Creatures and knights, idle at their spot or walking their beat. */
  private addDweller(d: Dweller, posts: ReadonlySet<string>, towers: readonly Tower[]): void {
    if (this.local && FOES[d.kind]) {
      if (!this.slain(d)) this.addFoe(d);
      return;
    }
    const look = this.look(d);
    const x = (d.col + 0.5) * CELL;
    const y = (d.row + 0.75) * CELL;
    if (d.perch && d.kind === "archer") {
      // The fitter can shift a tower one row from its authored post.
      const tower = towers.find((t) => t.x === x && Math.abs(t.y - (d.row + 0.7) * CELL) <= CELL);
      if (tower) {
        this.towerArcher(tower, d, d.flip ?? Math.random() < 0.3);
        return;
      }
    }
    const s = this.add.sprite(x, y - (d.perch ?? 0) * CELL, look.idle.key).setOrigin(0.5, look.anchor).setScale(look.scale).setDepth(look.swim ? DEPTH.foam + 2 : standing(y));
    s.setFlipX(d.flip ?? Math.random() < 0.3);
    this.loop(s, look.idle.key);
    if (look.fly) {
      // Hover: bob, and drift about the spot.
      this.tweens.add({ targets: s, y: y - 70, duration: 1100 + Math.random() * 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      this.tweens.add({ targets: s, x: x + (Math.random() < 0.5 ? -1 : 1) * 90, duration: 3000 + Math.random() * 2000, yoyo: true, repeat: -1, ease: "Sine.easeInOut", onYoyo: () => s.toggleFlipX(), onRepeat: () => s.toggleFlipX() });
      if (look.move) this.loop(s, look.move.key);
      this.track(s, 160);
      return;
    }
    if (!look.swim && !d.perch) this.walkers.push(s);
    // A walker keeps to the ground it can walk: round the cliffs, up and down only by the stairs, in and out of a pen by its gate.
    // A beat may end against a wall, as it was laid.
    const found = d.to && !look.swim ? findPath({ col: d.col, row: d.row }, d.to, (c) => posts.has(`${c.col},${c.row}`) && !(c.col === d.to!.col && c.row === d.to!.row)) : null;
    // A beat that only goes the long way round, down one stair and up another, is not walked: it stays at its post.
    const route = found && d.to && found.length <= 2 * (Math.abs(d.to.col - d.col) + Math.abs(d.to.row - d.row)) + 8 ? found : null;
    const cells = route ? [{ col: d.col, row: d.row }, ...route] : d.to && look.swim ? [{ col: d.col, row: d.row }, d.to] : [];
    const points = cells.map((c) => ({ x: (c.col + 0.5) * CELL, y: (c.row + 0.75) * CELL }));
    const reach = points.reduce((m, p) => Math.max(m, Math.abs(p.x - x), Math.abs(p.y - y)), 0);
    // The woodyard's carrier goes anywhere in the area.
    const carrier = d.act === "carry" && !d.to;
    this.track(s, carrier ? 200 * CELL : points.length > 1 ? reach + 64 : 0);
    if (points.length < 2 && !carrier) return;
    const speed = look.swim ? 45 : 80;
    const go = (way: { x: number; y: number }[], move: string | undefined, done: () => void): void => {
      if (move) this.loop(s, move);
      this.tweens.chain({
        targets: s,
        tweens: way.slice(1).map((to, i) => ({
          x: to.x,
          y: to.y,
          duration: (Phaser.Math.Distance.Between(way[i]!.x, way[i]!.y, to.x, to.y) / speed) * 1000,
          onStart: () => to.x !== way[i]!.x && s.setFlipX(to.x < way[i]!.x),
          onUpdate: () => !look.swim && s.setDepth(standing(s.y)),
        })),
        onComplete: done,
      });
    };
    const { work, haul } = look;
    const toPoint = (c: Cell): { x: number; y: number } => ({ x: (c.col + 0.5) * CELL, y: (c.row + 0.75) * CELL });
    if (d.act === "drill" && work) {
      // Mustered all at once on the same clock: out to the drill spot, the blow practised at half pace, back to idle.
      const muster = (): void =>
        void this.time.delayedCall(DRILL_EVERY - (this.time.now % DRILL_EVERY) + Math.random() * 600, () =>
          go(points, look.move?.key, () => {
            s.setFlipX(d.flip ?? false);
            this.loop(s, work.key);
            s.anims.timeScale = 0.5;
            if (this.time.now > this.drillUntil) {
              this.drillUntil = this.time.now + DRILL_FOR;
              this.time.addEvent({ delay: 3200, startAt: 3200, repeat: 2, callback: () => this.clash(s) });
            }
            this.time.delayedCall(DRILL_FOR, () => {
              s.anims.timeScale = 1;
              go([...points].reverse(), look.move?.key, () => (this.loop(s, look.idle.key), muster()));
            });
          }),
        );
      muster();
      return;
    }
    if (carrier && work && haul) {
      // The woodyard's carrier: waits at the yard's office till a pile somewhere is full, walks to it, loads all but a
      // couple of logs, carries them to the pen's gate onto the stack, and goes back to the office to report.
      const home = { col: d.col, row: d.row };
      const yard = this.logPiles.filter((p) => p.stack && tileDistance(p.at, home) <= 7);
      let here: Cell = home;
      const route = (to: Cell): { x: number; y: number }[] | null => {
        const path = findPath(here, to, (c) => posts.has(`${c.col},${c.row}`) && !(c.col === to.col && c.row === to.row));
        return path && [toPoint(here), ...path.map(toPoint)];
      };
      const walkTo = (to: Cell, move: string | undefined, done: () => void): boolean => {
        const way = route(to);
        if (!way) return false;
        go(way, move, () => {
          here = to;
          done();
        });
        return true;
      };
      const wait = (): void => void this.time.delayedCall(2000, check);
      const check = (): void => {
        const full = this.logPiles.find((p) => !p.stack && p.n >= p.logs.length);
        const at = full && { col: full.at.col, row: full.at.row + 1 };
        const ok = full && at && walkTo(at, look.move?.key, () => {
          this.loop(s, work.key);
          this.time.delayedCall(1200, () => {
            const load = full.n - 2;
            this.heap(full, 2);
            if (!walkTo(yard[0] ? { col: yard[0].at.col, row: yard[0].at.row + 1 } : home, haul.key, () => {
              const lowest = [...yard].sort((a, b) => a.n - b.n)[0];
              if (lowest) this.heap(lowest, lowest.n + load);
              this.loop(s, work.key);
              this.time.delayedCall(800, () => walkTo(home, look.move?.key, () => (this.loop(s, look.idle.key), wait())) || wait());
            })) wait();
          });
        });
        if (!ok) wait();
      };
      wait();
      return;
    }
    if (work && haul && d.to && !d.returnAct && d.act !== "carry") {
      const inside = d.act ? PAWN_ACT[d.act]?.inside : false;
      // A woodcutter: out to its tree, chop while it shakes, the logs carried home, a rest, and out again.
      const [tx, ty] = [(d.to.col + (d.flip ? -0.375 : 1.375)) * CELL, (d.to.row + 0.6) * CELL];
      const tree = this.children.list.find((o): o is Phaser.GameObjects.Sprite => o instanceof Phaser.GameObjects.Sprite && Math.abs(o.x - tx) < 1 && Math.abs(o.y - ty) < 1);
      const grown = tree && { key: tree.texture.key, origin: tree.originY };
      // Felled, a tree is left its own stump (Stump 3 is Tree3's), its foot 64px lower in a frame 64px taller.
      const fallen = (): void => void (tree && grown && tree.stop().setTexture(`stump${grown.key.slice(-1)}`).setOrigin(0.5, (grown.origin * 192 + 64) / 256));
      const trip = (): void => {
        if (tree && grown && tree.texture.key !== grown.key) {
          // A new tree grows only where no one is looking; till then the woodcutter rests.
          if (this.active.worldView.contains(tree.x, tree.y)) return void this.time.delayedCall(3000, trip);
          tree.setTexture(grown.key).setOrigin(0.5, grown.origin).play(`${grown.key}_anim`);
        }
        go(points, look.move?.key, () => {
          s.setFlipX(d.flip ?? false);
          this.loop(s, work.key);
          s.anims.setProgress(0);
          // The axe lands on the third of six frames at 9 a second: the tree shakes on each blow.
          const shake = tree && this.tweens.add({ targets: tree, angle: 2, delay: 222, duration: 110, yoyo: true, repeat: -1, repeatDelay: 445 });
          // A digger works out of sight, in through its mine's door.
          if (inside) this.tweens.add({ targets: s, alpha: 0, duration: 300 });
          this.time.delayedCall(5000 + Math.random() * 3000, () => {
            shake?.remove();
            tree?.setAngle(0);
            fallen();
            if (inside) this.tweens.add({ targets: s, alpha: 1, duration: 300 });
            // Home to a spot a little off the last, so those at one door never stand on a grid.
            const back = [...points].reverse();
            const home = back.at(-1)!;
            back[back.length - 1] = { x: home.x + (Math.random() - 0.5) * 0.6 * CELL, y: home.y + (Math.random() - 0.5) * 0.4 * CELL };
            go(back, haul.key, () => {
              // The logs onto the nearest pile by the door.
              const pile = this.logPiles.filter((p) => !p.stack && tileDistance(p.at, d) <= 4).sort((a, b) => tileDistance(a.at, d) - tileDistance(b.at, d))[0];
              if (pile) this.heap(pile, pile.n + 1);
              s.setFlipX(Math.random() < 0.5);
              this.loop(s, look.idle.key);
              this.time.delayedCall(2000 + Math.random() * 2000, trip);
            });
          });
        });
      };
      this.time.delayedCall(Math.random() * 3000, trip);
      return;
    }
    // Routed porters collect at a fixed stop, not at whichever log pile fills first.
    const walk = (way: { x: number; y: number }[], returning = false): void =>
      go(way, returning && haul ? haul.key : look.move?.key, () => {
        this.loop(s, !returning && work ? work.key : look.idle.key);
        this.time.delayedCall(1500 + Math.random() * 3000, () => walk([...way].reverse(), !returning));
      });
    this.time.delayedCall(Math.random() * 3000, () => walk(points));
  }

  /** The light over each area, soft across the water between: one texel a tile, multiplied in. Rock is near black. */
  private mood(tier: AtlasTier, scenery: (Phaser.GameObjects.Sprite | Phaser.GameObjects.Image)[]): void {
    const pad = tier.base === "rock" ? ROCK_PAD : 6;
    const w = STRAT_COLS + 2 * pad;
    const h = STRAT_ROWS + 2 * pad;
    // Every map on one tier shares the key: a crossing to another lays its own light.
    if (this.textures.exists(`atlasMood-${tier.id}`)) this.textures.remove(`atlasMood-${tier.id}`);
    const tex = this.textures.createCanvas(`atlasMood-${tier.id}`, w, h)!;
    const img = tex.context.createImageData(w, h);
    const rows = tier.island.rows;
    // Over the water the light fades to plain day with distance from the shore:
    // one pass outward from the land, eight ways, carries each area's light up to MOOD_REACH tiles.
    const near = new Int32Array(w * h).fill(-1);
    const dist = new Uint8Array(w * h);
    const queue: number[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = tier.areaAt[y - pad]?.[x - pad];
        if (!ch || ch === "-") continue;
        near[y * w + x] = AREAS[AREA_CODE.indexOf(ch)]!.mood;
        queue.push(y * w + x);
      }
    }
    for (let i = 0; i < queue.length; i++) {
      const k = queue[i]!;
      if (dist[k]! >= MOOD_REACH) continue;
      const [x, y] = [k % w, Math.floor(k / w)];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          const n = ny * w + nx;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || near[n] !== -1) continue;
          near[n] = near[k]!;
          dist[n] = dist[k]! + 1;
          queue.push(n);
        }
      }
    }
    // Underground in an area's own map, the dark is the point: ground is near black but in pools of light
    // round its fires, its ways out, and the gold glowing in the rock.
    const under = this.local && tier.base === "rock" ? (UNDER[this.local.area] ?? { rock: ROCK_MOOD, ambient: 0.22, glow: AREAS.find((a) => a.id === this.local!.area)!.mood, gold: 4, fire: 0xffc890 }) : null;
    const lights = this.local && under
      ? [
          ...tier.fires.map((f) => ({ c: f.col, r: f.row, reach: 9 })),
          ...this.local.exits.map((e) => ({ c: e.at.col, r: e.at.row, reach: 7 })),
          ...tier.props.filter((p) => p.art === "goldStone").map((p) => ({ c: p.col, r: p.row, reach: (this.local && UNDER[savedCell(this.local, p).area]?.gold) ?? under.gold })),
          ...tier.props.filter((p) => p.art === "sconce").map((p) => ({ c: p.col, r: p.row, reach: 5 })),
          ...tier.props.filter((p) => p.art === "flame").map((p) => ({ c: p.col, r: p.row, reach: 7 })),
        ]
      : null;
    const lit = (c: number, r: number): number => Math.max(0, ...lights!.map((l) => 1 - Math.hypot(c - l.c, r - l.r) / l.reach));
    // Near a way out to a land on the same tier the light leans toward that land's, half way at the crossing, so
    // the two maps meet in one light.
    const tierOf = (id: AreaId) => AREAS.find((a) => a.id === id)?.tier;
    const toward = this.local && !under ? this.local.exits.filter((e) => tierOf(e.to) === tierOf(this.local!.area)).map((e) => ({ c: e.at.col, r: e.at.row, mood: AREAS.find((a) => a.id === e.to)!.mood })) : [];
    const lean = (c: number, r: number, m: number): number => {
      let k = 0;
      let to = m;
      for (const e of toward) {
        const f = 0.5 * (1 - Math.hypot(c - e.c, r - e.r) / LEAN_REACH);
        if (f > k) [k, to] = [f, e.mood];
      }
      const mix = (shift: number) => Math.round(((m >> shift) & 255) + (((to >> shift) & 255) - ((m >> shift) & 255)) * k);
      return k > 0 ? (mix(16) << 16) | (mix(8) << 8) | mix(0) : m;
    };
    // A bonfire once lit warms the ground round it as a torch does; cold, it keeps the map's dim cast.
    let kindled: Cell[] = [];
    const flames = tier.props.filter((p) => p.art === "sconce" || p.art === "flame");
    const heat = (c: number, r: number): number => Math.max(0, ...[...flames, ...kindled].map((f) => 1 - Math.hypot(c - f.col, r - f.row) / 6));
    // Daylight in at the grotto's gate, wider than it is deep.
    const sea = (c: number, r: number): number => Phaser.Math.Clamp(1.5 * (1 - Math.hypot((c - SEA_MOUTH.col) / 1.6, r - SEA_MOUTH.row) / 9), 0, 1);
    const regionAt = (c: number, r: number) => AREAS[AREA_CODE.indexOf(tier.areaAt[r]?.[c] ?? "-")];
    // The troll down, the Ring falls quiet into the sea cave's own light.
    let calm = false;
    const lightOf = (id: AreaId) => UNDER[id === "ring" && calm ? "landing" : id];
    const tone = (c: number, r: number): number => {
      const region = regionAt(c, r);
      const palette: (typeof UNDER)[AreaId] | null = this.local && tier.base === "rock" && region ? lightOf(region.id) ?? { rock: ROCK_MOOD, ambient: 0.22, glow: region.mood, gold: 4, fire: 0xffc890 } : under;
      if (tier.base === "rock" && (rows[r]?.[c] ?? "%") === "%") return palette?.rock ?? ROCK_MOOD;
      if (lights && palette) {
        // Open water has no area of its own: it shows a little more than the floor, so a lake reads as water in the dark.
        const k = Math.min(1, palette.ambient + (!region ? 0.08 : 0) + lit(c, r) * 1.1);
        const day = sea(c, r);
        const warm = heat(c, r) ** 2;
        const cast = (shift: number) => Phaser.Math.Linear((palette.glow >> shift) & 255, (palette.fire >> shift) & 255, warm);
        // Feather the meeting of two caverns, without spreading torchlight through rock.
        const nearby = tier.base === "rock" && region
          ? [regionAt(c - 2, r), regionAt(c + 2, r), regionAt(c, r - 2), regionAt(c, r + 2)]
          : [];
        const mix = (shift: number) => {
          const g = ((palette.rock >> shift) & 255) + (cast(shift) - ((palette.rock >> shift) & 255)) * k;
          let light = g;
          for (const other of nearby) {
            if (!other || other === region) continue;
            const neighbour = lightOf(other.id);
            if (neighbour) light += ((((neighbour.glow >> shift) & 255) - ((palette.glow >> shift) & 255)) * k) / 5;
          }
          return Math.round(light + (255 - light) * day);
        };
        return (mix(16) << 16) | (mix(8) << 8) | mix(0);
      }
      const k = (r + pad) * w + c + pad;
      const m = near[k]!;
      if (m === -1) return tier.base === "rock" ? ROCK_MOOD : 0xffffff;
      const f = tier.base === "rock" ? 0 : dist[k]! / (MOOD_REACH + 1);
      const mix = (shift: number) => Math.round(((m >> shift) & 255) + (255 - ((m >> shift) & 255)) * f);
      return lean(c, r, (mix(16) << 16) | (mix(8) << 8) | mix(0));
    };
    const texel = (p: { x: number; y: number }): number => ((Math.floor((p.y - 1) / CELL) + pad) * w + Math.floor(p.x / CELL) + pad) * 4;
    const show = (props: typeof scenery): void => {
      for (const prop of props) {
        if (!prop.active) continue;
        const k = texel(prop);
        // Tall buildings catch more light than the ground at their doors.
        const lift = prop.texture.key.startsWith("bld_") ? 0.55 : 0;
        const channel = (i: number) => Phaser.Math.Linear(img.data[k + i]!, 255, lift);
        const r = channel(0), g = channel(1), b = channel(2);
        const top = Phaser.Display.Color.GetColor(r, g, b);
        const foot = Phaser.Display.Color.GetColor(r * 0.78, g * 0.78, b * 0.78);
        prop.setTint(top, top, foot, foot);
      }
      tex.context.putImageData(img, 0, 0);
      tex.refresh();
      tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    };
    let fade: Phaser.Tweens.Tween | null = null;
    /** The light worked out afresh, and shown at once or over `ms`. */
    const paint = (ms = 0): void => {
      fade?.remove();
      const was = ms ? img.data.slice() : null;
      calm = remembered(SLAIN).has("troll");
      kindled = this.local && under ? tier.fires.filter((f) => remembered(KINDLED).has(this.fireKey(f))) : [];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const m = tone(x - pad, y - pad);
          const k = (y * w + x) * 4;
          img.data[k] = (m >> 16) & 255;
          img.data[k + 1] = (m >> 8) & 255;
          img.data[k + 2] = m & 255;
          img.data[k + 3] = 255;
        }
      }
      // The two pools of light at a stair's mouths fall away halfway down the shaft.
      if (this.local && tier.base === "rock") for (const [x, y, dir, , , length] of DESCENTS) {
        for (let i = 0; i < length; i++) for (const lane of [1, 2]) {
          const col = x + (dir === "east" ? i : lane), row = y + (dir === "east" ? lane : i);
          const k = ((row + pad) * w + col + pad) * 4;
          const shade = 1 - 0.56 * Math.sin(Math.PI * i / (length - 1));
          for (let j = k; j < k + 3; j++) img.data[j] = img.data[j]! * shade;
        }
      }
      if (!was) return show(scenery);
      const next = img.data.slice();
      const turned: number[] = [];
      next.forEach((v, i) => v !== was[i] && turned.push(i));
      const texels = new Set(turned.map((i) => i - (i % 4)));
      const props = scenery.filter((p) => texels.has(texel(p)));
      img.data.set(was);
      fade = this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: ms,
        ease: "Sine.easeInOut",
        onUpdate: (tw) => {
          const k = tw.getValue() ?? 1;
          for (const i of turned) img.data[i] = was[i]! + (next[i]! - was[i]!) * k;
          show(props);
        },
      });
    };
    paint();
    if (this.local) this.relight = lights && under ? paint : null;
    if (this.local && tier.base === "rock") {
      // Sample the floor as actors move, leaving combat flashes and boss colours alone.
      const shade = (s: Phaser.GameObjects.Sprite) => {
        if (!s.active || s.tintFill || s.getData("held")) return;
        // Blended between tiles as the floor's own light is, so a walk into the dark dims without steps.
        const x = s.x / CELL - 0.5, y = s.y / CELL - 0.5;
        const [c, r] = [Math.floor(x), Math.floor(y)];
        const at = (col: number, row: number, i: number) => img.data[((row + pad) * w + col + pad) * 4 + i]!;
        const mix = Phaser.Math.Linear;
        const channel = (i: number) => Math.round(80 + 0.68 * mix(mix(at(c, r, i), at(c + 1, r, i), x - c), mix(at(c, r + 1, i), at(c + 1, r + 1, i), x - c), y - r));
        const tint = Phaser.Display.Color.GetColor(channel(0), channel(1), channel(2));
        // Kept as its own colour, so a hit flash fades back to this and not to daylight.
        if (s.tintTopLeft !== tint) s.setTint(tint).setData("tint", tint);
      };
      this.time.addEvent({ delay: 100, loop: true, callback: () => {
        if (this.hero) shade(this.hero.s);
        for (const c of this.band) if (!c.dead) shade(c.s);
        for (const s of this.walkers) shade(s);
        for (const { s } of this.folk) shade(s);
        for (const f of this.foes) if (!f.dead && !this.isBoss(f) && !BEAST[f.kind]?.tint) shade(f.s);
      } });
    }
    this.add.image(-pad * CELL, -pad * CELL, `atlasMood-${tier.id}`).setOrigin(0).setScale(CELL).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(DEPTH.unit - 2);
  }

  /** Weather by area: grey murk over the Greyfall, mist on the fen, the moor and in the deeps. */
  private ambience(tier: AtlasTier): void {
    // Dev mode draws no cloud, so the ground under it can be read.
    if (this.dev) return;
    const drift = (area: AreaId, n: number, tint: number, alpha: number): void => {
      const ch = AREA_CODE[AREAS.findIndex((a) => a.id === area)];
      const cells = [...tier.areaAt.entries()].flatMap(([r, line]) => [...line].flatMap((x, c) => (x === ch ? [{ c, r }] : [])));
      if (cells.length === 0) return;
      for (let i = 0; i < n; i++) {
        const at = cells[Math.floor((i / n) * cells.length + ((i * 37) % 11))] ?? cells[0]!;
        const cloud = this.add.image(at.c * CELL, at.r * CELL, `cloud${1 + (i % 8)}`).setTint(tint).setAlpha(alpha).setScale(1.2 + (i % 3) * 0.4).setDepth(DEPTH.clouds + 1);
        this.tweens.add({ targets: cloud, x: cloud.x + 260, alpha: alpha * 0.4, duration: 9000 + (i % 5) * 2000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        this.track(cloud, 300);
      }
    };
    if (tier.id === "surface") {
      drift("greyfall", 22, 0x9a9ea8, 0.38);
      drift("barrowmoor", 10, 0xb8bce0, 0.3);
      drift("fen", 9, 0xd8f0d8, 0.3);
      // Steam off the warm ground under the Emberwood's canopy.
      drift("emberwood", 14, 0xfff2e2, 0.16);
    } else if (tier.id === "below") {
      // Grave-mist in the Deeps, green and low; a pale haze over the Hollow's lake.
      drift("deeps", 12, 0x6ab08a, 0.32);
      drift("hollow", 20, 0xa8d0ec, 0.28);
    } else {
      drift("gilded", 6, 0xffffff, 0.35);
    }
  }

  /** The middle of an area's ground on the atlas, by the average of its cells. */
  private centre(id: AreaId): Cell {
    const a = AREAS.find((x) => x.id === id)!;
    const ch = AREA_CODE[AREAS.indexOf(a)];
    const tiles = this.map.tiers[a.tier].areaAt.flatMap((line, r) => [...line].flatMap((x, c) => (x === ch ? [{ col: c, row: r }] : [])));
    const mid = (k: "col" | "row"): number => tiles.reduce((n, t) => n + t[k], 0) / Math.max(1, tiles.length);
    return { col: mid("col"), row: mid("row") };
  }

  /** The area names, large and centred on their land; they grow back to readable when zoomed out. */
  private labels(tier: AtlasTier): void {
    const text = (x: number, y: number, s: string, size: number, color: string, min: number, rows?: number): Phaser.GameObjects.Text => {
      const t = this.add
        .text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#1c2634", strokeThickness: Math.round(size / 5) })
        .setOrigin(0.5)
        .setDepth(DEPTH.fx + 3);
      this.names.push({ text: t, px: min, tier: this.building, rows });
      return t;
    };
    if (this.local) return;
    // The boss lands go unnamed.
    for (const a of AREAS) {
      if (a.tier !== tier.id || (a.name !== a.land && MAPPED_AREAS.includes(a.id) && areaMap(a.id).arenas?.length)) continue;
      const mid = this.centre(a.id);
      text(mid.col * CELL, mid.row * CELL, a.name.toUpperCase(), 64, "#fdfaf0", 22).setLetterSpacing(10);
    }
  }

  /** The map as the flags held on entry dress it: the cached map is left whole. */
  private gated<T extends AtlasTier>(t: T): T {
    return { ...t, props: t.props.filter((p) => shown(p, this.seen)), dwellers: t.dwellers.filter((d) => shown(d, this.seen)) };
  }

  private flag(f: WorldFlag): void {
    this.flags.add(f);
    remember(FLAGS, this.flags);
    this.heedStanding();
    this.openRoads();
    if (!this.hero) return;
    // Freed, the sister walks with the captain in place of whoever did; a questline moving on takes its companion off.
    if (f === "monkFreed") this.walkWith("monk");
    else if (this.band.some((c) => !willWalk(c.kind, this.flags))) this.walkWith(null);
  }

  private onMap(area: AreaId): boolean {
    return area === this.local?.area || !!this.local?.regions?.includes(area);
  }

  /** The folk in this area as it was entered, with where each stands. */
  private folkHere(): [Npc, Whereabouts][] {
    return NPCS.flatMap((n): [Npc, Whereabouts][] => {
      if (this.hooks.trial || this.walking().some((k) => COMPANIONS[k].who === n.id)) return [];
      return [whereabouts(n, this.seen), visiting(n, this.seen)].flatMap((w): [Npc, Whereabouts][] => (w && this.onMap(w.area) ? [[n, { ...w, at: mapCell(w.area, w.at) }]] : []));
    });
  }

  private addFolk(n: Npc, w: Whereabouts): void {
    const look = this.look(npcLook(n));
    const y = (w.at.row + 0.75) * CELL;
    const s = this.add.sprite((w.at.col + 0.5) * CELL, y, look.idle.key).setOrigin(0.5, look.anchor).setDepth(standing(y)).setFlipX(w.flip);
    if (w.dead) {
      // A body where they fell: laid down, greyed, still, and silent.
      s.setTexture(look.idle.key, 0).setAngle(w.flip ? -90 : 90).setTint(0x8a8f99).setDepth(standing(y) - 2);
      return;
    }
    this.loop(s, look.idle.key);
    // Named over their heads, so they stand out from the villagers at work round them.
    const tag = this.add
      .text(s.x, y - 1.05 * CELL, n.short ?? n.name, { fontFamily: FONT, fontSize: "20px", fontStyle: "bold", color: "#f2d48a", stroke: "#1c2634", strokeThickness: 5 })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.fx);
    this.folk.push({ npc: n, at: w.at, talks: w.talks, s, near: false, bubble: null, tag });
  }

  /** Heard out, they lead to the cold fire; cut short by a reload or a way out, they set off again when next met. */
  private toLead(f: Folk): boolean {
    return !this.flags.has("embersGiven") && !this.talk && f.npc.talks.some((t) => t.lights && this.heard.has(talkKey(f.npc, t)));
  }

  /** One of the folk walks the captain to this area's cold bonfire, has them light it and goes to where they stand from then on. */
  private guide(f: Folk): void {
    const fire = this.local!.fires.find((c) => this.unlit.has(this.fireKey(c)));
    const taken = (c: Cell): boolean => this.shut(c) || this.folk.some((o) => o !== f && o.at.col === c.col && o.at.row === c.row);
    const there = fire && findRoute(f.at, (c) => tileDistance(c, fire) === 1, taken);
    if (!fire || !there) return;
    const look = this.look(npcLook(f.npc));
    f.leading = true;
    const pose = (key: string): void => void (f.s.anims.currentAnim?.key !== `${key}_loop` && this.loop(f.s, key));
    const walk = (way: Cell[], done: () => void, wait: boolean): void => {
      const to = way[0];
      if (!to) {
        pose(look.idle.key);
        return done();
      }
      // Walking with the captain: a step ahead at most, waiting whenever they fall behind, not when they run on.
      const captain = this.hero!.at;
      if (wait && tileDistance(f.at, captain) > 2 && tileDistance(captain, fire) > tileDistance(f.at, fire)) {
        pose(look.idle.key);
        this.time.delayedCall(300, () => walk(way, done, wait));
        return;
      }
      way.shift();
      if (look.move) pose(look.move.key);
      if (to.col !== f.at.col) f.s.setFlipX(to.col < f.at.col);
      f.at = to;
      const x = (to.col + 0.5) * CELL;
      const y = (to.row + 0.75) * CELL;
      this.tweens.add({
        targets: f.s,
        x,
        y,
        // The townsfolk's own pace, 80 px a second.
        duration: (Phaser.Math.Distance.Between(f.s.x, f.s.y, x, y) / 80) * 1000,
        onUpdate: () => {
          f.s.setDepth(standing(f.s.y));
          f.tag.setPosition(f.s.x, f.s.y - 1.05 * CELL);
          f.bubble?.setPosition(f.s.x, f.s.y - 1.45 * CELL);
        },
        onComplete: () => walk(way, done, wait),
      });
    };
    this.callOut(f, "This way.");
    walk(there, () => {
      f.s.setFlipX(fire.col < f.at.col);
      // The captain lights it, not the guide: told to, and told again while it stays cold.
      let told = -Infinity;
      const ask = this.time.addEvent({
        delay: 300,
        loop: true,
        callback: () => {
          if (this.unlit.has(this.fireKey(fire))) {
            if (this.time.now - told > 7000 && tileDistance(this.hero!.at, fire) <= 3) {
              this.callOut(f, "Go on, you light it. My hands are no good.");
              told = this.time.now;
            }
            return;
          }
          ask.remove();
          this.callOut(f, "There we are. Take some embers with you.");
          const w = whereabouts(f.npc, this.flags)!;
          const post = mapCell(w.area, w.at);
          this.time.delayedCall(2500, () => walk(findRoute(f.at, (c) => sameCell(c, post), taken) ?? [], () => (f.leading = false), false));
        },
      });
    }, true);
  }

  /** A line called out over a dweller's head: up, held, gone. */
  private callOut(f: Folk, text: string): void {
    if (!text) return;
    f.bubble?.destroy();
    const b = this.add
      .text(f.s.x, f.s.y - 1.45 * CELL, text, { fontFamily: BOOK, fontSize: "26px", fontStyle: "800", color: "#fdfaf0", stroke: "#1c2634", strokeThickness: 6, align: "center", wordWrap: { width: 5 * CELL } })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.fx + 2)
      .setAlpha(0);
    f.bubble = b;
    this.tweens.chain({
      targets: b,
      tweens: [
        { alpha: 1, y: b.y - 8, duration: 260, ease: "Cubic.easeOut" },
        { alpha: 0, duration: 400, delay: 2400, ease: "Sine.easeIn" },
      ],
      onComplete: () => {
        b.destroy();
        if (f.bubble === b) f.bubble = null;
      },
    });
  }

  /** E: on in a talk, else talk to whoever stands near, else swing; held, it keeps swinging but never skips a page. */
  private interact(repeat: boolean): void {
    if (!this.hero || this.hero.dead || this.gone) return;
    if (this.menu) return void (!repeat && (play(CLICK), this.choose()));
    if (this.board) return void (!repeat && (play(CLICK), this.chooseNotice(this.board.pick)));
    if (this.reading) return void (!repeat && this.read(null));
    if (this.talk) return void (!repeat && this.nextPage());
    // The free camera carries on a talk or menu opened by a click, but starts nothing on E.
    if (!this.playing) return;
    const t = this.eTarget();
    if (!t || repeat) return;
    if ("hall" in t) {
      // Rested at as a bonfire is: still, the camera drawn in, till `sit(false)`.
      const { hero } = this;
      this.gone = true;
      hero!.way = [];
      this.play(hero!.s, hero!.idle);
      this.closeUp({ x: (t.hall.stone.col + 0.5) * CELL, y: (t.hall.stone.row + 1) * CELL }, undefined, { x: hero!.s.x, y: hero!.s.y, near: 1.5 });
      return this.hooks.onChoose?.(t.hall.foes);
    }
    if ("fire" in t) return this.unlit.has(this.fireKey(t.fire)) ? this.kindle(t.fire) : this.rest(t.fire);
    if ("note" in t) return this.readClue(t.note), this.read(t.note);
    if ("board" in t) return this.openBoard();
    if ("exit" in t) return this.traverse(t.exit);
    if ("fog" in t) return this.enterFog(t.fog);
    if ("lock" in t) return;
    if ("unbar" in t) return this.unbar(t.unbar);
    if ("horn" in t) return this.pullLever(t.horn);
    if ("loot" in t) return this.pickUp(t.loot);
    return this.walker(t.folk.npc) || t.folk.npc.shop ? this.openMenu(t.folk) : this.talkTo(t.folk);
  }

  /** K: the combo's next swing at the monster in reach nearest ahead, else the air; or the move the moment calls for. */
  private attack(time: number): void {
    const hero = this.hero!;
    if (hero.dead || this.gone || this.menu || this.board || this.talk || !canAct(this.stamina)) return;
    if ((time < hero.busy && !this.inTail(time)) || time < hero.next) return void (this.queued = this.guarding ? "bash" : "swing");
    this.queued = false;
    const back = this.goBack(time, HERO.hit * 1000);
    if (back) return this.heroSwing(back, time);
    const foe = this.aim(this.gear.reach);
    const move = strikeFor(this.guarding, this.sprinting, (time - this.roll.until - ROLL.recover) / 1000, time < this.slipUntil || time < (foe?.riposte ?? 0));
    if (move) this.makeMove(move, foe, time);
    else this.heroSwing(foe, time);
  }

  /** The foe just slipped, if it is out of the blade's reach and not too far: the hero turned on it and dashing in, to be
   *  there `lands` ms on. */
  private goBack(time: number, lands: number): Foe | null {
    const hero = this.hero!;
    const f = this.slipped;
    if (!f || f.dead || time >= this.slipUntil || !canReach(this.gear.reach, f.stats)) return null;
    const far = Math.hypot(f.s.x - hero.s.x, f.s.y - hero.s.y);
    if (far <= CELL || far > SLIP.back * CELL || !clearShot(hero.at, f.at, (c) => !isWalkable(c.col, c.row))) return null;
    hero.s.setFlipX(f.s.x < hero.s.x);
    this.lunge = { until: time + lands - 20, dx: 0, dy: 0, speed: 0, on: f };
    this.dust(hero.at, 5, 0.8);
    play(DASH, 0.5);
    return f;
  }

  /** The monster within `r` tiles nearest ahead of the hero, in a clear line past arm's length; on a `lunge`, that far on
   *  and only the way it goes. */
  private aim(r: number, lunge?: { tiles: number; dx: number; dy: number }): Foe | null {
    const hero = this.hero!;
    const at = { x: hero.s.x + (hero.s.flipX ? -1 : 1), y: hero.s.y };
    const far = r + (lunge?.tiles ?? 0);
    const reach = this.foes.filter((f) => !f.dead && canReach(r, f.stats) && tileDistance(f.at, hero.at) <= far && Math.hypot(f.s.x - hero.s.x, f.s.y - hero.s.y) < (far + 0.5) * CELL && (!lunge || (f.s.x - hero.s.x) * lunge.dx + (f.s.y - hero.s.y) * lunge.dy > 0) && (far === 1 || clearShot(hero.at, f.at, this.blocks)));
    return reach.sort((a, b) => Math.hypot(a.s.x - at.x, a.s.y - at.y) - Math.hypot(b.s.x - at.x, b.s.y - at.y))[0] ?? null;
  }

  /** The hero's next swing of its combo: the first and third cut one way, the second back the other; the third knocks back. */
  private heroSwing(foe: Foe | null, time: number): void {
    const hero = this.hero!;
    const step = (this.combo = comboStep(this.combo, (time - hero.next) / 1000));
    this.stamina = spend(this.stamina, swingCost(worn(), owned()));
    this.spentAt = time;
    const anim = step === 2 ? HERO_ART.attack2.key : step === 3 ? "hero_finisher" : HERO_ART.attack.key;
    this.swing(hero, foe, swingWait(step, this.gear.swing), time, anim, true);
    play(SWING[step - 1]!, 0.5);
    // Committed until the blow has landed; a roll may cut the rest.
    hero.busy = time + (HERO.hit + 0.25) * 1000;
    this.tail = { from: time + HERO.hit * 1000, until: hero.busy };
    if (!foe) return this.toll(time);
    this.lastHit = foe;
    // The blow lands partway through the swing, if the mark is still in reach.
    this.swingHit = this.time.delayedCall(HERO.hit * 1000, () => {
      this.swingHit = null;
      const { reach } = this.gear;
      const near = (f: Foe) => !f.dead && tileDistance(f.at, hero.at) <= reach && Math.hypot(f.s.x - hero.s.x, f.s.y - hero.s.y) <= (reach + 0.6) * CELL;
      if (hero.dead || !near(foe)) return;
      this.hurt(hero, foe, this.gear.attack);
      if (step === 3 && !foe.dead && !BOSSES.has(foe.kind)) this.knockBack(foe, this.time.now);
    });
  }

  /** One of `STRIKES` in place of the combo, which starts over: a running slash goes where the hero ran, at a monster that way. */
  private makeMove(move: Strike, foe: Foe | null, time: number): void {
    const hero = this.hero!;
    const { blow, stamina, hit, wait } = STRIKES[move];
    if (move === "slash") {
      let [dx, dy] = this.keyDir();
      const next = hero.way[0];
      if (!dx && !dy && next) [dx, dy] = [next.x - hero.s.x, next.y - hero.s.y];
      if (!dx && !dy) dx = hero.s.flipX ? -1 : 1;
      foe = this.aim(this.gear.reach, { tiles: STRIKES.slash.lunge, dx, dy });
      if (foe) [dx, dy] = [foe.s.x - hero.s.x, foe.s.y - hero.s.y];
      this.lunge = { until: time + hit * 1000, dx, dy, speed: (STRIKES.slash.lunge * CELL) / hit };
    }
    this.combo = 0;
    this.stamina = spend(this.stamina, Math.round(swingCost(worn(), owned()) * stamina));
    this.spentAt = time;
    hero.way = [];
    hero.next = time + HERO.every * wait * this.gear.swing * 1000;
    hero.busy = time + (hit + 0.25) * 1000;
    this.tail = { from: time + hit * 1000, until: hero.busy };
    if (foe && Math.abs(foe.s.x - hero.s.x) > 4) hero.s.setFlipX(foe.s.x < hero.s.x);
    // Each sheet's third frame is its blow.
    const art = { slash: HERO_ART.attack, rise: HERO_ART.attack2, bash: HERO_ART.parry }[move];
    hero.s.play({ key: `${art.key}_once`, frameRate: 2 / hit });
    hero.s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => !hero.dead && this.play(hero.s, hero.idle));
    if (move === "bash") play(GUARD, 0.6);
    else play(SWING[move === "slash" ? 2 : 0]!, 0.6);
    if (!foe) return this.toll(time);
    this.lastHit = foe;
    this.swingHit = this.time.delayedCall(hit * 1000, () => {
      this.swingHit = null;
      const { reach } = this.gear;
      if (hero.dead || foe.dead || tileDistance(foe.at, hero.at) > reach || Math.hypot(foe.s.x - hero.s.x, foe.s.y - hero.s.y) > (reach + 0.6) * CELL) return;
      const bash = move === "bash";
      this.hurt(hero, foe, Math.max(1, Math.round(this.gear.attack * blow)), false, false, bash ? 0 : undefined);
      if (foe.dead || move === "rise" || BOSSES.has(foe.kind)) return;
      if (bash) this.flinch(foe, this.time.now, 500, true);
      this.knockBack(foe, this.time.now);
    });
  }

  /** L with a blade, after the Souls games' strong attack: a longer swing, the blade wound back before it falls at twice
   *  the weight, breaking a poised wind-up. The hero lunges into it as it lands. Committed once begun. */
  private heavy(time: number): void {
    const hero = this.hero!;
    if (!this.playing || hero.dead || this.gone || this.menu || this.board || this.talk || (this.guarding && time >= Math.max(this.counterUntil, this.openUntil))) return void (this.queued = false);
    if (!canAct(this.stamina)) return void (this.queued = false);
    // Pressed behind a K still waiting its turn, it follows that K rather than taking its place.
    if (this.queued === "swing" || this.queued === "swingStrong") return void (this.queued = "swingStrong");
    const opened = time < this.openUntil;
    const swings = (time - hero.next) / 1000 <= HERO.combo ? this.combo : 0;
    const skill = opened || time >= this.counterUntil ? skillFor(swings, opened) : undefined;
    // A skill flows straight out of the swing before it, once that has landed.
    if (skill && (time >= hero.busy || this.inTail(time))) return (this.queued = false), this.perform(skill, time);
    if (swings === 3) this.flowUntil = time + CHARGE.flow * 1000;
    // Held behind a cut, L draws the blade up out of its follow-through, already charging, with no wind-up in between.
    if (swings && this.strongDown && this.inTail(time)) return (this.queued = false), (this.combo = 0), this.brace(time, true);
    if (time < hero.busy || time < hero.next) return void (this.queued = "strong");
    this.queued = false;
    this.combo = 0;
    this.stamina = spend(this.stamina, heavyCost(swingCost(worn(), owned())));
    this.spentAt = time;
    const counter = time < this.counterUntil;
    this.counterUntil = 0;
    const lands = counter ? COUNTER.hit : HEAVY.hit;
    this.armoured = time + lands * 1000;
    const rate = STRONG.hit / lands;
    hero.way = [];
    hero.next = time + heavyWait(this.gear.swing) * 1000;
    hero.busy = time + (STRONG.frames.length / rate) * 1000;
    const foe = this.goBack(time, lands * 1000) ?? this.aim(this.gear.reach);
    if (foe && Math.abs(foe.s.x - hero.s.x) > 4) hero.s.setFlipX(foe.s.x < hero.s.x);
    hero.s.play({ key: "hero_strong", frameRate: rate });
    hero.s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => !hero.dead && this.play(hero.s, hero.idle));
    // Still held with the blade at its height, it is kept there and charges.
    if (!counter)
      this.time.delayedCall(lands * 1000 - 120, () => {
        if (!this.strongDown || hero.dead || this.gone) return;
        landing.remove();
        this.brace(this.time.now);
      });
    const landing = this.time.delayedCall(lands * 1000, () => {
      if (hero.dead) return;
      play(SWING[2]!, 0.8);
      this.tweens.add({ targets: hero.s, x: hero.s.x + (hero.s.flipX ? -1 : 1) * 0.2 * CELL, duration: 80, yoyo: true, hold: 60 });
      if (!foe) return this.toll(this.time.now);
      const { reach } = this.gear;
      if (foe.dead || tileDistance(foe.at, hero.at) > reach || Math.hypot(foe.s.x - hero.s.x, foe.s.y - hero.s.y) > (reach + 0.6) * CELL) return;
      this.lastHit = foe;
      if (counter) this.float(hero.s.x, hero.s.y - hero.lift - 40, "Guard counter", "#ffe080");
      this.hurt(hero, foe, heavyBlow(this.gear.attack), false, true, counter ? COUNTER.stagger : undefined);
      this.active.shake(120, 0.004);
      if (!foe.dead && !BOSSES.has(foe.kind)) this.knockBack(foe, this.time.now);
    });
  }

  /** Spirit earned; a parry or a slip opens the skybreaker too. */
  private inspire(n: number, opens = false): void {
    this.spirit = Math.min(SPIRIT.max, this.spirit + n);
    if (opens) this.openUntil = this.time.now + SPIRIT.open * 1000;
  }

  /** One of `SKILLS`, posed by `POSES`: committed and armoured till it lands, as L is. */
  private perform(skill: Exclude<Skill, "lastEmber" | Flourish>, time: number): void {
    const hero = this.hero!;
    const { blow, cost, chain, hit, rest, tiles, stagger } = SKILLS[skill];
    const { reach } = this.gear;
    const turn = ++this.skills;
    this.combo = chain;
    this.counterUntil = this.openUntil = 0;
    this.spirit -= cost;
    // One of the combo is a swing like the rest, or a string leaves no breath to dash out of it.
    const swing = swingCost(worn(), owned());
    this.stamina = spend(this.stamina, cost ? heavyCost(swing) : swing);
    this.spentAt = time;
    this.armoured = time + hit * 1000;
    hero.way = [];
    hero.busy = time + (hit + rest) * 1000;
    // Its follow-through gives way to the next act, as a swing's does.
    hero.next = time + spent(skill) * 1000;
    this.tail = { from: hero.next, until: hero.busy };
    if (cost) this.skillUntil = hero.busy;
    let [dx, dy] = this.keyDir();
    if (!dx && !dy) dx = hero.s.flipX ? -1 : 1;
    const back = skill === "emberwave" ? null : this.goBack(time, hit * 1000);
    const foe = skill === "emberwave" ? this.aim(SKILLS.emberwave.length) : back ?? (this.aim(reach) ?? this.aim(reach, { tiles, dx, dy }));
    if (foe) [dx, dy] = [foe.s.x - hero.s.x, foe.s.y - hero.s.y];
    if (Math.abs(dx) > (foe ? 4 : 0)) hero.s.setFlipX(dx < 0);
    const flip = hero.s.flipX;
    const at = (s: number, act: () => void): void => void this.time.delayedCall(s * 1000, () => !hero.dead && this.skills === turn && act());
    this.still(hero.s);
    for (const [s, sheet, frame, about] of POSES[skill]) at(s, () => {
        hero.s.setTexture(HERO_ART[sheet].key, frame).setFlipX(about ? !flip : flip);
        // In front of a foe it stands level with, or a boss hides the cut.
        for (const f of this.foes) if (!f.dead && Math.abs(f.s.y - hero.s.y) < 0.5 * CELL) hero.s.setDepth(Math.max(hero.s.depth, f.s.depth + 1));
      });
    this.settle(at, hit + rest);
    this.echo(hero.s, 0x8fd0f0, 0.8);
    // On to the foe, stopping against it: the lunge once it has crouched, the skybreaker while it is in the air.
    const off = 0.12;
    if (tiles && !back)
      at(off, () => {
        this.lunge = { until: time + hit * 1000, dx, dy, speed: (tiles * CELL) / (hit - off) };
        this.dust(hero.at, 5, 0.8);
        play(DASH, 0.5);
      });
    if (skill === "skybreaker") at(off, () => (this.vault((hit - off) * 1000, 120), this.push(1.14, (hit - off) * 1000)));
    if (skill === "emberwave") return at(hit, () => this.fireLine(dx, dy, Math.round(this.gear.attack * blow), stagger));
    const cut = (last: boolean): void => {
      play(SWING[2]!, 0.8);
      const near = this.foes.filter((f) => !f.dead && canReach(reach, f.stats) && tileDistance(f.at, hero.at) <= reach && Math.hypot(f.s.x - hero.s.x, f.s.y - hero.s.y) <= (reach + 0.6) * CELL && (reach === 1 || clearShot(hero.at, f.at, this.blocks)));
      const one = near.includes(foe!) ? foe! : this.aim(reach);
      const struck = skill === "whirl" ? near : one ? [one] : [];
      if (!struck.length) this.toll(this.time.now);
      for (const f of struck) {
        this.lastHit = f;
        this.hurt(hero, f, Math.round(this.gear.attack * blow), false, true, stagger);
        if (last && !f.dead && !BOSSES.has(f.kind)) this.knockBack(f, this.time.now);
      }
    };
    if (skill === "lunge")
      at(hit, () => {
        slash(this, hero.s.x + (flip ? -1 : 1) * 0.7 * CELL, hero.s.y - hero.lift * 0.5, Math.atan2(dy, dx) - (flip ? -0.35 : 0.35), 150, EMBER);
        this.push(1.08, 90);
      });
    at(hit, () => cut(skill !== "whirl"));
    if (skill === "whirl")
      at(hit + 0.12, () => {
        this.dust(hero.at, 8, 1.2);
        this.fireRing(1.35, 12);
        this.push(1.08, 90);
        cut(true);
      });
    if (skill === "skybreaker")
      at(hit, () => {
        play(TROLL_LAND, 0.8, 1.2);
        this.dust(hero.at, 10, 1.6);
        this.shock(hero.s.x, hero.s.y);
        this.burst(hero, "cracks", EMBER);
        this.blast({ col: hero.at.col + (flip ? -1 : 1), row: hero.at.row }, 0xffffff, 1);
        this.active.shake(300, 0.012);
        this.tweens.add({ targets: hero.s, scaleY: hero.s.scaleY * 0.88, duration: 70, yoyo: true, ease: "Quad.easeOut" });
      });
  }

  /** A skill's end, `end` s in by its own clock `at`: the hero at rest again, or, L still held, on into a quick charge. */
  private settle(at: (s: number, act: () => void) => void, end: number): void {
    const hero = this.hero!;
    at(end, () => {
      hero.s.setDepth(standing(hero.s.y));
      // Another act has already taken over from the last pose.
      if (hero.s.anims.isPlaying || this.charge) return;
      this.play(hero.s, hero.idle);
      this.flowUntil = this.time.now + CHARGE.flow * 1000;
    });
    at(end - RUN_ON, () => {
      if (!this.strongDown || this.gone || hero.s.anims.isPlaying) return;
      this.flowUntil = this.time.now + 1;
      this.brace(this.time.now, true);
    });
  }

  /** The tile beside `f` on `side` that the hero can be put down on, if there is one. */
  private beside(f: Foe, side: number): Cell | null {
    const c = { col: f.at.col + side, row: f.at.row };
    return isWalkable(c.col, c.row) && !this.shut(c) && clearLine(this.hero!.at, c) && !this.foes.some((o) => !o.dead && sameCell(o.at, c)) ? c : null;
  }

  /** J, P and M: Last Ember's kin, cut to a second and played in the running fight. Nothing lands on the hero till the
   *  blow does, and the next act cuts in right after. */
  private flourish(skill: Flourish, time: number): void {
    const hero = this.hero!;
    const { s } = hero;
    const { blow, cost, chain, hit, rest, stagger, length } = SKILLS[skill];
    const turn = ++this.skills;
    const foe = this.aim(length);
    const home = { x: s.x, y: s.y };
    const way = foe ? (foe.s.x < s.x ? -1 : 1) : s.flipX ? -1 : 1;
    this.combo = chain;
    this.counterUntil = this.openUntil = 0;
    this.spirit -= cost;
    this.stamina = spend(this.stamina, swingCost(worn(), owned()));
    this.spentAt = time;
    this.armoured = this.mercyUntil = time + (hit + 0.1) * 1000;
    hero.way = [];
    hero.busy = this.skillUntil = time + (hit + rest) * 1000;
    hero.next = time + spent(skill) * 1000;
    this.tail = { from: hero.next, until: hero.busy };
    const at = (sec: number, act: () => void): void => void this.time.delayedCall(sec * 1000, () => !hero.dead && this.skills === turn && act());
    const pose = (sheet: Blade, frame: number, flip = way < 0): void => void s.setTexture(HERO_ART[sheet].key, frame).setFlipX(flip);
    const strike = (f: Foe): void => {
      if (f.dead) return;
      this.lastHit = f;
      this.hurt(hero, f, Math.round(this.gear.attack * blow), false, true, stagger);
    };
    const chest = (f: Foe | null): number => (f?.lift ?? hero.lift) * 0.5;
    /** Put down by the foe, on the `side` asked or the other; where it began if the foe is off mid-charge or hemmed in. */
    const land = (side: number): void => {
      const by = foe && Math.hypot((foe.at.col + 0.5) * CELL - foe.s.x, (foe.at.row + 0.75) * CELL - foe.s.y) < CELL ? this.beside(foe, side) ?? this.beside(foe, -side) : null;
      if (by) (hero.at = by), s.setPosition((by.col + 0.5) * CELL, (by.row + 0.75) * CELL);
      else s.setPosition(home.x, home.y);
    };
    this.still(s);
    s.setAlpha(1).setAngle(0);
    this.echo(s, EMBER, 0.85);
    play(UNSHEATHE, 0.6);
    // The room dims to the blade and the foe while it lasts.
    if (skill === "fallingStar") {
      const dark = this.add.rectangle(s.x, s.y, 80 * CELL, 80 * CELL, 0x05070c).setAlpha(0).setDepth(DEPTH.fx - 2);
      this.tweens.add({ targets: dark, alpha: 0.5, duration: 120, hold: Math.max(0, hit * 1000 - 260), yoyo: true, onComplete: () => dark.destroy() });
      s.setDepth(DEPTH.fx);
      foe?.s.setDepth(DEPTH.fx - 1);
      at(hit, () => {
        if (foe && !foe.dead) foe.s.setDepth(standing(foe.s.y));
        s.setDepth(Math.max(standing(s.y), foe ? standing(foe.s.y) + 1 : 0));
      });
    }
    this.settle(at, hit + rest);

    if (skill === "emberStep") {
      pose("attack2", 0);
      at(0.08, () => {
        play(DASH, 0.7, 1.2);
        if (foe) land(way);
        else this.lunge = { until: this.time.now + 90, dx: way, dy: 0, speed: 2.4 * CELL / 0.09 };
        const [dx, dy] = [s.x - home.x, s.y - home.y];
        if (foe) slash(this, home.x + dx / 2, home.y + dy / 2 - hero.lift * 0.4, Math.atan2(dy, dx), Math.hypot(dx, dy) / 2 + 30, EMBER);
        pose("attack2", 1, foe ? foe.s.x < s.x : way < 0);
      });
      at(hit, () => {
        const flip = s.flipX;
        pose("attack2", 2, flip);
        play(SWING[2]!, 0.8, 1.15);
        if (foe && !foe.dead) {
          s.setDepth(Math.max(standing(s.y), foe.s.depth + 1));
          slash(this, foe.s.x, foe.s.y - chest(foe), flip ? 0.6 : -0.6, 130, 0xfff0b0);
          strike(foe);
        }
        at(hit + 0.1 - hit, () => pose("attack2", 3, flip));
      });
      return;
    }

    if (skill === "cinderStorm") {
      pose("attack2", 1);
      at(0.12, () => pose("attack", 1));
      at(hit, () => {
        pose("attack", 2);
        play(LIT, 0.8);
        play(SWING[2]!, 0.7, 0.8);
        this.fireRing(0.8, 8);
        this.active.shake(120, 0.004);
        this.kindleStorm();
      });
      at(hit + 0.1, () => pose("attack", 3));
      return;
    }

    // The falling star: up off the ground, over to the foe, and down on all round it.
    pose("attack2", 1);
    at(0.12, () => {
      pose("attack", 0);
      play(DASH, 0.8, 0.8);
      this.dust(hero.at, 8, 1.2);
      this.vault((hit - 0.12) * 1000, 260);
      this.push(1.16, (hit - 0.12) * 1000);
      this.lunge = { until: time + hit * 1000 - 20, dx: way, dy: 0, speed: (1.6 * CELL) / (hit - 0.12), on: foe ?? undefined };
    });
    at(0.3, () => pose("attack", 1));
    at(hit, () => {
      pose("attack", 2);
      this.lunge.until = 0;
      const { wide } = SKILLS.fallingStar;
      play(TROLL_SLAM, 0.9);
      play(TROLL_LAND, 0.9, 1.1);
      this.shock(s.x, s.y);
      this.burst(hero, "cracks", EMBER);
      this.fireRing(1.2, 10);
      this.fireRing(wide, 16);
      this.active.shake(360, 0.015);
      for (const f of this.foes) if (!f.dead && Math.hypot(f.s.x - s.x, f.s.y - s.y) <= (wide + 0.3) * CELL) strike(f);
    });
    at(hit + 0.12, () => pose("attack", 3, s.flipX));
  }

  /** L held: the blade kept overhead, gathering embers; `raise`d there first when it comes straight out of another act. */
  private brace(time: number, raise = false): void {
    const hero = this.hero!;
    if (this.charge || !canAct(this.stamina)) return;
    hero.way = [];
    hero.busy = Infinity;
    this.still(hero.s);
    if (!raise) hero.s.setTexture(HERO_ART.attack.key, 1);
    const glow = this.add.image(hero.s.x, hero.s.y, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(EMBER).setScale(0.05).setDepth(DEPTH.fx);
    const c = (this.charge = { from: time, up: raise ? time + RAISE.at(-1)![0] * 1000 : time, level: 0, quick: time < this.flowUntil, glow });
    if (raise) {
      this.stamina = spend(this.stamina, heavyCost(swingCost(worn(), owned())));
      // The first pose is the follow-through the blade is already in, whichever cut it was.
      for (const [sec, sheet, frame] of RAISE.slice(1)) this.time.delayedCall(sec * 1000, () => this.charge === c && hero.s.setTexture(HERO_ART[sheet].key, frame));
      this.time.delayedCall(40, () => this.charge === c && time + 80 > this.time.now && hero.s.setFrame(3));
    }
    play(CRACKLE, 0.5);
    if (!this.free) this.active.zoomTo(this.playZoom() * 1.12, 1100, "Sine.easeOut", true);
  }

  /** A charge let go of, struck or not: the hero is its own again. */
  private unbrace(): void {
    if (!this.charge) return;
    this.charge.glow.destroy();
    this.charge = null;
    this.hero!.busy = this.time.now;
    this.armoured = 0;
    if (!this.free && !this.cinema) this.active.zoomTo(this.playZoom(), 260, "Sine.easeInOut", true);
  }

  /** A charge, once a frame: armoured while it fills, a flare at each level, struck as L comes up or at the last. */
  private hold(time: number): void {
    const hero = this.hero!;
    const c = this.charge!;
    if (hero.dead || this.gone || this.menu || this.board || this.talk) {
      this.unbrace();
      if (!hero.dead) this.play(hero.s, hero.idle);
      return;
    }
    const held = (time - c.from) / 1000;
    const tip = { x: hero.s.x + (hero.s.flipX ? -0.25 : 0.25) * CELL, y: hero.s.y - hero.lift * 1.05 };
    this.armoured = time + 200;
    this.spentAt = time;
    // Its light waits for the blade.
    c.glow.setVisible(time >= c.up).setPosition(tip.x, tip.y).setScale(0.12 + 0.2 * c.level + 0.03 * Math.sin(time / 45));
    if (Math.random() < 0.25 + 0.2 * c.level) {
      const a = Math.random() * Math.PI * 2;
      const p = this.add.circle(tip.x + Math.cos(a) * 1.5 * CELL, tip.y + Math.sin(a) * CELL, Phaser.Math.Between(2, 4), Math.random() < 0.3 ? 0xfff0b0 : EMBER).setAlpha(0).setDepth(DEPTH.fx);
      this.tweens.add({ targets: p, ...tip, alpha: 1, duration: 240, ease: "Quad.easeIn", onComplete: () => p.destroy() });
    }
    const level = chargeLevel(held, c.quick);
    if (level > c.level) {
      c.level = level;
      this.echo(hero.s, level === 2 ? 0xfff0b0 : EMBER, 0.9);
      this.dust(hero.at, 4 + 3 * level, 0.6 + 0.4 * level);
      if (level === 2) this.fireRing(0.8, 7);
      play(LIT, 0.4 + 0.2 * level, 0.9 + 0.2 * level);
      this.active.shake(90, 0.003 * level);
    }
    if (time >= c.up && (!this.strongDown || held >= CHARGE.most)) this.unleash(time);
  }

  /** The charged blow: a step in and down, the heavier the longer it was held; the next charge follows on quicker. */
  private unleash(time: number): void {
    const hero = this.hero!;
    const { level } = this.charge!;
    this.unbrace();
    const reach = this.gear.reach + (level === 2 ? 1 : 0);
    const lands = 120;
    const back = this.goBack(time, lands);
    const foe = back ?? this.aim(reach);
    if (foe && Math.abs(foe.s.x - hero.s.x) > 4) hero.s.setFlipX(foe.s.x < hero.s.x);
    const side = hero.s.flipX ? -1 : 1;
    const [dx, dy] = foe ? [foe.s.x - hero.s.x, foe.s.y - hero.s.y] : [side, 0];
    if (level && !back) this.lunge = { until: time + lands, dx, dy, speed: (0.8 * CELL * 1000) / lands };
    this.armoured = time + lands;
    this.spentAt = time;
    hero.busy = hero.next = time + lands + 330;
    this.time.delayedCall(lands, () => {
      if (hero.dead || this.gone) return;
      hero.s.setTexture(HERO_ART.attack.key, 2);
      play(SWING[2]!, 0.9, 1 - 0.1 * level);
      if (level) {
        slash(this, hero.s.x + side * 0.7 * CELL, hero.s.y - hero.lift * 0.4, side * 0.9, 90 + 50 * level, EMBER);
        this.push(1.05 + 0.04 * level, 80);
      }
      if (level === 2) {
        const c = { col: hero.at.col + side, row: hero.at.row };
        play(TROLL_LAND, 0.8, 1.1);
        this.shock(hero.s.x + side * 0.8 * CELL, hero.s.y);
        this.blast(c, 0xffffff, 1);
        this.dust(c, 10, 1.6);
      }
      this.active.shake(120 + 90 * level, 0.004 * (1 + level));
      this.flowUntil = this.time.now + CHARGE.flow * 1000;
      if (!foe) return this.toll(this.time.now);
      if (foe.dead || Math.hypot(foe.s.x - hero.s.x, foe.s.y - hero.s.y) > (reach + 0.6) * CELL) return;
      this.lastHit = foe;
      this.hurt(hero, foe, Math.round(heavyBlow(this.gear.attack) * CHARGE.blow[level]), false, true, CHARGE.stagger[level]);
      this.inspire(CHARGE.spirit[level]);
      if (!foe.dead && !BOSSES.has(foe.kind)) this.knockBack(foe, this.time.now);
    });
    this.time.delayedCall(lands + 110, () => !hero.dead && !hero.s.anims.isPlaying && !this.charge && hero.s.setTexture(HERO_ART.attack.key, 3));
    this.time.delayedCall(lands + 330 - RUN_ON * 1000, () => this.strongDown && !hero.dead && !this.gone && !hero.s.anims.isPlaying && this.brace(this.time.now, true));
    this.time.delayedCall(lands + 330, () => !hero.dead && !this.gone && !this.charge && !hero.s.anims.isPlaying && this.play(hero.s, hero.idle));
  }

  /** The camera pushed in `k` times over `ms`, then let back. */
  private push(k: number, ms: number): void {
    if (this.free || this.cinema) return;
    const cam = this.active;
    cam.zoomTo(this.playZoom() * k, ms, "Quad.easeOut", true);
    this.time.delayedCall(ms + 60, () => !this.free && !this.cinema && !this.charge && cam.zoomTo(this.playZoom(), 320, "Sine.easeInOut", true));
  }

  /** Fire up out of the ground at a spot: the bonfire's own kindling, and its light. */
  private flare(x: number, y: number, scale: number): void {
    if (!this.anims.exists("kindle_once")) this.anims.create({ key: "kindle_once", frames: this.anims.generateFrameNumbers("kindle"), frameRate: 9, repeat: 0 });
    const s = this.add.sprite(x, y, "kindle").setOrigin(0.5, 0.9).setScale(scale).setDepth(this.cinema ? DEPTH.fx : standing(y) + 1);
    s.play({ key: "kindle_once", frameRate: 18 }).once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
    const glow = this.add.image(x, y, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(EMBER).setScale(0.35 * scale, 0.2 * scale).setAlpha(0.7).setDepth(DEPTH.unit - 1);
    this.tweens.add({ targets: glow, alpha: 0, duration: 600, onComplete: () => glow.destroy() });
  }

  /** The Cinder Storm lit: its fires set round the captain, or lit afresh if they still burn. */
  private kindleStorm(): void {
    const { burns, every } = SKILLS.cinderStorm;
    const now = this.time.now;
    const fires = this.storm?.fires ?? Array.from({ length: 5 }, () => {
      const s = this.add.sprite(this.hero!.s.x, this.hero!.s.y, "fire").setOrigin(0.5, FIRE.anchor).setScale(0);
      this.loop(s, "fire");
      return s;
    });
    this.storm = { fires, from: this.storm?.from ?? now, tick: now, until: now + (burns - 0.5) * every * 1000 };
  }

  /** The storm's fires, round the captain wherever they go, drawn in as they spend; all near burn on each beat, and a burn
   *  takes no opening and earns no spirit. */
  private whirlFires(time: number): void {
    const st = this.storm;
    if (!st) return;
    const hero = this.hero!;
    const { blow, every, wide } = SKILLS.cinderStorm;
    if (time >= st.until || hero.dead) {
      for (const s of st.fires) s.destroy();
      this.storm = null;
      return;
    }
    const size = Math.min(1, (time - st.from) / 200, (st.until - time) / 350);
    st.fires.forEach((s, i) => {
      const a = (i / st.fires.length) * Math.PI * 2 + (time - st.from) / 260;
      const y = hero.s.y + Math.sin(a) * 0.65 * wide * 0.8 * CELL * size;
      s.setPosition(hero.s.x + Math.cos(a) * wide * 0.8 * CELL * size, y).setScale(0.62 * size).setDepth(this.cinema ? DEPTH.fx - 3 : standing(y));
    });
    if (time < st.tick || this.gone) return;
    st.tick = time + every * 1000;
    for (const f of this.foes) {
      if (f.dead || Math.hypot(f.s.x - hero.s.x, f.s.y - hero.s.y) > (wide + 0.3) * CELL || !clearShot(hero.at, f.at, (c) => this.shut(c))) continue;
      this.flare(f.s.x, f.s.y, 1.2);
      this.hurt(hero, f, Math.round(this.gear.attack * blow), true);
    }
  }

  /** Fire in a ring `r` tiles round the captain, `n` tongues of it. */
  private fireRing(r: number, n: number): void {
    const { x, y } = this.hero!.s;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.flare(x + Math.cos(a) * r * CELL, y + Math.sin(a) * r * 0.6 * CELL, 1.3);
    }
  }

  /** The ember wave: fire run along the ground from the captain, stopped by a wall, burning each foe it passes once. */
  private fireLine(dx: number, dy: number, attack: number, stagger: number): void {
    const hero = this.hero!;
    const { x, y } = hero.s;
    const len = Math.hypot(dx, dy);
    const [ux, uy] = [dx / len, dy / len];
    const hit = new Set<Foe>();
    let stopped = false;
    play(SWING[2]!, 0.8);
    play(LIT, 0.6);
    this.push(1.06, 120);
    this.active.shake(260, 0.004);
    for (let k = 1; k <= SKILLS.emberwave.length; k++)
      this.time.delayedCall(k * 55, () => {
        const [px, py] = [x + ux * k * CELL, y + uy * k * CELL];
        const c = { col: Math.floor(px / CELL), row: Math.round(py / CELL - 0.75) };
        stopped ||= !isWalkable(c.col, c.row) || this.shut(c);
        if (stopped || hero.dead) return;
        this.flare(px, py, 1.5 + k * 0.25);
        this.dust(c, 3, 0.7);
        for (const f of this.foes)
          if (!f.dead && !hit.has(f) && Math.hypot(f.s.x - px, f.s.y - py) < CELL) (hit.add(f), (this.lastHit = f), this.hurt(hero, f, attack, false, true, stagger));
      });
  }

  /** A skill with a key of its own, kept if pressed mid-swing as L is. */
  private cast(skill: Special, time: number): void {
    const hero = this.hero!;
    if (!this.playing || hero.dead || this.gone || this.menu || this.board || this.talk || !canAct(this.stamina)) return void (this.queued = false);
    if (!this.hooks.trial && !knows(skill, remembered(SLAIN))) {
      this.queued = false;
      play(ERROR);
      return this.float(hero.s.x, hero.s.y - hero.lift - 30, "Not learned yet", "#a8dcf0");
    }
    if (this.spirit < SKILLS[skill].cost) {
      this.queued = false;
      play(ERROR);
      return this.float(hero.s.x, hero.s.y - hero.lift - 30, "Not enough spirit", "#a8dcf0");
    }
    if (time < hero.busy && !this.inTail(time)) return void (this.queued = skill);
    this.queued = false;
    if (skill === "lastEmber") this.lastEmber(time);
    else if (skill === "emberwave") this.perform(skill, time);
    else this.flourish(skill, time);
  }

  /** The last ember: the room goes dark and embers gather on the blade held overhead; the captain is through the foe from
   *  side to side, a cut each way, then up, and down on it with all of that at once. As at a boss's entrance the fight
   *  stands still meanwhile, so nothing lands on either till the last blow. */
  private lastEmber(time: number): void {
    const hero = this.hero!;
    const { s } = hero;
    const { blow, hit, rest, stagger, length } = SKILLS.lastEmber;
    const foe = this.aim(length);
    const home = { x: s.x, y: s.y };
    const way = foe ? (foe.s.x < s.x ? -1 : 1) : s.flipX ? -1 : 1;
    const mark = foe?.s ?? { x: s.x + way * 1.6 * CELL, y: s.y };
    const chest = (foe?.lift ?? hero.lift) * 0.5;
    const at = (sec: number, act: () => void): void => void this.time.delayedCall(sec * 1000, act);
    const pose = (sheet: string, frame: number, flip = way < 0): void => void s.setTexture(sheet, frame).setFlipX(flip);
    this.spirit = 0;
    this.skills++;
    this.stamina = spend(this.stamina, heavyCost(swingCost(worn(), owned())));
    this.combo = this.counterUntil = this.openUntil = this.mercyUntil = 0;
    this.cinema = this.gone = this.crossingFog = true;
    Object.assign(hero, { way: [], busy: time + (hit + rest) * 1000, next: time + (hit + rest) * 1000 });
    this.spentAt = this.skillUntil = hero.busy;
    for (const f of this.foes) Object.assign(f, { windup: null, way: [], busy: Math.max(f.busy, time + hit * 1000 + 300) });
    this.hooks.onCinema?.(true);

    // The gathering.
    const cam = this.active;
    const zoom = this.playZoom();
    cam.stopFollow();
    cam.pan((home.x + mark.x) / 2, (home.y + mark.y) / 2 - chest, 500, "Sine.easeInOut", true);
    cam.zoomTo(zoom * 1.35, 700, "Sine.easeInOut", true);
    const dark = this.add.rectangle(home.x, home.y, 80 * CELL, 80 * CELL, 0x05070c).setAlpha(0).setDepth(DEPTH.fx - 2);
    this.tweens.add({ targets: dark, alpha: 0.72, duration: 350 });
    this.still(s);
    s.setAlpha(1).setAngle(0).setDepth(DEPTH.fx);
    foe?.s.setDepth(DEPTH.fx - 1);
    pose(HERO_ART.attack.key, 1);
    play(UNSHEATHE, 0.8);
    play(CRACKLE, 0.8);
    const tip = { x: home.x + way * 0.25 * CELL, y: home.y - hero.lift * 1.05 };
    const glow = this.add.image(tip.x, tip.y, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(EMBER).setScale(0.1).setDepth(DEPTH.fx + 1);
    this.tweens.add({ targets: glow, scale: 0.9, duration: 700, ease: "Quad.easeIn", onComplete: () => glow.destroy() });
    this.time.addEvent({
      delay: 22,
      repeat: 24,
      callback: () => {
        const a = Math.random() * Math.PI * 2;
        const p = this.add.circle(tip.x + Math.cos(a) * 3.4 * CELL, tip.y + Math.sin(a) * 2.4 * CELL, Phaser.Math.Between(3, 6), Math.random() < 0.3 ? 0xfff0b0 : EMBER).setAlpha(0).setDepth(DEPTH.fx + 1);
        this.tweens.add({ targets: p, ...tip, alpha: 1, duration: 260, ease: "Quad.easeIn", onComplete: () => p.destroy() });
      },
    });

    // The storm: the falling cut from one side, the rising one from the other.
    const rows = [0.1, -0.35, 0.3, -0.15, 0.4, -0.3, 0.15, 0];
    rows.forEach((dy, i) =>
      at(0.75 + i * 0.105, () => {
        const side = i % 2 ? -way : way;
        this.echo(s, EMBER, 0.85);
        s.setPosition(mark.x + side * 0.95 * CELL, mark.y + dy * CELL);
        pose(i % 2 ? HERO_ART.attack2.key : HERO_ART.attack.key, 2, side > 0);
        slash(this, mark.x, mark.y - chest, (i % 2 ? -1 : 1) * (0.25 + (i % 3) * 0.3), 190, i % 2 ? 0xfff0b0 : EMBER);
        this.sparks(mark.x, mark.y - chest, side, 7, EMBER);
        play(SWING[i % 3]!, 0.7, 1 + i * 0.05);
        if (foe) play(HIT, 0.35);
        cam.shake(70, 0.005);
        if (foe && !foe.dead) foe.s.setTintFill(0xffd9a0), at(0.05, () => untint(foe.s));
      }),
    );

    // Up, beside the foe if there is ground to land on.
    at(1.65, () => {
      this.echo(s, EMBER, 0.85);
      const by = foe && { col: foe.at.col - way, row: foe.at.row };
      if (by && !this.shut(by) && clearLine(hero.at, by) && !this.foes.some((f) => !f.dead && f.at.col === by.col && f.at.row === by.row)) {
        hero.at = by;
        s.setPosition((by.col + 0.5) * CELL, (by.row + 0.75) * CELL);
      } else s.setPosition(home.x, home.y);
      pose(HERO_ART.attack.key, 1);
      this.vault((hit - 1.65) * 1000, 170);
      play(DASH, 0.8, 0.8);
      cam.zoomTo(zoom * 1.5, 420, "Quad.easeOut", true);
    });

    // Down: the fight goes on from here, and this blow is all of it.
    at(hit, () => {
      pose(HERO_ART.attack.key, 2);
      this.cinema = this.gone = this.crossingFog = false;
      this.hooks.onCinema?.(false);
      this.tweens.add({ targets: dark, alpha: 0, duration: 130, onComplete: () => dark.destroy() });
      s.setDepth(Math.max(standing(s.y), foe ? standing(foe.s.y) + 1 : 0));
      if (foe && !foe.dead) foe.s.setDepth(standing(foe.s.y));
      cam.flash(130, 255, 225, 170);
      cam.zoomTo(zoom, 700, "Sine.easeInOut", true);
      if (!this.free) cam.startFollow(s, true, 0.15, 0.15);
      play(TROLL_SLAM, 1);
      play(TROLL_LAND, 1);
      this.shock(s.x, s.y);
      this.burst(hero, "cracks", EMBER);
      this.fireRing(1.9, 16);
      this.dust(hero.at, 14, 2.6);
      for (const [c, r, d] of [[0, 0, 0], [-1, -1, 90], [1, 1, 160]] as const) at(d / 1000, () => this.blast({ col: Math.floor(mark.x / CELL) + c, row: Math.round(mark.y / CELL - 0.75) + r }, 0xffffff, c ? 0.9 : 1.6));
      if (foe && !foe.dead) (this.lastHit = foe), this.hurt(hero, foe, Math.round(this.gear.attack * blow), false, true, stagger);
      cam.shake(480, 0.018);
    });
    at(hit + 0.14, () => !hero.dead && pose(HERO_ART.attack.key, 3));
    at(hit + rest, () => !hero.dead && !this.gone && (this.play(s, hero.idle), s.setDepth(standing(s.y))));
  }

  /** The captain off the ground for `ms`, as in the leap into a boat. Only drawn higher, by its origin, so its feet stay
   *  where blows are measured; its shadow is left under it. */
  private vault(ms: number, high: number, s = this.hero!.s): void {
    const y = s.originY;
    const shade = this.add.ellipse(s.x, s.y, 58 * s.scaleX, 18 * s.scaleX, 0x101820, 0.35).setDepth(s.depth - 1);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: ms,
      onUpdate: (tw) => {
        const k = tw.getValue() ?? 1;
        s.setOrigin(s.originX, y + (Math.sin(Math.PI * Math.sqrt(k)) * high) / s.height);
        shade.setPosition(s.x, s.y).setScale(1 - 0.35 * Math.sin(Math.PI * k));
      },
      onComplete: () => (s.setOrigin(s.originX, y), shade.destroy()),
    });
  }

  /** Thrown a tile straight back from the hero, if the ground allows, and staggered a moment either way. */
  private knockBack(f: Foe, time: number): void {
    const hero = this.hero!;
    const to = { col: f.at.col + Math.sign(f.at.col - hero.at.col), row: f.at.row + Math.sign(f.at.row - hero.at.row) };
    // Braced in a committed blow, it is not thrown out of reach.
    if (this.flinch(f, time, 500)) return;
    f.busy = Math.max(f.busy, time + 500);
    f.way = [];
    if (to.col === f.at.col && to.row === f.at.row) return;
    if (!canStep(f.at, to) || this.shut(to) || this.foes.some((o) => o !== f && !o.dead && o.at.col === to.col && o.at.row === to.row)) return;
    f.at = to;
    const y = (to.row + 0.75) * CELL;
    this.tweens.add({ targets: f.s, x: (to.col + 0.5) * CELL, y, duration: 180, ease: "Cubic.easeOut", onComplete: () => f.s.setDepth(standing(y)) });
  }

  private talkTo(f: Folk): void {
    const hero = this.hero!;
    if (f.leading || (!this.free && tileDistance(f.at, hero.at) > TALK_RANGE)) return;
    hero.way = [];
    f.bubble?.destroy();
    f.bubble = null;
    f.s.setFlipX(hero.s.x < f.s.x);
    hero.s.setFlipX(f.s.x < hero.s.x);
    const t = nextTalk(f.npc, this.heard, this.seen, f.talks);
    this.stood = hero.at;
    const done = chosenDeed(t, this.flags);
    this.talk = done
      ? { folk: f, lines: done.lines, key: talkKey(f.npc, t), page: 0, pick: 0 }
      : { folk: f, lines: t.lines, key: talkKey(f.npc, t), sets: t.sets, gives: t.gives, throws: t.throws, page: 0, deeds: t.deeds, pick: 0 };
    this.say();
  }

  /** A note opened, shown as a talk is, or closed; `said` puts its words in the talk box, not on paper. */
  private read(n: Note | null, said = false): void {
    this.reading = n;
    if (n && !said) play(PAGE);
    this.hooks.onSay?.(n && { name: "A note in the sand", text: n.text, more: false, note: !said, whole: said });
  }

  /** A note lying on the ground, glowing softly so it is seen from a way off. */
  private addNote(n: Note): void {
    const [x, y] = [(n.at.col + 0.5) * CELL, (n.at.row + 0.6) * CELL];
    this.add.image(x, y, "note").setScale(0.32).setAngle(Math.random() * 24 - 12).setDepth(DEPTH.unit - 1);
    const glow = this.add.image(x, y, "glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb347).setScale(0.45).setDepth(DEPTH.unit - 1);
    this.tweens.add({ targets: glow, alpha: { from: 0.25, to: 0.6 }, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  private say(): void {
    const t = this.talk;
    const choosing = t && this.choosing();
    this.hooks.onSay?.(t ? { name: t.folk.npc.name, text: t.lines[t.page]!, more: t.page < t.lines.length - 1, voice: t.folk.npc.voice, ...(choosing && { deeds: { labels: t.deeds!.map((d) => d.label), pick: t.pick } }) } : null);
  }

  /** On its last page, a talk that ends on deeds waits for one. */
  private choosing(): boolean {
    const t = this.talk;
    return !!t?.deeds && t.page === t.lines.length - 1;
  }

  /** A deed done at a talk's end: the talk heard, its flag and gifts as a talk's own, then their answer to it. */
  private doDeed(i: number): void {
    const t = this.talk!;
    const deed = t.deeds![i]!;
    const first = !this.heard.has(t.key);
    this.heard.add(t.key);
    remember(HEARD, this.heard);
    play(CONFIRM);
    this.flag(deed.sets);
    if (first && t.gives) this.gain(t.gives);
    Object.assign(t, { lines: deed.lines, page: 0, deeds: undefined, sets: undefined, gives: undefined, throws: undefined });
    this.say();
  }

  /** W/S over a talk's deeds. */
  private pickDeed(d: number): void {
    const t = this.talk!;
    t.pick = (t.pick + d + t.deeds!.length) % t.deeds!.length;
    play(CLICK);
    this.say();
  }

  /** On to the next page; past the last, the talk is heard and done. */
  private nextPage(): void {
    const t = this.talk;
    if (!t || this.hooks.typing?.()) return;
    if (this.choosing()) return this.doDeed(t.pick);
    if (++t.page >= t.lines.length) {
      const first = !this.heard.has(t.key);
      this.heard.add(t.key);
      remember(HEARD, this.heard);
      this.heedStanding();
      // A talk heard to its end can move someone on: they are elsewhere the next time this area is entered.
      if (t.sets) this.flag(t.sets);
      if (first && t.gives) this.gain(t.gives);
      const thrown = first && t.throws;
      if (thrown) this.throwDown(t.folk, thrown);
      this.talk = null;
      this.say();
      // Talked out, a merchant's menu comes back, as in the Souls games; not over a good just thrown, to be gone for.
      if (!thrown && (this.walker(t.folk.npc) || t.folk.npc.shop) && this.folk.includes(t.folk)) this.openMenu(t.folk);
      return;
    }
    this.say();
  }

  /** Once a frame: folk greet a captain who comes near and turn to them; one walked away from mid-talk calls after. */
  private mind(): void {
    const hero = this.hero!;
    for (const f of this.folk) {
      if (f.leading) continue;
      const d = tileDistance(f.at, hero.at);
      if (d <= TALK_RANGE && !hero.dead) {
        if (this.toLead(f)) {
          this.guide(f);
          if (f.leading) continue;
        }
        if (!f.near && this.talk?.folk !== f) this.callOut(f, this.greetOf(f.npc));
        f.near = true;
        f.s.setFlipX(hero.s.x < f.s.x);
      } else if (d > TALK_RANGE + 1) f.near = false;
      // Dev mode talks from anywhere: a talk opened from afar ends on the first step, not a walk further off.
      const off = d > TALK_RANGE && !sameCell(this.stood, hero.at);
      if (this.talk?.folk === f && off) {
        this.talk = null;
        this.say();
        this.callOut(f, f.npc.part);
      }
      if (this.menu?.folk === f && off) this.closeMenu(true);
    }
    if (this.reading && !this.free && tileDistance(this.reading.at, hero.at) > 1) this.read(null);
    if (this.board && !this.free && tileDistance(LANE_HOUSE.at, hero.at) > 1) this.closeBoard();
    const t = this.talk || this.menu || this.board || this.reading || hero.dead || this.gone ? undefined : this.eTarget();
    const action = t ? this.eWord(t) : null;
    const more = !!t && this.eCount > 1;
    if (`${action}|${more}` !== this.nearName) {
      this.nearName = `${action}|${more}`;
      this.hooks.onNear?.(action, more);
    }
  }

  /** A tier's ground, every tile some area's, with a 3 tile margin, in px; rock and open sky are not ground. */
  private landBox(tier: AtlasTier): Phaser.Geom.Rectangle {
    let [c0, c1, r0, r1] = [Infinity, -Infinity, Infinity, -Infinity];
    tier.areaAt.forEach((line, r) => {
      for (let c = 0; c < line.length; c++) if (line[c] !== "-") [c0, c1, r0, r1] = [Math.min(c0, c), Math.max(c1, c), Math.min(r0, r), Math.max(r1, r)];
    });
    const m = 3;
    if (c0 > c1) return new Phaser.Geom.Rectangle(0, 0, STRAT_COLS * CELL, STRAT_ROWS * CELL);
    return new Phaser.Geom.Rectangle((c0 - m) * CELL, (r0 - m) * CELL, (c1 - c0 + 1 + 2 * m) * CELL, (r1 - r0 + 1 + 2 * m) * CELL);
  }

  private freeFit(): number {
    const cam = this.active;
    return Math.min(cam.height / this.freeBox!.height, (cam.width * (1 - (this.hooks.inset?.() ?? 0))) / this.freeBox!.width);
  }

  /** The whole tier in view, in the part of the screen the map's panel leaves clear. */
  private fitTier(): void {
    const cam = this.active;
    const zoom = this.freeFit();
    cam.setZoom(zoom);
    cam.centerOn(this.freeBox!.centerX - ((this.hooks.inset?.() ?? 0) * cam.width) / 2 / zoom, this.freeBox!.centerY);
  }

  /** Off play, the view's edges held inside the free box, or the box centred on an axis the view is wider than. */
  private clampFree(): void {
    const b = this.freeBox;
    if (!b || this.playing) return;
    const cam = this.active;
    const axis = (mid: number, view: number, lo: number, hi: number): number =>
      view >= hi - lo ? (lo + hi) / 2 : Phaser.Math.Clamp(mid, lo + view / 2, hi - view / 2);
    cam.centerOn(
      // A panel over the left: the box reaches out under it, so a land at the edge can still come clear of it.
      axis(cam.scrollX + cam.width / 2, cam.width / cam.zoom, b.left - ((this.hooks.inset?.() ?? 0) * cam.width) / cam.zoom, b.right),
      axis(cam.scrollY + cam.height / 2, cam.height / cam.zoom, b.top, b.bottom),
    );
  }

  private devState(): DevState {
    const hero = this.hero;
    const local = this.local;
    return {
      area: local?.area ?? "landing",
      hero: hero && { col: hero.at.col, row: hero.at.row },
      district: (hero && local && districtOf(local, hero.at.col, hero.at.row)?.name) || null,
      gold: this.gold,
      flags: [...this.flags],
      keys: [...remembered<string>(KEYS)],
      slain: [...remembered<string>(SLAIN)],
      kindled: [...remembered<string>(KINDLED)],
      heard: [...this.heard],
      npcs: this.folk.map((f) => ({ id: f.npc.id, name: f.npc.name, col: f.at.col, row: f.at.row, shop: !!f.npc.shop, here: true })),
      exits: (local?.exits ?? []).map((e) => ({ name: e.name, to: e.to, col: e.at.col, row: e.at.row, barred: barred(e, local?.area) })),
      spots: [
        ...(local?.fires ?? []).map((f) => ({ kind: "fire" as const, name: f.name ?? (local && districtOf(local, f.col, f.row)?.name) ?? "Bonfire", col: f.col, row: f.row })),
        ...(local?.bosses ?? []).map((b) => ({ kind: "boss" as const, name: b.name, col: b.col, row: b.row, boss: this.bossAt(b) })),
        ...this.notes.map((n) => ({ kind: "note" as const, name: n.text.split(/[.!?\n]/)[0]!.slice(0, 40), col: n.at.col, row: n.at.row })),
        ...(local?.area === LANE_HOUSE.area ? [{ kind: "note" as const, name: "Lane House", col: LANE_HOUSE.at.col, row: LANE_HOUSE.at.row + 1 }] : []),
        ...(local?.locks ?? []).flatMap((l) => (l.lever ? [{ kind: "note" as const, name: l.lever.verb, col: l.lever.at.col, row: l.lever.at.row + 1 }] : [])),
      ],
      free: this.free,
      god: this.devGod,
      flasks: this.flasks,
      levels: levels(),
    };
  }

  private emitDev(): void {
    if (!this.local || !this.hooks.onDev) return;
    const s = this.devState();
    const key = JSON.stringify(s);
    if (key === this.devKey) return;
    this.devKey = key;
    this.hooks.onDev(s);
  }

  /** The kind of boss kept at a cell. */
  private bossAt(b: Cell): string | undefined {
    return this.local!.dwellers.find((d) => BOSSES.has(d.kind) && tileDistance({ col: Math.round(d.col), row: Math.round(d.row) }, b) <= 2)?.kind;
  }

  private devPull(l: Lock): void {
    if (!this.lockPosts.some((p) => p.lock === l)) {
      this.flags.delete(l.flag as WorldFlag);
      this.lockGates([l]);
    }
    this.setFree(false, l.lever!.at);
    this.time.delayedCall(350, () => {
      this.pullLever(l);
      const over = this.time.addEvent({ delay: 500, loop: true, callback: () => !this.gone && (over.remove(), this.setFree(true)) });
    });
  }

  private devMeet(kind: string): void {
    const d = this.local?.dwellers.find((o) => o.kind === kind && BOSSES.has(kind));
    if (!d || !this.hero || this.hero.dead || this.gone || this.staged) return;
    const clear = (): void => {
      const f = this.foes.find((o) => o.kind === kind && this.isBoss(o));
      if (!f) return;
      f.asleep?.remove();
      f.bar.destroy();
      f.s.destroy();
      this.foes.splice(this.foes.indexOf(f), 1);
    };
    const met = this.met.has(kind);
    this.staged = kind;
    clear();
    this.met.delete(kind);
    this.clearMist(kind, 300);
    this.addFoe(d);
    const at = { col: Math.round(d.col), row: Math.round(d.row) };
    // One that drops comes down once the captain is under it.
    const drops = this.aloft?.kind === kind;
    // At the play zoom at once: the scene takes its own zoom from it.
    this.setFree(false, { col: at.col, row: at.row + (drops ? 1 : 4) }, true);
    const foe = (): Foe | undefined => this.foes.find((o) => o.kind === kind && this.isBoss(o));
    if (!drops) this.time.delayedCall(350, () => !this.met.has(kind) && this.meet(foe()!));
    let landed = 0;
    const over = this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        if (foe()) landed ||= this.time.now;
        // The troll has no scene but his fall and his roar.
        if (!landed || this.gone || (kind === "troll" ? this.time.now < landed + 2200 : !this.met.has(kind))) return;
        over.remove();
        this.staged = null;
        if (!met) this.met.delete(kind);
        if (remembered(SLAIN).has(kind)) clear();
        this.setFree(true);
      },
    });
  }

  private devFell(kind: string): void {
    const at = this.local?.bosses.find((b) => this.bossAt(b) === kind);
    if (!at || !this.hero || this.hero.dead || this.gone || remembered(SLAIN).has(kind)) return;
    this.flyTo({ col: at.col + 0.5, row: at.row + 0.5 }, AREA_ROWS);
    this.time.delayedCall(1100, () => {
      // One that waits overhead for the captain has no body yet.
      if (this.aloft?.kind === kind) {
        this.addFoe(this.aloft, true);
        this.aloft = null;
      }
      const f = this.foes.find((o) => o.kind === kind && !o.dead && this.isBoss(o));
      if (!f) return;
      f.s.setAlpha(1);
      this.fall(f);
    });
  }

  /** Dev: the names of folk, exits, bosses and bonfires over the map, kept readable at the whole-map zoom. */
  private devLabels(): void {
    const gone = new Set<Phaser.GameObjects.GameObject>(this.devText);
    this.names = this.names.filter((n) => !gone.has(n.text));
    for (const t of this.devText) t.destroy();
    this.devText = [];
    for (const f of this.folk) f.tag.setVisible(!this.free);
    if (!this.free || !this.local) return;
    const label = (x: number, y: number, s: string, color: string): void => {
      const t = this.add.text(x, y, s, { fontFamily: FONT, fontSize: "24px", fontStyle: "bold", color, stroke: "#1c2634", strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(DEPTH.fx + 3);
      this.names.push({ text: t, px: 12, tier: this.view });
      this.devText.push(t);
    };
    for (const f of this.folk) label(f.s.x, f.s.y - 1.05 * CELL, f.npc.short ?? f.npc.name, "#f2d48a");
    for (const e of this.local.exits) {
      const tall = e.name.includes("Lift") || e.kind === "lift" || this.hasGate(e);
      label((e.at.col + 0.5) * CELL, (e.at.row - (tall ? 1.6 : 0)) * CELL, barred(e, this.local.area) ? `${e.name} (barred)` : e.name, "#9cdcff");
    }
    for (const b of this.local.bosses) label((b.col + 0.5) * CELL, (b.row - 1) * CELL, b.name, "#f0907a");
    for (const f of this.local.fires) label((f.col + 0.5) * CELL, (f.row - 0.6) * CELL, fireName(this.local, f), "#ffc06a");
  }

  private devTalk(id: string, anew = false): void {
    const f = this.folk.find((x) => x.npc.id === id);
    if (!f || !this.hero) return;
    if (this.free) this.flyTo({ col: f.at.col + 0.5, row: f.at.row + 0.5 }, AREA_ROWS);
    this.closeMenu(false);
    this.talk = null;
    this.read(null);
    if (anew) {
      // Beside them, for whatever they hand over.
      const hero = this.hero;
      hero.at = this.standNear({ col: f.at.col + 1, row: f.at.row + 1 }) ?? hero.at;
      hero.way = [];
      hero.s.setPosition((hero.at.col + 0.5) * CELL, (hero.at.row + 0.75) * CELL).setVisible(true);
      for (const t of f.npc.talks) {
        this.heard.delete(talkKey(f.npc, t));
        if (!t.throws) continue;
        const bought = remembered<string>(BOUGHT);
        bought.delete(t.throws);
        remember(BOUGHT, bought);
        store(THROWN, stored<Thrown[]>(THROWN, []).filter((x) => x.item !== t.throws));
        for (const p of this.piles.filter((x) => x.item === t.throws)) {
          this.piles.splice(this.piles.indexOf(p), 1);
          p.s.destroy();
        }
        f.s.setCrop();
      }
      remember(HEARD, this.heard);
    }
    if (this.walker(f.npc) || f.npc.shop) this.openMenu(f);
    else this.talkTo(f);
  }

  private devRead(n: Note): void {
    this.closeMenu(false);
    this.talk = null;
    this.read(n);
  }

  private devSet(patch: DevPatch): void {
    if (patch.gold !== undefined) this.setGold(patch.gold);
    if (patch.god !== undefined) this.devGod = patch.god;
    if (patch.levels) {
      store(LEVELS, patch.levels);
      if (this.hero) this.regear();
    }
    if (patch.heal && this.hero) {
      this.hero.hp = this.hero.max;
      this.stamina = this.gear.stamina;
      this.flasks = maxFlasks();
    }
    if (patch.flasks !== undefined) this.flasks = patch.flasks;
    if (patch.heal || patch.flasks !== undefined) this.hooks.onFlasks?.(this.flasks, maxFlasks());
    if (patch.flags) remember(FLAGS, (this.flags = new Set(patch.flags)));
    if (patch.keys) remember(KEYS, new Set(patch.keys));
    if (patch.slain) remember(SLAIN, new Set(patch.slain));
    this.devLabels();
    this.emitDev();
  }

  update(time: number, delta: number): void {
    this.torchGlows = this.torchGlows.filter(({ s, glow }) => {
      if (!s.active || s.alpha === 0) return void glow.destroy();
      glow.setPosition(s.x + (s.flipX ? -14 : 14), s.y - 40).setVisible(s.visible);
      return true;
    });
    // Each frame, so a wheel zoom easing out is held to the island as well as a drag.
    this.clampFree();
    const act = this.active;
    if (this.hero) {
      // The free camera takes the hero out of the world: nothing walks, greets, prompts, picks up or parts for it.
      if (!this.free) {
        // A long stall (a tab in the background) is not a long stride.
        this.fight(time, Math.min(delta, 100));
        runTick(Math.min(delta, 100));
        this.mind();
        // Done with a merchant, menu and talk both over: the camera draws back out.
        if (this.close === "folk" && !this.menu && !this.talk) this.closeUp(null);
        this.gather();
        this.partMist();
        this.reachWard();
      }
      for (const b of [this.hero, ...this.foes, ...this.band]) this.drawBar(b);
      // The HUD's bars, a few times a second and only when they change.
      if (time - this.vitalsAt > 80) {
        this.vitalsAt = time;
        const v: Vitals = { hp: this.hero.hp, max: this.hero.max, stamina: Math.round(this.stamina), staminaMax: this.gear.stamina, saves, spirit: Math.round(this.spirit) };
        const goal = this.wayGoal();
        if (goal) v.way = (Math.round(Phaser.Math.RadToDeg(Math.atan2((goal.col + 0.5) * CELL - this.hero.s.x, -((goal.row + 0.5) * CELL - this.hero.s.y))) / 5) * 5 + 360) % 360;
        const { x, y } = this.hero.s;
        const h = this.heading;
        const moved = Math.hypot(x - h.x, y - h.y);
        // A jump of more than two tiles is a new map or a lift, not a step: start again from there, still facing as before.
        if (moved > 2 * CELL) Object.assign(h, { x, y });
        else if (moved > 6) Object.assign(h, { deg: (Math.round(Phaser.Math.RadToDeg(Math.atan2(x - h.x, -(y - h.y))) / 15) * 15 + 360) % 360, x, y });
        if (this.chart) v.chart = {
            ...this.chart,
            marks: this.chart.marks.map((m) => (m.kind === "fire" && this.unlit.has(this.fireKey({ col: m.col - CHART_PAD, row: m.row - CHART_PAD })) ? { ...m, kind: "cold" } : m)),
            heading: h.deg,
            px: CHART_PX,
            cols: STRAT_COLS + 2 * CHART_PAD,
            rows: STRAT_ROWS + 2 * CHART_PAD,
            col: Math.round((2 * this.hero.s.x) / CELL) / 2 + CHART_PAD,
            row: Math.round((2 * this.hero.s.y) / CELL) / 2 + CHART_PAD,
            ...(goal && { goal: { col: goal.col + CHART_PAD, row: goal.row + CHART_PAD } }),
          };
        const key = `${v.hp},${v.max},${v.stamina},${v.staminaMax},${v.spirit},${v.way},${v.saves},${v.chart?.url.length},${v.chart?.col},${v.chart?.row},${v.chart?.heading},${this.unlit.size},${goal?.col},${goal?.row}`;
        if (key !== this.vitalsKey) {
          this.vitalsKey = key;
          this.hooks.onVitals?.(v);
        }
        if (this.dev) this.emitDev();
        // A boss shows its bar as its fight opens: a room's boss once the captain stands in its room, mist parted, and has it
        // in view; any other within its leash.
        const hero = this.hero;
        const arena = this.arenaHere();
        const inRoom = !!arena && !this.mist.has(arena.boss) && districtOf(this.local!, hero.at.col, hero.at.row) === this.roomOf(arena);
        const seen = (f: Foe): boolean => this.active.worldView.contains(f.s.x, f.s.y);
        // No fight under the free camera, and its whole map has every boss in view.
        const found = hero.dead || this.free || this.crossingFog
          ? undefined
          : this.foes.find((f) => this.isBoss(f) && !f.dead && (f.kind === arena?.boss ? inRoom && seen(f) : tileDistance(f.at, hero.at) <= f.stats.leash));
        const name = found && this.local?.bosses.slice().sort((a, b) => tileDistance(a, found.home) - tileDistance(b, found.home))[0]?.name;
        // The troll is the Landing's lesson, met with no ceremony.
        if (found && !this.cinema && found.kind !== "troll" && !this.met.has(found.kind)) this.meet(found);
        const boss = this.cinema ? undefined : found;
        if (!this.cinema && !boss !== !this.bossTune) {
          this.bossTune?.();
          this.bossTune = boss ? loop(BOSS_MUSIC, 0.8, 2500) : null;
        }
        const reels = boss && BOSS_KITS[boss.kind]?.stagger;
        const stagger = reels ? (time < (boss.reeling ?? 0) ? 1 : (boss.hits ?? 0) / reels) : undefined;
        const bossKey = boss ? `${name},${boss.hp},${stagger}` : "";
        if (bossKey !== this.bossKey) {
          this.bossKey = bossKey;
          this.hooks.onBoss?.(boss ? { name: name ?? boss.kind, hp: boss.hp, max: boss.max, stagger } : null);
        }
      }
    }
    for (const { text, px, tier, rows } of this.names) {
      text.setVisible(tier === this.view && (rows === undefined || act.zoom >= this.zoomFor(rows)));
      text.setScale(Math.max(1, (px * DPR) / (Number.parseInt(String(text.style.fontSize)) * act.zoom)));
    }
    // Off screen, and on the tiers not in view, sprites skip drawing and animating.
    const w = act.width / act.zoom;
    const h = act.height / act.zoom;
    const x = act.scrollX + (act.width - w) / 2;
    const y = act.scrollY + (act.height - h) / 2;
    for (const { s, b, tier } of this.live) {
      const on = tier === this.view && b.right > x && b.x < x + w && b.bottom > y && b.y < y + h;
      s.setVisible(on);
      s.active = on;
    }
  }
}

export function startAtlas(parent: HTMLElement, hooks: AtlasHooks): { destroy: () => void; ready: Promise<void> } {
  return startGame(parent, "atlas", AtlasScene, hooks);
}
