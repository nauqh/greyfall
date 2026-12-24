import type { BossKit } from "../hero.ts";
import { vary } from "./tactics.ts";

const exposed = 0.3;

export const ancients: Record<string, BossKit> = {
  barrowKing: {
    moves: {
      hex: { shape: "mark", windup: 1, radius: 1, damage: 29, colour: 0x9a6ae0, then: "rehex" },
      rehex: { shape: "mark", windup: 0.6, radius: 1, damage: 18, colour: 0x9a6ae0 },
      curse: { shape: "mark", windup: 1, radius: 1, damage: 29, colour: 0x9a6ae0, then: "recurse" },
      recurse: { shape: "mark", windup: 0.65, radius: 1, damage: 18, colour: 0x9a6ae0, then: "doom" },
      doom: { shape: "mark", windup: 1.8, radius: 2, damage: 31, colour: 0x9a6ae0, recover: 2.4 },
      gravefire: { shape: "trail", windup: 1.1, damage: 8, burn: 4, tick: 0.6, colour: 0x7cf0b0 },
      raise: { shape: "summon", windup: 1.4, damage: 0, summon: { kind: "skull", n: 2, cap: 3 } },
      rouse: { shape: "mark", windup: 3, radius: 0, damage: 0, revive: "graveTotem", colour: 0x8cf0b4 },
      dirge: { shape: "summon", windup: 1.4, damage: 0, summon: { kind: "skull", n: 3, cap: 3 } },
      command: { shape: "ring", windup: 1.5, inner: 3, radius: 6, damage: 25, colour: 0x8cf0b4 },
      sceptre: { shape: "front", windup: 0.95, radius: 2, damage: 30, then: "edict" },
      edict: { shape: "self", windup: 1.5, radius: 2, damage: 24, recover: 2, colour: 0x9a6ae0 },
      wail: { shape: "wave", windup: 1.2, radius: 7, speed: 5, damage: 18, colour: 0x9a6ae0 },
      rebuke: { shape: "self", windup: 0.8, radius: 1, damage: 20, recover: 0.9 },
      reap: { shape: "front", windup: 0.75, radius: 2, damage: 24, then: "rereap" },
      rereap: { shape: "front", windup: 0.5, radius: 2, damage: 18, then: "doom" },
    },
    answer: "rebuke",
    flurry: "reap",
    recover: 1.2,
    rage: { at: 0.66, haste: 0.85, opener: "dirge" },
    wards: "graveTotem",
    stagger: 24,
    pick(d, last, raging, sees) {
      const { adds, fallen, recent = [] } = sees;
      // Breaking a second ward ends the rite for good.
      if (fallen === 1 && adds && !raging && (last === "hex" || last === "rehex") && !recent.includes("rouse")) return "rouse";
      if (d > 9) return null;
      if (!adds && last !== "raise" && !recent.includes("raise") && (last === null || fallen < 3)) return "raise";
      if (d <= 2 && last !== "edict") return sees.behind ? "edict" : "sceptre";
      if (adds && d > 2 && d <= 6 && last !== "command" && !recent.includes("command")) return "command";
      if (last === "rehex" || last === "doom") {
        if (raging && d <= 7) return "wail";
        if (!sees.burning) return "gravefire";
      }
      if (fallen === 1 && adds && !raging) return "hex";
      const curse = raging ? "curse" : "hex";
      if (sees.burning) return curse;
      return raging && d <= 7 ? vary(last, curse, "gravefire", "wail") : vary(last, curse, "gravefire");
    },
  },
  shellBelow: {
    moves: {
      bite: { shape: "front", windup: 0.9, radius: 1, damage: 34, then: "snap" },
      snap: { shape: "front", windup: 0.6, radius: 1, damage: 21, then: "stamp" },
      stamp: { shape: "self", windup: 1.5, radius: 2, damage: 29, recover: 2 },
      spin: { shape: "line", windup: 1.35, tiles: 10, width: 3, speed: 13, damage: 36, stun: 3.5 },
      surge: { shape: "wave", windup: 1.35, radius: 8, speed: 5, damage: 22, colour: 0x72d4e8 },
      geyser: { shape: "scatter", windup: 1.3, patches: 6, radius: 3, damage: 24, colour: 0x72d4e8 },
      breach: { shape: "line", windup: 1.6, tiles: 10, past: 1, width: 3, speed: 11, damage: 38, stun: 2, recover: 3.5 },
      heave: { shape: "self", windup: 1.65, radius: 3, damage: 32, recover: 3 },
      jolt: { shape: "self", windup: 0.8, radius: 1, damage: 22, recover: 0.9 },
      jaws: { shape: "front", windup: 0.8, radius: 1, damage: 28, then: "gnash" },
      gnash: { shape: "front", windup: 0.5, radius: 1, damage: 20, then: "heave" },
    },
    answer: "jolt",
    flurry: "jaws",
    recover: 1.3,
    rage: { at: 0.6, haste: 0.85, opener: "surge" },
    final: { at: exposed, opener: "breach" },
    stone: 0.45,
    sleeps: true,
    pick(d, last, raging, sees) {
      if (d > 10) return null;
      if ((sees.hp ?? 1) <= exposed) {
        if (d <= 3 && last !== "heave") return "heave";
        return last === "breach" && d <= 8 ? "surge" : "breach";
      }
      if (d <= 2) {
        if (last === "stamp") return "surge";
        return d <= 1 && !sees.behind ? vary(last, "bite", "bite", "stamp") : "stamp";
      }
      if (raging && last === "surge") return "breach";
      if (d > 8) return last === "spin" ? "breach" : "spin";
      if (raging) return last === "breach" ? vary(last, "surge", "surge", "spin", "geyser") : "surge";
      return vary(last, "spin", "surge", "geyser");
    },
  },
};
