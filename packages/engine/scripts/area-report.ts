// An area map's report for whoever is building it: density against Lanternport's, runback from each way out to the
// nearest bonfire, foes within resting range of a fire, straight edges, and with --map the grid itself. In builder
// coordinates (play coordinates are these plus 3 on a padded map).
//   pnpm area greyfall               the numbers
//   pnpm area greyfall --map         and the map
//   pnpm area greyfall --png out.png the map as an image, a tile 4 pixels
//   pnpm area greyfall --edges       and its longest straight and flat edges
//   pnpm area greyfall --where       every way out, fire, boss, fog and lock, builder and play coordinates
//   pnpm area greyfall --audit       ground nobody reaches, houses standing badly, stairs under higher ground, sunk woods
//   pnpm area greyfall --boss troll  each charge of the boss's kit on its arena: how often the walls stop it, how far it runs
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { BOSS_KITS, FOES, MAPPED_AREAS, REST_CLEAR, areaMap, bossAim, cellKey, districtOf, edges, height, illSeated, isWalkable, stairsUnderHigh, stepsFrom, sunkWoods, tileDistance, unreached, useIsland, type AreaId, type Cell } from "../src/index.ts";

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

const e = edges(m);
const eb = edges(areaMap("harbour"));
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

const play = (c: Cell) => `${Math.round(c.col)},${Math.round(c.row)}`;
if (process.argv.includes("--where")) {
  const row = (what: string, c: Cell) => console.log(`  ${what.padEnd(28)} ${at(c).padEnd(9)} play ${play(c)}`);
  for (const e of m.exits) row(`exit ${e.name}`, e.at);
  for (const f of m.fires) row("fire", f);
  for (const b of m.bosses) row(`boss ${b.name}`, b);
  for (const a of m.arenas ?? []) a.gate.forEach((g, i) => i === 0 && row(`fog of ${a.boss} (${a.gate.length})`, g));
  for (const l of m.locks ?? []) row(`lock ${l.name}`, l.cells[0]!);
}

if (process.argv.includes("--audit")) {
  const list = (what: string, xs: string[]) => console.log(`${what}: ${xs.length ? xs.join("  ") : "none"}`);
  list("unreached ground", unreached(m).map((u) => `${u.size} at height ${u.height} by ${at(u.at)}`));
  list("houses standing badly", illSeated(m).map(at));
  list("stairs under higher ground", stairsUnderHigh(m).map(at));
  list("sunk woods", sunkWoods(m).map((w) => `${w.size} by ${at(w.at)}`));
}

const boss = process.argv[process.argv.indexOf("--boss") + 1];
if (process.argv.includes("--boss") && boss) {
  const kit = BOSS_KITS[boss];
  const home = m.dwellers.find((d) => d.kind === boss);
  const arena = (m.arenas ?? []).find((a) => a.boss === boss);
  if (!kit || !home) console.log(`no ${boss} on ${id}`);
  else {
    useIsland(m.island);
    const room = districtOf(m, Math.round(home.col), Math.round(home.row))?.name;
    const fallen = new Set((arena?.shifts ?? []).flatMap((s) => s.fall ?? []).map((c) => `${c.col},${c.row}`));
    const cells: Cell[] = [];
    m.island.rows.forEach((l, r) => [...l].forEach((_, c) => districtOf(m, c, r)?.name === room && isWalkable(c, r) && cells.push({ col: c, row: r })));
    for (const shifted of fallen.size ? [false, true] : [false]) {
      const open = (c: Cell) => isWalkable(c.col, c.row) && !(shifted && fallen.has(`${c.col},${c.row}`));
      const here = cells.filter(open);
      for (const [name, move] of Object.entries(kit.moves).filter(([, mv]) => mv.shape === "line")) {
        let [tries, stopped, run] = [0, 0, 0];
        for (const a of here) for (const b of here) {
          const d = tileDistance(a, b);
          if (d < 2 || d > (move.tiles ?? 6)) continue;
          const line = bossAim({ ...move, width: 1 }, a, b, open);
          tries++;
          run += line.length;
          if (line.length < Math.min(move.tiles ?? 0, d + (move.past ?? Infinity))) stopped++;
        }
        console.log(`${boss} ${name}${shifted ? " after its shift" : ""}: ${here.length} tiles of ${room}, stopped by a wall ${tries ? Math.round((100 * stopped) / tries) : 0}% of ${tries}, mean run ${(run / Math.max(1, tries)).toFixed(1)}`);
      }
    }
  }
}

const out = process.argv[process.argv.indexOf("--png") + 1];
if (process.argv.includes("--png") && out) {
  // Water, woods and each height, darker below; buildings red, props orange, folk magenta, fires yellow, ways out cyan.
  const tone: Record<string, number[]> = { "~": [40, 70, 110], T: [30, 70, 40], "%": [40, 90, 50], 1: [150, 160, 110], 2: [120, 140, 80], 3: [170, 150, 100], 4: [200, 180, 130], 5: [235, 220, 180] };
  const rows = m.island.rows.map((l) => [...l].map((ch) => tone[ch] ?? tone[String(height(ch))] ?? [255, 255, 255]));
  const mark = (c: Cell, rgb: number[]) => {
    const r = rows[Math.round(c.row)];
    if (r?.[Math.round(c.col)]) r[Math.round(c.col)] = rgb;
  };
  for (const p of m.props) mark(p, BUILDINGS.has(p.art) ? [200, 40, 40] : [240, 140, 40]);
  for (const d of m.dwellers) if (!d.when) mark(d, [255, 0, 255]);
  for (const f of m.fires) mark(f, [255, 255, 0]);
  for (const e of m.exits) mark(e.at, [0, 255, 255]);
  const k = 4;
  const [w, h] = [rows[0]!.length * k, rows.length * k];
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(rows[Math.floor(y / k)]![Math.floor(x / k)]!, y * (w * 3 + 1) + 1 + x * 3);
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 0xff]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
  writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
  console.log(`map drawn to ${out}`);
}
