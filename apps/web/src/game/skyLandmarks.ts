import type Phaser from "phaser";
import { DEPTH, standing } from "./terrain";

const ink = "#302838", shade = "#52516a", stone = "#88899a", rim = "#d7cfad";
const bronze = "#95532c", gold = "#e7a633", light = "#ffec8a", white = "#efffff";

/** Work in whole sprite pixels, with the origin at the foot of the prop. */
function paint(g: CanvasRenderingContext2D, art: string, frame: number): void {
  g.translate(36, 64);
  const box = (x: number, y: number, w: number, h: number, colour: string) => {
    g.fillStyle = colour;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const oval = (x: number, y: number, w: number, h: number, colour: string) => {
    for (let r = -h; r <= h; r++) {
      const half = Math.round(w * Math.sqrt(1 - (r / (h + 0.5)) ** 2));
      box(x - half, y + r, half * 2 + 1, 1, colour);
    }
  };
  const plinth = (width: number, y: number) => {
    oval(0, y, width, 5, ink);
    oval(0, y - 2, width - 1, 5, shade);
    oval(0, y - 4, width - 1, 4, rim);
    oval(0, y - 4, width - 3, 3, stone);
  };
  const wheel = (x: number, y: number, size: number, angle: number) => {
    oval(x, y, size, size, ink);
    oval(x, y, size - 1, size - 1, bronze);
    oval(x, y - 1, size - 2, size - 2, gold);
    oval(x, y, size - 4, size - 4, shade);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 + angle;
      const spoke = (r: number, width: number, colour: string) => box(x + r * Math.cos(a) - 1, y + r * Math.sin(a) - 1, width, width, colour);
      spoke(size, 4, ink);
      spoke(size, 3, gold);
      if (i % 2 === 0) for (let r = 1; r < size - 2; r++) spoke(r, 2, gold);
    }
    oval(x, y, 4, 4, ink);
    oval(x, y, 3, 3, gold);
    box(x - 1, y - 2, 2, 2, light);
  };
  const wide = art === "skyFountain" || art === "skyEngine" || art === "skyObservatory";
  if (art !== "skyHoard") oval(1, -3, wide ? 31 : 11, wide ? 6 : 4, "#30283855");
  switch (art) {
    case "skyFountain": {
      const bowl = (y: number, w: number, h: number) => {
        oval(0, y + 4, w, h, ink);
        oval(0, y + 3, w - 1, h, shade);
        oval(0, y + 1, w, h, bronze);
        oval(0, y, w, h, ink);
        oval(0, y, w - 1, h - 1, gold);
        oval(0, y - 1, w - 2, h - 2, light);
        oval(0, y, w - 4, h - 2, "#29587b");
        oval(0, y + 1, w - 5, h - 3, "#3dc0ca");
      };
      bowl(-12, 29, 9);
      plinth(9, -12);
      box(-4, -35, 9, 20, ink);
      box(-3, -35, 7, 19, gold);
      box(-2, -35, 2, 18, light);
      bowl(-34, 14, 5);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 22; i++) {
          const x = side * (11 + Math.round(7 * Math.sqrt(i / 21)));
          box(x - 2, -34 + i, 5, 1, "#58cfea");
          box(x - 1, -34 + i, 2, 1, (i - frame + 24) % 6 < 3 ? white : "#9afff4");
        }
        oval(side * 18, -11, 4 + frame % 3, 1, white);
        box(side * (21 + frame % 3), -15 - frame % 2, 2, 2, white);
      }
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        box(9 * Math.cos(a) - 1, -47 + 9 * Math.sin(a), 3, 3, gold);
      }
      oval(0, -46, 7, 7, ink);
      oval(0, -46, 6, 6, gold);
      oval(-1, -47, 4, 4, light);
      box(-3, -50, 3, 3, white);
      break;
    }
    case "skyEngine":
      plinth(29, -6);
      for (const x of [-23, -16, 12, 19]) {
        const top = Math.abs(x) > 18 ? -31 : -39;
        box(x, top, 6, -top - 9, ink);
        box(x + 1, top + 1, 4, -top - 11, bronze);
        box(x + 1, top + 2, 1, -top - 12, gold);
        box(x - 1, top, 8, 3, ink);
        box(x, top, 6, 1, gold);
      }
      wheel(0, -26, 14, frame * Math.PI / 36);
      wheel(-18, -13, 8, -frame * Math.PI / 36);
      wheel(18, -13, 8, -frame * Math.PI / 36);
      break;
    case "skyObservatory":
      plinth(26, -6);
      box(-8, -29, 17, 18, ink);
      box(-6, -28, 12, 17, shade);
      box(-5, -23, 3, 11, stone);
      wheel(0, -25, 10, 0);
      for (let i = 0; i < 42; i++) {
        const y = -19 - Math.floor(i / 2), w = 4 + Math.floor(i / 10);
        box(i - 22, y - w, 1, 2 * w, ink);
        box(i - 22, y - w + 1, 1, 2 * w - 3, i % 10 < 2 ? gold : bronze);
        box(i - 22, y - w + 2, 1, 2, gold);
      }
      oval(20, -40, 6, 10, ink);
      oval(20, -40, 5, 9, gold);
      oval(21, -40, 4, 8, "#477993");
      box(20, -46, 2, 5, white);
      for (let i = 0; i < 10; i++) box(20 + i % 4, i - 42, 2, 2, ink);
      for (const x of [-21, -15, 17]) box(x, -9, 5, 4, stone);
      break;
    case "skyVault":
      box(-12, -20, 25, 19, ink);
      box(-10, -22, 21, 15, ink);
      box(-10, -19, 21, 16, bronze);
      box(-10, -16, 21, 7, ink);
      for (const x of [-9, 7]) box(x, -19, 3, 16, gold);
      box(-11, -10, 23, 2, gold);
      box(-2, -10, 5, 5, light);
      box(0, -9, 1, 3, ink);
      break;
    case "skyHoard":
      for (let i = 0; i < 14; i++) {
        const x = i * 7 % 18 - 9, y = -13 - i % 5;
        box(x, y, 3, 3, gold);
        box(x, y, 2, 1, light);
      }
      break;
    case "skyBench":
      for (const x of [-9, 6]) box(x, -9, 4, 9, ink);
      box(-10, -12, 21, 9, ink);
      box(-9, -11, 19, 4, shade);
      box(-9, -11, 19, 1, rim);
      box(-10, -7, 21, 3, stone);
      box(-10, -7, 21, 1, rim);
      break;
    case "skyTarget":
      for (const x of [-6, 4]) box(x, -17, 3, 16, bronze);
      for (const [i, colour] of [ink, rim, "#a43c33", rim, "#a43c33"].entries()) oval(0, -19, 10 - i * 2, 10 - i * 2, colour);
      break;
    case "skyShrine":
    case "skyRuin":
      plinth(11, -5);
      for (const x of [-9, 5]) {
        const n = art === "skyRuin" ? (x < 0 ? 4 : 2) : 5;
        for (let i = 0; i < n; i++) {
          box(x, -14 - 6 * i, 6, 7, ink);
          box(x + 1, -13 - 6 * i, 4, 5, stone);
          box(x + 1, -13 - 6 * i, 2, 5, rim);
        }
      }
      if (art === "skyRuin") {
        box(-4, -12, 8, 5, shade);
        box(-3, -13, 6, 3, stone);
        break;
      }
      for (let i = 0; i <= 11; i++) {
        box(-i - 2, i - 49, 5 + i * 2, 2, ink);
        box(-i, i - 49, 1 + i * 2, 1, i % 4 === 0 ? gold : bronze);
      }
      box(-13, -38, 27, 3, ink);
      box(-12, -38, 25, 1, gold);
      box(-1, -52, 3, 4, light);
      oval(0, -24, 5, 5, bronze);
      oval(0, -24, 4, 4, light);
      box(-4, -13, 9, 5, shade);
      for (const x of [-3, 0, 3]) box(x, -16, 1, 3, light);
      break;
    case "skyFlowers":
      for (let i = 0; i < 13; i++) {
        const x = (i * 7) % 19 - 9, y = -4 - (i * 9) % 13;
        oval(x, y + 1, 3, 2, "#426441");
        box(x - 2, y + 1, 2, 1, "#89ad52");
        oval(x, y - 1, 2, 2, i % 2 ? "#f59488" : white);
        box(x, y - 1, 1, 1, gold);
      }
  }
}

export function skyLandmark(scene: Phaser.Scene, art: string, x: number, y: number): Phaser.GameObjects.Sprite {
  const count = art === "skyFountain" || art === "skyEngine" ? 12 : 1;
  const key = `landmark_${art}`;
  if (!scene.textures.exists(key)) {
    const frames = Array.from({ length: count }, (_, i) => {
      const name = i ? `${key}_${i}` : key;
      const texture = scene.textures.createCanvas(name, 72, 72)!;
      paint(texture.context, art, i);
      texture.refresh();
      return { key: name };
    });
    if (count > 1) scene.anims.create({ key, frames, frameRate: art === "skyFountain" ? 12 : 6, repeat: -1 });
  }
  const sprite = scene.add.sprite(x, y, key).setScale(3).setOrigin(0.5, 64 / 72).setDepth(art === "skyFlowers" ? DEPTH.ground : standing(y));
  if (count > 1) sprite.play(key);
  return sprite;
}
