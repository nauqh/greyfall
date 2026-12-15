import { describe, expect, it } from "vitest";

import { AREAS, AREA_CODE, TIERS, atlasMap, shown, cellKey, isWalkable, stepsFrom, useIsland, type AreaId, type AtlasTier, type Cell, type TierId } from "../src/index.ts";

const map = atlasMap();
const code = Object.fromEntries(AREAS.map((a, i) => [a.id, AREA_CODE[i]])) as Record<AreaId, string>;
const areaOf = (tier: AtlasTier, c: Cell): string => tier.areaAt[c.row]?.[c.col] ?? "-";
const tierOf = (id: AreaId): AtlasTier => map.tiers[AREAS.find((a) => a.id === id)!.tier];

/** Every tile walkable from `from` on the tier in use, never stepping on `blocked`. */
function reach(from: readonly Cell[], blocked: ReadonlySet<number> = new Set()): Set<number> {
  const seen = new Set(from.map(cellKey));
  const queue = [...from];
  for (let i = 0; i < queue.length; i++) {
    for (const n of stepsFrom(queue[i]!)) {
      if (seen.has(cellKey(n)) || blocked.has(cellKey(n))) continue;
      seen.add(cellKey(n));
      queue.push(n);
    }
  }
  return seen;
}

/** A walkable tile of an area, near its label. */
function heart(id: AreaId): Cell {
  const a = AREAS.find((x) => x.id === id)!;
  const tier = map.tiers[a.tier];
  useIsland(tier.island);
  for (let d = 0; d < 14; d++) {
    for (let dr = -d; dr <= d; dr++) {
      for (let dc = -d; dc <= d; dc++) {
        const c = { col: a.label.col + dc, row: a.label.row + dr };
        if (isWalkable(c.col, c.row) && areaOf(tier, c) === code[id]) return c;
      }
    }
  }
  throw new Error(`no ground in ${id}`);
}

const gateCells = (tier: AtlasTier, except: readonly string[] = []) => new Set(tier.gates.filter((g) => !except.includes(g.id)).flatMap((g) => g.cells.map(cellKey)));

/** Areas reachable from `start`, walking each tier and riding lifts the way they go. */
function world(start: AreaId, opened = false): Set<AreaId> {
  const got = new Set<AreaId>();
  const queue: { tier: TierId; at: Cell }[] = [{ tier: tierOf(start).id, at: heart(start) }];
  const done = new Set<string>();
  while (queue.length > 0) {
    const { tier, at } = queue.shift()!;
    const k = `${tier}:${cellKey(at)}`;
    if (done.has(k)) continue;
    done.add(k);
    const t = map.tiers[tier];
    useIsland(t.island);
    const seen = reach([at]);
    for (const a of AREAS) if (a.tier === tier && seen.has(cellKey(heart(a.id)))) got.add(a.id);
    useIsland(t.island);
    for (const l of map.lifts) {
      // A drop goes down only; a shortcut goes down, and once opened, up too.
      const down = l.up.tier === tier && seen.has(cellKey(l.up.at));
      const up = l.down.tier === tier && seen.has(cellKey(l.down.at)) && (l.kind === "lift" || (l.kind === "shortcut" && opened));
      if (down) queue.push({ tier: l.down.tier, at: l.down.at });
      if (up) queue.push({ tier: l.up.tier, at: l.up.at });
    }
  }
  return got;
}


describe("the atlas's tiers", () => {
  it("lie on one grid, a tile for a tile", () => {
    for (const id of TIERS) {
      const t = map.tiers[id];
      expect(t.island.rows).toHaveLength(80);
      expect(t.areaAt.map((l) => l.length)).toEqual(t.island.rows.map((l) => l.length));
    }
  });

  it("reaches every cavern from the Landing without surfacing", () => {
    const start = heart("landing");
    useIsland(map.tiers.below.island);
    const seen = reach([start]);
    for (const a of AREAS.filter((a) => a.tier === "below")) expect(seen.has(cellKey(heart(a.id))), a.id).toBe(true);
  });

  it.each(TIERS)("%s: joins its areas only at gates, and each gate joins the two it names", (id) => {
    const t = map.tiers[id];
    const mine = AREAS.filter((a) => a.tier === id);
    const hearts = new Map(mine.map((a) => [a.id, heart(a.id)]));
    useIsland(t.island);
    for (const a of mine) {
      const seen = reach([hearts.get(a.id)!], gateCells(t));
      for (const b of mine) if (b !== a) expect(seen.has(cellKey(hearts.get(b.id)!)), `${a.id} reaches ${b.id} past the gates`).toBe(false);
    }
    for (const g of t.gates) {
      expect(g.cells.length, g.id).toBeGreaterThan(0);
      expect(reach([hearts.get(g.from)!], gateCells(t, [g.id])).has(cellKey(hearts.get(g.to)!)), g.id).toBe(true);
    }
  });

  it("joins the tiers only at lifts, each end standing where it says", () => {
    for (const l of map.lifts) {
      for (const end of [l.up, l.down]) {
        const t = map.tiers[end.tier];
        useIsland(t.island);
        expect(isWalkable(end.at.col, end.at.row), `${l.id} ${end.tier}`).toBe(true);
        expect(areaOf(t, end.at), `${l.id} ${end.tier}`).toBe(code[end.area]);
        // The two ends sit close on the grid: what is below a place is really below it.
      }
      expect(Math.abs(l.up.at.col - l.down.at.col) + Math.abs(l.up.at.row - l.down.at.row), l.id).toBeLessThanOrEqual(5);
      expect(TIERS.indexOf(l.up.tier), l.id).toBeLessThan(TIERS.indexOf(l.down.tier));
    }
  });

  it("is one world from the hub: every area of every tier, walking and riding the lifts the way they go", () => {
    expect([...world("harbour")].sort()).toEqual(AREAS.map((a) => a.id).sort());
  });

  it.each(TIERS)("%s: every height can be climbed to", (id) => {
    const t = map.tiers[id];
    const starts = AREAS.filter((a) => a.tier === id).map((a) => heart(a.id));
    useIsland(t.island);
    const all = reach(starts);
    t.island.rows.forEach((line, r) =>
      [...line].forEach((ch, c) => {
        if ("#^45".includes(ch) && isWalkable(c, r)) expect(all.has(cellKey({ col: c, row: r })), `${ch} at ${c},${r}`).toBe(true);
      }),
    );
    if (id === "surface") expect(t.island.rows.some((l) => l.includes("^"))).toBe(true);
  });

  it("shows a gated prop only while every when flag holds and no unless flag does", () => {
    const flags = new Set(["bullWon", "monkFreed"] as const);
    expect(shown({}, flags)).toBe(true);
    expect(shown({ when: "bullWon" }, flags)).toBe(true);
    expect(shown({ when: ["bullWon", "shellDead"] }, flags)).toBe(false);
    expect(shown({ unless: "shellDead" }, flags)).toBe(true);
    expect(shown({ when: "bullWon", unless: ["shellDead", "monkFreed"] }, flags)).toBe(false);
  });
});
