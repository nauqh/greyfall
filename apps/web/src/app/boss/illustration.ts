// The bosses' illustrations: each foe large in its own land, built in layers from the pack's art and painted small, so
// its pixels are the game's own.

import { packUrl } from "../../game/art";
import { BEAST } from "../../game/beasts";

export const W = 640;
export const H = 360;
/** Where the ground begins, and where a foe's feet are. */
const HORIZON = 262;
const FEET = 318;
const FOE_X = 446;

/** What drifts through the air. */
type Air = "ember" | "ash" | "leaf" | "mote" | "wisp" | "mist";
/** Art, its middle, its foot, its scale; a flipped one faces left. */
type Piece = [art: keyof typeof ART, x: number, foot: number, scale?: number, flip?: boolean];

interface Scene {
  sky: [string, string, string];
  /** The light behind the foe, and its height over the ground if it is a sun or moon. */
  light: string;
  orb?: [x: number, y: number, r: number];
  ridge?: string;
  ground: [string, string];
  water?: boolean;
  /** Under a roof of rock. */
  cave?: boolean;
  far: Piece[];
  near: Piece[];
  front: Piece[];
  air: Air;
  scale: number;
  flip?: boolean;
  /** Off the ground, for the one that flies. */
  lift?: number;
}

/** File, a frame's width, its height, its foot. */
const ART = {
  tree: ["Terrain/Resources/Wood/Trees/Tree3.png", 192, 192, 169],
  bigTree: ["Terrain/Resources/Wood/Trees/Tree1.png", 192, 256, 236],
  deadTree: ["Enemy Pack/Extra/Dead Tree/Dead Tree.png", 384, 320, 314],
  rock: ["Terrain/Decorations/Rocks/Rock3.png", 64, 64, 50],
  bush: ["Terrain/Decorations/Bushes/Bushe1.png", 128, 128, 78],
  spike: ["Enemy Pack/Extra/Skull decorations/Skull Spike_01.png", 64, 128, 94],
  hut: ["Enemy Pack/Extra/Goblin Hut/Goblin Hut.png", 192, 256, 240],
  cave: ["Enemy Pack/Extra/Cave/Cave_Idle.png", 192, 192, 172],
  gnomeTower: ["Enemy Pack/Extra/Gnome Buildings/Gnome Tower.png", 128, 256, 229],
  gnomeHut: ["Enemy Pack/Extra/Gnome Buildings/Gnome Hut.png", 128, 192, 147],
  cannon: ["Enemy Pack/Extra/Cannon/Cannon_Right.png", 128, 128, 88],
  gold: ["Terrain/Resources/Gold/Gold Stones/Gold Stone 5.png", 128, 128, 92],
  cloud: ["Terrain/Decorations/Clouds/Clouds_01.png", 576, 256, 190],
  blueCastle: ["Buildings/Blue Buildings/Castle.png", 320, 256, 249],
  blueTower: ["Buildings/Blue Buildings/Tower.png", 128, 256, 230],
  blackCastle: ["Buildings/Black Buildings/Castle.png", 320, 256, 249],
  blackTower: ["Buildings/Black Buildings/Tower.png", 128, 256, 230],
  sunCastle: ["Buildings/Yellow Buildings/Castle.png", 320, 256, 249],
  sunTower: ["Buildings/Yellow Buildings/Tower.png", 128, 256, 230],
} as const satisfies Record<string, readonly [string, number, number, number]>;

export const SCENES: Record<string, Scene> = {
  troll: {
    sky: ["#0b1a20", "#17393d", "#3f7468"], light: "#a8e0b8", cave: true, ground: ["#3c5f52", "#152a2a"],
    far: [["rock", 300, 272, 3], ["rock", 580, 276, 4], ["spike", 350, 274], ["spike", 520, 274]],
    near: [["hut", 566, 296], ["spike", 318, 304]], front: [["rock", 610, 372, 3], ["spike", 250, 372, 2]], air: "mist", scale: 0.8,
  },
  rampartBull: {
    sky: ["#3a2c4e", "#a4566a", "#f0a868"], light: "#ffd79a", orb: [540, 176, 34], ridge: "#7b4a63", ground: ["#8b8a4c", "#3c3f35"],
    far: [["blueCastle", 330, 268], ["blueTower", 480, 268], ["blueTower", 200, 268]],
    near: [["blueTower", 590, 300], ["cannon", 312, 312, 1, true]], front: [["bush", 620, 374, 2], ["rock", 262, 368, 2]], air: "mote", scale: 1.4, flip: true,
  },
  stoneWarden: {
    sky: ["#0c1330", "#25355e", "#6f87a4"], light: "#dfe9f6", orb: [438, 128, 78], ridge: "#2a3c60", ground: ["#4c6263", "#1a2836"],
    far: [["blueCastle", 250, 270], ["bigTree", 340, 270], ["bigTree", 520, 270]],
    near: [["blueTower", 316, 304], ["blueTower", 572, 304]], front: [["deadTree", 640, 380, 1], ["rock", 300, 370, 2]], air: "ash", scale: 1.4, lift: 46,
  },
  minotaur: {
    sky: ["#2a0f1c", "#8a2c22", "#f08a3c"], light: "#ffc060", orb: [436, 214, 54], ground: ["#7a5a2c", "#2c1a18"],
    far: [["bigTree", 210, 270], ["bigTree", 270, 268], ["bigTree", 330, 270], ["bigTree", 388, 266], ["bigTree", 486, 266], ["bigTree", 540, 270], ["bigTree", 600, 268]],
    near: [["bigTree", 316, 292], ["tree", 276, 300], ["bigTree", 574, 290], ["bigTree", 626, 302]], front: [["bigTree", 640, 410, 2], ["bush", 300, 376, 2]], air: "ember", scale: 1.4, flip: true,
  },
  oldBamboo: {
    sky: ["#4f8f98", "#9fcfb8", "#f2eec2"], light: "#fffbe0", orb: [330, 116, 26], ridge: "#7fb3a4", ground: ["#8fae58", "#3d6448"],
    far: [["bigTree", 230, 272], ["bigTree", 560, 270], ["bigTree", 612, 272], ["gnomeTower", 330, 270]],
    near: [["gnomeHut", 580, 296], ["tree", 296, 296], ["tree", 632, 304]], front: [["bush", 604, 374, 2], ["rock", 300, 368, 2]], air: "leaf", scale: 1.4,
  },
  barrowKing: {
    sky: ["#0a1014", "#1c2f2e", "#4c6b54"], light: "#8cf0b4", cave: true, ground: ["#505a45", "#181f20"],
    far: [["cave", 432, 274, 1], ["rock", 300, 274, 3], ["rock", 566, 274, 3]],
    near: [["spike", 350, 284], ["spike", 514, 284], ["spike", 310, 306], ["spike", 558, 306]], front: [["spike", 264, 372, 2], ["spike", 606, 372, 2]], air: "wisp", scale: 1.8,
  },
  weaver: {
    sky: ["#0e0a1a", "#2c1f42", "#6a4a72"], light: "#e2c4f0", cave: true, ground: ["#4a3c52", "#17121f"],
    far: [["deadTree", 340, 274], ["rock", 480, 272, 3]],
    near: [["deadTree", 610, 306], ["gold", 326, 312]], front: [["rock", 280, 372, 2], ["rock", 596, 370, 3]], air: "mote", scale: 1.8,
  },
  shellBelow: {
    sky: ["#0d2f44", "#2c7480", "#a4d8c0"], light: "#d8fff0", cave: true, water: true, ground: ["#5c8a78", "#1d4650"],
    far: [["deadTree", 572, 270], ["rock", 330, 270, 3], ["rock", 440, 268, 2]],
    near: [["gold", 598, 300], ["rock", 318, 296, 2]], front: [["gold", 606, 376, 1], ["rock", 286, 366, 2]], air: "mist", scale: 1.4, flip: true,
  },
  sunSentinel: {
    sky: ["#4c88b8", "#f0cf80", "#fff0b4"], light: "#fff6c8", orb: [434, 84, 54], ground: ["#c8a850", "#6c5230"],
    far: [["cloud", 250, 262], ["cloud", 610, 252], ["sunCastle", 434, 270]],
    near: [["sunTower", 322, 298], ["sunTower", 584, 298]], front: [["gold", 612, 380, 1], ["rock", 290, 370, 2]], air: "mote", scale: 1.4,
  },
  warlord: {
    sky: ["#12141c", "#3c4250", "#8f8d90"], light: "#f0d890", orb: [434, 150, 48], ridge: "#30343f", ground: ["#5f5c58", "#1e1f25"],
    far: [["blackTower", 260, 270], ["blackCastle", 434, 270], ["blackTower", 606, 270]],
    near: [["blackTower", 316, 300], ["blackTower", 574, 300], ["spike", 346, 308], ["spike", 528, 308]], front: [["spike", 270, 372, 2], ["spike", 604, 372, 2]], air: "ash", scale: 1.8, flip: true,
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

/** Starts loading a scene's art, so it is there when it is turned to. */
export function warmScene(kind: string): void {
  const s = SCENES[kind];
  if (!s) return;
  image(BEAST[kind]!.idle);
  for (const [art] of [...s.far, ...s.near, ...s.front]) image(ART[art][0]);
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

/** A row of pieces on a sheet of its own, in their own colours. */
function row(pieces: Piece[]): HTMLCanvasElement {
  // Wider than the picture: it drifts.
  const [el, c] = sheet(W + 40, H);
  c.translate(20, 0);
  for (const p of pieces) place(c, p);
  return el;
}

/** The same noise each time, from 0 to 1. */
const noise = (n: number): number => (((Math.sin(n * 127.1) * 43758.5453) % 1) + 1) % 1;

function backdrop(s: Scene): HTMLCanvasElement {
  const [el, c] = sheet(W, H);
  // The sky in flat bands, as pixel art lays one.
  const [blend, b] = sheet(1, H);
  const g = b.createLinearGradient(0, 0, 0, HORIZON);
  s.sky.forEach((colour, i) => g.addColorStop(i / 2, colour));
  b.fillStyle = g;
  b.fillRect(0, 0, 1, H);
  for (let y = 0; y < HORIZON; y += 6) c.drawImage(blend, 0, y, 1, 1, 0, y, W, 6);
  const [x, y, r] = s.orb ?? [FOE_X, 190, 0];
  c.fillStyle = s.light;
  for (const [grow, alpha] of [[150, 0.07], [105, 0.09], [66, 0.12], [32, 0.16]] as const) {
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
    for (let i = 0; i < W; i += 4) c.fillRect(i, Math.round(212 - 26 * Math.sin(i / 71) - 15 * Math.sin(i / 29 + 2) - 5 * noise(i)), 4, H);
  }
  if (s.cave) {
    // The roof hangs in teeth.
    c.fillStyle = s.sky[0];
    for (let i = 0; i < W; i += 4) c.fillRect(i, 0, 4, Math.round(26 + 22 * Math.abs(Math.sin(i / 47)) + 30 * Math.abs(Math.sin(i / 17 + 1)) ** 6 + 6 * noise(i)));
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

function floor(s: Scene): HTMLCanvasElement {
  const [el, c] = sheet(W, H);
  const g = c.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, s.ground[0]);
  g.addColorStop(1, s.ground[1]);
  c.fillStyle = g;
  for (let i = 0; i < W; i += 2) c.fillRect(i, HORIZON - Math.round(3 * noise(i)), 2, H);
  c.fillStyle = s.light;
  if (s.water)
    for (let i = 0; i < 90; i++) {
      c.globalAlpha = 0.1 + 0.25 * noise(i + 3);
      c.fillRect(Math.round(noise(i) * W), Math.round(HORIZON + 4 + noise(i + 500) * 90), 8 + Math.round(noise(i + 9) * 26), 1);
    }
  else
    for (let i = 0; i < 260; i++) {
      c.globalAlpha = 0.06 + 0.14 * noise(i + 3);
      c.fillRect(Math.round(noise(i) * W), Math.round(HORIZON + 6 + noise(i + 500) * 92), 2, 1 + Math.round(noise(i + 7)));
    }
  return el;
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
  const beast = BEAST[kind]!;
  // As many real pixels to one of the picture's as the screen has, so a foe can stand between whole sizes and stay sharp.
  const fine = Math.min(6, Math.max(1, Math.ceil(Math.max(window.innerWidth / W, window.innerHeight / H) * window.devicePixelRatio)));
  canvas.width = W * fine;
  canvas.height = H * fine;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  c.scale(fine, fine);
  const scale = Math.round(s.scale * fine) / fine;
  warmScene(kind);
  const art = [image(beast.idle), ...[...s.far, ...s.near, ...s.front].map(([a]) => image(ART[a][0]))];
  let layers: { back: HTMLCanvasElement; far: HTMLCanvasElement; floor: HTMLCanvasElement; near: HTMLCanvasElement; front: HTMLCanvasElement } | undefined;
  let raf = 0;
  const draw = (now: number): void => {
    raf = requestAnimationFrame(draw);
    // A picture that failed to load is left out, not waited on.
    if (!layers) {
      if (!art.every((i) => i.complete)) return;
      layers = { back: backdrop(s), far: row(s.far), floor: floor(s), near: row(s.near), front: row(s.front) };
    }
    const t = still ? 0 : now / 1000;
    const drift = Math.sin(t / 5);
    c.globalAlpha = 1;
    c.drawImage(layers.back, 0, 0);
    // Distance fades the far row into the sky.
    c.globalAlpha = 0.45;
    c.drawImage(layers.far, Math.round(-20 + drift * 3), 0);
    c.globalAlpha = 1;
    c.drawImage(layers.floor, 0, 0);
    c.drawImage(layers.near, Math.round(-20 + drift * 7), 0);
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
    const foe = image(beast.idle);
    if (ready(foe)) {
      const lift = s.lift ? s.lift + Math.round(4 * Math.sin(t * 1.8)) : 0;
      const frame = Math.floor(t * 9) % (foe.naturalWidth / beast.frame);
      const size = beast.frame * scale;
      c.save();
      c.translate(FOE_X, Math.round(FEET - size * beast.anchor - lift));
      if (s.flip) c.scale(-1, 1);
      c.drawImage(foe, frame * beast.frame, 0, beast.frame, beast.frame, -size / 2, 0, size, size);
      c.restore();
    }
    c.drawImage(layers.front, Math.round(-20 + drift * 14), 0);
    if (still) cancelAnimationFrame(raf);
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
}
