"use client";

import { useEffect, useRef } from "react";

import { packUrl } from "../../game/art";

/** One thing in a picture: its sheet of `w` by `h` frames, the row its foot is on, and where that foot stands: `x` from -1
 *  at the screen's left edge to 1 at its right, `y` in art px under the shore's top. */
interface Thing {
  sheet: string;
  w: number;
  h: number;
  foot: number;
  x: number;
  y: number;
  /** Art px right of `x`, so what shares an `x` keeps together on any width of screen. */
  dx?: number;
  flip?: boolean;
  /** Art px a second, leftward below 0. */
  walk?: number;
  /** A light it throws, `up` art px over its foot. */
  glow?: { colour: string; r: number; up: number };
  /** Its own light: the hour's never falls on it. */
  lit?: boolean;
  /** Up in the sky, behind the land. */
  sky?: boolean;
  /** Over the horizon: hazed and at half size, its foot behind the sea. */
  far?: boolean;
  /** Art px it stands over its foot, as an archer on a tower does. */
  up?: number;
}

/** Raised ground two rows deep over a rock face, `cols` tiles wide, its top edge at `y`. Round `x`, as a Thing is, or
 *  at -1 and 1 run in from off that edge of the screen. The next one up stands 192 higher, its face on this one's back. */
interface Rise {
  tiles: string;
  x: number;
  y: number;
  cols: number;
  /** A stair down its inner end. */
  stair?: boolean;
  /** Another stands on it: a row more of it at the back, for that one's face and stair to stand on. */
  under?: boolean;
  sky?: boolean;
  far?: boolean;
}

/** One screen's picture, sky to shore. Colours run top to bottom. */
interface Plate {
  sky: string[];
  sea: string[];
  disc?: { x: number; y: number; r: number; colour: string };
  stars?: boolean;
  clouds: { colour: string; much: number };
  tiles: string;
  /** How much of the screen's foot is land, in art px. */
  land: number;
  /** The hour's light, laid over the land and all on it. */
  tint?: { colour: string; much: number };
  rises?: Rise[];
  things: Thing[];
}

const unit = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 192, h: 192, foot: 136, x, y, ...more });
const castle = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 320, h: 256, foot: 249, x, y, ...more });
const house = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 128, h: 192, foot: 174, x, y, ...more });
const tower = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 128, h: 256, foot: 230, x, y, ...more });
const barracks = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 192, h: 256, foot: 245, x, y, ...more });
const chapel = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 192, h: 320, foot: 310, x, y, ...more });
const cave = (x: number, y: number, dx: number): Thing => ({ sheet: "Enemy Pack/Extra/Cave/Cave_Idle.png", w: 192, h: 192, foot: 172, x, y, dx });
const fishHut = (x: number, y: number): Thing => ({ sheet: "Enemy Pack/Extra/Fish Hut/Fish Hut.png", w: 192, h: 192, foot: 177, x, y });
const boat = (x: number, y: number): Thing => ({ sheet: "Enemy Pack/Extra/Boat/Boat_Idle.png", w: 256, h: 256, foot: 183, x, y });
const tree = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 192, h: 192, foot: 169, x, y, ...more });
const bush = (sheet: string, x: number, y: number): Thing => ({ sheet, w: 128, h: 128, foot: 78, x, y });
const gold = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 128, h: 128, foot: 96, x, y, ...more });
const fire = (x: number, y: number, r: number, dx = 0): Thing => ({ sheet: "Effects/Fire/Fire.png", w: 128, h: 128, foot: 100, x, y, dx, lit: true, glow: { colour: "255, 150, 60", r, up: 22 } });
const lancer = (x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet: "Units/Blue Units/Lancer/Lancer_Idle.png", w: 320, h: 320, foot: 196, x, y, ...more });
const stump = (sheet: string, x: number, y: number): Thing => ({ sheet, w: 192, h: 256, foot: 230, x, y });
const lamp = { colour: "255, 176, 72", r: 62, up: 40 };

const pine = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 192, h: 256, foot: 230, x, y, ...more });
const rock = (n: number, x: number, y: number): Thing => ({ sheet: `Terrain/Decorations/Rocks/Rock${n}.png`, w: 64, h: 64, foot: 46, x, y });
/** A tower with its archer on top. */
const watch = (colour: string, x: number, y: number, more: Partial<Thing> = {}): Thing[] => [
  tower(`Buildings/${colour} Buildings/Tower.png`, x, y, more),
  unit(`Units/${colour} Units/Archer/Archer_Idle.png`, x, y, { up: 118, ...more }),
];
/** Things placed by art px in from one edge of the screen, -1 the left and 1 the right, so they keep to its cliffs. */
const from = (edge: -1 | 1, things: Thing[]): Thing[] => things.map((o) => ({ ...o, x: edge, dx: -edge * o.x }));

/** Things on the land over the horizon round `x`, by art px from its middle. It is drawn at half size. */
const faraway = (x: number, things: Thing[]): Thing[] => things.map((o) => ({ ...o, x, dx: o.x, far: true }));

/** The prologue's screens in order, from dawn over a warm land to the harbour at night. */
export const PLATES: readonly Plate[] = [
  {
    sky: ["#4fa3c7", "#9fd3c8", "#fbe3a0", "#f8b063", "#ef8354"],
    sea: ["#f2b26b", "#5fbcae", "#3f9fa3"],
    disc: { x: -0.82, y: 0.24, r: 54, colour: "#fff3c4" },
    clouds: { colour: "#ffd9a8", much: 0.55 },
    tiles: "Terrain/Tileset/Tilemap_color1.png",
    land: 200,
    tint: { colour: "#ff9a3c", much: 0.1 },
    rises: [
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: -0.16, y: -120, cols: 15, far: true },
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: -1, y: -30, cols: 5, stair: true },
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: 1, y: -30, cols: 8, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color1.png", x: 1, y: -222, cols: 5, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: 1, y: -414, cols: 3, stair: true },
    ],
    things: [
      ...faraway(-0.16, [
        pine("Terrain/Resources/Wood/Trees/Tree1.png", -400, -50),
        pine("Terrain/Resources/Wood/Trees/Tree2.png", -320, -20),
        house("Buildings/Blue Buildings/House1.png", -190, -40),
        tower("Buildings/Blue Buildings/Tower.png", -60, -50),
        house("Buildings/Blue Buildings/House2.png", 80, -30),
        chapel("Buildings/Purple Buildings/Monastery.png", 250, -40),
        pine("Terrain/Resources/Wood/Trees/Tree1.png", 400, -30),
      ]),
      // The Order's chapel, over an old king's barrow.
      ...from(-1, [
        chapel("Buildings/Purple Buildings/Monastery.png", 92, 72),
        tree("Terrain/Resources/Wood/Trees/Tree3.png", 186, 36),
        tree("Terrain/Resources/Wood/Trees/Tree4.png", 238, 70),
        cave(200, 170, 0),
        bush("Terrain/Decorations/Bushes/Bushe1.png", 66, 176),
      ]),
      // Lanternport's mine hill, worked right up its face.
      ...from(1, [
        ...watch("Blue", 72, -314),
        barracks("Buildings/Blue Buildings/Barracks.png", 108, -110),
        bush("Terrain/Decorations/Bushes/Bushe3.png", 226, -120),
        { sheet: "Resources/Gold Mine/GoldMine_Active.png", w: 192, h: 128, foot: 118, x: 122, y: 4 },
        unit("Units/Blue Units/Pawn/Pawn_Interact Pickaxe.png", 214, 34),
        house("Buildings/Blue Buildings/House1.png", 316, 56),
        house("Buildings/Blue Buildings/House2.png", 404, 88),
        { sheet: "Resources/Gold Mine/GoldMine_Active.png", w: 192, h: 128, foot: 118, x: 236, y: 176 },
        gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 5.png", 340, 176),
        gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 4.png", 96, 182),
        unit("Units/Blue Units/Pawn/Pawn_Interact Pickaxe.png", 392, 180),
        rock(1, 160, 180),
      ]),
      house("Buildings/Blue Buildings/House3.png", -0.26, 34),
      house("Buildings/Blue Buildings/House2.png", -0.26, 84, { dx: 104 }),
      tree("Terrain/Resources/Wood/Trees/Tree4.png", -0.26, 44, { dx: 186 }),
      unit("Units/Blue Units/Pawn/Pawn_Run Gold.png", 0.2, 172, { flip: true, walk: -16 }),
      { sheet: "Resources/Sheep/HappySheep_Idle.png", w: 128, h: 128, foot: 86, x: -0.36, y: 146 },
      { sheet: "Resources/Sheep/HappySheep_Bouncing.png", w: 128, h: 128, foot: 86, x: -0.29, y: 178, flip: true },
      gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 3.png", 0.02, 160),
    ],
  },
  {
    sky: ["#2b7fc4", "#5fb6df", "#a9def0", "#e6f6ea"],
    sea: ["#7fd6d2", "#47aba9", "#2f93a0"],
    clouds: { colour: "#ffffff", much: 0 },
    tiles: "Terrain/Tileset/Tilemap_color3.png",
    land: 200,
    rises: [
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: 0, y: -120, cols: 17, far: true },
      { tiles: "Terrain/Tileset/Tilemap_color1.png", x: 0.86, y: -418, cols: 4, sky: true },
      { tiles: "Terrain/Tileset/Tilemap_color1.png", x: -1, y: -30, cols: 6, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: -1, y: -222, cols: 4, stair: true },
      { tiles: "Terrain/Tileset/Tilemap_color5.png", x: 1, y: -30, cols: 6, stair: true },
    ],
    things: [
      ...faraway(0, [
        pine("Terrain/Resources/Wood/Trees/Tree2.png", -470, -40),
        pine("Terrain/Resources/Wood/Trees/Tree1.png", -390, -20),
        chapel("Buildings/Purple Buildings/Monastery.png", -250, -40),
        house("Buildings/Purple Buildings/House2.png", -100, -30),
        pine("Terrain/Resources/Wood/Trees/Tree1.png", 120, -40),
        tower("Buildings/Black Buildings/Tower.png", 260, -40),
        house("Buildings/Black Buildings/House1.png", 380, -30),
        pine("Terrain/Resources/Wood/Trees/Tree2.png", 480, -30),
      ]),
      // Sunhold, over the Citadel that pays for it.
      house("Buildings/Yellow Buildings/House1.png", 0.86, -330, { dx: -74, sky: true }),
      ...watch("Yellow", 0.86, -314, { dx: 28, sky: true }),
      { sheet: "Terrain/Decorations/Clouds/Clouds_01.png", w: 576, h: 256, foot: 160, x: 0.86, y: -182, sky: true },
      // Highward on the hill, Lanternport down by the sea.
      ...from(-1, [
        ...watch("Blue", 72, -132),
        house("Buildings/Blue Buildings/House1.png", 156, -146),
        castle("Buildings/Blue Buildings/Castle.png", 168, 88),
        house("Buildings/Blue Buildings/House3.png", 276, 186),
        house("Buildings/Blue Buildings/House2.png", 480, 58),
        rock(3, 96, 180),
        bush("Terrain/Decorations/Bushes/Bushe2.png", 170, 186),
      ]),
      // Stiltwater, out on its stilts.
      fishHut(-0.01, 10),
      house("Buildings/Yellow Buildings/House2.png", 0.05, 104),
      // Kingsrest's chapel.
      chapel("Buildings/Purple Buildings/Monastery.png", 0.22, 164),
      // The Citadel on its crag.
      ...from(1, [
        castle("Buildings/Black Buildings/Castle.png", 168, 88),
        gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 5.png", 78, 178),
        gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 4.png", 142, 188),
        gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 3.png", 40, 190),
        unit("Units/Black Units/Warrior/Warrior_Idle.png", 262, 184, { flip: true }),
      ]),
      // Five shares of the crown, each on its way home.
      unit("Units/Blue Units/Pawn/Pawn_Run Gold.png", -0.34, 150, { flip: true, walk: -7 }),
      unit("Units/Blue Units/Pawn/Pawn_Run Gold.png", -0.22, 184, { flip: true, walk: -9 }),
      unit("Units/Yellow Units/Pawn/Pawn_Run Gold.png", -0.09, 160, { walk: 3 }),
      unit("Units/Purple Units/Pawn/Pawn_Run Gold.png", 0.03, 188, { walk: 5 }),
      unit("Units/Black Units/Pawn/Pawn_Run Gold.png", 0.34, 186, { walk: 9 }),
    ],
  },
  {
    sky: ["#231a3d", "#4b2f66", "#8f3f6e", "#d9605a", "#f2a057"],
    sea: ["#b45a6a", "#5a3f6c", "#3a3358"],
    clouds: { colour: "#3a2a55", much: 0.8 },
    tiles: "Terrain/Tileset/Tilemap_color5.png",
    land: 200,
    tint: { colour: "#4b3f66", much: 0.38 },
    rises: [
      { tiles: "Terrain/Tileset/Tilemap_color5.png", x: 0.1, y: -120, cols: 13, far: true },
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: -1, y: -30, cols: 4, stair: true },
      { tiles: "Terrain/Tileset/Tilemap_color4.png", x: 1, y: -30, cols: 7, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color5.png", x: 1, y: -222, cols: 5, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color4.png", x: 1, y: -414, cols: 4, stair: true },
    ],
    things: [
      ...faraway(0.1, [
        tower("Buildings/Black Buildings/Tower.png", -330, -40),
        house("Buildings/Black Buildings/House3.png", -200, -30),
        castle("Buildings/Black Buildings/Castle.png", 40, -30),
        tower("Buildings/Black Buildings/Tower.png", 290, -40),
      ]),
      // Highward's rampart, and what spears it had left.
      ...from(-1, [
        ...watch("Blue", 72, 40),
        fire(154, 74, 230),
        lancer(202, 40),
        lancer(98, 92),
        lancer(320, 120),
        unit("Units/Blue Units/Warrior/Warrior_Guard.png", 262, 180),
        rock(2, 84, 182),
      ]),
      // The moor's burned hamlet.
      { sheet: "Enemy Pack/Extra/Dead Tree/Dead Tree.png", w: 384, h: 320, foot: 314, x: -0.17, y: 168 },
      house("Buildings/Black Buildings/House1.png", 0.1, 30),
      house("Buildings/Black Buildings/House3.png", 0.1, 78, { dx: 92 }),
      { sheet: "Enemy Pack/Extra/Skull decorations/Skull Spike_01.png", w: 64, h: 128, foot: 94, x: 0.03, y: 96 },
      { sheet: "Enemy Pack/Extra/Skull decorations/Skull Spike_01.png", w: 64, h: 128, foot: 94, x: 0.21, y: 146 },
      stump("Terrain/Resources/Wood/Trees/Stump 1.png", -0.42, 186),
      // The Citadel, step over step, the taken coming out from under it.
      ...from(1, [
        barracks("Buildings/Black Buildings/Barracks.png", 106, -304),
        ...watch("Black", 72, -128),
        house("Buildings/Black Buildings/House2.png", 164, -140),
        castle("Buildings/Black Buildings/Castle.png", 168, 88),
        tower("Buildings/Black Buildings/Tower.png", 362, 72),
      ]),
      ...[[0.12, 176], [0.28, 124], [0.42, 188], [0.52, 150], [0.72, 186], [0.98, 176], [1.06, 190], [1.24, 180]].map(([x, y]) =>
        unit("Units/Black Units/Warrior/Warrior_Run.png", x!, y!, { flip: true, walk: -13 }),
      ),
    ],
  },
  {
    sky: ["#2c3a80", "#6a4aa0", "#c8609a", "#f78a72", "#ffc36e"],
    sea: ["#f59a78", "#a45c98", "#4a4f92"],
    disc: { x: 0.13, y: 0.62, r: 42, colour: "#ffe2a0" },
    clouds: { colour: "#f08aa0", much: 0.6 },
    tiles: "Terrain/Tileset/Tilemap_color2.png",
    land: 200,
    tint: { colour: "#7a3f86", much: 0.24 },
    rises: [
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: -0.3, y: -120, cols: 13, far: true },
      { tiles: "Terrain/Tileset/Tilemap_color1.png", x: -1, y: -30, cols: 6, stair: true },
      { tiles: "Terrain/Tileset/Tilemap_color1.png", x: 1, y: -30, cols: 7, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: 1, y: -222, cols: 5, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color1.png", x: 1, y: -414, cols: 3, stair: true },
    ],
    things: [
      ...faraway(-0.3, [
        pine("Terrain/Resources/Wood/Trees/Tree1.png", -340, -40),
        house("Buildings/Blue Buildings/House3.png", -210, -30),
        pine("Terrain/Resources/Wood/Trees/Tree2.png", -90, -40),
        pine("Terrain/Resources/Wood/Trees/Tree1.png", 0, -20),
        house("Buildings/Blue Buildings/House1.png", 130, -30),
        pine("Terrain/Resources/Wood/Trees/Tree2.png", 300, -30),
      ]),
      // Highward and its bell, at the head of the town.
      ...from(1, [
        chapel("Buildings/Blue Buildings/Monastery.png", 86, -292),
        ...watch("Blue", 72, -112),
        house("Buildings/Blue Buildings/House2.png", 162, -104, { glow: lamp }),
        house("Buildings/Blue Buildings/House3.png", 72, 88, { glow: lamp }),
        tree("Terrain/Resources/Wood/Trees/Tree4.png", 150, 56),
        house("Buildings/Blue Buildings/House1.png", 262, 62, { glow: lamp }),
        house("Buildings/Blue Buildings/House2.png", 356, 90, { glow: lamp }),
        bush("Terrain/Decorations/Bushes/Bushe1.png", 60, 184),
        rock(1, 250, 180),
      ]),
      // Lanternport round its square.
      ...from(-1, [
        barracks("Buildings/Blue Buildings/Barracks.png", 104, 80),
        house("Buildings/Blue Buildings/House1.png", 246, 50, { glow: lamp }),
        tree("Terrain/Resources/Wood/Trees/Tree3.png", 316, 74),
        rock(3, 150, 180),
      ]),
      house("Buildings/Blue Buildings/House2.png", -0.2, 32, { glow: lamp }),
      house("Buildings/Blue Buildings/House3.png", -0.2, 70, { dx: 98, glow: lamp }),
      fire(-0.36, 158, 200),
      unit("Units/Blue Units/Pawn/Pawn_Idle.png", -0.24, 176),
      unit("Units/Blue Units/Warrior/Warrior_Idle.png", -0.07, 146, { flip: true }),
      lancer(0.04, 170, { flip: true }),
      unit("Units/Blue Units/Archer/Archer_Idle.png", 0.14, 142, { flip: true }),
      unit("Units/Blue Units/Warrior/Warrior_Idle.png", 0.29, 176, { flip: true }),
    ],
  },
  {
    sky: ["#0c1636", "#17305f", "#23568a", "#3a8a9c"],
    sea: ["#3a8f9e", "#1f5f7c", "#153f5e", "#0f2c44"],
    disc: { x: 0.8, y: 0.13, r: 40, colour: "#f4f1d8" },
    stars: true,
    clouds: { colour: "#2a4f86", much: 0.8 },
    tiles: "Terrain/Tileset/Tilemap_color5.png",
    land: 200,
    tint: { colour: "#10285c", much: 0.44 },
    rises: [
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: -0.2, y: -120, cols: 11, far: true },
      { tiles: "Terrain/Tileset/Tilemap_color2.png", x: -1, y: -30, cols: 6, stair: true, under: true },
      { tiles: "Terrain/Tileset/Tilemap_color3.png", x: -1, y: -222, cols: 4, stair: true },
      { tiles: "Terrain/Tileset/Tilemap_color2.png", x: 1, y: -30, cols: 7, stair: true },
    ],
    things: [
      ...faraway(-0.2, [
        pine("Terrain/Resources/Wood/Trees/Tree1.png", -270, -40),
        pine("Terrain/Resources/Wood/Trees/Tree2.png", -180, -20),
        tower("Buildings/Blue Buildings/Tower.png", 0, -40),
        pine("Terrain/Resources/Wood/Trees/Tree1.png", 200, -30),
      ]),
      // The harbour lantern, alight on its tower over the town.
      ...from(-1, [
        tower("Buildings/Blue Buildings/Tower.png", 104, -112),
        { ...fire(104, -111, 230), foot: 236, glow: { colour: "255, 164, 64", r: 230, up: 152 } },
        tree("Terrain/Resources/Wood/Trees/Tree3.png", 178, -120),
        house("Buildings/Blue Buildings/House2.png", 74, 78, { glow: lamp }),
        house("Buildings/Blue Buildings/House3.png", 192, 56, { glow: lamp }),
        tree("Terrain/Resources/Wood/Trees/Tree4.png", 268, 62),
        house("Buildings/Blue Buildings/House1.png", 300, 178, { glow: lamp }),
        rock(2, 130, 178),
      ]),
      // The docks: small boats in, and no ship.
      boat(-0.2, 4),
      fishHut(0.02, 10),
      boat(0.2, -4),
      { sheet: "Terrain/Decorations/Rocks in the Water/Water Rocks_01.png", w: 64, h: 64, foot: 48, x: 0.12, y: -30 },
      house("Buildings/Blue Buildings/House3.png", -0.04, 118, { glow: lamp }),
      unit("Units/Blue Units/Pawn/Pawn_Idle.png", 0.1, 74),
      // Highward, dark, over the caves.
      ...from(1, [
        castle("Buildings/Blue Buildings/Castle.png", 168, 88),
        tower("Buildings/Blue Buildings/Tower.png", 362, 70),
        cave(284, 172, 0),
        bush("Terrain/Decorations/Bushes/Bushe1.png", 90, 180),
        rock(4, 180, 182),
      ]),
    ],
  },
];

const TILE = 64;
const SHADOW = "Terrain/Tileset/Shadow.png";
const CLOUD = { w: 576, h: 256 };
const CLOUDS = [
  { sheet: "Terrain/Decorations/Clouds/Clouds_02.png", x: 0.04, y: 0.06, speed: 7 },
  { sheet: "Terrain/Decorations/Clouds/Clouds_03.png", x: 0.62, y: 0.16, speed: 5 },
  { sheet: "Terrain/Decorations/Clouds/Clouds_05.png", x: 0.86, y: 0.02, speed: 9 },
  { sheet: "Terrain/Decorations/Clouds/Clouds_01.png", x: 0.3, y: 0.3, speed: 4 },
];

const art = new Map<string, HTMLImageElement>();
function image(sheet: string): HTMLImageElement {
  let img = art.get(sheet);
  if (!img) {
    img = new Image();
    img.src = packUrl(sheet);
    art.set(sheet, img);
  }
  return img;
}
const drawn = (img: HTMLImageElement): boolean => img.complete && img.naturalWidth > 0;

/** `colours` blended down from `y0` to `y1`. */
function blend(g: CanvasRenderingContext2D, colours: string[], y0: number, y1: number, w: number): void {
  const fill = g.createLinearGradient(0, y0, 0, y1);
  colours.forEach((c, i) => fill.addColorStop(i / (colours.length - 1), c));
  g.fillStyle = fill;
  g.fillRect(0, y0, w, y1 - y0);
}

/** Light round a point, thinning out to nothing at `r`: `stops` are how far out and how strong. */
function halo(g: CanvasRenderingContext2D, rgb: string, x: number, y: number, r: number, stops: readonly (readonly [number, number])[]): void {
  const fill = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, a] of stops) fill.addColorStop(at, `rgba(${rgb}, ${a})`);
  g.fillStyle = fill;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Lays `colour` over what `g` already holds, and nowhere else. */
function wash(g: CanvasRenderingContext2D, colour: string, much: number): void {
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.globalAlpha = much;
  g.fillStyle = colour;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}

/** The picture at `t` seconds, `layer` a spare canvas of the same size for what the light falls on. */
function paint(g: CanvasRenderingContext2D, layer: CanvasRenderingContext2D, p: Plate, t: number): void {
  const { width: w, height: h } = g.canvas;
  const shore = h - p.land;
  const horizon = shore - 54;
  g.imageSmoothingEnabled = layer.imageSmoothingEnabled = false;
  // What is up in the sky hangs there, never quite still.
  const drift = Math.round(3 * Math.sin(t * 0.6));
  const raise = (to: CanvasRenderingContext2D, o: Rise): void => {
    const [tiles, shade] = [image(o.tiles), image(SHADOW)];
    // At a screen edge its end tile hangs half off, so the ground runs on out of the picture.
    const inset = Math.abs(o.x) === 1 ? (o.cols * TILE - TILE) / 2 : 0;
    const x = Math.round(w / 2 + (o.x * w) / 2 - o.x * inset - (o.cols * TILE) / 2);
    const y = shore + o.y + (o.sky ? drift : 0);
    if (!o.sky && !o.far && drawn(shade)) for (let c = 0; c < o.cols; c++) for (const r of [1, 2]) to.drawImage(shade, x + (c - 1) * TILE, y + (r - 1) * TILE);
    if (drawn(tiles)) {
      // The tilemap's back edge, front edge and rock face, and its middle where the ground goes further back.
      for (const [row, r] of o.under ? [[0, -1], [1, 0], [2, 1], [4, 2]] as const : [[0, 0], [2, 1], [4, 2]] as const) {
        for (let c = 0; c < o.cols; c++) {
          // Beside a stair the ground and the face run on without a side edge, as islandMap.ts joins them.
          const joins = o.stair && r > 0 && c === (o.x < 0 ? o.cols - 1 : 0);
          to.drawImage(tiles, (joins ? 6 : c === 0 ? 5 : c === o.cols - 1 ? 7 : 6) * TILE, row * TILE, TILE, TILE, x + c * TILE, y + r * TILE, TILE, TILE);
        }
      }
      if (o.stair) to.drawImage(tiles, o.x < 0 ? 3 * TILE : 0, 4 * TILE, TILE, 2 * TILE, o.x < 0 ? x + o.cols * TILE : x - TILE, y + TILE, TILE, 2 * TILE);
    }
  };
  const put = (to: CanvasRenderingContext2D, o: Thing): void => {
    const img = image(o.sheet);
    if (!drawn(img)) return;
    const frame = Math.floor(t * 9 + Math.abs(o.x) * 7) % Math.max(1, Math.floor(img.naturalWidth / o.w));
    const x = Math.round(w / 2 + (o.x * w) / 2 + (o.dx ?? 0) + (o.walk ?? 0) * t);
    to.save();
    to.translate(x, shore + o.y - (o.up ?? 0) + (o.sky ? drift : 0));
    if (o.flip) to.scale(-1, 1);
    to.drawImage(img, frame * o.w, 0, o.w, o.h, -o.w / 2, -o.foot, o.w, o.h);
    to.restore();
  };

  blend(g, p.sky, 0, horizon, w);
  if (p.stars) {
    g.fillStyle = "#e8f0ff";
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.45 + 0.4 * Math.sin(t * 0.8 + i * 2.1);
      const s = i % 6 ? 2 : 3;
      g.fillRect(Math.floor(((i * 0.6180339) % 1) * w), Math.floor(((i * 0.7548776) % 1) * horizon * 0.8), s, s);
    }
    g.globalAlpha = 1;
  }
  if (p.disc) {
    const { r, colour } = p.disc;
    const [x, y] = [w / 2 + (p.disc.x * w) / 2, p.disc.y * h];
    const rgb = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)).join(", ");
    halo(g, rgb, x, y, r * 4 * (1 + 0.03 * Math.sin(t * 0.7)), [[0, 0.6], [0.25, 0.5], [0.55, 0.16], [1, 0]]);
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  layer.clearRect(0, 0, w, h);
  for (const c of CLOUDS) {
    const img = image(c.sheet);
    if (drawn(img)) layer.drawImage(img, Math.round(((c.x * w + c.speed * t) % (w + CLOUD.w)) - CLOUD.w / 2), Math.round(c.y * h) - 40);
  }
  if (p.clouds.much) wash(layer, p.clouds.colour, p.clouds.much);
  g.globalAlpha = 0.85;
  g.drawImage(layer.canvas, 0, 0);
  g.globalAlpha = 1;

  for (const o of p.rises ?? []) if (o.sky) raise(g, o);
  for (const o of p.things) if (o.sky) put(g, o);
  layer.clearRect(0, 0, w, h);
  layer.save();
  // Halved from the middle of the horizon, and softly, as what is far off is.
  layer.imageSmoothingEnabled = true;
  layer.translate(w / 2, horizon);
  layer.scale(0.5, 0.5);
  layer.translate(-w / 2, -shore);
  for (const o of p.rises ?? []) if (o.far) raise(layer, o);
  for (const o of p.things) if (o.far) put(layer, o);
  layer.restore();
  wash(layer, p.sky.at(-1)!, 0.55);
  g.drawImage(layer.canvas, 0, 0);
  blend(g, p.sea, horizon, h, w);
  g.fillStyle = p.sky.at(-1)!;
  for (let i = 0; i < 40; i++) {
    g.globalAlpha = 0.3 + 0.25 * Math.sin(t * 1.3 + i * 1.7);
    g.fillRect(Math.floor(((i * 0.6180339) % 1) * w), horizon + 4 + ((i * 13) % 46), 14 + ((i * 7) % 26), 2);
  }
  g.globalAlpha = 1;

  layer.clearRect(0, 0, w, h);
  const [tiles, foam] = [image(p.tiles), image("Terrain/Tileset/Water Foam.png")];
  if (drawn(tiles)) {
    for (let x = 0, i = 0; x < w; x += TILE, i++) {
      if (drawn(foam)) layer.drawImage(foam, ((Math.floor(t * 9) + i * 3) % 16) * 192, 0, 192, 192, x - TILE, shore - TILE, 192, 192);
    }
    for (let y = shore, row = 0; y < h; y += TILE, row = 1) for (let x = 0; x < w; x += TILE) layer.drawImage(tiles, TILE, row * TILE, TILE, TILE, x, y, TILE, TILE);
  }
  for (const o of p.rises ?? []) if (!o.sky && !o.far) raise(layer, o);
  const standing = p.things.filter((o) => !o.sky && !o.far).sort((a, b) => a.y - b.y);
  for (const o of standing) if (!o.lit) put(layer, o);
  if (p.tint) wash(layer, p.tint.colour, p.tint.much);
  g.drawImage(layer.canvas, 0, 0);

  g.save();
  for (const o of standing) {
    if (!o.glow) continue;
    const [x, y] = [w / 2 + (o.x * w) / 2 + (o.dx ?? 0), shore + o.y - o.glow.up];
    const r = o.glow.r * (1 + 0.04 * Math.sin(t * 5 + o.x * 9));
    halo(g, o.glow.colour, x, y, r, [[0, 0.5], [0.35, 0.28], [0.7, 0.09], [1, 0]]);
  }
  g.restore();
  for (const o of standing) if (o.lit) put(g, o);
}

/** Fetches a screen's art, so it is there when the screen comes up. */
export function fetchPlate(plate: Plate): void {
  for (const s of [plate.tiles, "Terrain/Tileset/Water Foam.png", ...(plate.rises ? [SHADOW, ...plate.rises.map((o) => o.tiles)] : []), ...plate.things.map((o) => o.sheet), ...CLOUDS.map((c) => c.sheet)]) image(s);
}

/** A screen's picture, filling the prologue behind its sheet: coming up over the one before once `live`, and until then
 *  only fetching its art. With motion reduced it is painted still. */
export function ProloguePlate({ plate, live }: { plate: Plate; live: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    fetchPlate(plate);
    if (!live) return;
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    const layer = document.createElement("canvas").getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let start: number | undefined;
    let last = 0;
    const tick = (now: number): void => {
      raf = requestAnimationFrame(tick);
      start ??= now;
      // Some 30 a second is plenty for pixel art, and leaves the game behind room to load.
      if (now - last < 30) return;
      last = now;
      const d = window.devicePixelRatio || 1;
      // Whole screen pixels to each of the art's, more as the screen grows.
      const k = Math.max(1, Math.floor((canvas.clientHeight * d) / 680));
      const [w, h] = [Math.ceil((canvas.clientWidth * d) / k), Math.ceil((canvas.clientHeight * d) / k)];
      if (canvas.width !== w || canvas.height !== h) for (const c of [canvas, layer.canvas]) Object.assign(c, { width: w, height: h });
      paint(g, layer, plate, still ? 0 : (now - start) / 1000);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [plate, live]);
  return <canvas ref={ref} className={`prologuePlate${live ? " live" : ""}`} aria-hidden="true" />;
}
