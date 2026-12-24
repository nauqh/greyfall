import type { BossKit } from "../hero.ts";
import { vary } from "./tactics.ts";

export const beasts: Record<string, BossKit> = {
  troll: {
    moves: {
      drag: { shape: "trail", windup: 1.35, damage: 12, then: "heave" },
      heave: { shape: "front", windup: 0.85, radius: 2, damage: 14, recover: 1.8 },
      slam: { shape: "mark", windup: 1.0, radius: 1, damage: 16, then: "late" },
      late: { shape: "mark", windup: 1.6, radius: 1, damage: 16 },
      sweep: { shape: "self", windup: 1.1, radius: 2, damage: 14, then: "slam" },
      charge: { shape: "line", windup: 0.9, tiles: 6, width: 1, speed: 10, damage: 14, stun: 2.5 },
      toss: { shape: "scatter", windup: 0.95, patches: 3, radius: 2, damage: 4, burn: 3, tick: 0.6, colour: 0xd8f0ff },
      cuff: { shape: "front", windup: 0.65, radius: 1, damage: 12, recover: 0.8 },
      clubs: { shape: "front", windup: 0.7, radius: 1, damage: 12, then: "reclub" },
      reclub: { shape: "front", windup: 0.4, radius: 1, damage: 10, then: "drop" },
      drop: { shape: "mark", windup: 1.0, radius: 1, damage: 16, leap: true, recover: 1.8 },
    },
    answer: "cuff",
    flurry: "clubs",
    recover: 1.1,
    drops: 16,
    stagger: 16,
    pick: (d, last, _, sees) => {
      if (d > 6) return null;
      if (d <= 2 && sees.behind && !sees.recent?.includes("sweep")) return "sweep";
      if (last === "late" || last === "charge") return "toss";
      if (d <= 1) return vary(last, "sweep", "slam");
      if (d <= 4 && last !== "heave" && (last === "toss" || (sees.hp ?? 1) < 0.5)) return "drag";
      return d <= 2 ? "slam" : "charge";
    },
  },
  minotaur: {
    moves: {
      kick: { shape: "front", windup: 0.95, radius: 2, damage: 12, burn: 3, tick: 0.8, recover: 1.2 },
      eruption: { shape: "scatter", windup: 1.35, erupts: true, damage: 22, recover: 1.5 },
      swipe: { shape: "front", windup: 0.7, radius: 1, damage: 23, then: "hook" },
      hook: { shape: "front", windup: 0.4, radius: 1, damage: 15, then: "stomp" },
      stomp: { shape: "self", windup: 1.3, radius: 2, damage: 25 },
      rush: { shape: "line", windup: 1.0, tiles: 9, width: 1, speed: 11, damage: 28, past: 1, recover: 2, wake: { burn: 6, damage: 6 } },
      again: { shape: "line", windup: 0.7, tiles: 9, width: 1, speed: 13, damage: 28, past: 1, recover: 2.4, wake: { burn: 6, damage: 6 } },
      bellow: { shape: "self", windup: 0.6, radius: 3, damage: 15, then: "stomp" },
      tremor: { shape: "wave", windup: 1.1, radius: 6, speed: 7, damage: 20, colour: 0xff7a3a },
      shove: { shape: "front", windup: 0.65, radius: 1, damage: 15, recover: 0.7 },
      hew: { shape: "front", windup: 0.7, radius: 1, damage: 20, then: "rehew" },
      rehew: { shape: "front", windup: 0.4, radius: 1, damage: 16, then: "cleft" },
      cleft: { shape: "front", windup: 0.65, radius: 1, damage: 18, then: "fall" },
      fall: { shape: "mark", windup: 1.1, radius: 1, damage: 25, leap: true, recover: 2 },
    },
    answer: "shove",
    flurry: "hew",
    recover: 0.8,
    rage: { at: 0.5, haste: 0.75, opener: "bellow" },
    stone: 0.3,
    stagger: 20,
    pick: (d, last, raging, sees) => {
      if (raging && last === "rush") return "again";
      if (d <= 1 && raging && last === "again") return "bellow";
      if (sees.burning && !sees.recent?.includes("eruption") && last !== "eruption") return "eruption";
      if (d <= 2 && (sees.behind || d > 1) && !sees.recent?.includes("kick") && last !== "kick") return "kick";
      if (d <= 1) return vary(last, "swipe", "swipe", "stomp", "tremor");
      if (d <= 2) return vary(last, "stomp", "tremor");
      if (d > 9) return null;
      if (last !== "rush" && last !== "again") return vary(last, "rush", "rush", "tremor");
      // Spent, he walks a while; with the ash already spent too, he must not be walked away from for good.
      return sees.recent?.includes("eruption") ? "tremor" : null;
    },
  },
  rampartBull: {
    moves: {
      check: { shape: "self", windup: 0.85, radius: 1, damage: 14, recover: 1.3 },
      volley: { shape: "trail", windup: 1.15, damage: 14, then: "charge" },
      gore: { shape: "front", windup: 0.7, radius: 1, damage: 20, then: "buck" },
      buck: { shape: "self", windup: 1.2, radius: 1, damage: 16 },
      charge: { shape: "line", windup: 1.0, tiles: 14, width: 1, speed: 14, damage: 26, past: 3, stun: 2.5, then: "wheel" },
      wheel: { shape: "line", windup: 0.45, tiles: 14, width: 1, speed: 16, damage: 22, past: 3, stun: 2.5, then: "cannons" },
      cannons: { shape: "scatter", windup: 1.4, patches: 6, radius: 3, damage: 18 },
      bolt: { shape: "line", windup: 0.8, tiles: 14, width: 1, speed: 16, damage: 24, past: 3, stun: 2.5, then: "back" },
      back: { shape: "line", windup: 0.4, tiles: 14, width: 1, speed: 16, damage: 22, past: 3, stun: 2.5, recover: 1.6 },
      stamp: { shape: "wave", windup: 1.1, radius: 6, speed: 7, damage: 18, colour: 0xc8b898 },
      throw: { shape: "summon", windup: 0.5, damage: 0, summon: { kind: "boarChief", n: 1, cap: 1 } },
      hooks: { shape: "front", windup: 0.65, radius: 1, damage: 14, then: "rehook" },
      rehook: { shape: "front", windup: 0.4, radius: 1, damage: 12, then: "bolt" },
    },
    answer: "check",
    flurry: "hooks",
    recover: 1.1,
    rage: { at: 0.6, haste: 0.7, opener: "throw", look: "pig" },
    stone: 0.1,
    dazedOnly: true,
    pick: (d, last, raging, sees) => {
      if (d <= 1 && last !== "check") {
        if (sees.behind || last === "buck") return "check";
        return "gore";
      }
      if (raging) return last === "back" || last === "bolt" ? vary(null, "bolt", "stamp") : "bolt";
      if (d >= 3 && (last === "cannons" || last === "check") && !sees.recent?.includes("volley")) return "volley";
      return "charge";
    },
  },
};
