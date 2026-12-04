// An area map's report for whoever is building it: density against Lanternport's, runback from each way out to the
// nearest bonfire, foes within resting range of a fire, straight edges, and with --map the grid itself. In builder
// coordinates.
//   pnpm area greyfall          the numbers
//   pnpm area greyfall --map    and the map
//   pnpm area greyfall --edges  and its longest straight and flat edges
import { FOES, MAPPED_AREAS, REST_CLEAR, areaMap, cellKey, stepsFrom, tileDistance, useIsland, type AreaId } from "../src/index.ts";

const BUILDINGS = new Set(["archery", "barracks", "castle", "house1", "house2", "house3", "monastery", "tower", "watchtower", "goblinHut", "gnomeHut", "gnomeTower", "fishHut", "goldMine", "cave"]);

const id = process.argv[2] as AreaId;
if (!MAPPED_AREAS.includes(id)) {
  console.error(`usage: pnpm area <${MAPPED_AREAS.join("|")}> [--map]`);
  process.exit(1);
}

function density(a: AreaId) {
  const m = areaMap(a);
  const land = m.island.rows.join("").replace(/[~T%]/g, "").length;
  return {
    props: +((100 * m.props.length) / land).toFixed(1),
    buildings: m.props.filter((p) => BUILDINGS.has(p.art)).length,
    working: m.dwellers.filter((d) => d.act).length,
    trees: m.island.rows.join("").split("T").length - 1,
  };
}

const m = areaMap(id);
// A surface or sky map is padded three tiles by areaMap(); the underneath is not.
const pad = m.base === "rock" ? 0 : 3;
const at = (c: { col: number; row: number }) => `${Math.round(c.col - pad)},${Math.round(c.row - pad)}`;

const here = density(id);
const bar = density("harbour");
console.log(`${id}: ${here.props} props per 100 land tiles (Lanternport ${bar.props}), ${here.buildings} buildings (${bar.buildings}), ${here.working} folk at work (${bar.working}), ${here.trees} wooded tiles (${bar.trees})`);

type Edge = { n: number; at: string };
/**
 * Straight edges between two grounds (wood, water, each height), per 100 land tiles. A run is an edge straight for
 * more than 4 tiles; a flat is one followed for 10 tiles that never leaves a 2-row band, a straight line cut into
 * one-tile teeth. Stairs and the padding are left out.
 */
function edges(a: AreaId) {
  const m = areaMap(a);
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
const e = edges(id);
const eb = edges("harbour");
console.log(`edges: straight ${e.runs} per 100 land tiles, longest ${e.run.n} (Lanternport ${eb.runs}, ${eb.run.n}); flat ${e.flats}, longest ${e.flat.n} (${eb.flats}, ${eb.flat.n})`);
if (process.argv.includes("--edges")) for (const x of e.all.slice(0, 20)) console.log(`  ${x.n} at ${x.at}`);

useIsland(m.island);
const dist = new Map<number, number>();
const queue = m.fires.map((f) => (dist.set(cellKey(f), 0), f));
for (let i = 0; i < queue.length; i++) {
  for (const n of stepsFrom(queue[i]!)) {
    if (dist.has(cellKey(n))) continue;
    dist.set(cellKey(n), dist.get(cellKey(queue[i]!))! + 1);
    queue.push(n);
  }
}
// An exit or a fire is often a tile off the walkable ground: take the nearest step beside it.
const runback = (c: { col: number; row: number }) => Math.min(...[-1, 0, 1].flatMap((dr) => [-1, 0, 1].map((dc) => dist.get(cellKey({ col: c.col + dc, row: c.row + dr })) ?? Infinity)));
let far = { d: 0, at: "" };
m.island.rows.forEach((line, row) => [...line].forEach((_, col) => {
  const d = dist.get(cellKey({ col, row }));
  if (d !== undefined && d > far.d) far = { d, at: at({ col, row }) };
}));
console.log(`fires: ${m.fires.map(at).join("  ")}`);
console.log(`runback: ${m.exits.map((e) => `${e.name} ${runback(e.at)}`).join(", ")}; farthest tile ${far.d} at ${far.at}`);

// Not a fault on its own: a fire with foes this near must be cleared before it can be rested at.
for (const f of m.fires) {
  const near = m.dwellers.filter((d) => FOES[d.kind] && [d, d.to ?? d].some((c) => tileDistance(c, f) <= REST_CLEAR));
  if (near.length) console.log(`foes within ${REST_CLEAR} of the fire at ${at(f)}: ${near.map((d) => `${d.kind} ${at(d)}${d.to ? `->${at(d.to)}` : ""}`).join(", ")}`);
}

if (process.argv.includes("--map")) {
  // Ground by height (. # ^ 4 5, ~ water, T wood, stairs as drawn); over it H a building, p a prop, @ a folk, F a fire,
  // E a way out. The ruler counts builder columns.
  const grid = m.island.rows.map((l) => [...l]);
  const mark = (c: { col: number; row: number }, ch: string) => {
    const [x, y] = [Math.round(c.col), Math.round(c.row)];
    if (grid[y]?.[x] !== undefined) grid[y]![x] = ch;
  };
  for (const p of m.props) mark(p, BUILDINGS.has(p.art) ? "H" : "p");
  for (const d of m.dwellers) if (!d.when) mark(d, "@");
  for (const f of m.fires) mark(f, "F");
  for (const e of m.exits) mark(e.at, "E");
  const cols = grid[0]!.length;
  console.log("     " + Array.from({ length: cols - pad }, (_, i) => (i % 10 === 0 ? String((i / 10) % 10) : " ")).join(""));
  for (let r = pad; r < grid.length - pad; r++) console.log(String(r - pad).padStart(4) + " " + grid[r]!.slice(pad, cols - pad).join(""));
}
