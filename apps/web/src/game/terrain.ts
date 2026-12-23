// A grass island in open water, the shape the pack's terrain art is drawn for.
// The island is a nine-slice of the tileset's grass, so it gets real edges
// instead of a flat green rectangle.
//
// Scenery is placed with the engine's seeded RNG, so a battle seed always
// produces the same island and a replay looks like its own battle.

import { makeRng, type Rng } from "@greyfall/engine";
import * as Phaser from "phaser";

import { GAME_H, GAME_W, WATER_SPAN } from "./boot";
import {
  BUILDINGS,
  CLOUDS,
  DECOR,
  TERRAIN,
  VEIL,
  buildingUrl,
  packUrl,
  type BuildingName,
  type BuildingSpec,
  type DecorKind,
} from "./art";

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const DEPTH = {
  water: 0,
  foam: 1,
  island: 2,
  ground: 3,
  /** Units and everything standing, sorted by y: see standing(). */
  unit: 1000,
  /** Drifting cloud shade, over the whole world: above any unit, on a map up to 300 tiles tall. */
  clouds: 20000,
  fx: 21000,
  hud: 24000,
} as const;

/** How far below a unit's centre its feet stand, in px. */
export const FOOT = 34;

/** Depth for anything standing on the ground, whose base is at y: sorted
 *  with the units, which sort by their centre, so a unit behind it is hidden
 *  and one in front covers it. */
export function standing(y: number): number {
  return DEPTH.unit + y - FOOT;
}

export function loadTerrain(scene: Phaser.Scene): void {
  scene.load.image("tileset", packUrl(TERRAIN.tileset));
  scene.load.image("water", packUrl(TERRAIN.water));
  scene.load.image("shadow_src", packUrl(TERRAIN.shadow));
  scene.load.spritesheet("foam", packUrl(TERRAIN.foam), {
    frameWidth: TERRAIN.foamFrame,
    frameHeight: TERRAIN.foamFrame,
  });
  for (const specs of Object.values(DECOR)) {
    for (const d of specs) {
      scene.load.spritesheet(d.key, packUrl(d.file), {
        frameWidth: d.frame,
        frameHeight: d.frame,
      });
    }
  }
  for (let i = 1; i <= CLOUDS.count; i++) {
    scene.load.image(`cloud${i}`, packUrl(`${CLOUDS.file}${i}.png`));
  }
}

/** Register the nine grass tiles and the scenery animations. */
export function prepareTerrain(scene: Phaser.Scene): void {
  const tex = scene.textures.get("tileset");
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const name = `t${c}${r}`;
      if (!tex.has(name)) {
        tex.add(
          name,
          0,
          (TERRAIN.sliceCol + c) * TERRAIN.tile,
          (TERRAIN.sliceRow + r) * TERRAIN.tile,
          TERRAIN.tile,
          TERRAIN.tile,
        );
      }
    }
  }

  // Below the darkest colour the pack has, sunk ground: the teal sheet dimmed, C6.
  if (scene.textures.exists("tilesetC5") && !scene.textures.exists("tilesetC6")) {
    const src = scene.textures.get("tilesetC5").getSourceImage() as HTMLImageElement;
    const tex = scene.textures.createCanvas("tilesetC6", src.width, src.height)!;
    const ctx = tex.getContext();
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(8, 20, 24, 0.28)";
    ctx.fillRect(0, 0, src.width, src.height);
    tex.refresh();
  }

  // Loose rock in the caverns' own grey, for their light to colour: the pack's is teal on any floor.
  for (const { key } of DECOR.rock) {
    if (!scene.textures.exists(key) || scene.textures.exists(`${key}Cavern`)) continue;
    const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const grey = scene.textures.createCanvas(`${key}Cavern`, src.width, src.height)!;
    const ctx = grey.getContext();
    ctx.drawImage(src, 0, 0);
    const pixels = ctx.getImageData(0, 0, src.width, src.height);
    const p = pixels.data;
    for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = (p[i]! + p[i + 1]! + p[i + 2]!) * 0.37;
    ctx.putImageData(pixels, 0, 0);
    grey.refresh();
  }

  // A neutral mineral base lets the cavern lighting colour the ground instead of tinting grass.
  if (scene.textures.exists("tilesetC5") && !scene.textures.exists("cavernStone")) {
    const src = scene.textures.get("tilesetC5").getSourceImage() as HTMLImageElement;
    const stone = scene.textures.createCanvas("cavernStone", src.width, src.height)!;
    const ctx = stone.getContext();
    ctx.drawImage(src, 0, 0);
    const pixels = ctx.getImageData(0, 0, src.width, src.height);
    const p = pixels.data;
    for (let i = 0; i < p.length; i += 4) {
      // The pack's pale shore rim would grey to pure white: keep it a dim wet lip.
      const sum = p[i]! + p[i + 1]! + p[i + 2]!;
      const grey = sum > 600 ? 120 : sum * 0.43;
      p[i] = p[i + 1] = p[i + 2] = grey;
    }
    ctx.putImageData(pixels, 0, 0);
    stone.refresh();
  }

  // Every cell of the 9x6 sheet, for the strategic map's autotiler, on
  // each colour of the sheet a scene has loaded.
  for (const key of ["tileset", "tilesetLow", "tilesetMid", "tilesetRoad", "tilesetC1", "tilesetC2", "tilesetC3", "tilesetC4", "tilesetC5", "tilesetC6", "cavernStone"]) {
    if (!scene.textures.exists(key)) continue;
    const sheet = scene.textures.get(key);
    for (let c = 0; c < 9; c++) {
      for (let r = 0; r < 6; r++) {
        const name = `tile_${c}_${r}`;
        if (!sheet.has(name)) {
          sheet.add(name, 0, c * TERRAIN.tile, r * TERRAIN.tile, TERRAIN.tile, TERRAIN.tile);
        }
      }
    }
  }

  if (!scene.anims.exists("foam_anim")) {
    scene.anims.create({
      key: "foam_anim",
      frames: scene.anims.generateFrameNumbers("foam", { start: 0, end: TERRAIN.foamFrames - 1 }),
      frameRate: 8,
      repeat: -1,
    });
  }
  for (const specs of Object.values(DECOR)) {
    for (const d of specs) {
      if (d.frames < 2 || scene.anims.exists(`${d.key}_anim`)) continue;
      scene.anims.create({
        key: `${d.key}_anim`,
        frames: scene.anims.generateFrameNumbers(d.key, { start: 0, end: d.frames - 1 }),
        frameRate: 8,
        repeat: -1,
      });
    }
  }
}

// Plain world object, not scroll-fixed: the camera carries a zoom and a
// matching scroll, and opting out of the scroll alone lands it off-canvas.
// Far bigger than any window EXPAND can open around the world, and centred on
// it, so the water runs to the edges of the page with no seam.
export function buildWater(scene: Phaser.Scene): void {
  scene.add
    .tileSprite(GAME_W / 2, GAME_H / 2, WATER_SPAN.w, WATER_SPAN.h, "water")
    .setOrigin(0.5)
    .setDepth(DEPTH.water);
}

/** Snapped to whole 64px tiles. Returns the rect actually covered. */
export function buildIsland(scene: Phaser.Scene, rect: Rect): Rect {
  const t = TERRAIN.tile;
  const x0 = Math.floor(rect.x0 / t) * t;
  const y0 = Math.floor(rect.y0 / t) * t;
  const cols = Math.ceil((rect.x1 - x0) / t);
  const rows = Math.ceil((rect.y1 - y0) / t);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // First / middle / last picks the slice cell.
      const sc = c === 0 ? 0 : c === cols - 1 ? 2 : 1;
      const sr = r === 0 ? 0 : r === rows - 1 ? 2 : 1;
      scene.add
        .image(x0 + c * t, y0 + r * t, "tileset", `t${sc}${sr}`)
        .setOrigin(0)
        .setDepth(DEPTH.island);
    }
  }
  return { x0, y0, x1: x0 + cols * t, y1: y0 + rows * t };
}

/** Foam hugging the shoreline: one blob per perimeter tile, under the island. */
export function buildFoam(scene: Phaser.Scene, island: Rect): void {
  const t = TERRAIN.tile;
  const cols = Math.round((island.x1 - island.x0) / t);
  const rows = Math.round((island.y1 - island.y0) / t);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      if (c > 0 && c < cols - 1 && r > 0 && r < rows - 1) continue;
      // The blob is 84px of art in a 192px frame, so centred on a 64px shore
      // tile it leaves a ~10px fringe past the grass and overlaps its
      // neighbours. Opaque and in step is what makes that fringe read as one
      // shoreline: part alpha bands where blobs overlap and staggered phases
      // give every tile its own edge, which is the row of squares.
      scene.add
        .sprite(island.x0 + (c + 0.5) * t, island.y0 + (r + 0.5) * t, "foam")
        .setDepth(DEPTH.foam)
        .play("foam_anim");
    }
  }
}

/** One building on the ground, at the point its base touches.
 *  Side "g" is the pack's Black Buildings: the desaturated Greying set. */
export interface Structure {
  side: "a" | "b" | "g";
  name: BuildingName;
  x: number;
  y: number;
  /** Drawn smaller than the art's native size when set. */
  scale?: number;
}

export function buildingKey(side: "a" | "b" | "g", name: BuildingName): string {
  return `build_${side}_${name}`;
}

export function loadBuildings(scene: Phaser.Scene, all: readonly Structure[]): void {
  // A village has two of the same house in it, and another scene may have
  // loaded it already; the loader warns on a repeated key.
  const seen = new Set<string>();
  for (const s of all) {
    const key = buildingKey(s.side, s.name);
    if (seen.has(key) || scene.textures.exists(key)) continue;
    seen.add(key);
    const spec = BUILDINGS[s.name] as BuildingSpec;
    if (spec.frame) {
      scene.load.spritesheet(key, buildingUrl(s.side, s.name), {
        frameWidth: spec.frame,
        frameHeight: spec.h,
      });
    } else {
      scene.load.image(key, buildingUrl(s.side, s.name));
    }
  }
}

/** The pack bakes each building's shadow in, so this only stands it up. */
export function addBuilding(scene: Phaser.Scene, s: Structure): Phaser.GameObjects.Image {
  const spec = BUILDINGS[s.name];
  return (
    scene.add
      .image(s.x, s.y, buildingKey(s.side, s.name), (BUILDINGS[s.name] as BuildingSpec).frame ? 0 : undefined)
      .setOrigin(0.5, spec.anchorY / spec.h)
      .setScale(s.scale ?? 1)
      .setDepth(standing(s.y))
  );
}

/**
 * Margins either side of the board, plus rocks in the water. Nothing goes
 * between the armies, so the board stays readable.
 */
export function scatterDecor(
  scene: Phaser.Scene,
  island: Rect,
  board: Rect,
  canvas: { w: number; h: number },
  seed: number | string,
): void {
  const rng: Rng = makeRng(`decor-${seed}`);
  const place = (kind: DecorKind, x: number, y: number, scale = 1): Phaser.GameObjects.Sprite => {
    const specs = DECOR[kind];
    const d = specs[rng.int(specs.length)]!;
    const s = scene.add
      .sprite(x, y, d.key)
      .setOrigin(0.5, d.anchorY / d.frame)
      .setDepth(standing(y))
      .setScale(scale);
    if (d.frames > 1) {
      s.play(`${d.key}_anim`);
      // Guarded: a sheet with zero frames leaves no current anim, and
      // setProgress then throws.
      if (s.anims.currentAnim) s.anims.setProgress(rng.next());
    }
    if (rng.next() < 0.5) s.setFlipX(true);
    return s;
  };

  // Between the island edge and the board.
  for (const side of [-1, 1] as const) {
    const near = side < 0 ? island.x0 : board.x1;
    const far = side < 0 ? board.x0 : island.x1;
    const width = far - near;
    if (width < 40) continue;
    const count = Math.max(2, Math.floor(width / 70));
    for (let i = 0; i < count; i++) {
      const x = near + 20 + rng.next() * Math.max(1, width - 40);
      const y = island.y0 + 40 + rng.next() * (island.y1 - island.y0 - 80);
      const roll = rng.next();
      if (roll < 0.34) place("tree", x, y, 0.8);
      else if (roll < 0.75) place("bush", x, y);
      else place("rock", x, y);
    }
  }

  // Sea rocks in a ring around the island, above and below it, close enough
  // to read as its shallows. The page is full-bleed now, so a rock scattered
  // across the whole canvas can land on a screen edge and read as misplaced;
  // near the island it always reads as scenery. The left column is under the
  // intro menu, the right one is a sliver, so both are skipped.
  for (let i = 0; i < 6; i++) {
    const x = island.x0 + 40 + rng.next() * (island.x1 - island.x0 - 80);
    const y =
      rng.next() < 0.5
        ? island.y0 - 120 + rng.next() * 70
        : island.y1 + 50 + rng.next() * 60;
    place("waterRock", x, y, 0.9).setDepth(DEPTH.foam);
  }
}

/** One prop, hand-placed. Same anim/flip treatment scatterDecor gives. */
export function addDecor(
  scene: Phaser.Scene,
  kind: DecorKind,
  x: number,
  y: number,
  scale = 1,
  seed: number | string = 0,
): Phaser.GameObjects.Sprite {
  const rng = makeRng(`decor-${kind}-${seed}`);
  const specs = DECOR[kind];
  const d = specs[rng.int(specs.length)]!;
  const s = scene.add
    .sprite(x, y, d.key)
    .setOrigin(0.5, d.anchorY / d.frame)
    .setDepth(standing(y))
    .setScale(scale);
  if (d.frames > 1) {
    s.play(`${d.key}_anim`);
    if (s.anims.currentAnim) s.anims.setProgress(rng.next());
    if (rng.next() < 0.5) s.setFlipX(true);
  }
  return s;
}

/** The pack blob, anchored like a unit. */
/** The Atlas's bonfire, its base at x, y: a ring of stones, the fire, and a warm glow breathing over it. Needs the
 *  "fire" sheet and its "fire_loop" anim. */
export function addBonfire(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Sprite {
  if (!scene.textures.exists("glow")) {
    const t = scene.textures.createCanvas("glow", 256, 256)!;
    const g = t.context.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255, 200, 110, 0.9)");
    g.addColorStop(0.35, "rgba(255, 170, 80, 0.4)");
    g.addColorStop(1, "rgba(255, 150, 60, 0)");
    t.context.fillStyle = g;
    t.context.fillRect(0, 0, 256, 256);
    t.refresh();
  }
  const glow = scene.add.image(x, y - 24, "glow").setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55).setScale(1.3).setDepth(DEPTH.clouds - 2);
  scene.tweens.add({ targets: glow, scale: 1.5, alpha: 0.75, duration: 900 + Math.random() * 400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    scene.add.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 12, 16, 10, 0x8b8f99).setStrokeStyle(2, 0x3a3f4a).setDepth(standing(y) - 1);
  }
  return scene.add.sprite(x, y, "fire").setOrigin(0.5, 0.8).setScale(0.7).setDepth(standing(y)).play({ key: "fire_loop", startFrame: 3 });
}

export function addShadow(scene: Phaser.Scene, x: number, y: number, scale: number): Phaser.GameObjects.Image {
  return scene.add
    .image(x, y, "shadow_src")
    .setOrigin(TERRAIN.shadowAnchorX / TERRAIN.shadowFrame, TERRAIN.shadowAnchorY / TERRAIN.shadowFrame)
    .setDepth(DEPTH.ground)
    .setAlpha(0.35)
    .setScale(scale);
}

/**
 * The fade between pages, over the whole view. "open" starts dark and lifts
 * off the scene; "close" settles dark over it and stays until the page
 * swaps. `done` fires once the fade is through.
 */
export function pageVeil(scene: Phaser.Scene, mode: "open" | "close", done: () => void, cam = scene.cameras.main): void {
  // worldView only refreshes at render, so in create() it predates the
  // camera's fit zoom; work the view out from scroll and zoom instead.
  const vw = cam.width / cam.zoom;
  const vh = cam.height / cam.zoom;
  const opening = mode === "open";
  const dark = scene.add
    .rectangle(cam.scrollX + (cam.width - vw) * cam.originX + vw / 2, cam.scrollY + (cam.height - vh) * cam.originY + vh / 2, vw * 2, vh * 2, VEIL.colour)
    .setDepth(DEPTH.hud + 40)
    .setAlpha(opening ? 1 : 0);
  scene.tweens.add({
    targets: dark,
    alpha: opening ? 0 : 1,
    duration: opening ? VEIL.openMs : VEIL.closeMs,
    ease: opening ? "Sine.easeOut" : "Sine.easeIn",
    onComplete: () => {
      if (opening) dark.destroy();
      done();
    },
  });
}
