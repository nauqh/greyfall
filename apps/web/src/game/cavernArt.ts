import { DESCENTS } from "@greyfall/engine";
import type Phaser from "phaser";
import { CELL } from "./islandMap";
import { DEPTH } from "./terrain";

/** Worn into the floor of the joined caverns. Nothing here stands in the player's way. */
export function drawCaverns(scene: Phaser.Scene, rows: readonly string[], reserved: Set<number>): void {
  const g = scene.add.graphics().setDepth(DEPTH.ground);
  const reserve = (col: number, row: number) => reserved.add(row * rows[0]!.length + col);
  const ink = 0x252334, stone = 0xa19c94, rim = 0xd6d1bc;
  const rect = (x: number, y: number, w: number, h: number, colour: number, alpha = 1) => {
    g.fillStyle(colour, alpha).fillRect(x, y, w, h);
  };
  const block = (x: number, y: number, w: number, h: number, colour = stone) => {
    rect(x, y, w, h, ink, 0.85);
    rect(x + 2, y + 2, w - 4, h - 6, colour, 0.87);
    rect(x + 4, y + 2, w - 10, 2, rim, 0.65);
    rect(x + w - 6, y + 4, 4, h - 8, ink, 0.28);
  };
  const pave = (col: number, row: number, width: number, height: number) => {
    for (let r = row; r < row + height; r++) for (let c = col; c < col + width; c++) {
      if (rows[r]?.[c] !== ".") continue;
      reserve(c, r);
      for (let i = 0; i < 4; i++) {
        const wear = (c * 37 + r * 17 + i * 13 + c * r) % 19;
        if (wear < 4) continue;
        const x = c * CELL + (i % 2) * 32, y = r * CELL + (i >> 1) * 32;
        rect(x, y, 31, 31, ink, 0.27);
        rect(x + 2, y + 2, 28, 26, rim, 0.1 + wear / 65);
        if (wear > 13) rect(x + 2, y + 2, 20, 2, rim, 0.38);
      }
    }
  };
  for (const [col, row] of DESCENTS) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) reserve(col + i, row + j);
  }

  // Tidewake: the keel and sprung ribs of a wreck, with a broken landing beside the boat.
  g.save().translateCanvas(37 * CELL, 47 * CELL).rotateCanvas(0.19);
  for (let i = 0; i < 11; i++) {
    const x = i * 24, span = [12, 30, 44, 54, 60, 62, 60, 54, 48, 38, 22][i]!;
    if (i === 7) continue;
    for (const side of [-1, 1]) {
      const h = side === 1 && i > 5 ? 12 : span;
      rect(x, Math.min(0, side * h), 12, h, 0x382933);
      rect(x + 2, Math.min(0, side * h), 6, h, 0xad754e);
      if (i !== 6 && h > 12) block(x - 3, side * h - 6, 30, 16, 0x98643e);
    }
    block(x, -6, 28, 16, 0x98643e);
  }
  for (let i = 0; i < 4; i++) block(46 + i * 8, -28 + i * 12, 94 - i * 10, 14, 0xb77b52);
  g.restore();
  for (let i = 0; i < 9; i++) if (i !== 6) block(31 * CELL - (i % 3) * 4, 45 * CELL + i * 14, 56, 14, 0x98643e);

  // The cistern market: paired stall foundations and the sealed well between them.
  pave(155, 61, 11, 7);
  for (const c of [155, 163]) for (const r of [62, 67]) {
    for (let i = 0; i < 5; i++) block(c * CELL + i * 30, r * CELL, 30, 22);
    block(c * CELL, r * CELL - 32, 26, 32);
  }
  const wellX = 160.5 * CELL, wellY = 62.5 * CELL;
  g.fillStyle(ink, 0.85).fillEllipse(wellX, wellY, 144, 112);
  g.fillStyle(0x25434b).fillEllipse(wellX, wellY - 10, 108, 74);
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7;
    block(wellX + Math.cos(a) * 60 - 14, wellY + Math.sin(a) * 42 - 20, 30, 26);
  }
  rect(wellX - 22, wellY - 14, 32, 4, 0x88d4de);
  // A processional aisle between split stone coffins.
  pave(239, 63, 5, 15);
  for (const c of [235, 247]) for (const r of [66, 70, 74]) {
    reserve(c, r);
    reserve(c, r + 1);
    const x = c * CELL, y = r * CELL;
    const split = 34 + (c * r) % 38;
    const slip = (c === 235 ? -1 : 1) * (r === 70 ? 10 : 4);
    block(x - 4, y - 4, 72, 116, 0x625d70);
    rect(x + 4, y + 4, 56, 96, ink);
    block(x + slip, y, 64, split);
    block(x, y + split + 4, 64, 102 - split);
    rect(x + slip + 10, y + 8, 44, 4, rim, 0.5);
    rect(x + 10, y + 94, 44, 3, ink, 0.4);
  }
  // The Deeps: the tower's forecourt breaks away into the lake.
  pave(232, 143, 10, 5);
  for (const c of [233, 239]) for (const r of [143, 145, 147]) {
    if (rows[r]?.[c] !== ".") continue;
    block(c * CELL, r * CELL, 56, 48, 0x686b73);
    block(c * CELL + 6, r * CELL - 8, 44, 40);
  }
  // Silk spans the remains of the nave. Leave the middle clear for the Weaver's tells.
  pave(252, 221, 5, 8);
  for (const side of [-1, 1]) {
    const x = (254.5 + 7 * side) * CELL, y = (side < 0 ? 220 : 223) * CELL;
    const span = side < 0 ? 260 : 184;
    const drop = side < 0 ? 196 : 256;
    for (const [dx, dy] of [[0, 0], [-side * span, 0], [0, drop]] as const) {
      block(x + dx - 26, y + dy - 16, 52, 46, 0x535265);
      block(x + dx - 21, y + dy - 38, 42, 54);
      block(x + dx - 26, y + dy - 48, 52, 26, 0xc4bdd0);
    }
    const silk = 0xe1dbff;
    let prevX = -side * span, prevY = 0;
    g.lineStyle(3, silk, 0.65).lineBetween(x, y, x + prevX, y);
    for (const t of [0.13, 0.32, 0.58, 0.74, 1]) {
      const dx = -side * span * (1 - t), dy = drop * t;
      g.lineStyle(3, silk, 0.65).lineBetween(x, y, x + dx, y + dy);
      for (const f of [0.24, 0.46, 0.72, 1]) {
        if (t === 0.58 && f > 0.5) continue;
        const mx = x + (prevX + dx) * f * 0.46, my = y + (prevY + dy) * f * 0.46;
        g.lineStyle(2, silk, 0.55).beginPath().moveTo(x + prevX * f, y + prevY * f)
          .lineTo(mx, my).lineTo(x + dx * f, y + dy * f).strokePath();
      }
      prevX = dx;
      prevY = dy;
    }
  }
  // The drowned cloister: only the springing stones of the bridge remain above water.
  for (const r of [202, 213]) pave(163, r, 19, 2);
  for (const c of [164, 172, 179]) for (const r of [204, 211]) {
    for (let i = 0; i < 3; i++) block(c * CELL + i * 42, (r === 204 ? 206 : 211) * CELL - 12, 42, 24);
  }
  pave(146, 245, 25, 3);
}
