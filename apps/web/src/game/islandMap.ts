// The war map's island, drawn from the engine's height map. Shared by the map
// scene and the title screen, which frames a corner of the same island.

import { DESCENTS, MINES, WAR_ISLAND, castlePlot, findPath, gatherers, isOpen, makeRng, type BuildingKind, type Cell, type MatchState, type Mine, type Plot, type UnitSide } from "@greyfall/engine";
import * as Phaser from "phaser";

import { packUrl, type BuildingName } from "./art";
import { MAP, STRAT_COLS, STRAT_ROWS, at, isForest, isLand, isSlope, level } from "./stratMap";
import { DEPTH, addBuilding, addDecor, loadBuildings, standing, type Structure } from "./terrain";

/** The tileset's native tile: nothing is stretched. */
export const CELL = 64;

/** Work loops for a Pawn at its job: the pickaxe at a mine, the hammer at a
 *  plot, and the run with a bag of gold on the way home. The keys and files
 *  are the blue clan's; workKey gives each clan its own. */
export const WORK = {
  dig: { key: "pawnDig", file: "Units/Blue Units/Pawn/Pawn_Interact Pickaxe.png" },
  hammer: { key: "pawnHammer", file: "Units/Blue Units/Pawn/Pawn_Interact Hammer.png" },
  carry: { key: "pawnCarry", file: "Units/Blue Units/Pawn/Pawn_Run Gold.png" },
  hold: { key: "pawnHold", file: "Units/Blue Units/Pawn/Pawn_Idle Gold.png" },
} as const;

export function workKey(side: UnitSide, job: keyof typeof WORK): string {
  return side === "a" ? WORK[job].key : `${WORK[job].key}Red`;
}

/** The tileset's 4x4 blocks: 3x3 edges plus a one-wide column, a one-tall
 *  row and a single. Picks the column (or row) from the two neighbours. */
function edge(before: boolean, after: boolean): number {
  return before ? (after ? 1 : 2) : after ? 0 : 3;
}

/** Placed in cells, so a building's base lands on the row it names. */
export function cell(side: Structure["side"], name: Structure["name"], col: number, row: number, scale?: number): Structure {
  return { side, name, x: col * CELL, y: row * CELL, scale };
}

const ART: Record<BuildingKind, BuildingName> = {
  castle: "castle",
  barracks: "barracks",
  tower: "tower",
  cannon: "cannon",
  house: "house1",
};

/** The pack's three house fronts, taken in turn by the house's number. */
export function artOf(p: Plot): BuildingName {
  if (p.kind !== "house") return ART[p.kind];
  return `house${(Number(/\d+$/.exec(p.id)?.[0] ?? 0) % 3) + 1}` as BuildingName;
}

/** Where a plot's art stands: centred on its footprint, base on its last row. */
export function plotBase(p: Plot): { x: number; y: number } {
  return { x: (p.col + p.w / 2) * CELL, y: (p.row + p.h) * CELL };
}

/** A gold mine's three looks, by the pack's file suffix. */
const MINE_ART = { Active: "mineActive", Inactive: "mineIdle", Destroyed: "mineEmpty" } as const;

/** Worked while any Pawn is sent to dig it, idle otherwise, caved in once empty. */
export function mineLook(state: MatchState, mine: Mine): string {
  if ((state.mines[mine.id] ?? 0) <= 0) return MINE_ART.Destroyed;
  return gatherers(state, mine.id).length > 0 ? MINE_ART.Active : MINE_ART.Inactive;
}

/** A mine on its tile, drawn small enough that the Pawns digging round it stay in view. */
export function addMine(scene: Phaser.Scene, m: { col: number; row: number }, key: string = MINE_ART.Inactive): Phaser.GameObjects.Image {
  const y = (m.row + 0.85) * CELL;
  return scene.add.image((m.col + 0.5) * CELL, y, key).setOrigin(0.5, 0.9).setScale(0.8).setDepth(standing(y));
}

/** The map's art beyond terrain and units: lowland grass, the Pawns' work
 *  loops, gold and sheep. */
export function loadMapArt(scene: Phaser.Scene): void {
  // The higher the ground, the brighter its green, as in the pack's terrain
  // sheet: lowland the teal colour5, plateaus colour3 and the Crown the sunlit
  // colour1. Only south edges draw a cliff, so colour carries the other sides.
  scene.load.image("tilesetLow", packUrl("Terrain/Tileset/Tilemap_color5.png"));
  scene.load.image("tilesetMid", packUrl("Terrain/Tileset/Tilemap_color3.png"));
  // The dustiest of the five greens, for the two roads.
  scene.load.image("tilesetRoad", packUrl("Terrain/Tileset/Tilemap_color4.png"));
  loadBuildings(scene, LANDMARKS);
  for (const [job, w] of Object.entries(WORK) as [keyof typeof WORK, (typeof WORK)[keyof typeof WORK]][]) {
    scene.load.spritesheet(w.key, packUrl(w.file), { frameWidth: 192, frameHeight: 192 });
    scene.load.spritesheet(workKey("b", job), packUrl(w.file.replace("Blue Units", "Red Units")), { frameWidth: 192, frameHeight: 192 });
  }
  for (const [look, key] of Object.entries(MINE_ART)) scene.load.image(key, packUrl(`Resources/Gold Mine/GoldMine_${look}.png`));
  scene.load.spritesheet("sheep", packUrl("Terrain/Resources/Meat/Sheep/Sheep_Idle.png"), {
    frameWidth: 128,
    frameHeight: 128,
  });
}

/** All five ground colours as `tilesetC1`..`tilesetC5`, for a map in several biomes. */
export function loadGroundColours(scene: Phaser.Scene): void {
  for (let i = 1; i <= 5; i++) scene.load.image(`tilesetC${i}`, packUrl(`Terrain/Tileset/Tilemap_color${i}.png`));
}

export function makeMapAnims(scene: Phaser.Scene): void {
  for (const job of Object.keys(WORK) as (keyof typeof WORK)[]) {
    for (const side of ["a", "b"] as const) {
      const key = workKey(side, job);
      if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(key), frameRate: 10, repeat: -1 });
    }
  }
  if (!scene.anims.exists("sheep_anim")) {
    scene.anims.create({ key: "sheep_anim", frames: scene.anims.generateFrameNumbers("sheep"), frameRate: 8, repeat: -1 });
  }
}

/** A baked map band's width: well inside any GPU's texture limit. */
const BAND_PX = 2048;

/** Each land level's ground colour: lowland, plateau, the Crown. */
const SHEET: Record<number, string> = { 1: "tilesetLow", 2: "tilesetMid", 3: "tileset" };

/** Neutral landmarks: huts and a cave in the woods, towers and a fish hut
 *  in the shallows. Each stands on forest or water, so none of them sits
 *  where a unit can walk. */
const LANDMARK_SPOTS: { name: BuildingName; col: number; row: number; scale?: number; clears?: [number, number][] }[] = [
  { name: "cave", col: 54, row: 3.9, clears: [[53, 3], [54, 3], [55, 3]] },
  { name: "goblinHut", col: 21, row: 3.9, scale: 0.8, clears: [[20, 3], [21, 3]] },
  { name: "gnomeHut", col: 27, row: 4.9, clears: [[26, 4], [27, 4]] },
  { name: "gnomeTower", col: 29, row: 4.9, scale: 0.85, clears: [[28, 4], [29, 4]] },
  { name: "skullSpike", col: 2.5, row: 12.9, clears: [[2, 12]] },
  { name: "skullSpike", col: 13.5, row: 13.9, clears: [[13, 13]] },
  { name: "fishHut", col: 17, row: 3.2 },
  { name: "waterTower", col: 42.5, row: 15.8 },
];
/** The war island's size: the landmarks are its, whatever island is in use. */
const WAR_COLS = WAR_ISLAND.rows[0]!.length;
const WAR_ROWS = WAR_ISLAND.rows.length;

/** The island's other half is this one turned half round: a landmark keeps
 *  its place within its tile and is drawn facing the other way. */
const LANDMARK_LIST = LANDMARK_SPOTS.flatMap((l) => [
  l,
  {
    ...l,
    col: WAR_COLS - l.col,
    row: WAR_ROWS - 1 - Math.floor(l.row) + (l.row % 1),
    clears: l.clears?.map(([c, r]): [number, number] => [WAR_COLS - 1 - c, WAR_ROWS - 1 - r]),
    mirror: true,
  },
]);
const LANDMARKS: Structure[] = LANDMARK_LIST.map((l) => ({ ...cell("g", l.name, l.col, l.row), scale: l.scale }));
/** Forest tiles a landmark stands on, left without a tree. */
const CLEARED = new Set(LANDMARK_LIST.flatMap((l) => (l.clears ?? []).map(([c, r]) => c + r * WAR_COLS)));

/** The two flank roads: the pathfinder's walk from castle to castle through
 *  the north-east and the south-west corner, one tile wider, as dirt tracks.
 *  The High Pass between them runs over high ground, which keeps its grass:
 *  a patch of road there reads as one more level. */
function roadTiles(): Set<number> {
  const front = (side: "a" | "b"): Cell => ({ col: castlePlot(side).col + 1, row: castlePlot(side).row + 2 });
  const blocked = (c: Cell): boolean => !isOpen(c);
  const walk = (corner: Cell): Cell[] => [...(findPath(front("a"), corner, blocked) ?? []), ...(findPath(corner, front("b"), blocked) ?? [])];
  return trailTiles([...walk({ col: 53, row: 10 }), ...walk({ col: 7, row: 27 })]);
}

/** Shorter pieces left once the edges and stairs are cut out read as stray paint, so they go too. */
const MIN_ROAD = 6;
/** How many tiles a road keeps from water, a drop, a stair or the map's edge. */
const EDGE_GAP = 1;

/** A walk as a one-tile track, only where it has open ground of its own height all round: never by a shore, a cliff,
 *  a stair, the map's edge or under a `solid` base ("col,row"); on lowland only unless `raised`, as a town's streets climb. */
export function trailTiles(walk: readonly Cell[], raised = false, solid: ReadonlySet<string> = new Set()): Set<number> {
  const ground = (c: number, r: number, lv: number): boolean => c > 0 && r > 0 && c < STRAT_COLS - 1 && r < STRAT_ROWS - 1 && isLand(c, r) && level(c, r) === lv && !isSlope(c, r);
  // Trees and buildings beside a road are fine; only water, a drop, a stair or the map's edge are not.
  const inner = (c: number, r: number, lv: number): boolean => {
    if (!isOpen({ col: c, row: r }) || solid.has(`${c},${r}`)) return false;
    for (let dr = -EDGE_GAP; dr <= EDGE_GAP; dr++) for (let dc = -EDGE_GAP; dc <= EDGE_GAP; dc++) if (!ground(c + dc, r + dr, lv)) return false;
    return true;
  };
  const kept = new Set<number>();
  for (const { col, row } of walk) {
    const lv = level(col, row);
    if (lv >= 1 && (raised || lv === 1) && inner(col, row, lv)) kept.add(row * STRAT_COLS + col);
  }
  // A diagonal step gets a corner, so a one-tile road runs joined rather than as loose dots.
  for (const k of [...kept]) {
    const [c, r] = [k % STRAT_COLS, Math.floor(k / STRAT_COLS)];
    for (const dc of [-1, 1]) {
      const d = (r + 1) * STRAT_COLS + c + dc;
      if (kept.has(d) && !kept.has(d - dc) && !kept.has(k + dc)) {
        if (inner(c + dc, r, level(c, r))) kept.add(k + dc);
        else if (inner(c, r + 1, level(c, r))) kept.add(d - dc);
      }
    }
  }
  const out = new Set<number>();
  const seen = new Set<number>();
  for (const start of kept) {
    if (seen.has(start)) continue;
    const piece = [start];
    seen.add(start);
    for (let i = 0; i < piece.length; i++) {
      const k = piece[i]!;
      for (const n of [k - 1, k + 1, k - STRAT_COLS, k + STRAT_COLS]) {
        if (kept.has(n) && !seen.has(n) && Math.abs((n % STRAT_COLS) - (k % STRAT_COLS)) <= 1) (seen.add(n), piece.push(n));
      }
    }
    // A lone straight run reads painted on: a road keeps only pieces that turn or branch somewhere.
    const straight = new Set(piece.map((k) => k % STRAT_COLS)).size === 1 || new Set(piece.map((k) => Math.floor(k / STRAT_COLS))).size === 1;
    if (piece.length >= MIN_ROAD && !straight) for (const k of piece) out.add(k);
  }
  return out;
}

/** Foam under the shore and flat ground everywhere on land, then, once per
 *  level above it, shadow, elevated tops, cliffs and stairs: the tilemap
 *  guide's layer order. */
export function buildMap(
  scene: Phaser.Scene,
  roads: ReadonlySet<number> = roadTiles(),
  /** The sheet for ground of level `lv` at a tile; the world map colours each region its own. */
  sheetAt: (c: number, r: number, lv: number) => string = (_c, _r, lv) => SHEET[lv]!,
  cavern = false,
): void {
  // Baked in layer order: as ~2000 images Phaser redrew every tile each frame,
  // on screen or not. In tiles of the bake, as one texture past the GPU's limit is blank.
  const W = STRAT_COLS * CELL;
  const H = (STRAT_ROWS + 1) * CELL;
  const bands: { rt: Phaser.GameObjects.RenderTexture; x: number; y: number }[] = [];
  for (let y = 0; y < H; y += BAND_PX) {
    for (let x = 0; x < W; x += BAND_PX) {
      // A cell wider and taller than its share: at a fractional zoom abutting textures leave a seam.
      const rt = scene.add.renderTexture(x, y, Math.min(BAND_PX + CELL, W - x), Math.min(BAND_PX + CELL, H - y)).setOrigin(0).setDepth(DEPTH.island);
      bands.push({ rt, x, y });
    }
  }
  // Queued, then painted a band at a time: a render texture draws only while it alone is begun.
  const ops: [key: string, frame: string | undefined, x: number, y: number, w: number][] = [];
  const draw = (key: string, frame: string | undefined, x: number, y: number, w: number): void => {
    ops.push([key, frame, x, y, w]);
  };
  const tile = (c: number, r: number, tc: number, tr: number, sheet: string): void => {
    draw(sheet, `tile_${tc}_${tr}`, c * CELL, r * CELL, CELL);
  };
  const shade = scene.textures.getFrame("shadow_src");

  for (let r = 0; r < STRAT_ROWS; r++) {
    for (let c = 0; c < STRAT_COLS; c++) {
      let shore = false;
      for (let dc = -1; dc <= 1; dc++) {
        for (let dr = -1; dr <= 1; dr++) shore ||= !isLand(c + dc, r + dr);
      }
      // A cliff standing in the sea gets foam too, each on its own frame, as
      // the guide asks.
      const cliffInSea = !isLand(c, r) && level(c, r - 1) >= 2 && !isSlope(c, r - 1);
      if ((isLand(c, r) && shore) || cliffInSea) {
        const foam = scene.add.sprite(c * CELL + CELL / 2, r * CELL + CELL / 2, "foam").setDepth(DEPTH.foam);
        foam.play("foam_anim");
        if (foam.anims.currentAnim) foam.anims.setProgress(Math.random());
      }
      if (isLand(c, r)) {
        const tc = edge(isLand(c - 1, r), isLand(c + 1, r));
        tile(c, r, tc, edge(isLand(c, r - 1), isLand(c, r + 1)), sheetAt(c, r, 1));
      }
    }
  }

  // A road is a patch of flat ground in the road colour, edged where it ends
  // like any other patch of ground.
  // A raised street is painted over its own level's top, so the cliffs and stairs drawn after frame it.
  const paveLevel = (lv: number): void => {
    const road = (c: number, r: number): boolean => roads.has(r * STRAT_COLS + c) && level(c, r) === lv;
    for (let r = 0; r < STRAT_ROWS; r++) {
      for (let c = 0; c < STRAT_COLS; c++) {
        if (road(c, r)) tile(c, r, edge(road(c - 1, r), road(c + 1, r)), edge(road(c, r - 1), road(c, r + 1)), "tilesetRoad");
      }
    }
  };
  paveLevel(1);

  // Every height the map has, lowest first: the war's goes to the Crown, the atlas's peaks higher.
  const highest = Math.max(2, ...MAP.flatMap((line, r) => [...line].map((_, c) => level(c, r))));
  for (let lv = 2; lv <= highest; lv++) {
    const slope = (c: number, r: number): boolean => isSlope(c, r) && level(c, r) === lv;
    // Ground at this level or above: a higher level, and the stairs up to it,
    // stand on this level's centre pieces.
    const top = (c: number, r: number): boolean => level(c, r) >= lv && !slope(c, r);
    // A cliff face stands under every top of this level that is not this
    // level itself. A ramp stands outside the ground it climbs to, beside the
    // cliff, with nothing behind it, as in the guide.
    const wall = (c: number, r: number): boolean => top(c, r - 1) && level(c, r) < lv;
    const rampFoot = (c: number, r: number): boolean => slope(c, r - 1);

    // One shadow a whole tile below each walkable tile of this level, so it
    // pools at the cliff foot and rims the sides.
    for (let r = 0; r < STRAT_ROWS; r++) {
      for (let c = 0; c < STRAT_COLS; c++) {
        if (top(c, r)) draw("shadow_src", undefined, (c + 0.5) * CELL - shade.width / 2, (r + 1.5) * CELL - shade.height / 2, shade.width);
      }
    }
    // Tops, then walls, then ramps. Beside a ramp a top runs on without a
    // side edge, and so does the wall beside its foot: the guide's centre
    // pieces that join a stair to the ground and the cliff. Walls take the
    // colour of the ground they stand on, whose tufts are at their foot; the
    // row 4 wall stands on land, row 5 in water.
    for (let r = 0; r < STRAT_ROWS; r++) {
      for (let c = 0; c < STRAT_COLS; c++) {
        if (!top(c, r)) continue;
        const side = (dc: number): boolean => top(c + dc, r) || slope(c + dc, r);
        tile(c, r, 5 + edge(side(-1), side(1)), edge(top(c, r - 1), top(c, r + 1) || slope(c, r + 1)), sheetAt(c, r, lv));
      }
    }
    paveLevel(lv);
    for (let r = 0; r < STRAT_ROWS; r++) {
      for (let c = 0; c < STRAT_COLS; c++) {
        if (!wall(c, r)) continue;
        const below = sheetAt(c, r, isLand(c, r) ? Math.max(1, level(c, r)) : 1);
        const joins = (dc: number): boolean => wall(c + dc, r) || rampFoot(c + dc, r);
        tile(c, r, 5 + edge(joins(-1), joins(1)), isLand(c, r) ? 4 : 5, below);
      }
    }
    for (let r = 0; r < STRAT_ROWS; r++) {
      for (let c = 0; c < STRAT_COLS; c++) {
        if (!slope(c, r)) continue;
        const col = "<[{(".includes(at(c, r)) ? 0 : 3;
        // A stair cut into the middle of a cliff has the plateau behind its open half, rimmed on a side that drops away.
        const side = (dc: number): boolean => top(c + dc, r) || slope(c + dc, r);
        if (top(c, r - 1)) tile(c, r, 5 + edge(side(-1), side(1)), 1, sheetAt(c, r, lv));
        tile(c, r, col, 4, sheetAt(c, r, lv));
        tile(c, r + 1, col, 5, sheetAt(c, r, lv));
      }
    }
  }
  if (cavern) for (const [col, row, direction, , , length] of DESCENTS) {
    const east = direction === "east";
    const key = `cavernSteps-${direction}`;
    if (!scene.textures.exists(key)) {
      const cut = scene.textures.createCanvas(key, 3 * CELL, 3 * CELL)!;
      const ctx = cut.getContext();
      ctx.translate(1.5 * CELL, 1.5 * CELL);
      ctx.rotate(east ? -Math.PI / 2 : direction === "north" ? Math.PI : 0);
      const rock = scene.textures.get("cavernStone").getSourceImage() as HTMLCanvasElement;
      // Broken stone cheeks catch the light on the inside of the shaft.
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        for (let y = -96; y < 96; y += 32) {
          ctx.fillStyle = "#191822";
          ctx.fillRect(57, y, 12, 32);
          ctx.drawImage(rock, 384, 274, 10, 28, 58, y, 10, 28);
          ctx.fillStyle = "#f5e0bc99";
          ctx.fillRect(58, y, 3, 26);
          ctx.fillStyle = "#19182288";
          ctx.fillRect(65, y, 4, 30);
        }
        ctx.restore();
      }
      const lips = [-82, -62, -43, -24, -6, 13, 31, 51, 72];
      for (const [i, y] of lips.entries()) {
        const left = -56 - (i * 5) % 6, right = 56 + (i * 3) % 6;
        const face = i === 0 || i === lips.length - 1 ? 5 : 9;
        ctx.globalAlpha = face === 5 ? 0.7 : 1;
        for (let x = left; x < right; x += 2) {
          const edge = Math.min(x - left, right - x);
          const top = y + (edge < 10 ? 4 : edge < 18 ? 2 : 0) - ((x + i * 11) % 17 === 0 ? 2 : 0);
          const sx = 384 + ((x + 64 + i * 14) % 64);
          ctx.fillStyle = "rgba(19,17,25,0.45)";
          ctx.fillRect(x, top + face, 2, 4);
          ctx.drawImage(rock, sx, 274 + i * 2, 2, face, x, top, 2, face);
          ctx.fillStyle = "rgba(23,20,30,0.36)";
          ctx.fillRect(x, top, 2, face);
          ctx.fillStyle = "rgba(255,249,227,0.33)";
          ctx.fillRect(x, top - 2, 2, 2);
        }
      }
      cut.refresh();
    }
    for (let i = 0; i < length; i += 3) {
      draw(key, undefined, (col + (east ? i : 0.5)) * CELL, (row + (east ? 0.5 : i)) * CELL, 3 * CELL);
    }
  }
  for (const band of bands) {
    band.rt.beginDraw();
    // Art is never taller than two tiles plus the shadow's reach.
    for (const [key, frame, x, y, w] of ops) {
      if (x < band.x + BAND_PX + CELL && x + w > band.x && y < band.y + BAND_PX + CELL && y + 3 * CELL > band.y) band.rt.batchDrawFrame(key, frame, x - band.x, y - band.y);
    }
    band.rt.endDraw();
  }
}

/** Turns a spot half round to the other half, as the island is. */
const both = (spots: [number, number][]): [number, number][] => [
  ...spots,
  ...spots.map(([c, r]): [number, number] => [STRAT_COLS - c, STRAT_ROWS - r]),
];

/** A tree on every forest tile a landmark does not stand on, the landmarks,
 *  gold where the engine's mines are, bushes and rocks strewn over open
 *  ground off the roads, sheep, and rocks in the shallows. Returns the strewn
 *  props by cell, for the map to hide under a building, and the mines by id. */
export function buildScenery(scene: Phaser.Scene): { strewn: Map<number, Phaser.GameObjects.Sprite>; mines: Map<string, Phaser.GameObjects.Image> } {
  const rng = makeRng("strat-scenery");
  const put = (kind: "tree" | "bush" | "rock" | "waterRock", spots: [number, number][]): Phaser.GameObjects.Sprite[] =>
    spots.map(([c, r], i) => addDecor(scene, kind, c * CELL, r * CELL, 1, `strat-${kind}-${i}`));
  // Jittered and sometimes doubled, so a wood reads as trees and not a grid.
  const forest: [number, number][] = [];
  const undergrowth: [number, number][] = [];
  MAP.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      if (!"T%".includes(ch) || CLEARED.has(c + r * WAR_COLS)) return;
      const spot: [number, number] = [c + 0.3 + rng.next() * 0.4, r + 0.75 + rng.next() * 0.3];
      // A terrace keeps its grass and rim in view: trees on under half of it.
      if (ch === "%") {
        const roll = rng.next();
        if (roll < 0.4) forest.push(spot);
        else if (roll < 0.7) undergrowth.push(spot);
        return;
      }
      forest.push(spot);
      if (rng.next() < 0.25) forest.push([c + rng.next(), r + 0.4 + rng.next() * 0.3]);
    }),
  );
  put("tree", forest);
  put("bush", undergrowth);
  LANDMARK_LIST.forEach((l, i) => {
    const art = addBuilding(scene, LANDMARKS[i]!);
    if ("mirror" in l) art.setFlipX(true);
  });

  const roads = roadTiles();
  const nearMine = (c: number, r: number): boolean => MINES.some((m) => Math.abs(m.col - c) <= 1 && Math.abs(m.row - r) <= 1);
  const strewn = new Map<number, Phaser.GameObjects.Sprite>();
  const shallows: [number, number][] = [];
  for (let r = 0; r < STRAT_ROWS; r++) {
    for (let c = 0; c < STRAT_COLS; c++) {
      const key = r * STRAT_COLS + c;
      if (!isLand(c, r)) {
        let coast = false;
        for (let d = -2; d <= 2; d++) coast ||= isLand(c + d, r) || isLand(c, r + d);
        if (coast && rng.next() < 0.07) shallows.push([c + rng.next(), r + rng.next()]);
        continue;
      }
      if (!isOpen({ col: c, row: r }) || isSlope(c, r) || isSlope(c, r - 1) || roads.has(key) || nearMine(c, r)) continue;
      // Thicker at the edges of things: beside a wood, the shore or a cliff.
      let edgy = false;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) edgy ||= !isOpen({ col: c + dc, row: r + dr });
      const roll = rng.next();
      const chance = edgy ? 0.22 : 0.06;
      if (roll >= chance) continue;
      const kind = roll < chance * 0.65 ? "bush" : "rock";
      const s = addDecor(scene, kind, (c + 0.2 + rng.next() * 0.6) * CELL, (r + 0.5 + rng.next() * 0.35) * CELL, kind === "bush" ? 0.7 + rng.next() * 0.3 : 1, `strat-strew-${key}`);
      strewn.set(key, s);
    }
  }
  put("waterRock", shallows).forEach((s) => s.setDepth(DEPTH.foam));

  // The foot of every cliff: a cliff face is no ground to stand on, so trees
  // and bushes there soften the wall without blocking anyone.
  const foot: [number, number][] = [];
  const shrubs: [number, number][] = [];
  const stones: [number, number][] = [];
  for (let r = 0; r < STRAT_ROWS; r++) {
    for (let c = 0; c < STRAT_COLS; c++) {
      const face = isLand(c, r) && !isForest(c, r) && level(c, r - 1) > level(c, r) && !isSlope(c, r - 1);
      if (!face || [-1, 1].some((d) => isSlope(c + d, r - 1) || isSlope(c + d, r))) continue;
      const roll = rng.next();
      const spot: [number, number] = [c + 0.25 + rng.next() * 0.5, r + 0.92];
      if (roll < 0.3) foot.push(spot);
      else if (roll < 0.6) shrubs.push(spot);
      else if (roll < 0.7) stones.push(spot);
    }
  }
  put("tree", foot);
  put("bush", shrubs);
  put("rock", stones);

  const mines = new Map(MINES.map((m) => [m.id, addMine(scene, m)]));
  for (const [c, r] of both([[8.5, 11.4], [5.5, 20.4], [34.5, 7.3], [51.5, 8.4]])) {
    const sheep = scene.add
      .sprite(c * CELL, r * CELL, "sheep")
      .setOrigin(0.5, 0.66)
      .setDepth(standing(r * CELL))
      .setFlipX(c > STRAT_COLS / 2)
      .play("sheep_anim");
    if (sheep.anims.currentAnim) sheep.anims.setProgress(Math.random());
  }
  return { strewn, mines };
}
