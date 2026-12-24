import type { BossKit } from "../hero.ts";
import { vary } from "./tactics.ts";

const final = { at: 0.3, opener: "eclipse" };

export const champions: Record<string, BossKit> = {
  warlord: {
    moves: {
      cleave: { shape: "front", windup: 0.7, radius: 2, damage: 45, recover: 0.15 },
      backhand: { shape: "front", windup: 0.6, radius: 2, damage: 29, then: "crown" },
      crown: { shape: "mark", windup: 1.3, radius: 1, damage: 48, recover: 1.8, relief: 35 },
      lunge: { shape: "line", windup: 0.8, tiles: 7, width: 1, speed: 16, damage: 42, past: 1, then: "crown" },
      grey: { shape: "trail", windup: 1.0, damage: 11, burn: 16, tick: 0.6, colour: 0x9c9fa8 },
      cold: { shape: "ring", windup: 1.0, inner: 1, radius: 3, damage: 32, colour: 0x9c9fa8 },
      eclipse: { shape: "ring", windup: 1.8, inner: 2, radius: 7, damage: 40, colour: 0xffce70, relief: 45, then: "crown" },
      sweep: { shape: "self", windup: 0.95, radius: 2, damage: 31, then: "winter" },
      winter: { shape: "ring", windup: 1.35, inner: 2, radius: 5, damage: 34, colour: 0x9c9fa8, then: "crown" },
      pursuit: { shape: "line", windup: 1.1, tiles: 8, width: 1, speed: 18, damage: 36, past: 1, then: "sweep" },
      frost: { shape: "wave", windup: 0.9, radius: 7, speed: 8, damage: 32, colour: 0x9c9fa8 },
      fury: { shape: "front", windup: 0.65, radius: 2, damage: 34, then: "refury" },
      refury: { shape: "front", windup: 0.4, radius: 2, damage: 26, then: "third" },
      third: { shape: "front", windup: 0.55, radius: 2, damage: 30, then: "descent" },
      descent: { shape: "mark", windup: 1.1, radius: 1, damage: 46, leap: true, recover: 2, relief: 35 },
    },
    answer: "backhand",
    flurry: "fury",
    recover: 0.4,
    rage: { at: 0.7, haste: 0.7, opener: "cold" },
    stone: 0.35,
    drains: { radius: 2, rate: 18, raging: 3 },
    stagger: 28,
    final,
    pick(d, last, raging, sees) {
      const ending = (sees.hp ?? 1) <= final.at;
      if (last === "cleave") {
        if (d <= 2) return sees.behind && ending ? "sweep" : "backhand";
        return d <= 7 ? "lunge" : "crown";
      }
      if (ending) {
        if (d > 8) return last === "grey" || sees.burning ? "pursuit" : "grey";
        if (last === "crown" && sees.recent?.includes("winter")) return d <= 2 ? "cleave" : vary(last, "frost", "lunge");
        return d <= 2 ? "sweep" : "pursuit";
      }
      if (d > 7) return last === "grey" || sees.burning ? "lunge" : "grey";
      if (last === "crown") {
        if (raging && d <= 3 && !sees.behind) return d <= 2 ? vary(last, "cold", "cold", "cleave") : "cold";
        if (raging && d > 3) return "frost";
        if (!sees.burning && !sees.recent?.includes("grey")) return "grey";
      }
      return d <= 2 ? "cleave" : "lunge";
    },
  },
  sunSentinel: {
    moves: {
      volley: { shape: "mark", windup: 1.6, radius: 1, damage: 22, colour: 0xff753c, then: "crossfire" },
      crossfire: { shape: "mark", windup: 1.2, radius: 1, damage: 18, colour: 0xff753c, recover: 1.8 },
      thrust: { shape: "line", windup: 0.9, tiles: 6, width: 1, speed: 22, damage: 38, past: 2 },
      pivot: { shape: "front", windup: 0.85, radius: 2, damage: 24, then: "sunburst" },
      bash: { shape: "front", windup: 0.6, radius: 1, damage: 26, then: "rebash" },
      rebash: { shape: "front", windup: 0.4, radius: 1, damage: 17, then: "sunburst" },
      sunburst: { shape: "ring", windup: 1.4, inner: 2, radius: 4, damage: 32, colour: 0xffe080 },
      sunfire: { shape: "scatter", windup: 1.2, patches: 5, radius: 3, damage: 9, burn: 3, tick: 0.5, colour: 0xffd040, then: "thrust" },
      lance: { shape: "line", windup: 0.8, tiles: 6, width: 1, speed: 22, damage: 38, past: 2, then: "back" },
      back: { shape: "line", windup: 0.8, tiles: 6, width: 1, speed: 22, damage: 32, past: 2, recover: 1.6 },
      flare: { shape: "self", windup: 0.7, radius: 3, damage: 26, colour: 0xffe080 },
      dawn: { shape: "wave", windup: 1.0, radius: 7, speed: 8, damage: 29, colour: 0xffe080 },
      jab: { shape: "front", windup: 0.65, radius: 1, damage: 22, then: "rejab" },
      rejab: { shape: "front", windup: 0.4, radius: 1, damage: 18, then: "rise" },
      rise: { shape: "mark", windup: 1.0, radius: 1, damage: 32, leap: true, recover: 1.8 },
    },
    answer: "bash",
    flurry: "jab",
    recover: 1.4,
    rage: { at: 0.35, haste: 0.6, opener: "flare", bare: true },
    shield(attack, front, recovering, heavy) {
      const guarded = front && !recovering;
      const share = !front ? 1.5 : guarded ? 0.15 : 1;
      return { damage: Math.max(1, Math.round(attack * share)), guarded, pressure: guarded && heavy ? 7 : 0 };
    },
    stagger: 20,
    pick(d, last, raging, sees) {
      if (!sees.burning && !sees.recent?.includes("crossfire") &&
          ((!last && d >= 3) || last === "sunburst" || last === "dawn")) return "volley";
      if (d > 6) {
        if (raging && d <= 7 && last !== "dawn") return "dawn";
        return sees.burning || last === "thrust" ? null : "sunfire";
      }
      if (raging) {
        if (d <= 3 && last !== "flare" && (sees.behind || last === "back")) return "flare";
        if (last === "back") return "dawn";
        return last === "flare" && d <= 2 ? vary(last, "lance", "pivot") : "lance";
      }
      if (last === "sunburst") return "thrust";
      if (sees.behind && d <= 2 && !sees.recent?.includes("pivot")) return "pivot";
      if (d <= 1) return "bash";
      if (d <= 4 && last === "thrust") return "sunburst";
      if (last === "thrust" && !sees.burning && !sees.recent?.includes("sunfire")) return "sunfire";
      return "thrust";
    },
  },
};
