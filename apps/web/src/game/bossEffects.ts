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
