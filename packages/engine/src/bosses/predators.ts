import type { BossKit } from "../hero.ts";
import { vary } from "./tactics.ts";

export const predators: Record<string, BossKit> = {
  stoneWarden: {
    moves: {
      buffet: { shape: "self", windup: 0.7, radius: 1, damage: 18, then: "beat" },
      beat: { shape: "self", windup: 0.4, radius: 1, damage: 12, then: "crash" },
      crash: { shape: "mark", windup: 1.5, radius: 1, damage: 22 },
      toll: { shape: "ring", windup: 1.2, inner: 2, radius: 3, damage: 20 },
      dive: { shape: "line", windup: 0.9, tiles: 8, width: 1, speed: 16, flies: true, damage: 22 },
      bank: { shape: "line", windup: 0.85, tiles: 8, past: 3, speed: 16, flies: true, damage: 9, then: "swoop" },
      swoop: { shape: "line", windup: 0.8, tiles: 8, width: 1, speed: 18, flies: true, damage: 22, then: "rubble" },
      rubble: { shape: "scatter", windup: 1.5, patches: 7, radius: 4, damage: 16 },
      mate: { shape: "summon", windup: 0.6, damage: 0, summon: { kind: "gargoyle", n: 1, cap: 1 } },
      rake: { shape: "front", windup: 0.65, radius: 1, damage: 14, then: "rerake" },
      rerake: { shape: "front", windup: 0.4, radius: 1, damage: 12, then: "plunge" },
      plunge: { shape: "mark", windup: 1.1, radius: 1, damage: 22, leap: true, recover: 1.8 },
    },
    answer: "buffet",
    flurry: "rake",
    recover: 1.6,
    rage: { at: 0.5, haste: 0.8, opener: "mate" },
    stone: 0.2,
    drops: 20,
    stagger: 20,
    pick(d, last, raging, sees) {
      if (d === 0 || d > 8) return last === "crash" ? "rubble" : "crash";
      if (raging) {
        if (sees.adds > 0 && !sees.recent?.includes("bank") && last !== "rubble") return "bank";
        if (last === "rubble") return vary(last, "dive", d <= 1 ? "buffet" : "crash");
        return last === "crash" ? vary(last, "swoop", "dive") : "swoop";
      }
      if (sees.behind && d <= 3) return "bank";
      if (d <= 1) return last === "crash" ? "bank" : "buffet";
      return d <= 3 ? vary(last, "toll", "dive") : vary(last, "dive", "rubble");
    },
  },
  weaver: {
    moves: {
      bite: { shape: "front", windup: 0.6, radius: 1, damage: 21, then: "nip" },
      nip: { shape: "front", windup: 0.4, radius: 1, damage: 13, then: "fang" },
      fang: { shape: "front", windup: 1.2, radius: 1, damage: 26 },
      leap: { shape: "line", windup: 0.8, tiles: 7, width: 1, speed: 18, flies: true, damage: 23, recover: 1.6 },
      pounce: { shape: "line", windup: 0.5, tiles: 9, width: 1, speed: 22, flies: true, damage: 34, recover: 1.8 },
      thread: { shape: "trail", windup: 0.85, damage: 0, burn: 6, tick: 1, snare: 0.4, colour: 0xf0ece0 },
      web: { shape: "scatter", windup: 1.0, patches: 6, radius: 3, damage: 0, burn: 8, tick: 1, snare: 0.4, colour: 0xf0ece0, then: "leap" },
      shroud: { shape: "scatter", windup: 1.0, patches: 14, radius: 5, damage: 0, burn: 10, tick: 1, snare: 0.4, colour: 0xf0ece0 },
      brood: { shape: "summon", windup: 1.2, damage: 0, summon: { kind: "spider", n: 3, cap: 4 } },
      lash: { shape: "front", windup: 0.65, radius: 1, damage: 18, then: "relash" },
      relash: { shape: "front", windup: 0.4, radius: 1, damage: 14, then: "spring" },
      spring: { shape: "mark", windup: 0.9, radius: 1, damage: 26, leap: true, recover: 1.8 },
    },
    answer: "bite",
    flurry: "lash",
    recover: 0.4,
    rage: { at: 0.4, haste: 0.75, opener: "shroud" },
    stone: 0.3,
    stagger: 18,
    pick(d, last, raging, sees) {
      if (d > 0 && d <= 9 && sees.snared && last !== "pounce") return "pounce";
      if (d === 0 || d > 9) return "shroud";
      if (raging) {
        if (last === "shroud" || last === "thread") return d <= 7 ? "leap" : "pounce";
        return sees.recent?.includes("thread") ? "shroud" : "thread";
      }
      if (d <= 1) return sees.behind || last === "fang" ? "web" : "bite";
      if (last === "leap" && sees.adds === 0) return "brood";
      if (last === "thread") return d <= 7 ? "leap" : "pounce";
      return d > 7 ? "thread" : vary(last, "web", "thread", "leap");
    },
  },
  oldBamboo: {
    moves: {
      swat: { shape: "front", windup: 0.6, radius: 1, damage: 23, then: "slam" },
      slam: { shape: "self", windup: 1.4, radius: 2, damage: 32 },
      roll: { shape: "line", windup: 1.0, tiles: 8, width: 2, speed: 12, damage: 32, then: "tumble" },
      tumble: { shape: "line", windup: 0.45, tiles: 8, width: 2, speed: 12, damage: 26, then: "slam" },
      toss: { shape: "scatter", windup: 1.1, patches: 4, radius: 2, damage: 20 },
      hail: { shape: "scatter", windup: 1.0, patches: 6, radius: 3, damage: 20, then: "toss" },
      heave: { shape: "mark", windup: 1.55, radius: 1, damage: 29, recover: 2.4 },
      eat: { shape: "self", windup: 0.6, radius: 0, damage: 0, recover: 4, feeds: 28, colour: 0x8cd080 },
      quake: { shape: "self", windup: 0.9, radius: 3, damage: 26 },
      cubs: { shape: "summon", windup: 1.2, damage: 0, summon: { kind: "pandaCub", n: 3, cap: 3 } },
      paw: { shape: "front", windup: 0.65, radius: 1, damage: 20, then: "repaw" },
      repaw: { shape: "front", windup: 0.4, radius: 1, damage: 16, then: "belly" },
      belly: { shape: "mark", windup: 1.2, radius: 2, damage: 30, leap: true, recover: 2.2 },
    },
    answer: "swat",
    flurry: "paw",
    recover: 0.5,
    rage: { at: 0.5, haste: 0.75, opener: "quake" },
    stone: 0.25,
    stagger: 20,
    pick(d, last, raging, sees) {
      if (last === null || (raging && last === "quake" && sees.adds === 0)) return "cubs";
      if (last === "toss") return (sees.food ?? 1) > 0 ? "eat" : "heave";
      const volley = raging ? "hail" : "toss";
      if (d > 8) return volley;
      if (last === "slam") return d <= 1 ? vary(last, volley, "swat") : vary(last, volley, volley, "roll");
      if (sees.behind && d <= 2) return "slam";
      if (d <= 1) return raging ? vary(last, "swat", "swat", "quake") : "swat";
      return vary(last, "roll", "roll", "toss");
    },
  },
};
