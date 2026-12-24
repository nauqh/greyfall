// The bosses' illustrations: each foe in the place it keeps, a small map in the game's own view, laid from the pack's
// ground, cliffs, buildings and creatures in their own colours.

import { packUrl } from "../../game/art";
import { BEAST } from "../../game/beasts";

const TILE = 64;
const W = 11 * TILE;
const H = 8 * TILE;
/** Where a foe stands. */
const FOE_X = W / 2;
const FEET = 356;

/** What drifts through the air, and its colour. */
type Air = "ember" | "ash" | "leaf" | "mote" | "wisp";
/** Art, its middle, its foot, its scale; a flipped one faces left. */
type Piece = [art: keyof typeof ART, x: number, foot: number, scale?: number, flip?: boolean];
type Extra = [who: keyof typeof CAST, x: number, foot: number, scale?: number, flip?: boolean];

interface Scene {
  /** The pack's ground, by its tileset's number. */
  ground: 1 | 2 | 3 | 4 | 5;
  /** Eleven tiles by eight: `.` ground, `#` raised over a row of cliff face, `~` water, `x` the rock a cave is cut in. */
  map: readonly string[];
  floor?: "sun" | "web";
  art: Piece[];
  extras: Extra[];
  fires?: [x: number, foot: number][];
  air: Air;
  scale: number;
  flip?: boolean;
  /** Off the ground, for the one that flies. */
  lift?: number;
}

/** File, a frame's width, its height, its foot. */
const ART = {
  pine: ["Terrain/Resources/Wood/Trees/Tree1.png", 192, 256, 236],
  pine2: ["Terrain/Resources/Wood/Trees/Tree2.png", 192, 256, 236],
  tree: ["Terrain/Resources/Wood/Trees/Tree3.png", 192, 192, 169],
  tree2: ["Terrain/Resources/Wood/Trees/Tree4.png", 192, 192, 169],
  deadTree: ["Enemy Pack/Extra/Dead Tree/Dead Tree.png", 384, 320, 314],
  stump: ["Terrain/Resources/Wood/Trees/Stump 2.png", 192, 256, 244],
  bush: ["Terrain/Decorations/Bushes/Bushe1.png", 128, 128, 78],
  bush2: ["Terrain/Decorations/Bushes/Bushe2.png", 128, 128, 78],
  bush3: ["Terrain/Decorations/Bushes/Bushe3.png", 128, 128, 78],
  rock: ["Terrain/Decorations/Rocks/Rock3.png", 64, 64, 50],
  rock2: ["Terrain/Decorations/Rocks/Rock2.png", 64, 64, 50],
  rock3: ["Terrain/Decorations/Rocks/Rock4.png", 64, 64, 50],
  waterRock: ["Terrain/Decorations/Rocks in the Water/Water Rocks_03.png", 64, 64, 48],
  gold: ["Terrain/Resources/Gold/Gold Stones/Gold Stone 5.png", 128, 128, 92],
  gold2: ["Terrain/Resources/Gold/Gold Stones/Gold Stone 3.png", 128, 128, 92],
  spike: ["Enemy Pack/Extra/Skull decorations/Skull Spike_01.png", 64, 128, 94],
  totem: ["Enemy Pack/Extra/Skull decorations/Skull Spike_02.png", 64, 128, 94],
  bones: ["Enemy Pack/Extra/Skull decorations/Bones_02.png", 64, 64, 45],
  hut: ["Enemy Pack/Extra/Goblin Hut/Goblin Hut.png", 192, 256, 240],
  cave: ["Enemy Pack/Extra/Cave/Cave_Idle.png", 192, 192, 172],
  boat: ["Enemy Pack/Extra/Boat/Boat_Idle.png", 256, 256, 179],
  watchtower: ["Enemy Pack/Extra/Pirate Tower/Pirate Tower_Ground.png", 128, 192, 179],
  gnomeTower: ["Enemy Pack/Extra/Gnome Buildings/Gnome Tower.png", 128, 256, 229],
  gnomeHut: ["Enemy Pack/Extra/Gnome Buildings/Gnome Hut.png", 128, 192, 147],
  cannon: ["Enemy Pack/Extra/Cannon/Cannon_Right.png", 128, 128, 88],
  blueCastle: ["Buildings/Blue Buildings/Castle.png", 320, 256, 249],
  blueTower: ["Buildings/Blue Buildings/Tower.png", 128, 256, 230],
  blueBarracks: ["Buildings/Blue Buildings/Barracks.png", 192, 256, 245],
  chapel: ["Buildings/Blue Buildings/Monastery.png", 192, 320, 310],
  blackCastle: ["Buildings/Black Buildings/Castle.png", 320, 256, 249],
  blackTower: ["Buildings/Black Buildings/Tower.png", 128, 256, 230],
  sunCastle: ["Buildings/Yellow Buildings/Castle.png", 320, 256, 249],
  sunTower: ["Buildings/Yellow Buildings/Tower.png", 128, 256, 230],
  sunChapel: ["Buildings/Yellow Buildings/Monastery.png", 192, 320, 310],
} as const satisfies Record<string, readonly [string, number, number, number]>;

/** Who stands by: an idle sheet, its frame and where its feet are in it. */
const beast = (kind: string) => [BEAST[kind]!.idle, BEAST[kind]!.frame, BEAST[kind]!.anchor] as const;
const CAST = {
  torch: beast("torch"),
  spear: beast("spear"),
  gnoll: beast("gnoll"),
  thief: beast("thief"),
  skull: beast("skull"),
  spider: beast("spider"),
  snake: beast("snake"),
  lizard: beast("lizard"),
  bat: beast("bat"),
  panda: beast("panda"),
  blackGuard: beast("taken"),
  sunGuard: ["Units/Yellow Units/Warrior/Warrior_Idle.png", 192, 136 / 192],
} as const satisfies Record<string, readonly [string, number, number]>;

const YARD = ["###.....###", "###.....###", "...........", "...........", "...........", "...........", "...........", "..........."];

const SCENES: Record<string, Scene> = {
  // The gate of Sunhold, its guard on the sun set in the court.
  sunSentinel: {
    ground: 1, map: YARD, floor: "sun",
    art: [["sunCastle", 352, 168], ["sunTower", 96, 116], ["sunTower", 608, 116], ["gold", 60, 216, 0.8], ["gold2", 116, 226, 0.7], ["gold", 644, 216, 0.8], ["gold2", 588, 226, 0.7], ["tree", 40, 492], ["tree", 664, 492], ["bush", 110, 486], ["bush", 594, 486]],
    extras: [["sunGuard", 168, 330], ["sunGuard", 536, 330, 1, true], ["sunGuard", 168, 434], ["sunGuard", 536, 434, 1, true]], air: "mote", scale: 1.5,
  },
  // The Grey Keep's court, the skulls in their two rows.
  warlord: {
    ground: 4, map: YARD,
    art: [["blackCastle", 352, 168], ["blackTower", 96, 116], ["blackTower", 608, 116], ...[230, 310, 390, 470].flatMap((y): Piece[] => [["spike", 176, y], ["spike", 528, y]]), ["bones", 270, 440], ["bones", 452, 250], ["bones", 420, 470], ["rock", 40, 480], ["rock3", 664, 476]],
    extras: [["blackGuard", 96, 330], ["blackGuard", 608, 330, 1, true], ["blackGuard", 96, 430], ["blackGuard", 608, 430, 1, true]], air: "ash", scale: 1.5, flip: true,
  },
  // Highward's yard under the wall, the garrison's guns and the goblins that hold it.
  rampartBull: {
    ground: 3, map: ["####.......", "####.......", "####.......", "...........", "...........", "...........", "...........", "..........."],
    art: [["blueTower", 60, 130], ["cannon", 138, 174], ["cannon", 214, 174], ["blueBarracks", 440, 200], ["blueTower", 600, 196], ["tree", 672, 280], ["bush", 60, 316], ["rock", 120, 306], ["tree", 34, 484], ["bush2", 110, 490], ["tree2", 670, 496], ["bush", 594, 494]],
    extras: [["torch", 180, 366], ["spear", 540, 352, 1, true], ["torch", 560, 450, 1, true]], air: "mote", scale: 1.5,
  },
  // The bell loft in the woods, the Warden down off its roof.
  stoneWarden: {
    ground: 5, map: [".......####", ".......####", "...........", "...........", "...........", "...........", "...........", "..........."],
    art: [["chapel", 180, 262], ["pine", 500, 116], ["pine2", 580, 104], ["pine", 660, 118], ["pine2", 330, 130], ["pine", 400, 150], ["pine", 30, 200], ["pine2", 50, 300], ["rock", 290, 262], ["rock2", 520, 246], ["deadTree", 640, 330, 0.6], ["pine2", 40, 476], ["pine", 110, 506], ["pine2", 600, 508], ["pine", 670, 480], ["bones", 250, 440], ["bush2", 480, 470]],
    extras: [["bat", 540, 300, 1, true], ["bat", 160, 400]], air: "mote", scale: 1.5, lift: 30,
  },
  // Ember Hollow: a camp in a clearing, the pines close round it.
  minotaur: {
    ground: 3, map: Array<string>(8).fill("..........."),
    art: [...[30, 118, 206, 294, 382, 470, 558, 646].map((x, i): Piece => [i % 2 ? "pine2" : "pine", x, 118 + (i % 3) * 8]), ["pine2", 30, 216], ["pine", 676, 216], ["hut", 140, 262, 0.9], ["hut", 566, 262, 0.9], ["pine", 24, 330], ["pine2", 684, 334], ["stump", 236, 250, 0.7], ["pine2", 24, 446], ["pine", 684, 450], ["pine", 84, 510], ["pine2", 620, 512], ["bush", 160, 486], ["bones", 270, 450], ["rock", 540, 486]],
    extras: [["torch", 130, 370], ["gnoll", 574, 370, 1, true], ["torch", 530, 450, 1, true]], fires: [[216, 410]], air: "ember", scale: 1.4,
  },
  // The gnomes' green at the crags' foot, where he is paid in cane.
  oldBamboo: {
    ground: 1, map: ["##.......##", "##.......##", "...........", "...........", "...........", "~~.........", "~~~........", "~~~~......."],
    art: [["tree", 64, 112], ["gnomeTower", 206, 200], ["tree2", 316, 142], ["tree", 390, 130], ["gnomeHut", 500, 196], ["tree", 640, 112], ["bush", 290, 196], ["bush2", 580, 220], ["rock2", 40, 226], ["tree2", 660, 330], ["waterRock", 50, 420], ["waterRock", 110, 480], ["tree", 580, 500], ["tree2", 666, 492], ["bush", 500, 488]],
    extras: [["panda", 170, 336, 0.7], ["panda", 540, 372, 0.7, true]], air: "leaf", scale: 1.5,
  },
  // The troll's hole under the Bull's Ring: its warm spring, and what it has eaten.
  troll: {
    ground: 4, map: ["xxxxxxxxxxx", "xx.......xx", "x.........x", "...........", "........~~~", "........~~~", "..........~", "..........."],
    art: [["cave", 352, 206], ["spike", 180, 206], ["spike", 524, 206], ["hut", 112, 340, 0.9], ["bones", 210, 380], ["bones", 270, 240], ["bones", 470, 440], ["waterRock", 610, 346], ["rock", 520, 300], ["rock2", 60, 420], ["bones", 200, 470], ["rock3", 640, 486], ["spike", 80, 490]],
    extras: [["thief", 190, 440], ["torch", 560, 250, 1, true]], fires: [[250, 330]], air: "mote", scale: 1,
  },
  // The barrow: the king before his tomb's mouth, his dead in ranks.
  barrowKing: {
    ground: 5, map: ["xxxxxxxxxxx", "xxx.....xxx", "x.........x", "x.........x", "x.........x", "x.........x", "xx.......xx", "xxx.....xxx"],
    art: [["cave", 352, 216, 1.2], ["totem", 224, 212], ["totem", 480, 212], ["totem", 112, 270], ["totem", 592, 270], ["totem", 224, 484], ["totem", 480, 484], ["bones", 260, 300], ["bones", 430, 440], ["bones", 290, 450], ["rock", 560, 230]],
    extras: [["skull", 176, 336], ["skull", 176, 420], ["skull", 528, 336, 1, true], ["skull", 528, 420, 1, true]], fires: [[150, 236], [554, 236]], air: "wisp", scale: 1.5,
  },
  // The Weaver's den, her web across the floor.
  weaver: {
    ground: 5, map: ["xxxxxxxxxxx", "xx.....xxxx", "x.......xxx", "x.........x", "...........", "...........", "xx.......xx", "xxx.....xxx"], floor: "web",
    art: [["deadTree", 170, 216, 0.6], ["deadTree", 612, 300, 0.6], ["rock", 300, 204], ["gold2", 110, 280, 0.7], ["bones", 420, 210], ["bones", 110, 364], ["bones", 540, 440], ["rock2", 230, 486], ["totem", 640, 370]],
    extras: [["spider", 180, 330, 0.8], ["spider", 540, 380, 0.8, true], ["spider", 230, 436, 0.7]], air: "mote", scale: 1.5,
  },
  // The flooded cave, the shell on its shoal and the Pilgrims' boat drawn up.
  shellBelow: {
    ground: 3, map: ["xxxxxxxxxxx", "xxxxxxxxx~~", "~~~~~~~~~~~", "~~.....~~~~", "~........~~", "~........~~", "~~......~~~", "~~~~~~~~~~~"],
    art: [["waterRock", 60, 200], ["waterRock", 520, 190], ["deadTree", 190, 262, 0.55], ["waterRock", 640, 250], ["bush", 120, 300], ["gold", 480, 288, 0.7], ["waterRock", 40, 440], ["boat", 610, 440, 0.8], ["waterRock", 520, 490], ["bush2", 180, 436], ["rock", 480, 420], ["waterRock", 200, 496]],
    extras: [["lizard", 130, 372], ["snake", 520, 366, 1, true]], air: "wisp", scale: 1.4,
  },
};

const images = new Map<string, HTMLImageElement>();
function image(file: string): HTMLImageElement {
  let i = images.get(file);
  if (!i) {
    i = new Image();
    i.src = packUrl(file);
    images.set(file, i);
  }
  return i;
}
const ready = (i: HTMLImageElement): boolean => i.complete && i.naturalWidth > 0;

const FIRE = "Effects/Fire/Fire.png";
const WATER = "Terrain/Tileset/Water Background color.png";
const tiles = (s: Scene): string => `Terrain/Tileset/Tilemap_color${s.ground}.png`;

function artOf(kind: string): HTMLImageElement[] {
  const s = SCENES[kind]!;
  return [BEAST[kind]!.idle, tiles(s), WATER, FIRE, ...s.art.map(([a]) => ART[a][0]), ...s.extras.map(([a]) => CAST[a][0])].map(image);
}

/** Starts loading a scene's art, so it is there when it is turned to. */
export function warmScene(kind: string): void {
  artOf(kind);
}

/** One frame of a sheet, `scale` times its size, its feet at `x`, `foot`; `at` counts frames, round and round. */
function stand(c: CanvasRenderingContext2D, file: string, [w, h, sole]: readonly [number, number, number], x: number, foot: number, scale: number, at: number, flip = false): void {
  const i = image(file);
  if (!i.naturalWidth) return;
  c.save();
  c.translate(Math.round(x), Math.round(foot - sole * scale));
  if (flip) c.scale(-1, 1);
  c.drawImage(i, (Math.floor(at) % Math.max(1, Math.floor(i.naturalWidth / w))) * w, 0, w, h, (-w * scale) / 2, 0, w * scale, h * scale);
  c.restore();
}

/** The ground: each tile by what lies beside it, a row of rock face under whatever is raised. */
function land(s: Scene): HTMLCanvasElement {
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  const c = el.getContext("2d")!;
  const sheet = image(tiles(s));
  const at = (col: number, r: number): string => s.map[Math.min(7, Math.max(0, r))]![Math.min(10, Math.max(0, col))]!;
  const high = (ch: string): boolean => ch === "#" || ch === "x";
  const tile = (tc: number, tr: number, col: number, r: number): void => c.drawImage(sheet, tc * TILE, tr * TILE, TILE, TILE, col * TILE, r * TILE, TILE, TILE);
  // Of a tile's four in a row (or column) of the sheet: the first, the middle, the last, or the one on its own.
  const side = (before: boolean, after: boolean): number => (before ? (after ? 1 : 2) : after ? 0 : 3);
  c.drawImage(image(WATER), 0, 0, W, H);
  for (let r = 0; r < 8; r++)
    for (let col = 0; col < 11; col++) {
      const ch = at(col, r);
      const dry = (cc: number, rr: number): boolean => at(cc, rr) !== "~";
      if (ch !== "~" && ch !== "x") tile(side(dry(col - 1, r), dry(col + 1, r)), side(dry(col, r - 1), dry(col, r + 1)), col, r);
    }
  if (s.floor === "sun") sun(c);
  if (s.floor === "web") web(c);
  for (let r = 0; r < 8; r++)
    for (let col = 0; col < 11; col++) {
      const ch = at(col, r);
      const same = (cc: number, rr: number): boolean => at(cc, rr) === ch;
      if (ch === "x") {
        c.fillStyle = ROCK;
        c.fillRect(col * TILE, r * TILE, TILE, TILE);
      } else if (high(ch)) {
        tile(5 + side(same(col - 1, r), same(col + 1, r)), side(same(col, r - 1), same(col, r + 1)), col, r);
      } else if (r > 0 && high(at(col, r - 1))) {
        const up = at(col, r - 1);
        const face = (cc: number): boolean => at(cc, r - 1) === up && at(cc, r) !== up;
        tile(5 + side(face(col - 1), face(col + 1)), ch === "~" ? 5 : 4, col, r);
      }
    }
  for (let r = 0; r < 8; r++) for (let col = 0; col < 11; col++) if (at(col, r) !== "x") gloom(c, col, r, (dc, dr) => at(col + dc, r + dr) === "x");
  return el;
}

const ROCK = "#10141d";

/** The dark a cave's rock lets fall on the tile beside it: a ragged edge, then two paler steps of shadow. */
function gloom(c: CanvasRenderingContext2D, col: number, r: number, rock: (dc: number, dr: number) => boolean): void {
  const [x0, y0] = [col * TILE, r * TILE];
  c.fillStyle = ROCK;
  for (let y = 0; y < TILE; y += 4)
    for (let x = 0; x < TILE; x += 4) {
      // How far this square is from the nearest rock, a corner's included.
      let far = 99;
      for (const dc of [-1, 0, 1]) for (const dr of [-1, 0, 1]) if ((dc || dr) && rock(dc, dr)) far = Math.min(far, Math.hypot(dc < 0 ? x : dc > 0 ? TILE - 4 - x : 0, dr < 0 ? y : dr > 0 ? TILE - 4 - y : 0));
      const rag = 4 * Math.round(2 * noise((x0 + x) / 4 + ((y0 + y) / 4) * 1.7));
      c.globalAlpha = far < 4 + rag ? 1 : far < 14 + rag ? 0.5 : far < 28 + rag ? 0.22 : 0;
      if (c.globalAlpha) c.fillRect(x0 + x, y0 + y, 4, 4);
    }
  c.globalAlpha = 1;
}

/** The sun set in the Sun Hall's floor, and the red runner to it from the gate. */
function sun(c: CanvasRenderingContext2D): void {
  const y = FEET - 14;
  for (const [w, colour] of [[72, "#e8b84a"], [60, "#9c3b3b"]] as const) {
    c.fillStyle = colour;
    c.fillRect(FOE_X - w / 2, 150, w, H);
  }
  for (const [r, colour] of [[124, "#5f7480"], [112, "#32404e"], [104, "#e8b84a"], [98, "#32404e"], [58, "#e8b84a"], [50, "#fff0b0"]] as const) {
    c.fillStyle = colour;
    disc(c, FOE_X, y, r);
  }
  c.fillStyle = "#e8b84a";
  for (let i = 0; i < 12; i++) for (let k = 64; k < 92; k += 4) {
    const z = Math.max(4, Math.round((92 - k) / 12) * 4);
    c.fillRect(FOE_X + Math.round((Math.cos((i * Math.PI) / 6) * k) / 4) * 4 - z / 2, y + Math.round((Math.sin((i * Math.PI) / 6) * k * 0.62) / 4) * 4 - z / 2, z, z);
  }
}

/** Threads strung from the middle, and the rings across them. */
function web(c: CanvasRenderingContext2D): void {
  const at = (i: number, k: number): [number, number] => [FOE_X + Math.cos((i * Math.PI) / 6 + 0.2) * k * (i % 3 ? 250 : 290), FEET - 24 + Math.sin((i * Math.PI) / 6 + 0.2) * k * 150];
  c.strokeStyle = "rgb(240 236 224 / 0.75)";
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 12; i++) {
    c.moveTo(FOE_X, FEET - 24);
    c.lineTo(...at(i, 1));
    for (const k of [0.25, 0.45, 0.65, 0.85]) {
      c.moveTo(...at(i, k));
      c.quadraticCurveTo(...at(i + 0.5, k * 0.84), ...at(i + 1, k));
    }
  }
  c.stroke();
}

/** A disc of whole pixels lying on the ground. */
function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  for (let dy = -r; dy < r; dy += 4) {
    const half = Math.round(Math.sqrt(r * r - (dy + 2) ** 2) / 4) * 4;
    c.fillRect(x - half, y + Math.round((dy * 0.62) / 2) * 2, half * 2, 4);
  }
}

/** The same noise each time, from 0 to 1. */
const noise = (n: number): number => (((Math.sin(n * 127.1) * 43758.5453) % 1) + 1) % 1;

const AIR: Record<Air, { n: number; size: number; dx: number; dy: number; colour: string }> = {
  ember: { n: 26, size: 3, dx: 8, dy: -34, colour: "#ffb060" },
  ash: { n: 30, size: 2, dx: -12, dy: 16, colour: "#c8ccd4" },
  leaf: { n: 14, size: 4, dx: 24, dy: 20, colour: "#f0d060" },
  mote: { n: 18, size: 2, dx: 5, dy: -8, colour: "#fff6d0" },
  wisp: { n: 16, size: 3, dx: 4, dy: -20, colour: "#a0f8d0" },
};

/** Paints a foe's illustration till the returned stop is called; one still frame if `still`. */
export function paint(canvas: HTMLCanvasElement, kind: string, still: boolean): () => void {
  const s = SCENES[kind]!;
  const b = BEAST[kind]!;
  // As many real pixels to one of the picture's as the screen has, so nothing is drawn coarser than it need be.
  const fine = Math.min(4, Math.max(1, Math.ceil((canvas.getBoundingClientRect().width / W) * window.devicePixelRatio)));
  canvas.width = W * fine;
  canvas.height = H * fine;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  c.scale(fine, fine);
  const art = artOf(kind);
  const square = (frame: number, anchor: number) => [frame, frame, frame * anchor] as const;
  // Whatever stands lower on the picture is nearer, and drawn over the rest.
  const things: { foot: number; draw: (t: number) => void }[] = [
    ...s.art.map(([a, x, foot, scale = 1, flip]) => {
      const [file, w, h, sole] = ART[a];
      // The hut's sheet is sixteen different huts, not one moving.
      return { foot, draw: (t: number) => stand(c, file, [w, h, sole], x, foot, scale, a === "hut" ? 0 : t * 8 + x / 40, flip) };
    }),
    ...s.extras.map(([who, x, foot, scale = 1, flip]) => {
      const [file, frame, anchor] = CAST[who];
      return { foot, draw: (t: number) => stand(c, file, square(frame, anchor), x, foot, scale, t * 9 + x, flip) };
    }),
    ...(s.fires ?? []).map(([x, foot]) => ({ foot, draw: (t: number) => stand(c, FIRE, square(128, 0.72), x, foot, 0.8, t * 10 + x) })),
    { foot: FEET, draw: (t) => stand(c, b.idle, square(b.frame, b.anchor), FOE_X, FEET - (s.lift ? s.lift + 4 * Math.sin(t * 1.8) : 0), s.scale, t * 9, s.flip) },
  ];
  things.sort((p, q) => p.foot - q.foot);
  let ground: HTMLCanvasElement | undefined;
  let raf = 0;
  const draw = (now: number): void => {
    raf = requestAnimationFrame(draw);
    // A picture that failed to load is left out, not waited on.
    if (!ground && !art.every((i) => i.complete)) return;
    ground ??= land(s);
    const t = still ? 0 : now / 1000;
    c.globalAlpha = 1;
    c.drawImage(ground, 0, 0);
    for (const thing of things) thing.draw(t);
    const air = AIR[s.air];
    c.fillStyle = air.colour;
    for (let i = 0; i < air.n; i++) {
      const pace = 0.6 + noise(i + 40) * 0.8;
      const x = (((noise(i) * W + t * air.dx * pace + 8 * Math.sin(t * pace + i)) % W) + W) % W;
      const y = (((noise(i + 90) * H + t * air.dy * pace) % H) + H) % H;
      // None over the rock, where a mote would read as a star.
      if (s.map[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] === "x") continue;
      c.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * pace + i));
      c.fillRect(Math.round(x), Math.round(y), air.size, air.size);
    }
    if (still) cancelAnimationFrame(raf);
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}
