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
  flip?: boolean;
  /** Art px a second, leftward below 0. */
  walk?: number;
  /** A light it throws, `up` art px over its foot. */
  glow?: { colour: string; r: number; up: number };
  /** Its own light: the hour's never falls on it. */
  lit?: boolean;
  /** Up in the sky, behind the land. */
  sky?: boolean;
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
  things: Thing[];
}

const unit = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 192, h: 192, foot: 136, x, y, ...more });
const castle = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 320, h: 256, foot: 249, x, y, ...more });
const house = (sheet: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet, w: 128, h: 192, foot: 174, x, y, ...more });
const tree = (sheet: string, x: number, y: number): Thing => ({ sheet, w: 192, h: 192, foot: 169, x, y });
const bush = (sheet: string, x: number, y: number): Thing => ({ sheet, w: 128, h: 128, foot: 78, x, y });
const gold = (sheet: string, x: number, y: number): Thing => ({ sheet, w: 128, h: 128, foot: 96, x, y });
const fire = (x: number, y: number, r: number): Thing => ({ sheet: "Effects/Fire/Fire.png", w: 128, h: 128, foot: 100, x, y, lit: true, glow: { colour: "255, 150, 60", r, up: 22 } });
const lancer = (x: number, y: number, more: Partial<Thing> = {}): Thing => ({ sheet: "Units/Blue Units/Lancer/Lancer_Idle.png", w: 320, h: 320, foot: 196, x, y, ...more });
const stump = (sheet: string, x: number, y: number): Thing => ({ sheet, w: 192, h: 256, foot: 230, x, y });
const lamp = { colour: "255, 176, 72", r: 62, up: 40 };

/** The prologue's screens in order, from dawn over a warm land to the harbour at night. */
export const PLATES: readonly Plate[] = [
  {
    sky: ["#4fa3c7", "#9fd3c8", "#fbe3a0", "#f8b063", "#ef8354"],
    sea: ["#f2b26b", "#5fbcae", "#3f9fa3"],
    disc: { x: -0.74, y: 0.42, r: 54, colour: "#fff3c4" },
    clouds: { colour: "#ffd9a8", much: 0.55 },
    tiles: "Terrain/Tileset/Tilemap_color1.png",
    land: 250,
    tint: { colour: "#ff9a3c", much: 0.1 },
    things: [
      tree("Terrain/Resources/Wood/Trees/Tree3.png", -0.93, 40),
      tree("Terrain/Resources/Wood/Trees/Tree4.png", -0.8, 62),
      { sheet: "Resources/Gold Mine/GoldMine_Active.png", w: 192, h: 128, foot: 118, x: 0.82, y: 66 },
      bush("Terrain/Decorations/Bushes/Bushe1.png", -0.62, 60),
      { sheet: "Resources/Sheep/HappySheep_Idle.png", w: 128, h: 128, foot: 86, x: -0.5, y: 120 },
      { sheet: "Resources/Sheep/HappySheep_Bouncing.png", w: 128, h: 128, foot: 86, x: -0.34, y: 168, flip: true },
      unit("Units/Yellow Units/Pawn/Pawn_Run Gold.png", 0.5, 130, { flip: true, walk: -16 }),
      gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 5.png", 0.46, 82),
      gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 4.png", 0.94, 150),
      unit("Units/Yellow Units/Pawn/Pawn_Interact Pickaxe.png", 0.36, 88),
      bush("Terrain/Decorations/Bushes/Bushe3.png", 0.1, 100),
      gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 3.png", -0.08, 176),
    ],
  },
  {
    sky: ["#2b7fc4", "#5fb6df", "#a9def0", "#e6f6ea"],
    sea: ["#7fd6d2", "#47aba9", "#2f93a0"],
    clouds: { colour: "#ffffff", much: 0 },
    tiles: "Terrain/Tileset/Tilemap_color3.png",
    land: 260,
    things: [
      castle("Buildings/Yellow Buildings/Castle.png", 0.8, -286, { sky: true }),
      { sheet: "Terrain/Decorations/Clouds/Clouds_01.png", w: 576, h: 256, foot: 160, x: 0.8, y: -256, sky: true },
      castle("Buildings/Blue Buildings/Castle.png", -0.8, 62),
      castle("Buildings/Black Buildings/Castle.png", 0.8, 70),
      tree("Terrain/Resources/Wood/Trees/Tree3.png", -0.5, 60),
      house("Buildings/Blue Buildings/House1.png", -0.66, 178),
      house("Buildings/Blue Buildings/House3.png", -0.46, 190),
      house("Buildings/Yellow Buildings/House2.png", -0.02, 172),
      { sheet: "Buildings/Purple Buildings/Monastery.png", w: 192, h: 320, foot: 310, x: 0.33, y: 214 },
      gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 5.png", 0.58, 130),
      gold("Terrain/Resources/Gold/Gold Stones/Gold Stone 3.png", 0.68, 176),
      unit("Units/Blue Units/Warrior/Warrior_Idle.png", -0.28, 150),
      unit("Units/Yellow Units/Pawn/Pawn_Idle.png", 0.12, 196),
      unit("Units/Black Units/Warrior/Warrior_Idle.png", 0.9, 160, { flip: true }),
      bush("Terrain/Decorations/Bushes/Bushe2.png", -0.95, 160),
    ],
  },
  {
    sky: ["#231a3d", "#4b2f66", "#8f3f6e", "#d9605a", "#f2a057"],
    sea: ["#b45a6a", "#5a3f6c", "#3a3358"],
    clouds: { colour: "#3a2a55", much: 0.8 },
    tiles: "Terrain/Tileset/Tilemap_color5.png",
    land: 250,
    tint: { colour: "#4b3f66", much: 0.38 },
    things: [
      castle("Buildings/Black Buildings/Castle.png", 0.82, 56),
      stump("Terrain/Resources/Wood/Trees/Stump 1.png", -0.44, 58),
      stump("Terrain/Resources/Wood/Trees/Stump 3.png", -0.1, 200),
      stump("Terrain/Resources/Wood/Trees/Stump 2.png", 0.42, 40),
      fire(-0.8, 130, 230),
      lancer(-0.58, 124),
      unit("Units/Blue Units/Warrior/Warrior_Guard.png", -0.64, 184),
      ...[[0.14, 96], [0.3, 150], [0.46, 112], [0.62, 176], [0.78, 128], [0.96, 160], [1.12, 108], [1.24, 172]].map(([x, y]) =>
        unit("Units/Black Units/Warrior/Warrior_Run.png", x!, y!, { flip: true, walk: -13 }),
      ),
    ],
  },
  {
    sky: ["#2c3a80", "#6a4aa0", "#c8609a", "#f78a72", "#ffc36e"],
    sea: ["#f59a78", "#a45c98", "#4a4f92"],
    disc: { x: 0.44, y: 0.6, r: 46, colour: "#ffe2a0" },
    clouds: { colour: "#f08aa0", much: 0.6 },
    tiles: "Terrain/Tileset/Tilemap_color2.png",
    land: 250,
    tint: { colour: "#7a3f86", much: 0.24 },
    things: [
      { sheet: "Buildings/Blue Buildings/Monastery.png", w: 192, h: 320, foot: 310, x: 0.84, y: 84 },
      { sheet: "Buildings/Blue Buildings/Tower.png", w: 128, h: 256, foot: 230, x: 0.64, y: 96 },
      house("Buildings/Blue Buildings/House1.png", -0.88, 92, { glow: lamp }),
      house("Buildings/Blue Buildings/House3.png", -0.7, 80, { glow: lamp }),
      house("Buildings/Blue Buildings/House2.png", -0.95, 206, { glow: lamp }),
      fire(-0.36, 150, 200),
      unit("Units/Blue Units/Warrior/Warrior_Idle.png", 0.02, 130, { flip: true }),
      lancer(0.17, 134, { flip: true }),
      unit("Units/Blue Units/Archer/Archer_Idle.png", 0.32, 130, { flip: true }),
      unit("Units/Blue Units/Warrior/Warrior_Idle.png", 0.47, 138, { flip: true }),
      unit("Units/Blue Units/Pawn/Pawn_Idle.png", -0.18, 178),
      bush("Terrain/Decorations/Bushes/Bushe1.png", 0.7, 200),
    ],
  },
  {
    sky: ["#0c1636", "#17305f", "#23568a", "#3a8a9c"],
    sea: ["#3a8f9e", "#1f5f7c", "#153f5e", "#0f2c44"],
    disc: { x: 0.76, y: 0.2, r: 40, colour: "#f4f1d8" },
    stars: true,
    clouds: { colour: "#2a4f86", much: 0.8 },
    tiles: "Terrain/Tileset/Tilemap_color5.png",
    land: 190,
    tint: { colour: "#10285c", much: 0.44 },
    things: [
      { sheet: "Buildings/Blue Buildings/Tower.png", w: 128, h: 256, foot: 230, x: -0.82, y: 60 },
      // The harbour lantern, alight on the tower's top.
      { ...fire(-0.82, 61, 210), foot: 236, glow: { colour: "255, 164, 64", r: 210, up: 152 } },
      house("Buildings/Blue Buildings/House3.png", -0.62, 110, { glow: lamp }),
      house("Buildings/Blue Buildings/House1.png", -0.95, 150, { glow: lamp }),
      house("Buildings/Blue Buildings/House2.png", 0.88, 104, { glow: lamp }),
      unit("Units/Blue Units/Pawn/Pawn_Idle.png", -0.4, 76),
      tree("Terrain/Resources/Wood/Trees/Tree4.png", 0.7, 70),
      { sheet: "Terrain/Decorations/Rocks in the Water/Water Rocks_01.png", w: 64, h: 64, foot: 48, x: 0.46, y: -34 },
      { sheet: "Terrain/Decorations/Rocks in the Water/Water Rocks_03.png", w: 64, h: 64, foot: 48, x: 0.56, y: -22 },
    ],
  },
];

const TILE = 64;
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

/** `colours` down from `y0` to `y1` in flat bands, as pixel art has no smooth blend. */
function bands(g: CanvasRenderingContext2D, colours: string[], y0: number, y1: number, w: number, n: number): void {
  const rgb = colours.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  for (let i = 0; i < n; i++) {
    const at = (i / (n - 1)) * (rgb.length - 1);
    const [a, b] = [rgb[Math.floor(at)]!, rgb[Math.ceil(at)]!];
    g.fillStyle = `rgb(${a.map((v, k) => Math.round(v + (b[k]! - v) * (at % 1))).join(" ")})`;
    const top = Math.floor(y0 + ((y1 - y0) * i) / n);
    g.fillRect(0, top, w, Math.ceil(y0 + ((y1 - y0) * (i + 1)) / n) - top);
  }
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
  const put = (to: CanvasRenderingContext2D, o: Thing): void => {
    const img = image(o.sheet);
    if (!drawn(img)) return;
    const frame = Math.floor(t * 9 + Math.abs(o.x) * 7) % Math.max(1, Math.floor(img.naturalWidth / o.w));
    const x = Math.round(w / 2 + (o.x * w) / 2 + (o.walk ?? 0) * t);
    to.save();
    to.translate(x, shore + o.y);
    if (o.flip) to.scale(-1, 1);
    to.drawImage(img, frame * o.w, 0, o.w, o.h, -o.w / 2, -o.foot, o.w, o.h);
    to.restore();
  };

  bands(g, p.sky, 0, horizon, w, 14);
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
    g.fillStyle = colour;
    for (const [k, a] of [[2.3, 0.12], [1.6, 0.2], [1, 1]] as const) {
      g.globalAlpha = a;
      g.beginPath();
      g.arc(x, y, r * k, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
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

  for (const o of p.things) if (o.sky) put(g, o);
  bands(g, p.sea, horizon, h, w, 9);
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
  const standing = p.things.filter((o) => !o.sky).sort((a, b) => a.y - b.y);
  for (const o of standing) if (!o.lit) put(layer, o);
  if (p.tint) wash(layer, p.tint.colour, p.tint.much);
  g.drawImage(layer.canvas, 0, 0);

  g.save();
  for (const o of standing) {
    if (!o.glow) continue;
    const [x, y] = [w / 2 + (o.x * w) / 2, shore + o.y - o.glow.up];
    const r = o.glow.r * (1 + 0.04 * Math.sin(t * 5 + o.x * 9));
    // Rings, not a blend, as the bands are.
    for (const [k, a] of [[1, 0.08], [0.72, 0.1], [0.46, 0.13], [0.24, 0.2]] as const) {
      g.fillStyle = `rgba(${o.glow.colour}, ${a})`;
      g.beginPath();
      g.arc(x, y, r * k, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
  for (const o of standing) if (o.lit) put(g, o);
}

/** A screen's picture, filling the prologue behind its sheet: coming up over the one before once `live`, and until then
 *  only fetching its art. With motion reduced it is painted still. */
export function ProloguePlate({ plate, live }: { plate: Plate; live: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    for (const s of [plate.tiles, "Terrain/Tileset/Water Foam.png", ...plate.things.map((o) => o.sheet), ...CLOUDS.map((c) => c.sheet)]) image(s);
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
