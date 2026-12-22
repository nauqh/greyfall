import { districtOf, mapCell, savedCell, type AreaMap, type Cell } from "@greyfall/engine";
import type Phaser from "phaser";
import { CELL } from "./islandMap";
import { castsCliff, isSlope, isWalkable, level, STRAT_COLS } from "./stratMap";

export function plank(g: Phaser.GameObjects.Graphics, wood: Set<number>, x: number, y: number, k: number, vertical = false) {
  const chalk = 0xffe6ad, ink = 0x574339;
  if (vertical) g.save().translateCanvas(x + CELL, y).rotateCanvas(Math.PI / 2).translateCanvas(-x, -y);
  g.fillStyle(0x49372a).fillRect(x, y, CELL, CELL);
  for (let i = 0; i < 4; i++) {
    const left = x + 16 * i;
    g.fillStyle((k + i) % 3 ? 0xa97b4c : 0x95663b).fillRect(left + 2, y, 14, 62);
    g.fillStyle(chalk, 0.35).fillRect(left + 2, y + 2, 2, 54);
    g.fillStyle(ink).fillRect(left + 8, y + 6, 4, 4).fillRect(left + 8, y + 52, 4, 4);
  }
  for (const side of [-1, 1]) {
    if (wood.has(k + side * (vertical ? -1 : STRAT_COLS))) continue;
    const top = y + (side === 1 ? 56 : 0);
    g.fillStyle(ink).fillRect(x, top, CELL, 8);
    g.fillStyle(chalk).fillRect(x, top + 2, CELL, 3);
    if (x % (3 * CELL) === 0) g.fillStyle(ink).fillRect(x + 22, top - 6, 16, 18);
  }
  if (vertical) g.restore();
}

export function drawSunhold(scene: Phaser.Scene, map: AreaMap, built: Set<number>, ground: Phaser.GameObjects.RenderTexture[]): void {
  const chalk = 0xffe6ad, brass = 0xeab74c, ink = 0x574339;
  const stone = [0x959d99, 0x8b9694, 0xa4aaa1, 0x949e9f, 0x9ea49d];
  const key = ({ col, row }: Cell) => row * STRAT_COLS + col;
  const road = new Set(map.roads.map(key));
  const bridges = new Set(map.decks.map(key));
  const weak = new Set(map.arenas?.flatMap((a) => a.shifts?.flatMap((s) => s.fall?.map(key) ?? []) ?? []));
  const centre = map.bosses.find((b) => b.area === "sunhall");
  const castle = map.props.find((p) => p.art === "castle");
  const wood = new Set<number>();
  const landing = mapCell("gilded", { col: 0, row: 0 });
  for (const cell of map.decks) if (cell.col < landing.col && level(cell.col, cell.row) === 1) wood.add(key(cell));
  if (!centre) return;
  const g = scene.make.graphics({});
  const paving = new Set<number>();
  // The Sentinel waits west of the axis between the two raised plinths.
  const court = { col: centre.col + 2, row: centre.row - 1 };
  const galleries: Cell[] = [];
  const landingTiles = new Set<number>();
  map.island.rows.forEach((line, r) => [...line].forEach((_, c) => {
    if (!isWalkable(c, r)) return;
    if (isSlope(c, r)) {
      // Leave one tile of native ground around both halves, including the corners.
      for (let y = r - 1; y <= r + 2; y++) for (let x = c - 1; x <= c + 1; x++) {
        landingTiles.add(y * STRAT_COLS + x);
      }
    }
    const k = r * STRAT_COLS + c;
    const here = savedCell(map, { col: c, row: r });
    if (wood.has(k) || here.area === "steps") return;
    if (districtOf(map, c, r)?.name === "The Sun Hall") {
      built.add(k);
      if (level(c, r) > level(centre.col, centre.row) && castsCliff(c, r)) galleries.push({ col: c, row: r + 1 });
      return;
    }
    // Keep the cliff lip, side edges and the shadow at the foot on their native tiles.
    const height = level(c, r);
    if (level(c - 1, r) !== height || level(c + 1, r) !== height ||
        level(c, r - 1) !== height || level(c, r + 1) !== height || !isWalkable(c, r - 1)) return;
    const street = height === 1 && [k, k - 1, k + 1, k - STRAT_COLS, k + STRAT_COLS].some((n) => road.has(n));
    if (here.area === "sunhall" || height >= 4 || bridges.has(k) || street) paving.add(k);
  }));

  for (const k of landingTiles) {
    wood.delete(k);
    paving.delete(k);
  }

  // A slab belongs to a floor only if it fits in a two-by-two patch.
  const square = (k: number) => paving.has(k) && paving.has(k + 1) &&
    paving.has(k + STRAT_COLS) && paving.has(k + STRAT_COLS + 1);
  for (const k of paving) {
    if (!square(k) && !square(k - 1) && !square(k - STRAT_COLS) && !square(k - STRAT_COLS - 1)) paving.delete(k);
  }

  const pave = (k: number) => {
    const c = k % STRAT_COLS, r = Math.floor(k / STRAT_COLS);
    const x = c * CELL, y = r * CELL;
    const worn = (c * 17 + r * 31 + r * c) % 9;
    g.fillStyle(0x697775).fillRect(x, y, CELL, CELL);
    g.fillStyle(stone[worn % stone.length]!).fillRect(x + 2, y + 2, CELL - 2, CELL - 2);
    g.fillStyle(0xe2e4d3, 0.4).fillRect(x + 4, y + 2, 54, 2);
    g.fillStyle(0x606e70, 0.4).fillRect(x + 6 + worn * 5, y + 48 - worn * 4, 6, 2);
    if (worn % 3 === 0) g.fillRect(x + 2, y + 2, 6, 4);
  };

  const crack = (k: number) => {
    const c = k % STRAT_COLS, r = Math.floor(k / STRAT_COLS);
    const x = c * CELL, y = r * CELL;
    const seed = (c * 73 + r * 41 + c * r * 11) % 97;
    const cx = x + 14 + seed % 36, cy = y + 12 + (seed * 7) % 40;
    const split = (ex: number, ey: number, width: number) => {
      const mx = Math.round((cx + ex) / 2) + seed % 13 - 6;
      const my = Math.round((cy + ey) / 2) + seed % 17 - 8;
      g.lineStyle(width + 3, 0xc7ac67).lineBetween(cx, cy + 2, mx, my + 2).lineBetween(mx, my + 2, ex, ey + 2);
      g.lineStyle(width, 0x493b34).lineBetween(cx, cy, mx, my).lineBetween(mx, my, ex, ey);
    };
    // Neighbouring fractures share endpoints, but stop at the intact strips.
    for (const side of [-1, 1]) {
      const edge = side === 1 ? 1 : 0;
      if (weak.has(k + side) && (c + edge + r) % 3 !== 0)
        split(x + edge * CELL, y + 8 + ((c + edge) * 31 + r * 17) % 48, 4);
      if (weak.has(k + side * STRAT_COLS) && (c + r + edge) % 3 !== 1)
        split(x + 8 + (c * 23 + (r + edge) * 37) % 48, y + edge * CELL, 5);
    }
    split(x + 6 + seed % 52, y + (seed % 2 ? 54 : 8), 2);
  };

  const runner = (c: number) => {
    const left = c * CELL, y = (court.row + 0.5) * CELL;
    g.fillStyle(0x532c38).fillRect(left, y - 32, CELL, 64);
    g.fillStyle(0x953d3d).fillRect(left, y - 24, CELL, 48);
    for (const edge of [y - 26, y + 22]) {
      g.fillStyle(brass).fillRect(left, edge, CELL, 4);
      g.fillStyle(chalk).fillRect(left + 28, edge - 2, 8, 8);
    }
  };

  const posts = [];
  for (const k of wood) {
    const inward = !wood.has(k - 1) ? 1 : !wood.has(k + 1) ? -1 : 0;
    if (!inward) continue;
    for (const side of [-1, 1]) {
      if (wood.has(k + side * STRAT_COLS)) continue;
      const x = (k % STRAT_COLS) * CELL + (inward === 1 ? 6 : CELL - 6);
      const y = Math.floor(k / STRAT_COLS) * CELL + (side === 1 ? CELL : 0);
      posts.push({ x, y, inward });
    }
  }

  // Bake the stonework into the terrain once, not thousands of graphics commands per frame.
  const cells = [...paving, ...wood];
  for (const k of cells) built.add(k);
  for (const band of ground) {
    g.clear();
    const overlaps = (x: number, y: number, pad: number) =>
      x + pad >= band.x && y + pad >= band.y && x - pad < band.x + band.width && y - pad < band.y + band.height;
    for (const k of cells) {
      const x = (k % STRAT_COLS) * CELL, y = Math.floor(k / STRAT_COLS) * CELL;
      if (!overlaps(x, y, CELL + 8)) continue;
      if (wood.has(k)) plank(g, wood, x, y, k);
      else pave(k);
    }
    for (const { x, y, inward } of posts) {
      if (!overlaps(x, y, 96)) continue;
      for (let i = 0; i <= 22; i++) {
        const px = x + inward * i * 4, py = y - Math.round(18 * (1 - i / 22) ** 2) * 2;
        g.fillStyle(ink).fillRect(px - 3, py - 4, 8, 8);
        g.fillStyle(0xd8af70).fillRect(px - 2, py - 2, 4, 4);
      }
      g.fillStyle(0x332831).fillRect(x - 20, y - 10, 40, 20).fillRect(x - 14, y - 52, 28, 48);
      g.fillStyle(0x736d63).fillRect(x - 16, y - 6, 32, 12);
      g.fillStyle(ink).fillRect(x - 10, y - 48, 20, 46);
      g.fillStyle(0xb07a43).fillRect(x - 10, y - 48, 12, 44);
      for (const dy of [-38, -32, -12]) {
        g.fillStyle(ink).fillRect(x - 14, y + dy, 28, 6);
        g.fillStyle(0xd8af70).fillRect(x - 12, y + dy, 24, 4);
      }
      g.fillStyle(0x332831).fillRect(x - 18, y - 58, 36, 16).fillRect(x - 12, y - 64, 24, 8);
      g.fillStyle(brass).fillRect(x - 14, y - 54, 28, 8).fillRect(x - 8, y - 60, 16, 6);
      g.fillStyle(chalk).fillRect(x - 12, y - 54, 14, 4).fillRect(x - 8, y - 60, 8, 4);
    }
    for (const { col, row } of galleries) {
      const x = col * CELL, y = row * CELL;
      if (overlaps(x, y, 2 * CELL)) arcade(g, x, y, col === court.col);
    }
    // Collapse warnings also belong on unpaved landings.
    for (const k of weak) {
      if (overlaps((k % STRAT_COLS) * CELL, Math.floor(k / STRAT_COLS) * CELL, CELL)) crack(k);
    }
    for (let c = centre.col - 32; c <= centre.col + 33; c++) {
      const row = court.row;
      if (!overlaps(c * CELL, row * CELL, CELL)) continue;
      if (paving.has(row * STRAT_COLS + c) || districtOf(map, c, row)?.name === "The Sun Hall") runner(c);
    }
    if (overlaps(court.col * CELL, court.row * CELL, 4 * CELL)) sunCourt(g, court);
    if (castle && overlaps(castle.col * CELL, (castle.row + 3) * CELL, 2 * CELL)) {
      const dial = { col: castle.col, row: castle.row + 3 };
      const x = (dial.col + 0.5) * CELL, y = (dial.row + 0.5) * CELL;
      sun(g, dial, 66);
      g.fillStyle(ink, 0.7).fillTriangle(x - 8, y, x + 7, y, x + 42, y + 36);
      g.fillStyle(ink).fillTriangle(x - 12, y + 4, x + 8, y + 4, x - 8, y - 42);
      g.fillStyle(brass).fillTriangle(x - 8, y, x + 4, y, x - 6, y - 32);
    }
    if (g.commandBuffer.length) band.draw(g, -band.x, -band.y);
  }
  g.destroy();
}

/** A recessed arcade occupies the impassable face, not the walkable top of the gallery. */
function arcade(g: Phaser.GameObjects.Graphics, x: number, y: number, crown: boolean): void {
  const block = (left: number, top: number, w: number, h: number, colour: number) =>
    g.fillStyle(colour).fillRect(x + left, y + top, w, h);
  const shadow = 0x323043, slate = 0x586074, stone = 0x8f98a1, light = 0xced1be, gold = 0xe7ac46;
  block(0, -8, 64, 72, shadow);
  block(0, -6, 64, 8, stone);
  block(0, -6, 64, 2, light);
  block(0, 4, 64, 4, gold);
  block(0, 10, 64, 48, slate);
  for (const side of [0, 48]) {
    block(side, 16, 16, 40, stone);
    block(side + 2, 16, 4, 38, light);
    block(side + 12, 16, 4, 38, slate);
    block(side, 12, 16, 6, light);
    block(side, 52, 16, 6, slate);
    block(side, 52, 16, 2, gold);
  }
  for (let i = 0; i < 4; i++) {
    block(24 - i * 4, 10 + i * 4, 16 + i * 8, 6, light);
    block(24 - i * 4, 16 + i * 4, 16 + i * 8, 34 - i * 4, shadow);
  }
  block(22, 26, 20, 18, 0x802e40);
  block(24, 26, 4, 20, 0xba5042);
  block(30, 30, 4, 10, gold);
  block(28, 32, 8, 4, gold);
  block(28, 8, 8, 10, gold);
  block(0, 56, 64, 4, stone);
  if (!crown) return;
  for (let i = 0; i < 8; i++) {
    const half = 64 - i * 8;
    block(32 - half, -14 - i * 6, half * 2, 8, shadow);
    block(34 - half, -12 - i * 6, half * 2 - 4, 4, gold);
  }
  g.fillStyle(shadow).fillCircle(x + 32, y - 16, 32);
  sun(g, { col: x / CELL, row: (y - 48) / CELL }, 24);
}

function sunCourt(g: Phaser.GameObjects.Graphics, centre: Cell): void {
  const x = (centre.col + 0.5) * CELL, y = (centre.row + 0.5) * CELL;
  const slate = 0x354052, gold = 0xc99847;
  g.fillStyle(slate).fillCircle(x, y, 156);
  g.fillStyle(0x9ca8ac).fillCircle(x, y, 151);
  g.lineStyle(2, 0xdce0cd).strokeCircle(x, y, 148);
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, dx = Math.cos(a), dy = Math.sin(a);
    g.lineStyle(3, 0x606b79).lineBetween(x + 126 * dx, y + 126 * dy, x + 151 * dx, y + 151 * dy);
  }
  g.fillStyle(slate).fillCircle(x, y, 128);
  g.lineStyle(4, gold).strokeCircle(x, y, 123).strokeCircle(x, y, 99);
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const px = x + Math.round(111 * Math.cos(a)), py = y + Math.round(111 * Math.sin(a));
    g.fillStyle(gold).fillRect(px - 3, py - 3, 6, 6);
    if (i % 4 === 0) g.fillRect(px - 9, py - 3, 18, 6).fillRect(px - 3, py - 9, 6, 18);
  }
  sun(g, centre, 84);
}

function sun(g: Phaser.GameObjects.Graphics, centre: Cell, radius: number): void {
  const ink = 0x574339, brass = 0xeab74c, chalk = 0xffe6ad;
  const x = (centre.col + 0.5) * CELL, y = (centre.row + 0.5) * CELL;
  g.fillStyle(ink, 0.65).fillCircle(x, y, radius + 8);
  g.lineStyle(4, brass).strokeCircle(x, y, radius + 4);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, length = radius * (i % 2 ? 0.78 : 1);
    const px = (d: number, angle = a) => x + Math.round(d * Math.cos(angle));
    const py = (d: number, angle = a) => y + Math.round(d * Math.sin(angle));
    const base = radius * 0.42;
    g.fillStyle(brass).fillTriangle(px(length), py(length), px(base, a - 0.15), py(base, a - 0.15), px(base, a + 0.15), py(base, a + 0.15));
  }
  g.fillStyle(ink).fillCircle(x, y, radius * 0.45);
  g.fillStyle(brass).fillCircle(x, y, radius * 0.39);
  g.fillStyle(chalk).fillCircle(x, y, radius * 0.3);
}
