// A land's map surveyed for what a builder misses by eye: ground nobody reaches, buildings that stand badly, stairs
// under higher ground, woods sunk in a table, ruled edges. `pnpm area` reports it; the area tests hold every land to it.
import type { AreaMap } from "./areas.ts";
import { cellKey, islandInUse, stepsFrom, useIsland, type Cell } from "./island.ts";

/** A map tile's height: 0 water, 1 lowland and its woods, up to 5; a stair counts as its table's. */
export function height(ch: string | undefined): number {
  if (!ch) return 0;
  return "5()".includes(ch) ? 5 : "4{}".includes(ch) ? 4 : "^[]".includes(ch) ? 3 : "#<>%".includes(ch) ? 2 : ".T".includes(ch) ? 1 : 0;
}

/** Open ground of a height, not a cliff's foot: what a door or a wall's foot can stand on. */
function flat(rows: readonly string[], c: number, r: number): boolean {
  return ".#^45".includes(rows[r]?.[c] ?? "~") && height(rows[r - 1]?.[c]) <= height(rows[r]?.[c]);
}

/**
 * Whether a house two wide stands well with its base at (c, r): its own ground a tile round it, no cliff face over the
 * row behind, its door on open ground; `taken` holds tiles other things stand on.
 */
export function standsWell(rows: readonly string[], c: number, r: number, taken: ReadonlySet<string> = new Set()): boolean {
  const own = height(rows[r]?.[c]);
  if (own < 1 || rows[r]?.[c] === "T") return false;
  for (let dc = -1; dc <= 2; dc++) {
    if (height(rows[r - 2]?.[c + dc]) > own || height(rows[r - 1]?.[c + dc]) !== own || !flat(rows, c + dc, r - 1)) return false;
    for (const dr of [0, 1]) if (height(rows[r + dr]?.[c + dc]) !== own || !flat(rows, c + dc, r + dr) || taken.has(`${c + dc},${r + dr}`)) return false;
  }
  return true;
}

const HOUSE = /^house[123]$/;

/** Houses that stand badly, by the rule `standsWell` keeps. */
export function illSeated(m: AreaMap): Cell[] {
  return m.props.filter((p) => HOUSE.test(p.art) && !standsWell(m.island.rows, Math.round(p.col), Math.round(p.row))).map((p) => ({ col: Math.round(p.col), row: Math.round(p.row) }));
}

/** Walked from `from`, skipping `shut`, and with `m` across its ways from one spot of it to another of the same name
 *  (a ladder, a tower stair). Run with the map's island in use. */
export function walked(from: Cell, shut: ReadonlySet<number> = new Set(), m?: Pick<AreaMap, "exits" | "area">): Set<number> {
  const seen = new Set([cellKey(from)]);
  const queue = [from];
  const ways = (m?.exits ?? []).filter((e) => e.to === m!.area);
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    const across = ways.filter((e) => Math.max(Math.abs(e.at.col - here.col), Math.abs(e.at.row - here.row)) <= 1).flatMap((e) => ways.filter((o) => o.name === e.name && o !== e).map((o) => o.at));
    for (const n of [...stepsFrom(here), ...across]) {
      if (seen.has(cellKey(n)) || shut.has(cellKey(n))) continue;
      seen.add(cellKey(n));
      queue.push(n);
    }
  }
  return seen;
}

/** Each patch of raised ground no walk from the entry reaches: its height, its size and a tile of it. */
export function unreached(m: AreaMap): { height: number; size: number; at: Cell }[] {
  const was = islandInUse();
  useIsland(m.island);
  const seen = walked(m.entry, new Set(), m);
  const rows = m.island.rows;
  const stand = (c: number, r: number): boolean => "#^45".includes(rows[r]?.[c] ?? "~") && flat(rows, c, r) && !seen.has(cellKey({ col: c, row: r }));
  const done = new Set<string>();
  const out: { height: number; size: number; at: Cell }[] = [];
  rows.forEach((line, r) =>
    [...line].forEach((_, c) => {
      if (!stand(c, r) || done.has(`${c},${r}`)) return;
      const patch: Cell[] = [{ col: c, row: r }];
      done.add(`${c},${r}`);
      for (let i = 0; i < patch.length; i++) {
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const [x, y] = [patch[i]!.col + dc, patch[i]!.row + dr];
          if (done.has(`${x},${y}`) || !stand(x, y) || height(rows[y]![x]) !== height(rows[r]![c])) continue;
          done.add(`${x},${y}`);
          patch.push({ col: x, row: y });
        }
      }
      out.push({ height: height(rows[r]![c]), size: patch.length, at: { col: c, row: r } });
    }),
  );
  useIsland(was);
  return out;
}

/** Stairs with their own table or water on the tile above, where every one of Lanternport's has lower ground. */
export function stairsUnderHigh(m: AreaMap): Cell[] {
  const rows = m.island.rows;
  const out: Cell[] = [];
  rows.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      if (!"<>[]{}()".includes(ch) || "<>[]{}()".includes(rows[r - 1]?.[c] ?? "")) return;
      const up = rows[r - 1]?.[c];
      if (up === "~" || height(up) >= height(ch)) out.push({ col: c, row: r });
    }),
  );
  return out;
}

/** Clumps of lowland woods ringed by raised ground: a pit cut into a table to hold trees. */
export function sunkWoods(m: AreaMap): { size: number; at: Cell }[] {
  const rows = m.island.rows;
  const done = new Set<string>();
  const out: { size: number; at: Cell }[] = [];
  rows.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      if (ch !== "T" || done.has(`${c},${r}`)) return;
      const clump: Cell[] = [{ col: c, row: r }];
      done.add(`${c},${r}`);
      let low = false;
      for (let i = 0; i < clump.length; i++) {
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const [x, y] = [clump[i]!.col + dc, clump[i]!.row + dr];
          const n = rows[y]?.[x] ?? "~";
          if (n !== "T") low ||= height(n) <= 1;
          else if (!done.has(`${x},${y}`)) (done.add(`${x},${y}`), clump.push({ col: x, row: y }));
        }
      }
      if (!low) out.push({ size: clump.length, at: { col: c, row: r } });
    }),
  );
  return out;
}

type Edge = { n: number; at: string };
/**
 * Straight edges between two grounds (wood, water, each height), per 100 land tiles. A run is an edge straight for
 * more than 4 tiles; a flat is one followed for 10 tiles that never leaves a 2-row band, a straight line cut into
 * one-tile teeth. Stairs and the padding are left out.
 */
export function edges(m: AreaMap) {
  const p = m.base === "rock" ? 0 : 3;
  const g = m.island.rows.slice(p, m.island.rows.length - p).map((l) => [...l.slice(p, l.length - p)].map((ch) => ("T~.#^456".includes(ch) ? ch : null)));
  const land = g.flat().filter((ch) => ch && ".#^456".includes(ch)).length;
  const runs: Edge[] = [], flats: Edge[] = [];
  const scan = (get: (i: number, j: number) => string | null | undefined, len: number, wid: number, across: boolean) => {
    const where = (i: number, j0: number, j1: number) => (across ? `rows ${i}/${i + 1}, cols ${j0}-${j1}` : `cols ${i}/${i + 1}, rows ${j0}-${j1}`);
    const cuts: { i: number; key: string }[][] = Array.from({ length: wid }, () => []);
    for (let i = 0; i < len - 1; i++) {
      let n = 0, pair = "";
      for (let j = 0; j <= wid; j++) {
        const [x, y] = [get(i, j), get(i + 1, j)];
        const k = x && y && x !== y ? x + y : "";
        if (k && j < wid) cuts[j]!.push({ i, key: [x, y].sort().join("") });
        if (k && k === pair) n++;
        else {
          if (n > 4) runs.push({ n, at: where(i, j - n, j - 1) });
          [n, pair] = [k ? 1 : 0, k];
        }
      }
    }
    // Follow each edge along, a row either way at each step, and mark every 10 tiles of it that keep to a 2-row band.
    const seen = new Set<string>();
    for (let j0 = 0; j0 < wid; j0++) {
      for (const s of cuts[j0]!) {
        if (seen.has(`${j0}:${s.i}`)) continue;
        const path = [s.i];
        for (let j = j0 + 1; j < wid; j++) {
          const next = cuts[j]!.find((c) => c.key === s.key && Math.abs(c.i - path[path.length - 1]!) <= 1 && !seen.has(`${j}:${c.i}`));
          if (!next) break;
          seen.add(`${j}:${next.i}`);
          path.push(next.i);
        }
        const band = (k: number, e: number) => Math.max(...path.slice(k, e)) - Math.min(...path.slice(k, e)) <= 1;
        for (let k = 0; k + 10 <= path.length; ) {
          if (!band(k, k + 10)) { k++; continue; }
          let e = k + 10;
          while (e < path.length && band(k, e + 1)) e++;
          flats.push({ n: e - k, at: where(Math.min(...path.slice(k, e)), j0 + k, j0 + e - 1) });
          k = e;
        }
      }
    }
  };
  const W = Math.max(...g.map((l) => l.length));
  scan((i, j) => g[i]?.[j], g.length, W, true);
  scan((i, j) => g[j]?.[i], W, g.length, false);
  const per = (xs: Edge[]) => +((100 * xs.reduce((s, x) => s + x.n, 0)) / land).toFixed(1);
  const longest = (xs: Edge[]) => xs.reduce((b, x) => (x.n > b.n ? x : b), { n: 0, at: "" });
  return { runs: per(runs), run: longest(runs), flats: per(flats), flat: longest(flats), all: [...runs, ...flats].sort((x, y) => y.n - x.n) };
}
