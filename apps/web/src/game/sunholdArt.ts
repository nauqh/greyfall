import { mapCell, savedCell, type AreaMap, type Cell } from "@greyfall/engine";
import type Phaser from "phaser";
import { CELL } from "./islandMap";
import { isSlope, isWalkable, level, STRAT_COLS } from "./stratMap";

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
  map.island.rows.forEach((line, r) => [...line].forEach((_, c) => {
    if (!isWalkable(c, r) || isSlope(c, r)) return;
    const k = r * STRAT_COLS + c;
    const here = savedCell(map, { col: c, row: r });
    if (wood.has(k) || here.area === "steps") return;
    const street = level(c, r) === 1 && [k, k - 1, k + 1, k - STRAT_COLS, k + STRAT_COLS].some((n) => road.has(n));
    if (here.area === "sunhall" || level(c, r) >= 4 || bridges.has(k) || street) paving.add(k);
  }));

  const pave = (k: number) => {
    const c = k % STRAT_COLS, r = Math.floor(k / STRAT_COLS);
    const x = c * CELL, y = r * CELL;
    const worn = (c * 17 + r * 31 + r * c) % 9;
    const court = level(c, r) >= 4;
    g.fillStyle(0x697775).fillRect(x, y, CELL, CELL);
    g.fillStyle(stone[worn % stone.length]!).fillRect(x + 2, y + 2, CELL - 2, CELL - 2);
    g.fillStyle(0xe2e4d3, 0.4).fillRect(x + 4, y + 2, 54, 2);
    g.fillStyle(0x606e70, 0.4).fillRect(x + 6 + worn * 5, y + 48 - worn * 4, 6, 2);
    if (worn % 3 === 0) g.fillRect(x + 2, y + 2, 6, 4);
    if (court) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
      if (isSlope(c + dx, r + dy) || (paving.has(k + dx + dy * STRAT_COLS) && level(c, r) === level(c + dx, r + dy))) continue;
      g.fillStyle(brass).fillRect(x + (dx === 1 ? 58 : 2), y + (dy === 1 ? 58 : 2), dx ? 4 : 60, dy ? 4 : 60);
    }
    if (weak.has(k)) {
      const start = 12 + ((c * 19 + r * 23) % 40);
      const end = 12 + ((c * 19 + (r + 1) * 23) % 40);
      for (let i = 0; i < 16; i++) {
        const dx = Math.round(start + (end - start) * i / 16) + (i * 7 + worn) % 6;
        g.fillStyle(ink, 0.86).fillRect(x + dx, y + i * 4, 6, 4);
        if (i === 6) g.fillRect(x + dx - 12, y + 24, 14, 3);
      }
    }
  };

  const runner = (c: number) => {
    const left = c * CELL, y = (centre.row + 0.5) * CELL;
    g.fillStyle(0x863e35).fillRect(left, y - 44, CELL, 88);
    for (const edge of [y - 42, y + 34]) {
      g.fillStyle(brass).fillRect(left, edge, CELL, 4);
      g.fillStyle(chalk).fillRect(left + 28, edge - 2, 8, 8);
    }
  };

  const plank = (x: number, y: number, k: number) => {
    g.fillStyle(0x49372a).fillRect(x, y, CELL, CELL);
    for (let i = 0; i < 4; i++) {
      const left = x + 16 * i;
      g.fillStyle((k + i) % 3 ? 0xa97b4c : 0x95663b).fillRect(left + 2, y, 14, 62);
      g.fillStyle(chalk, 0.35).fillRect(left + 2, y + 2, 2, 54);
      g.fillStyle(ink).fillRect(left + 8, y + 6, 4, 4).fillRect(left + 8, y + 52, 4, 4);
    }
    for (const side of [-1, 1]) {
      if (wood.has(k + side * STRAT_COLS)) continue;
      const top = y + (side === 1 ? 56 : 0);
      g.fillStyle(ink).fillRect(x, top, CELL, 8);
      g.fillStyle(chalk).fillRect(x, top + 2, CELL, 3);
      if (x % (3 * CELL) === 0) g.fillStyle(ink).fillRect(x + 22, top - 6, 16, 18);
    }
  };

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
      if (wood.has(k)) plank(x, y, k);
      else pave(k);
    }
    for (let c = centre.col - 32; c <= centre.col + 33; c++) {
      if (c >= centre.col - 6 && c <= centre.col + 11) continue;
      if (overlaps(c * CELL, centre.row * CELL, 2 * CELL) && paving.has(centre.row * STRAT_COLS + c)) runner(c);
    }
    if (overlaps(centre.col * CELL, centre.row * CELL, 3 * CELL)) sun(g, centre, 92);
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
