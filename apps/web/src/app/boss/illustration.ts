// The bosses' illustrations: each foe in its own land, laid from the pack's ground, cliffs, buildings and creatures in
// their own colours, near the size the game draws them.

import { packUrl } from "../../game/art";
import { BEAST } from "../../game/beasts";

const W = 960;
const H = 540;
const TILE = 64;
/** Where the ground's far edge lies, and where a foe stands. */
const EDGE = 296;
const FEET = 452;
const FOE_X = 684;

/** What drifts through the air. */
type Air = "ember" | "ash" | "leaf" | "mote" | "wisp" | "mist";
/** Art, its middle, its foot, its scale; a flipped one faces left. */
type Piece = [art: keyof typeof ART, x: number, foot: number, scale?: number, flip?: boolean];
type Extra = [who: keyof typeof CAST, x: number, foot: number, scale?: number, flip?: boolean];

interface Scene {
  sky: [string, string, string];
  /** The light behind the foe; `orb` when it is a sun or moon. */
  light: string;
  orb?: [x: number, y: number, r: number];
  ridge?: string;
  /** The pack's ground, by its tileset's number. */
  ground: 1 | 2 | 3 | 4 | 5;
  /** The foe stands on an island in water. */
  water?: boolean;
  /** Under a roof of rock, a wall of it behind. */
  cave?: boolean;
  /** Raised ground: its corner, and its tiles across. */
  cliffs: [x: number, y: number, w: number][];
  far: Piece[];
  near: Piece[];
  extras: Extra[];
  fires?: [x: number, foot: number][];
  front: Piece[];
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
  cloud: ["Terrain/Decorations/Clouds/Clouds_01.png", 576, 256, 190],
  cloud2: ["Terrain/Decorations/Clouds/Clouds_04.png", 576, 256, 190],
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

const SCENES: Record<string, Scene> = {
  sunSentinel: {
    sky: ["#4c88b8", "#f0cf80", "#fff0b4"], light: "#fff6c8", orb: [684, 128, 72], ground: 1, cliffs: [[352, 232, 3], [832, 216, 3]],
    far: [["cloud", 420, 250], ["cloud2", 900, 214], ["sunCastle", 684, 308, 1.2]],
    near: [["sunTower", 480, 288], ["sunChapel", 896, 272], ["gold", 590, 360, 0.7], ["gold2", 562, 376, 0.7], ["gold", 822, 356, 0.7], ["tree", 420, 372], ["bush", 860, 404], ["rock", 930, 420]],
    extras: [["sunGuard", 548, 420], ["sunGuard", 838, 426, 1, true]], front: [["bush2", 440, 520, 1.2], ["tree2", 936, 560], ["rock2", 590, 516]], air: "mote", scale: 1.5,
  },
  warlord: {
    sky: ["#171a24", "#464d5e", "#a09ca0"], light: "#f0d890", orb: [684, 130, 54], ridge: "#343945", ground: 4, cliffs: [[352, 216, 3], [832, 232, 3]],
    far: [["blackTower", 520, 306], ["blackCastle", 684, 308, 1.2], ["blackTower", 850, 306]],
    near: [["blackTower", 480, 272], ["blackTower", 896, 288], ["deadTree", 424, 398, 0.6], ["spike", 572, 366], ["spike", 796, 366], ["bones", 540, 400], ["bones", 852, 392]],
    extras: [["blackGuard", 540, 432], ["blackGuard", 850, 434, 1, true]], front: [["spike", 500, 512, 1.2], ["spike", 880, 516, 1.2], ["rock3", 590, 520], ["bones", 800, 512]], air: "ash", scale: 1.5, flip: true,
  },
  rampartBull: {
    sky: ["#3a2c4e", "#b0607a", "#f6b878"], light: "#ffd79a", orb: [800, 190, 40], ridge: "#8a546e", ground: 3, cliffs: [[352, 232, 4], [832, 216, 3]],
    far: [["cloud", 520, 200], ["blueCastle", 684, 308, 1.1]],
    near: [["blueBarracks", 520, 288], ["blueTower", 896, 272], ["tree", 420, 380], ["cannon", 574, 396, 1, true], ["cannon", 850, 392], ["bush", 930, 410]],
    extras: [["torch", 520, 432], ["spear", 850, 470, 1, true]], front: [["bush3", 450, 526, 1.2], ["rock", 580, 520], ["tree2", 940, 566]], air: "mote", scale: 1.5, flip: true,
  },
  stoneWarden: {
    sky: ["#0c1330", "#2b3d6a", "#7f97b4"], light: "#dfe9f6", orb: [684, 190, 104], ridge: "#2f426a", ground: 5, cliffs: [[352, 216, 3], [832, 232, 3]],
    far: [["pine", 560, 306], ["pine2", 620, 306], ["pine", 760, 306], ["pine2", 816, 306]],
    near: [["chapel", 476, 270], ["blueTower", 896, 288], ["deadTree", 432, 402, 0.6], ["pine", 860, 380, 0.8], ["rock", 590, 366], ["rock2", 780, 360], ["bush2", 930, 420]],
    extras: [["bat", 560, 300], ["bat", 824, 256, 0.8, true]], front: [["rock3", 520, 516, 1.3], ["bush2", 896, 524, 1.2]], air: "mist", scale: 1.5, lift: 40,
  },
  minotaur: {
    sky: ["#3a1524", "#a83a2a", "#f8a050"], light: "#ffc060", orb: [684, 206, 62], ground: 3, cliffs: [[352, 232, 3], [848, 216, 3]],
    far: [["pine", 540, 306], ["pine2", 590, 304], ["pine", 640, 306], ["pine2", 730, 306], ["pine", 780, 304], ["pine2", 830, 306]],
    near: [["pine2", 430, 286], ["pine", 500, 288], ["pine", 900, 272], ["pine2", 950, 274], ["hut", 880, 398, 0.8], ["tree", 440, 384], ["stump", 590, 372, 0.7], ["stump", 780, 364, 0.7], ["bush", 510, 380]],
    extras: [["torch", 506, 442], ["gnoll", 868, 456, 1, true]], fires: [[572, 440]], front: [["pine", 942, 590, 1.2], ["bush3", 450, 530, 1.2], ["rock", 800, 520]], air: "ember", scale: 1.5, flip: true,
  },
  oldBamboo: {
    sky: ["#5a9ca6", "#a8d8c0", "#f6f2c8"], light: "#fffbe0", orb: [590, 120, 38], ridge: "#8cc0ae", ground: 1, cliffs: [[352, 216, 4], [832, 232, 3]],
    far: [["cloud", 800, 190], ["pine", 700, 306], ["pine2", 756, 306], ["pine", 810, 306]],
    near: [["gnomeTower", 480, 272], ["tree", 566, 270], ["gnomeHut", 900, 288], ["tree2", 430, 392], ["bush", 590, 364], ["bush2", 800, 350], ["tree", 884, 410], ["rock2", 540, 404]],
    extras: [["panda", 536, 454, 0.7], ["panda", 842, 466, 0.7, true]], front: [["bush", 440, 526, 1.2], ["tree2", 944, 566], ["rock", 610, 520]], air: "leaf", scale: 1.5,
  },
  troll: {
    sky: ["#0b1a20", "#1c4246", "#4c8676"], light: "#a8e0b8", cave: true, ground: 4, cliffs: [[832, 232, 3]],
    far: [["rock", 540, 304, 1.6], ["rock2", 780, 304, 1.6]],
    near: [["cave", 500, 334, 1.1], ["watchtower", 900, 288], ["hut", 892, 416, 0.9], ["spike", 590, 372], ["totem", 802, 366], ["bones", 566, 412], ["rock3", 430, 390]],
    extras: [["thief", 520, 450], ["torch", 844, 474, 1, true]], fires: [[446, 440]], front: [["spike", 470, 528, 1.2], ["rock", 600, 522, 1.2], ["rock2", 920, 526, 1.4], ["bones", 780, 516]], air: "mist", scale: 1,
  },
  barrowKing: {
    sky: ["#0a1014", "#213a36", "#58806a"], light: "#8cf0b4", cave: true, ground: 5, cliffs: [[352, 216, 3], [832, 216, 3]],
    far: [["deadTree", 590, 306, 0.6], ["deadTree", 800, 306, 0.6]],
    near: [["cave", 684, 336, 1.3], ["totem", 480, 268], ["totem", 896, 268], ["deadTree", 436, 408, 0.6], ["spike", 520, 400], ["spike", 848, 400], ["bones", 580, 420], ["bones", 916, 400]],
    extras: [["skull", 500, 442], ["skull", 868, 444, 1, true]], fires: [[556, 372], [812, 372]], front: [["totem", 470, 524, 1.2], ["totem", 900, 524, 1.2], ["bones", 590, 516]], air: "wisp", scale: 1.5,
  },
  weaver: {
    sky: ["#0e0a1a", "#38284f", "#80608a"], light: "#e2c4f0", cave: true, ground: 5, cliffs: [[832, 232, 3]],
    far: [["deadTree", 560, 306, 0.8], ["deadTree", 780, 306, 0.8]],
    near: [["deadTree", 460, 372, 0.8], ["deadTree", 900, 290, 0.7], ["rock", 590, 356], ["gold2", 800, 372, 0.7], ["bones", 566, 398], ["bones", 830, 404], ["bush2", 930, 410], ["rock2", 420, 410]],
    extras: [["spider", 520, 440, 0.8], ["spider", 872, 456, 0.8, true], ["spider", 780, 344, 0.6]], front: [["rock3", 470, 520, 1.4], ["bones", 620, 516], ["rock", 916, 526, 1.4]], air: "mote", scale: 1.5,
  },
  shellBelow: {
    sky: ["#0d2f44", "#2c7480", "#a4d8c0"], light: "#d8fff0", cave: true, water: true, ground: 3, cliffs: [[832, 200, 3]],
    far: [["rock", 560, 306, 1.6], ["rock2", 800, 306, 1.6]],
    near: [["deadTree", 900, 258, 0.7], ["gold", 500, 420, 0.8], ["gold2", 528, 434, 0.7], ["bush", 560, 402], ["tree", 860, 412], ["waterRock", 430, 380], ["waterRock", 600, 346]],
    extras: [["lizard", 846, 466, 1, true], ["snake", 530, 466]], front: [["waterRock", 460, 530, 1.4], ["boat", 900, 556, 0.8]], air: "mist", scale: 1.5, flip: true,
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
  const files = [BEAST[kind]!.idle, tiles(s), ...[...s.far, ...s.near, ...s.front].map(([a]) => ART[a][0]), ...s.extras.map(([a]) => CAST[a][0])];
  if (s.fires) files.push(FIRE);
  if (s.water) files.push(WATER);
  return files.map(image);
}

/** Starts loading a scene's art, so it is there when it is turned to. */
export function warmScene(kind: string): void {
  artOf(kind);
}

function sheet(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  return [el, c];
}

function place(c: CanvasRenderingContext2D, [art, x, foot, scale = 1, flip]: Piece): void {
  const [file, w, h, sole] = ART[art];
  const i = image(file);
  if (!ready(i)) return;
  c.save();
  c.translate(Math.round(x), Math.round(foot - sole * scale));
  if (flip) c.scale(-1, 1);
  c.drawImage(i, 0, 0, w, h, (-w * scale) / 2, 0, w * scale, h * scale);
  c.restore();
}

/** One frame of a creature's sheet, `size` wide on the picture, its feet at `x`, `foot`. */
function stand(c: CanvasRenderingContext2D, [file, frame, anchor]: readonly [string, number, number], x: number, foot: number, size: number, at: number, flip = false): void {
  const i = image(file);
  if (!ready(i)) return;
  c.save();
  c.translate(x, Math.round(foot - size * anchor));
  if (flip) c.scale(-1, 1);
  c.drawImage(i, (Math.floor(at) % Math.floor(i.naturalWidth / frame)) * frame, 0, frame, frame, -size / 2, 0, size, size);
  c.restore();
}

/** A row of pieces on a sheet of its own, the further ones behind. Wider than the picture: it drifts. */
function row(pieces: Piece[], under?: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const [el, c] = sheet(W + 40, H);
  c.translate(20, 0);
  under?.(c);
  for (const p of [...pieces].sort((a, b) => a[2] - b[2])) place(c, p);
  return el;
}

/** The ground, its grown edge to the back, and the cliffs that stand on it: raised tiles over one row of rock face. */
function land(c: CanvasRenderingContext2D, s: Scene): void {
  const sheet = image(tiles(s));
  const tile = (col: number, r: number, x: number, y: number): void => c.drawImage(sheet, col * TILE, r * TILE, TILE, TILE, x, y, TILE, TILE);
  if (s.water) {
    c.drawImage(image(WATER), 0, 0, TILE, TILE, -20, EDGE + 12, W + 40, H);
    const [x0, y0, cols, rows] = [462, 360, 7, 2];
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) tile(i === 0 ? 0 : i === cols - 1 ? 2 : 1, r === 0 ? 0 : 2, x0 + i * TILE, y0 + r * TILE);
  } else for (let x = -TILE; x < W + TILE; x += TILE) for (let y = EDGE; y < H; y += TILE) tile(6, y === EDGE ? 0 : 1, x, y);
  for (const [x, y, w] of s.cliffs)
    for (let i = 0; i < w; i++) {
      const col = i === 0 ? 5 : i === w - 1 ? 7 : 6;
      tile(col, 0, x + i * TILE, y - TILE / 2);
      tile(col, 2, x + i * TILE, y + TILE / 2);
      tile(col, s.water ? 5 : 4, x + i * TILE, y + TILE * 1.5);
    }
}

/** The same noise each time, from 0 to 1. */
const noise = (n: number): number => (((Math.sin(n * 127.1) * 43758.5453) % 1) + 1) % 1;

function backdrop(s: Scene): HTMLCanvasElement {
  const [el, c] = sheet(W, H);
  // The sky in flat bands, as pixel art lays one.
  const [blend, b] = sheet(1, H);
  const g = b.createLinearGradient(0, 0, 0, EDGE);
  s.sky.forEach((colour, i) => g.addColorStop(i / 2, colour));
  b.fillStyle = g;
  b.fillRect(0, 0, 1, H);
  for (let y = 0; y < H; y += 6) c.drawImage(blend, 0, y, 1, 1, 0, y, W, 6);
  if (s.cave) {
    // The cave's back wall, faint in the dark.
    const sheet = image(tiles(s));
    c.globalAlpha = 0.28;
    for (let x = 0; x < W; x += TILE) for (const y of [EDGE - 3 * TILE, EDGE - 2 * TILE, EDGE - TILE]) c.drawImage(sheet, 6 * TILE, 4 * TILE, TILE, TILE, x, y + 8, TILE, TILE);
  }
  const [x, y, r] = s.orb ?? [FOE_X, 270, 0];
  c.fillStyle = s.light;
  for (const [grow, alpha] of [[190, 0.06], [130, 0.08], [80, 0.1], [36, 0.14]] as const) {
    c.globalAlpha = alpha;
    disc(c, x, y, r + grow);
  }
  if (r) {
    c.globalAlpha = 0.92;
    disc(c, x, y, r);
  }
  c.globalAlpha = 1;
  if (s.ridge) {
    c.fillStyle = s.ridge;
    for (let i = 0; i < W; i += 4) c.fillRect(i, Math.round(248 - 30 * Math.sin(i / 101) - 16 * Math.sin(i / 37 + 2) - 5 * noise(i)), 4, H);
  }
  if (s.cave) {
    // The roof hangs in teeth.
    c.fillStyle = s.sky[0];
    for (let i = 0; i < W; i += 4) c.fillRect(i, 0, 4, Math.round(40 + 26 * Math.abs(Math.sin(i / 67)) + 40 * Math.abs(Math.sin(i / 23 + 1)) ** 6 + 6 * noise(i)));
  }
  return el;
}

/** A disc of whole pixels, its edge stepped. */
function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  for (let dy = -r; dy < r; dy += 2) {
    const half = Math.round(Math.sqrt(r * r - dy * dy) / 2) * 2;
    c.fillRect(x - half, y + dy, half * 2, 2);
  }
}

const AIR: Record<Air, { n: number; colour?: string; size: number; dx: number; dy: number; glow?: boolean }> = {
  ember: { n: 60, colour: "#ffb050", size: 2, dx: 9, dy: -26, glow: true },
  ash: { n: 70, colour: "#d4d4d8", size: 2, dx: -7, dy: 13 },
  leaf: { n: 34, colour: "#c8dc78", size: 3, dx: -22, dy: 15 },
  mote: { n: 44, size: 2, dx: 5, dy: -5, glow: true },
  wisp: { n: 24, size: 3, dx: 4, dy: -15, glow: true },
  mist: { n: 30, size: 2, dx: 6, dy: -9, glow: true },
};

/** Paints a foe's illustration till the returned stop is called; one still frame if `still`. */
export function paint(canvas: HTMLCanvasElement, kind: string, still: boolean): () => void {
  const s = SCENES[kind]!;
  const foe = beast(kind);
  // As many real pixels to one of the picture's as the screen has, so nothing is drawn coarser than it need be.
  const fine = Math.min(4, Math.max(1, Math.ceil(Math.max(window.innerWidth / W, window.innerHeight / H) * window.devicePixelRatio)));
  canvas.width = W * fine;
  canvas.height = H * fine;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  c.scale(fine, fine);
  const art = artOf(kind);
  let layers: { back: HTMLCanvasElement; far: HTMLCanvasElement; near: HTMLCanvasElement; front: HTMLCanvasElement } | undefined;
  let raf = 0;
  const draw = (now: number): void => {
    raf = requestAnimationFrame(draw);
    if (!layers) {
      // A picture that failed to load is left out, not waited on.
      if (!art.every((i) => i.complete)) return;
      layers = { back: backdrop(s), far: row(s.far), near: row(s.near, (n) => land(n, s)), front: row(s.front) };
    }
    const t = still ? 0 : now / 1000;
    const drift = Math.sin(t / 5);
    c.globalAlpha = 1;
    c.drawImage(layers.back, 0, 0);
    c.drawImage(layers.far, -20 + drift * 3, 0);
    const sway = drift * 6;
    c.drawImage(layers.near, -20 + sway, 0);
    for (const [x, foot] of s.fires ?? []) stand(c, [FIRE, 128, 0.72], x + sway, foot, 128, t * 10 + x);
    for (const [who, x, foot, scale = 1, flip] of s.extras) stand(c, CAST[who], x + sway, foot, CAST[who][1] * scale, t * 9 + x, flip);
    const air = AIR[s.air];
    c.fillStyle = air.colour ?? s.light;
    if (air.glow) c.globalCompositeOperation = "lighter";
    for (let i = 0; i < air.n; i++) {
      const pace = 0.6 + noise(i + 40) * 0.8;
      const x = (((noise(i) * W + t * air.dx * pace + 8 * Math.sin(t * pace + i)) % W) + W) % W;
      const y = (((noise(i + 90) * H + t * air.dy * pace) % H) + H) % H;
      c.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * pace + i));
      const z = air.size + (i % 3 === 0 ? 1 : 0);
      c.fillRect(Math.round(x), Math.round(y), z, z);
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    stand(c, foe, FOE_X + sway, FEET - (s.lift ? s.lift + 4 * Math.sin(t * 1.8) : 0), foe[1] * s.scale, t * 9, s.flip);
    c.drawImage(layers.front, -20 + drift * 14, 0);
    if (still) cancelAnimationFrame(raf);
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}
