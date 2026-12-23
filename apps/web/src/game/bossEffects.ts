import type { BossMove, Cell } from "@greyfall/engine";
import type * as Phaser from "phaser";
import { CELL } from "./islandMap";
import { DEPTH } from "./terrain";

function burst(scene: Phaser.Scene, x: number, y: number, duration: number, ground = false) {
  const g = scene.add.graphics({ x, y }).setDepth(ground ? DEPTH.unit - 1 : DEPTH.fx);
  scene.tweens.add({ targets: g, scale: 1.08, alpha: 0, duration, ease: "Sine.easeIn", onComplete: () => g.destroy() });
  return g;
}

export function contact(scene: Phaser.Scene, x: number, y: number, colour: number, kind: "guard" | "ward" | "glance" | "hit" | "heavy", side: number) {
  const g = burst(scene, x, y, kind === "heavy" ? 260 : 190);
  if (kind === "ward" || kind === "guard") {
    g.setScale(0.65);
    g.lineStyle(4, colour).strokeEllipse(0, 0, 52, 86);
    g.lineStyle(2, 0xffffff).strokeEllipse(0, 0, 42, 72);
    if (kind === "ward") for (const s of [-1, 1]) g.lineBetween(0, -34, s * 21, 0).lineBetween(0, 34, s * 21, 0);
    return;
  }
  const length = kind === "heavy" ? 68 : kind === "hit" ? 42 : 16;
  g.setRotation(side * (kind === "glance" ? 0.3 : -0.75)).setScale(0.7);
  g.fillStyle(colour, 0.85).fillTriangle(-length, 0, 0, -8, length, 0).fillTriangle(-length, 0, 0, 8, length, 0);
  g.lineStyle(3, 0xfff9dd).lineBetween(-length, 0, length, 0);
  if (kind === "heavy") g.fillStyle(0xfff9dd).fillTriangle(-5, 0, 0, -35, 5, 0).fillTriangle(-5, 0, 0, 35, 5, 0);
}

/** A cut drawn through a foe: a blade of light run out along `angle`, `length` each way, and gone. */
export function slash(scene: Phaser.Scene, x: number, y: number, angle: number, length: number, colour: number) {
  const g = scene.add.graphics({ x, y }).setDepth(DEPTH.fx + 1).setRotation(angle).setScale(0.1, 1);
  for (const [w, ink, a] of [[13, colour, 0.55], [7, colour, 1], [3, 0xfffbe6, 1]] as const) g.fillStyle(ink, a).fillTriangle(-length, 0, 0, -w, length, 0).fillTriangle(-length, 0, 0, w, length, 0);
  scene.tweens.add({ targets: g, scaleX: 1, duration: 70, ease: "Quad.easeOut" });
  scene.tweens.add({ targets: g, scaleY: 0, alpha: 0.4, delay: 90, duration: 170, ease: "Quad.easeIn", onComplete: () => g.destroy() });
}

/** The ground broken under a great blow: a crater lit from below, slabs of earth heaved up round its rim, short sharp splits
 *  past them and rubble thrown clear. The slabs carry it: lines alone read as roots, or a web. */
export function shatter(scene: Phaser.Scene, x: number, y: number, colour: number, depth: number) {
  const rnd = (a: number, b: number): number => a + Math.random() * (b - a);
  type P = { x: number; y: number };
  const fill = (g: Phaser.GameObjects.Graphics, ink: number, pts: P[], alpha = 1) => g.fillStyle(ink, alpha).fillPoints(pts as Phaser.Math.Vector2[], true);
  const turn = Math.random() * Math.PI;
  /** A spot `r` tiles out at `a`, the ground seen at a slant. */
  const at = (a: number, r: number): P => ({ x: Math.cos(a) * r * CELL, y: Math.sin(a) * r * 0.55 * CELL });
  const hole = Array.from({ length: 13 }, (_, i) => at((i / 13) * Math.PI * 2, rnd(0.82, 1.05)));
  const grown = (pts: P[], k: number): P[] => pts.map((q) => ({ x: q.x * k, y: q.y * k }));
  // A split is a few straight runs, each turned hard back on the last, as thick as it is all the way to its blunt end.
  const splits = Array.from({ length: 6 }, (_, i) => {
    let a = turn + ((i + rnd(-0.2, 0.2)) / 6) * Math.PI * 2;
    let q = at(a, 0.95);
    const side = Math.random() < 0.5 ? 1 : -1;
    return [q, ...Array.from({ length: 3 }, (_, k) => {
      const b = a + side * (k % 2 ? -0.6 : 0.6);
      const step = at(b, rnd(0.28, 0.5));
      a += rnd(-0.1, 0.1);
      return (q = { x: q.x + step.x, y: q.y + step.y });
    })];
  });
  const line = (g: Phaser.GameObjects.Graphics, ink: number, wide: number, down = 0): void => {
    for (const pts of splits) for (let k = 1; k < pts.length; k++) {
      const [p, q] = [pts[k - 1]!, pts[k]!];
      g.lineStyle(wide - k, ink).lineBetween(p.x, p.y + down, q.x, q.y + down);
    }
  };
  const ground = scene.add.graphics({ x, y }).setDepth(depth).setScale(0.5);
  line(ground, 0xe8d3b0, 8, 3);
  line(ground, 0x1a1214, 8);
  fill(ground, 0xe8d3b0, hole.map((q) => ({ x: q.x, y: q.y + 4 })), 0.6);
  fill(ground, 0x1a1214, hole);
  fill(ground, 0x3a2a26, grown(hole, 0.8).map((q) => ({ x: q.x, y: q.y + 5 })));
  const lit = scene.add.graphics({ x, y }).setDepth(depth).setScale(0.5);
  line(lit, colour, 4);
  fill(lit, colour, grown(hole, 0.88), 0.85);
  // Molten at the rim, dark down the middle.
  fill(lit, 0xffd27a, grown(hole, 0.8), 0.7);
  fill(lit, 0xb8482a, grown(hole, 0.72));
  fill(lit, 0x3a2a26, grown(hole, 0.6));
  scene.tweens.add({ targets: [ground, lit], scale: 1, duration: 130, ease: "Quad.easeOut" });
  // The light goes out of it first, and leaves the broken ground.
  scene.tweens.add({ targets: lit, alpha: 0, delay: 350, duration: 800, ease: "Sine.easeIn", onComplete: () => lit.destroy() });
  scene.tweens.add({ targets: ground, alpha: 0, delay: 1500, duration: 600, onComplete: () => ground.destroy() });
  // The slabs, furthest first, each tipped up and out from the rim: its lit top, its broken side, its ink.
  const count = 11;
  for (const a of Array.from({ length: count }, (_, i) => turn + ((i + rnd(-0.25, 0.25)) / count) * Math.PI * 2).sort((p, q) => Math.sin(p) - Math.sin(q))) {
    const foot = at(a, rnd(0.95, 1.2));
    const [wide, tall, lean] = [rnd(13, 23), rnd(20, 40) * (Math.sin(a) > 0.3 ? 0.7 : 1), Math.cos(a) * rnd(10, 20)];
    const slab = scene.add.graphics({ x: x + foot.x, y: y + foot.y }).setDepth(depth + 0.1).setScale(1, 0);
    const [l, r] = [{ x: -wide, y: 0 }, { x: wide, y: rnd(-3, 3) }];
    const [tl, tip, tr] = [{ x: -wide * 0.75 + lean, y: -tall * rnd(0.55, 0.8) }, { x: lean * 1.3 + rnd(-5, 5), y: -tall }, { x: wide * 0.7 + lean, y: -tall * rnd(0.45, 0.75) }];
    const front = { x: lean * 0.4, y: 7 };
    const whole = [l, tl, tip, tr, r, front];
    fill(slab, 0x7a6350, whole);
    // The side away from the light, then the lit cut along the top.
    fill(slab, 0x54433a, [tip, tr, r, front, { x: lean * 0.7, y: -tall * 0.45 }]);
    fill(slab, 0xc4a987, [tl, tip, { x: tip.x * 0.8, y: tip.y * 0.72 }, { x: tl.x * 0.85, y: tl.y * 0.7 }]);
    slab.lineStyle(3, 0x1a1214).strokePoints(whole as Phaser.Math.Vector2[], true, true);
    scene.tweens.add({ targets: slab, scaleY: 1, delay: rnd(0, 70), duration: 170, ease: "Back.easeOut" });
    scene.tweens.add({ targets: slab, scaleY: 0, delay: 1450 + rnd(0, 250), duration: 260, ease: "Quad.easeIn", onComplete: () => slab.destroy() });
  }
  for (let i = 0; i < 14; i++) {
    const a = rnd(0, Math.PI * 2);
    const [near, far, r] = [rnd(0.4, 0.9), rnd(1.6, 3), i % 3 ? rnd(4, 7) : rnd(8, 12)];
    const [from, to] = [at(a, near), at(a, far)];
    const stone = scene.add.graphics({ x: x + from.x, y: y + from.y }).setDepth(depth + 0.2);
    const shape = Array.from({ length: 5 }, (_, k) => ({ x: Math.cos((k / 5) * Math.PI * 2) * r * rnd(0.8, 1.15), y: Math.sin((k / 5) * Math.PI * 2) * r * rnd(0.65, 0.95) }));
    fill(stone, 0x7a6350, shape);
    fill(stone, 0xc4a987, shape.map((q) => ({ x: q.x * 0.65, y: q.y * 0.55 - r * 0.2 })));
    stone.lineStyle(2, 0x1a1214).strokePoints(shape as Phaser.Math.Vector2[], true, true);
    const [ms, up] = [rnd(380, 620), rnd(40, 110)];
    scene.tweens.add({ targets: stone, x: x + to.x, angle: rnd(-300, 300), duration: ms, ease: "Quad.easeOut" });
    scene.tweens.addCounter({ from: 0, to: 1, duration: ms, onUpdate: (tw) => {
      const t = tw.getValue() ?? 0;
      stone.y = y + from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * up;
    } });
    scene.tweens.add({ targets: stone, alpha: 0, delay: 1400 + rnd(0, 300), duration: 500, onComplete: () => stone.destroy() });
  }
}

function impact(scene: Phaser.Scene, at: Cell, radius: number, colour: number) {
  const g = burst(scene, (at.col + 0.5) * CELL, (at.row + 0.5) * CELL, 290, true).setScale(0.4);
  const r = (radius + 0.3) * CELL;
  g.lineStyle(6, colour, 0.8).strokeEllipse(0, 0, r * 2, r * 1.55);
  g.lineStyle(2, 0xfffae8).strokeEllipse(0, 0, r * 1.9, r * 1.45);
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const x = Math.cos(angle) * r, y = Math.sin(angle) * r * 0.8;
    g.lineStyle(i % 2 ? 3 : 5, colour).lineBetween(x * 0.72, y * 0.72, x, y);
  }
}

export function release(scene: Phaser.Scene, move: BossMove, origin: Cell, aim: Cell[], colour: number, facing: number) {
  if (!aim.length) return;
  const radius = move.radius ?? 1;
  if (move.shape === "self") {
    impact(scene, origin, radius, colour);
  } else if (move.shape === "front") {
    const r = CELL * (radius + 0.15);
    const g = burst(scene, (origin.col + 0.5) * CELL, (origin.row + 0.5) * CELL, 210).setRotation(facing).setScale(0.82);
    for (const [width, ink, alpha] of [[15, colour, 0.45], [5, colour, 1], [2, 0xffffff, 1]] as const) {
      g.lineStyle(width, ink, alpha).beginPath().arc(0, 0, r - width / 2, -1.34, 1.34).strokePath();
    }
  } else if (move.shape === "ring" || move.shape === "trail") {
    const g = scene.add.graphics().setDepth(DEPTH.unit - 1);
    for (const cell of aim) {
      const x = (cell.col + 0.5) * CELL, y = (cell.row + 0.5) * CELL;
      g.fillStyle(colour, 0.23).fillEllipse(x, y, 56, 38);
      g.fillStyle(colour, 0.9).fillTriangle(x - 6, y, x + 6, y, x, y - 32);
      g.lineStyle(2, 0xfff7df).lineBetween(x, y, x, y - 20);
    }
    scene.tweens.add({ targets: g, alpha: 0, y: -12, duration: 230, onComplete: () => g.destroy() });
  }
}
