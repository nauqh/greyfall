/**
 * Area maps: each area of the atlas as a large map of its own, the camera
 * kept inside it. Its exits run off its edges to the areas beside it, and
 * its lifts go up or down a tier. Built with the atlas's tier builder, so
 * the same terrain, placement and checks hold: natural relief where the
 * land is wild, authored blocks where it is built, like a fortress.
 */

import { AREA_CODE, AREAS, footprint, noise, solidCells, tierBuilder as anyTier, type AreaId, type AtlasTier, type Dweller, type Placed, type GateKind, type LiftKind } from "./atlas.ts";
import { FOES } from "./hero.ts";
import { islandInUse, useIsland, type Cell } from "./island.ts";
import { makeRng, type Rng } from "./rng.ts";
import { standsWell } from "./survey.ts";


/** A way out of an area: off an edge to another area, or a lift up or down. */
export interface AreaExit {
  to: AreaId;
  name: string;
  kind: GateKind | LiftKind;
  /** Where it is, on this map. */
  at: Cell;
  /** A boss's kind: the way stays shut while it lives. */
  guard?: string;
  /** Its guard holds it even once a bonfire past it is lit: the land beyond has another way in, and its own side is shut too. */
  held?: boolean;
  /** A world flag: shut from this side until it has happened, as a shortcut opened from the far side. */
  shut?: string;
  /** A world flag set by going through it: the far side's way back opens, as a ladder kicked down. */
  opens?: string;
  /** Its way to the map's edge is a track, not paved. */
  unpaved?: boolean;
  /** Bosses' kinds: shut until every key those bosses drop is carried. */
  keys?: readonly string[];
  /** Its keys are the crown's pieces, and what turns the hero back is the cold, not a lock. */
  crown?: boolean;
  /** Where a traveller come through it stands, when not on it: a way out just past a table's edge lands them on top. */
  arrive?: Cell;
}

/** The four lords who hold a piece of the old kings' crown past the Ember Bull: the Grey Keep opens to all four. */
export const LORDS: readonly string[] = ["barrowKing", "weaver", "oldBamboo", "sunSentinel"];

/** Whether the bonfires carry the hero from one to another, after Dark Souls' Lordvessel: only once a piece of the
 *  crown, any of the five, is won. Until then the roads and the shortcuts are the way. */
export function firesCarry(slain: Iterable<string>): boolean {
  return [...slain].some((k) => k === "minotaur" || LORDS.includes(k));
}

/** A quarter of an area with its own ground, dressing and name on the land. */
export interface District {
  name: string;
  /** Where its name sits, and the seed its ground grows from. */
  at: Cell;
  /** Tileset colour by height, lowland first; the last carries on up. */
  palette: readonly number[];
  /** The atlas area whose trees, rocks and bones it is dressed like. */
  dress: AreaId;
  /** The heights it takes, so its colour follows the cliffs; any height when unset. */
  levels?: readonly number[];
  /** In an area map, how thick its high ground is with trees, 0 to 1; the area's own when unset. */
  trees?: number;
  /** Its trees grow in clumps of pine and birch with stumps among them, as the pack draws a worked wood. */
  groves?: boolean;
  /** How thick its ground is with bushes and rocks, against the area's own; 1 when unset. */
  decor?: number;
  /** Radius of the open clearing round its seed in a maze; 6 when unset. */
  clearing?: number;
  /** Ground it owns outright, instead of growing from its seed. */
  box?: { x: number; y: number; w: number; h: number };
  /** A planted field: its ground is drawn in crop rows, not strewn with bushes and rocks. */
  crops?: boolean;
  /** Its high ground keeps its own dark shades, where a height otherwise reads a shade lighter than the ground below. */
  gloom?: boolean;
  /** The area it was before it was grown onto this one: walking into it counts as reaching that place (`keepReached`). */
  ward?: string;
  /** How much harder its rank and file stand than the area's own weight says (AREA_WEIGHT). */
  weight?: number;
}

/** A boss room: fog across `gate`, crossed with E from outside to `inside`, shut behind until the `boss` kind falls.
 *  `bell`: a bell in it that a swing beside rings. `shifts`: how the room changes mid-fight, each once a fight, once the
 *  boss is at or below `at` of its health: its `fall` cells give way, its `rise` cells fill with rubble that stops a
 *  charge as a wall does, `hurt` to whoever stands on either then, `say` over the boss. */
export interface Arena {
  boss: string;
  gate: Cell[];
  inside: Cell;
  bell?: Cell;
  shifts?: { at: number; fall?: Cell[]; rise?: Cell[]; hurt?: number; say?: string }[];
}

/** A district's index as one character of `districtAt`: room for a whole hill of quarters. */
const QUARTER = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export interface AreaMap extends AtlasTier {
  area: AreaId;
  /** Regions sharing one play grid, with saves still relative to each original map. */
  regions?: AreaId[];
  /** Where the camera opens, and where a traveller arrives. */
  entry: Cell;
  exits: AreaExit[];
  districts: District[];
  /** The district each tile belongs to, one QUARTER character a tile, "-" for water. */
  districtAt: string[];
  /** Raised bridge decks, drawn in their own colour. */
  decks: (Cell & { planks?: "north" | "east" })[];
  /** Draws its roads as streets in the road colour: a town's, where a way should read as a way. */
  streets?: boolean;
  /** Notes left on the ground, after the Souls games' messages: read with E. */
  notes?: Note[];
  /** Its boss rooms, one to each boss that keeps a way of it. */
  arenas?: Arena[];
  /** Ways shut until a boss's key is carried: `key` is the boss kind that drops it; `flag`, a world flag that opens it too.
   *  With `from`, a shortcut: no key, unbarred for good with E from the side nearer `from`, setting `flag`. With
   *  `lever`, a heap of boulders opened for good from somewhere else: E there (`verb` on the prompt) sets `flag`, and the
   *  camera goes to watch them tumble off. `until` says, on the prompt, what sets a `flag` won in another land. */
  locks?: { guard?: string; key?: string; crown?: readonly string[]; name: string; cells: Cell[]; flag?: string; until?: string; from?: Cell; lever?: { at: Cell; verb: string } }[];
}

export interface Note {
  at: Cell;
  text: string;
}

/**
 * Diablo-style ground for finish(): woods everywhere but winding corridors,
 * a randomized depth-first tree over a jittered grid of waypoints with a few
 * extra links for loops, small clearings at some waypoints, and the rooms.
 */
function maze(t: Builder, rng: Rng, rooms: readonly { at: Cell; r: number }[], cell = 11): (c: number, r: number) => boolean {
  const [cols, rows] = [t.grid[0]!.length, t.grid.length];
  const open = new Set<number>();
  const ragged = noise(`maze:${rng.int(1_000_000)}`, 3);
  const stamp = (x: number, y: number, rad: number): void => {
    for (let dr = -Math.ceil(rad); dr <= rad; dr++) for (let dc = -Math.ceil(rad); dc <= rad; dc++) if (dc * dc + dr * dr <= rad * rad) open.add((y + dr) * cols + x + dc);
  };
  const gw = Math.floor(cols / cell);
  const gh = Math.floor(rows / cell);
  const node: (Cell | null)[] = [];
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      const p = { col: i * cell + 2 + rng.int(cell - 3), row: j * cell + 2 + rng.int(cell - 3) };
      node.push(t.at(p.col, p.row) === "~" ? null : p);
    }
  }
  const near = (k: number): number[] =>
    [k % gw > 0 ? k - 1 : -1, k % gw < gw - 1 ? k + 1 : -1, k - gw, k + gw].filter((n) => n >= 0 && n < node.length && node[n]);
  const linked = new Set<number>();
  const edges: [number, number][] = [];
  node.forEach((p, k0) => {
    if (!p || linked.has(k0)) return;
    const stack = [k0];
    linked.add(k0);
    while (stack.length > 0) {
      const k = stack[stack.length - 1]!;
      const free = near(k).filter((n) => !linked.has(n));
      if (free.length === 0) {
        stack.pop();
        continue;
      }
      const n = free[rng.int(free.length)]!;
      linked.add(n);
      edges.push([k, n]);
      stack.push(n);
    }
  });
  node.forEach((p, k) => p && near(k).forEach((n) => n > k && rng.next() < 0.12 && edges.push([k, n])));
  for (const [ka, kb] of edges) {
    const [a, b] = [node[ka]!, node[kb]!];
    const steps = Math.ceil(Math.hypot(b.col - a.col, b.row - a.row) * 2);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(a.col + ((b.col - a.col) * i) / steps);
      const y = Math.round(a.row + ((b.row - a.row) * i) / steps);
      stamp(x, y, 0.9 + ragged(x, y) * 0.5);
    }
  }
  for (const p of node) if (p && rng.next() < 0.18) stamp(p.col, p.row, 1.8 + rng.next() * 1.0);
  for (const room of rooms) {
    for (let r = Math.floor(room.at.row - room.r); r <= room.at.row + room.r; r++) {
      for (let c = Math.floor(room.at.col - room.r - 3); c <= room.at.col + room.r + 3; c++) {
        if (Math.hypot(c - room.at.col, (r - room.at.row) * 1.3) < room.r + ragged(c, r) * 2.5) open.add(r * cols + c);
      }
    }
  }
  return (c, r) => open.has(r * cols + c);
}

/** Each tile of a ragged ellipse, its rim wandered by noise. */
function ragged(seed: string, cx: number, cy: number, rx: number, ry: number, each: (c: number, r: number) => void): void {
  const rim = noise(`${seed}:${cx},${cy}`, 3);
  for (let r = Math.floor(cy - ry - 1); r <= cy + ry + 1; r++) {
    for (let c = Math.floor(cx - rx - 1); c <= cx + rx + 1; c++) {
      if (((c - cx) / rx) ** 2 + ((r - cy) / ry) ** 2 <= 1 + rim(c, r) * 0.35) each(c, r);
    }
  }
}

/** A lake: a ragged ellipse of water. */
function lake(t: Builder, cx: number, cy: number, rx: number, ry: number): void {
  ragged("lake", cx, cy, rx, ry, (c, r) => t.pond(c, r, 1, 1));
}

/** A still pool on open floor, ragged as a lake's shore; rock and paths round it stay. */
function pool(t: Builder, cx: number, cy: number, rx: number, ry: number): void {
  ragged("pool", cx, cy, rx, ry, (c, r) => t.at(c, r) === "." && !t.paths.has(`${c},${r}`) && t.pond(c, r, 1, 1));
}

/** A cavern's chamber: a ragged ellipse of floor, no straight wall to it. */
function chamber(t: Builder, a: AreaId, cx: number, cy: number, rx: number, ry: number): void {
  ragged("chamber", cx, cy, rx, ry, (c, r) => t.ground(a, c, r, 1, 1));
}

/** One cellular-automaton pass over a cavern: a spur of floor nearly walled in fills, a nub of rock nearly ringed by floor wears away. */
function erode(t: Builder, a: AreaId): void {
  const [cols, rows] = [t.grid[0]!.length, t.grid.length];
  const floor = (c: number, r: number) => t.at(c, r) === ".";
  const flips: [number, number, boolean][] = [];
  for (let r = 2; r < rows - 2; r++) {
    for (let c = 2; c < cols - 2; c++) {
      let n = 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && floor(c + dc, r + dr)) n++;
      if (floor(c, r) && n <= 2) flips.push([c, r, false]);
      else if (t.at(c, r) === "%" && n >= 6) flips.push([c, r, true]);
    }
  }
  for (const [c, r, open] of flips) {
    if (open) t.ground(a, c, r, 1, 1);
    else (t.grid[r]![c] = "%"), (t.area[r]![c] = -1);
  }
}

/** A passage worn through rock along a bending line, wandering between about three and five tiles wide. */
function burrow(t: Builder, a: AreaId, points: readonly (readonly [number, number])[], rad = 2): void {
  const wander = noise(`burrow:${points[0]}`, 2);
  for (let i = 1; i < points.length; i++) {
    const [[x0, y0], [x1, y1]] = [points[i - 1]!, points[i]!];
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let s = 0; s <= steps; s++) {
      const [x, y] = [x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps];
      const k = rad + wander(x, y) * 0.6;
      for (let r = Math.floor(y - k); r <= y + k; r++) for (let c = Math.floor(x - k); c <= x + k; c++) if ((c - x) ** 2 + (r - y) ** 2 <= k * k) t.ground(a, c, r, 1, 1);
      t.paths.add(`${Math.round(x)},${Math.round(y)}`);
    }
  }
}

/** Streets paved on the lowland only: up on a terrace a road reads painted on, so there its way stays bare ground. */
function lowStreets(tier: AtlasTier): AtlasTier {
  return { ...tier, roads: tier.roads.filter((c) => tier.island.rows[c.row]?.[c.col] === ".") };
}

/** Underground, the maze's woods are rock: a wall tile becomes standing stone wherever its south face lands on more wall, a fringe of rubble left at its foot. */
function stone(tier: AtlasTier): AtlasTier {
  // Never a face on the ground a building keeps round it, though that ground be woods.
  const kept = new Set(tier.props.flatMap((p) => footprint(p, true).map((c) => `${c.col},${c.row}`)));
  const shut = (c: number, r: number) => "T%~".includes(tier.island.rows[r]?.[c] ?? "%") && !kept.has(`${c},${r}`);
  // No trees grow down here: the rest of the woods is bare floor.
  const rows = tier.island.rows.map((l, r) => [...l].map((ch, c) => (ch === "T" ? (shut(c, r + 1) ? "%" : ".") : ch)).join(""));
  return { ...tier, island: { ...tier.island, rows } };
}

/** A one-row notch under a cliff with its own height again below it is all cliff face and no ground, which the tileset
 *  cannot draw: it fills with the ground below, which the cliff then stands on, as in the Tiny Swords tilemap guide. */
function unnotch(tier: AtlasTier): AtlasTier {
  const rows = tier.island.rows.map((l) => [...l]);
  const areaAt = tier.areaAt.map((l) => [...l]);
  const lv = (c: number, r: number) => heightOf(rows[r]?.[c] ?? "~");
  const ramp = (c: number, r: number) => "<>[]{}()".includes(rows[r]?.[c] ?? "~");
  for (let r = 1; r < rows.length - 1; r++) {
    for (let c = 0; c < rows[r]!.length; c++) {
      const up = lv(c, r - 1);
      if (up < 2 || lv(c, r) >= up || lv(c, r + 1) < up || ramp(c, r - 1) || ramp(c, r) || ramp(c, r + 1)) continue;
      rows[r]![c] = rows[r + 1]![c]!;
      areaAt[r]![c] = areaAt[r + 1]![c]!;
    }
  }
  return { ...tier, island: { ...tier.island, rows: rows.map((l) => l.join("")) }, areaAt: areaAt.map((l) => l.join("")) };
}

/** A passage through rock along a bending line of points; three wide, as the top row under rock is a cliff face. */
function tunnel(t: Builder, points: readonly (readonly [number, number])[], width = 3): void {
  for (let i = 1; i < points.length; i++) t.bridge({ col: points[i - 1]![0], row: points[i - 1]![1] }, { col: points[i]![0], row: points[i]![1] }, width);
}

/** A tunnel's three rows carried through the map's frame column at `col` (0 or the last), so it runs off the edge
 *  instead of ending at a cap of rock; the builder keeps its own frame shut. */
function openEdge(t: Builder, col: number, row: number): void {
  // The area of the first ground in from the edge: a tunnel's own carved tiles carry none yet.
  const step = col === 0 ? 1 : -1;
  let own = -1;
  for (let c = col + step; own < 0 && c >= 0 && c < t.area[row]!.length; c += step) own = t.area[row]![c]!;
  for (let r = row - 1; r <= row + 1; r++) {
    t.grid[r]![col] = ".";
    t.area[r]![col] = own;
    t.paths.add(`${col},${r}`);
  }
}

/** A tunnel with alcoves cut into its walls every few tiles, side to side, the dead laid in some and a torch in one. */
function passage(t: Builder, rng: Rng, a: AreaId, points: readonly (readonly [number, number])[]): void {
  tunnel(t, points);
  let side = rng.next() < 0.5 ? 1 : -1;
  for (let i = 1; i < points.length; i++) {
    const [[x0, y0], [x1, y1]] = [points[i - 1]!, points[i]!];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const [nx, ny] = [-(y1 - y0) / len, (x1 - x0) / len];
    for (let d = 4; d < len - 3; d += 6 + Math.floor(rng.next() * 3)) {
      const [c, r] = [Math.round(x0 + ((x1 - x0) * d) / len + nx * side * 3), Math.round(y0 + ((y1 - y0) * d) / len + ny * side * 3)];
      t.blob(a, c, r, 2, 2);
      if (rng.next() < 0.6) t.prop(rng.next() < 0.75 ? "bones" : "skullSpike", c, r);
      side = -side;
    }
  }
}

/** Fallen rock in a chamber: single pillars scattered round its rim, its middle left open. */
function rubble(t: Builder, rng: Rng, cx: number, cy: number, rx: number, ry: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = rng.next() * Math.PI * 2;
    const d = 0.55 + rng.next() * 0.35;
    t.pillar(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), 1, 1);
  }
}

/** An avenue: trees in step along both sides of a road, `off` tiles out from it. */
function avenue(t: Builder, points: readonly (readonly [number, number])[], off = 2, step = 3): void {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    for (let d = 0; d <= len; d += step) {
      for (const side of [-1, 1]) {
        const c = Math.round(a[0] + ((b[0] - a[0]) * d) / len + nx * off * side);
        const r = Math.round(a[1] + ((b[1] - a[1]) * d) / len + ny * off * side);
        if (!t.roadSet.has(`${c},${r}`) && !t.paths.has(`${c},${r}`)) t.grove(c, r, 0.6, 0.6, 1);
      }
    }
  }
}

/**
 * A map afloat: `n` tiles of its sea or sky on every side, so the land never fills the frame,
 * and each exit at an edge carried out along a causeway to the new edge.
 */
/** A map moved `dc`, `dr` on a `W` by `H` grid, everything on it moved with it, open water round it. */
function shifted(m: AreaMap, dc: number, dr: number, W: number, H: number): AreaMap {
  const at = <T extends { col: number; row: number }>(c: T): T => ({ ...c, col: c.col + dc, row: c.row + dr });
  const grid = (rows: readonly string[], none: string): string[] => Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => rows[r - dr]?.[c - dc] ?? none).join(""));
  return {
    ...m,
    island: { ...m.island, rows: grid(m.island.rows, "~") },
    areaAt: grid(m.areaAt, "-"),
    districtAt: grid(m.districtAt, "-"),
    gates: m.gates.map((g) => ({ ...g, at: at(g.at), cells: g.cells.map(at) })),
    roads: m.roads.map(at),
    props: m.props.map(at),
    dwellers: m.dwellers.map((d) => ({ ...at(d), ...(d.to && { to: at(d.to) }) })),
    fires: m.fires.map(at),
    bosses: m.bosses.map(at),
    fences: m.fences.map(at),
    entry: at(m.entry),
    exits: m.exits.map((e) => ({ ...e, at: at(e.at), ...(e.arrive && { arrive: at(e.arrive) }) })),
    districts: m.districts.map((d) => ({ ...d, at: at(d.at), ...(d.box && { box: { ...d.box, x: d.box.x + dc, y: d.box.y + dr } }) })),
    decks: m.decks.map(at),
    ...(m.notes && { notes: m.notes.map((x) => ({ ...x, at: at(x.at) })) }),
    ...(m.arenas && { arenas: m.arenas.map((x) => ({ ...x, gate: x.gate.map(at), inside: at(x.inside), ...(x.bell && { bell: at(x.bell) }), ...(x.shifts && { shifts: x.shifts.map((y) => ({ ...y, ...(y.fall && { fall: y.fall.map(at) }), ...(y.rise && { rise: y.rise.map(at) }) })) }) })) }),
    ...(m.locks && { locks: m.locks.map((l) => ({ ...l, cells: l.cells.map(at), ...(l.from && { from: at(l.from) }), ...(l.lever && { lever: { ...l.lever, at: at(l.lever.at) } }) })) }),
  };
}

/**
 * A boss room grown onto its land, after the Souls games' rooms at a land's end: `room`'s cell (0, 0) laid at the
 * land's (`dc`, `dr`), the land moved down and right as far as the room reaches past its top or left. The room's
 * ground goes over the land's open water only, the ways between the two are dropped but those named in `keep`, which
 * stay as ways from one spot in the map to another of the same name (a ladder, a tower stair), and fog across `gate`
 * (the room's own cells) shuts the room while its boss lives. The room is built as the land's area.
 */
function annex(land: AreaMap, room: AreaMap, dc: number, dr: number, gate: readonly Cell[], keep: readonly string[] = [], as?: Pick<District, "ward" | "weight">): AreaMap {
  const size = (m: AreaMap): [number, number] => [m.island.rows[0]!.length, m.island.rows.length];
  const [[lw, lh], [rw, rh]] = [size(land), size(room)];
  const [ox, oy] = [Math.max(0, -dc), Math.max(0, -dr)];
  const [W, H] = [Math.max(lw, dc + rw) + ox, Math.max(lh, dr + rh) + oy];
  const a = shifted(land, ox, oy, W, H);
  // A room on its own grid is framed in woods to the edge: only a belt of them round its ground comes with it.
  const b = unframed(shifted(room, dc + ox, dr + oy, W, H));
  const code = land.areaAt.join("").replace(/-/g, "")[0]!;
  // A room's quarter sharing a name with one of the land's (its road in) becomes that one.
  const extra: District[] = [];
  const index = b.districts.map((d) => {
    const i = a.districts.findIndex((x) => x.name === d.name);
    return i >= 0 ? i : a.districts.length + extra.push({ ...d, ...as }) - 1;
  });
  const lay = (l: readonly string[], m: readonly string[], each: (ch: string, r: number, c: number) => string): string[] =>
    l.map((line, r) => [...line].map((ch, c) => (b.island.rows[r]![c] !== "~" && a.island.rows[r]![c] === "~" ? each(m[r]![c]!, r, c) : ch)).join(""));
  const at = (c: Cell): Cell => ({ col: c.col + dc + ox, row: c.row + dr + oy });
  return {
    ...a,
    island: { ...a.island, rows: lay(a.island.rows, b.island.rows, (ch) => ch) },
    areaAt: lay(a.areaAt, b.areaAt, () => code),
    districtAt: lay(a.districtAt, b.districtAt, (ch) => (ch === "-" ? ch : QUARTER[index[QUARTER.indexOf(ch)]!]!)),
    gates: [...a.gates, ...b.gates],
    roads: [...a.roads, ...b.roads],
    props: [...a.props, ...b.props],
    dwellers: [...a.dwellers, ...b.dwellers],
    fires: [...a.fires, ...b.fires],
    bosses: [...a.bosses, ...b.bosses.map((x) => ({ ...x, area: land.area }))],
    fences: [...a.fences, ...b.fences],
    exits: [...a.exits, ...b.exits].filter((e) => e.to !== land.area || keep.includes(e.name)),
    districts: [...a.districts, ...extra],
    decks: [...a.decks, ...b.decks],
    notes: [...(a.notes ?? []), ...(b.notes ?? [])],
    locks: [...(a.locks ?? []), ...(b.locks ?? [])],
    // A room grown on whole, its own fog already laid, keeps it.
    arenas: [...(a.arenas ?? []), ...(b.arenas ?? []).map((x) => (gate.length ? { ...x, gate: gate.map(at) } : x))],
  };
}

/** Woods reached from the map's edge through open water and woods out of reach of any ground, turned to open water:
 *  a map framed in woods out to its edge keeps only a belt of them, wandering two to four deep, and woods inside it stay.
 *  Without `belt`, every wood the open water reaches goes. */
function unframed(m: AreaMap, belt = true): AreaMap {
  const src = m.island.rows;
  const [W, H] = [src[0]!.length, src.length];
  const ground = (c: number, r: number): boolean => !"~T".includes(src[r]?.[c] ?? "~");
  // noise() hardly changes down a column; a transposed second read makes the belt's depth wander both ways.
  const [a, b] = [noise(`${m.area}:belt`, 4), noise(`${m.area}:belt:across`, 4)];
  const far = (c: number, r: number): boolean => {
    const reach = 3 + (a(c, r) + b(r, c)) * 1.1;
    for (let y = r - 5; y <= r + 5; y++) for (let x = c - 5; x <= c + 5; x++) if (Math.hypot(x - c, y - r) <= reach && ground(x, y)) return false;
    return true;
  };
  const seen = new Set<number>();
  const queue: Cell[] = [];
  const take = (col: number, row: number): void => {
    const ch = src[row]?.[col];
    if (ch === undefined || seen.has(row * W + col) || !(ch === "~" || (ch === "T" && (!belt || far(col, row))))) return;
    seen.add(row * W + col);
    queue.push({ col, row });
  };
  for (let c = 0; c < W; c++) (take(c, 0), take(c, H - 1));
  for (let r = 0; r < H; r++) (take(0, r), take(W - 1, r));
  for (let i = 0; i < queue.length; i++) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) take(queue[i]!.col + dc, queue[i]!.row + dr);
  const out = (rows: readonly string[], water: string): string[] => rows.map((l, r) => [...l].map((ch, c) => (seen.has(r * W + c) && src[r]![c] === "T" ? water : ch)).join(""));
  return { ...m, island: { ...m.island, rows: out(src, "~") }, areaAt: out(m.areaAt, "-"), districtAt: out(m.districtAt, "-") };
}

/** Lowland and woods on the open water bitten back into bays up to three deep, so a shore laid along its old map's
 *  frame wanders; nothing within two tiles of a building, folk, road, fire, way out, note or fence is touched. */
function frayed(m: AreaMap): AreaMap {
  const rows = m.island.rows.map((l) => [...l]);
  const spare = new Set<string>();
  const hold = (c: Cell): void => {
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) spare.add(`${Math.round(c.col) + dc},${Math.round(c.row) + dr}`);
  };
  for (const c of [...m.props, ...m.fires, ...m.roads, ...m.decks, m.entry, ...m.exits.flatMap((e) => [e.at, ...(e.arrive ? [e.arrive] : [])]), ...(m.notes ?? []).map((n) => n.at)]) hold(c);
  for (const d of m.dwellers) [d, ...(d.to ? [d.to] : [])].forEach(hold);
  for (const f of m.fences) for (let r = f.row; r < f.row + f.h; r++) for (let c = f.col; c < f.col + f.w; c++) hold({ col: c, row: r });
  const [a, b] = [noise(`${m.area}:shore`, 2.5), noise(`${m.area}:shore:across`, 2.5)];
  const bite = (c: number, r: number): number => (a(c, r) + b(r, c)) * 0.7;
  for (const below of [0.1, -0.3, -0.6]) {
    const out = rows.flatMap((line, r) =>
      line.flatMap((ch, c) => (".T".includes(ch) && !spare.has(`${c},${r}`) && bite(c, r) < below && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => rows[r + dr!]?.[c + dc!] === "~") ? [[c, r] as const] : [])),
    );
    for (const [c, r] of out) rows[r]![c] = "~";
  }
  const water = (src: readonly string[], none: string): string[] => src.map((l, r) => [...l].map((ch, c) => (rows[r]![c] === "~" && m.island.rows[r]![c] !== "~" ? none : ch)).join(""));
  return { ...m, island: { ...m.island, rows: rows.map((l) => l.join("")) }, areaAt: water(m.areaAt, "-"), districtAt: water(m.districtAt, "-") };
}

/** Each height's top, and its stairs with the table to their right and to their left, lowland first. */
const RISE = [".#^45", " <[{(", " >]})"] as const;

/** A map stood `n` heights higher, stairs and all: a ward on the hill above the one it is grown onto. Woods inside it
 *  stand a height up with it where the map has woods that high, rather than staying down in a pit. */
function lifted(m: AreaMap, n: number): AreaMap {
  const out = (c: number, r: number): boolean => r < 0 || r >= m.island.rows.length || c < 0 || c >= m.island.rows[0]!.length;
  const framed = new Set<string>();
  const queue: Cell[] = [];
  const take = (col: number, row: number): void => {
    if (framed.has(`${col},${row}`) || out(col, row) || !"~T".includes(m.island.rows[row]![col]!)) return;
    framed.add(`${col},${row}`);
    queue.push({ col, row });
  };
  m.island.rows.forEach((l, r) => [...l].forEach((_, c) => (r === 0 || c === 0 || r === m.island.rows.length - 1 || c === l.length - 1) && take(c, r)));
  for (let i = 0; i < queue.length; i++) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) take(queue[i]!.col + dc, queue[i]!.row + dr);
  const up = (ch: string): string => {
    for (const set of RISE) {
      const i = set.indexOf(ch);
      if (i < 0 || ch === " ") continue;
      if (i + n >= set.length) throw new Error(`${m.area} cannot stand ${n} higher: ${ch}`);
      return set[i + n]!;
    }
    return ch;
  };
  const wood = (ch: string, c: number, r: number): string => (ch === "T" && n === 1 && !framed.has(`${c},${r}`) ? "%" : up(ch));
  return { ...m, island: { ...m.island, rows: m.island.rows.map((l, r) => [...l].map((ch, c) => wood(ch, c, r)).join("")) } };
}

/** How a merge moved a map's cells, in order, so a save's `area:col,row` keys follow: `from`'s play cells are now `to`'s,
 *  `dc`, `dr` over; with `box`, only the cells inside it. */
export const MOVED: readonly { from: string; to: string; dc: number; dr: number; box?: { x: number; y: number; w: number; h: number } }[] = [
  { from: "emberwood", to: "emberwood", dc: 0, dr: 38 },
  { from: "trollpit", to: "emberwood", dc: 32, dr: 0 },
  { from: "burg", to: "burg", dc: 0, dr: 49 },
  { from: "ramparts", to: "burg", dc: 42, dr: 2 },
  { from: "bullwall", to: "burg", dc: 123, dr: 0 },
  { from: "chapel", to: "chapel", dc: 0, dr: 24 },
  { from: "belfry", to: "chapel", dc: 0, dr: 0 },
  { from: "burg", to: "burg", dc: 64, dr: 40 },
  { from: "chapel", to: "burg", dc: 266, dr: 0 },
  { from: "keep", to: "burg", dc: 0, dr: 78 },
  // The Bull's Wall round the Burg: the Belfry and the Chapel Ward south-east of it, then the sea over it cut away.
  { from: "burg", to: "burg", dc: -41, dr: 73, box: { x: 265, y: 0, w: 200, h: 24 } },
  { from: "burg", to: "burg", dc: -81, dr: 77, box: { x: 265, y: 24, w: 200, h: 200 } },
  { from: "burg", to: "burg", dc: 0, dr: -40 },
  // The Keep rebuilt as an inner castle: its fire from the old bailey to the courtyard.
  { from: "burg", to: "burg", dc: 5, dr: -14, box: { x: 27, y: 69, w: 1, h: 1 } },
  // The Ramparts a town wall along the Burg's north: the Wall Walk's fire to its corner, then the sea over it cut away.
  { from: "burg", to: "burg", dc: -30, dr: 32, box: { x: 183, y: 12, w: 1, h: 1 } },
  { from: "burg", to: "burg", dc: 0, dr: -35 },
  // The Ring Gate's fire gone: a rest there is a rest at the Castaway's Camp.
  { from: "landing", to: "landing", dc: -23, dr: -18, box: { x: 69, y: 28, w: 1, h: 1 } },
  // Lanternport stood upright. Lifted clear first, so no part is moved twice: the Graves and the point, the miners' camp,
  // the Mine Hills, the Northwood and its fire, the toll, the west road, the farm in two, then the town itself.
  { from: "harbour", to: "harbour", dc: 0, dr: 1000 },
  { from: "harbour", to: "harbour", dc: -24, dr: -950, box: { x: 89, y: 1043, w: 60, h: 60 } },
  { from: "harbour", to: "harbour", dc: -18, dr: -1005, box: { x: 87, y: 1038, w: 60, h: 5 } },
  { from: "harbour", to: "harbour", dc: -21, dr: -1008, box: { x: 89, y: 1000, w: 60, h: 38 } },
  { from: "harbour", to: "harbour", dc: 5, dr: -1000, box: { x: 33, y: 1018, w: 1, h: 1 } },
  { from: "harbour", to: "harbour", dc: 0, dr: -1000, box: { x: 0, y: 1000, w: 35, h: 40 } },
  { from: "harbour", to: "harbour", dc: -7, dr: -968, box: { x: 0, y: 1040, w: 20, h: 8 } },
  { from: "harbour", to: "harbour", dc: -16, dr: -968, box: { x: 20, y: 1040, w: 13, h: 8 } },
  { from: "harbour", to: "harbour", dc: 0, dr: -948, box: { x: 0, y: 1048, w: 33, h: 60 } },
  { from: "harbour", to: "harbour", dc: 0, dr: -948, box: { x: 33, y: 1061, w: 9, h: 60 } },
  { from: "harbour", to: "harbour", dc: -24, dr: -968, box: { x: 0, y: 1000, w: 200, h: 200 } },
];

function pad(m: AreaMap, n: number): AreaMap {
  const [cols, rows] = [m.island.rows[0]!.length, m.island.rows.length];
  const [W, H] = [cols + 2 * n, rows + 2 * n];
  const s = shifted(m, n, n, W, H);
  const grid = s.island.rows.map((l) => [...l]);
  const area = s.areaAt.map((l) => [...l]);
  const district = s.districtAt.map((l) => [...l]);
  const roads = [...s.roads];
  const exits = s.exits.map((e, i) => {
    const [c, r] = [e.at.col, e.at.row];
    const was = m.exits[i]!.at;
    const side = was.col <= 1 ? [-1, 0] : was.col >= cols - 2 ? [1, 0] : was.row <= 1 ? [0, -1] : was.row >= rows - 2 ? [0, 1] : null;
    if (!side) return e;
    const [dc, dr] = side as [number, number];
    // At the exit's own height: a raised high road stays raised to the edge.
    const ground = grid[r]![c]!;
    let [x, y] = [c, r];
    let [ex, ey] = [c, r];
    // Painted out to the frame itself, so a raised way never ends a tile short over low ground; the exit stays a tile in.
    while (x + dc >= 0 && x + dc < W && y + dr >= 0 && y + dr < H) {
      [x, y] = [x + dc, y + dr];
      for (let k = -1; k <= 1; k++) {
        const [px, py] = dc ? [x, y + k] : [x + k, y];
        grid[py]![px] = ground;
        area[py]![px] = area[r]![c]!;
        district[py]![px] = district[r]![c]!;
      }
      if (!e.unpaved) roads.push({ col: x, row: y });
      if (x >= 1 && x < W - 1 && y >= 1 && y < H - 1) [ex, ey] = [x, y];
    }
    return { ...e, at: { col: ex, row: ey } };
  });
  return {
    ...s,
    island: { ...s.island, rows: grid.map((l) => l.join("")) },
    areaAt: area.map((l) => l.join("")),
    districtAt: district.map((l) => l.join("")),
    roads,
    exits,
  };
}

/** A river: water `width` wide along a line of points. */
function river(t: Builder, points: readonly (readonly [number, number])[], width: number): void {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    t.cut({ col: a[0], row: a[1] }, { col: b[0], row: b[1] }, width, (c) => t.pond(c.col, c.row, 1, 1));
  }
}

/** Tileset colours by lightness, darkest first: teal, olive, green, fresh green, gold. Sunk ground's 6, darker than
 *  teal, reads as teal to the ground beside it. */
const LIGHT: Record<number, number> = { 6: 0, 5: 0, 4: 1, 3: 2, 2: 3, 1: 4 };
const SHADES = [5, 4, 3, 2, 1];
const heightOf = (g: string): number => ("5()".includes(g) ? 5 : "4{}".includes(g) ? 4 : "^[]".includes(g) ? 3 : "#<>%".includes(g) ? 2 : g === "~" ? 0 : 1);
/** The green at a world height: two heights to a shade, the Harbour's floor green, the castle's heights gold. */
const worldShade = (h: number): number => (h <= 2 ? 3 : h <= 4 ? 2 : 1);

/**
 * The tileset colour of every tile of an area map: its district's colour at its height, except that ground
 * reads lighter as it climbs. Each shelf (a district's ground at one height) resolved lowest first is at least
 * a shade lighter than any lower ground it stands over, gold being the lightest.
 *
 * In the green lands the starting colour is the world height instead (the area's rise and the tile's height),
 * so a crossing meets the green it left: a map's floor is only as dark as where it stands on the hill.
 */
export function groundColours(m: AreaMap): (number | null)[][] {
  const rows = m.island.rows;
  const [W, H] = [rows[0]!.length, rows.length];
  const area = AREAS.find((a) => a.id === m.area)!;
  const out: (number | null)[][] = rows.map((l, r) =>
    [...l].map((g, c) => {
      const d = districtOf(m, c, r);
      if (!d) return null;
      const land = m.regions ? AREAS[AREA_CODE.indexOf(m.areaAt[r]![c]!)] ?? area : area;
      if (land.tiers && !d.gloom) return land.tiers[Math.max(1, heightOf(g)) - 1]!;
      if (land.rise !== undefined && !land.ownGround && !d.gloom) return worldShade(land.rise + heightOf(g));
      return d.palette[Math.min(d.palette.length - 1, Math.max(1, heightOf(g)) - 1)]!;
    }),
  );
  const seen = rows.map((l) => [...l].map(() => false));
  const shelves: { lv: number; tiles: [number, number][] }[] = [];
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      if (seen[r]![c] || out[r]![c] === null) continue;
      const lv = heightOf(rows[r]![c]!);
      const id = m.districtAt[r]![c];
      const tiles: [number, number][] = [[c, r]];
      seen[r]![c] = true;
      for (let i = 0; i < tiles.length; i++) {
        const [x, y] = tiles[i]!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[ny]![nx] || out[ny]![nx] === null) continue;
          if (heightOf(rows[ny]![nx]!) !== lv || m.districtAt[ny]![nx] !== id) continue;
          seen[ny]![nx] = true;
          tiles.push([nx, ny]);
        }
      }
      shelves.push({ lv, tiles });
    }
  }
  shelves.sort((a, b) => a.lv - b.lv);
  for (const { lv, tiles } of shelves) {
    if (area.tiers || districtOf(m, tiles[0]![0], tiles[0]![1])?.gloom) continue;
    let best = out[tiles[0]![1]]![tiles[0]![0]]!;
    for (const [x, y] of tiles) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = out[y + dy]?.[x + dx];
        if (n == null || heightOf(rows[y + dy]![x + dx]!) >= lv) continue;
        const up = SHADES[Math.min(4, LIGHT[n]! + 1)]!;
        if (LIGHT[up]! > LIGHT[best]!) best = up;
      }
    }
    for (const [x, y] of tiles) out[y]![x] = best;
  }
  return out;
}

/** The district a tile of an area map belongs to, if any. */
export function districtOf(m: AreaMap, c: number, r: number): District | undefined {
  const ch = m.districtAt[r]?.[c];
  return ch && ch !== "-" ? m.districts[QUARTER.indexOf(ch)] : undefined;
}

/** A bonfire's name: its own, else its district's, else its area's. */
export function fireName(m: AreaMap, f: Cell): string {
  const own = m.fires.find((x) => x.col === f.col && x.row === f.row)?.name;
  return own || districtOf(m, f.col, f.row)?.name || (AREAS.find((a) => a.id === m.area)?.name ?? "");
}

/** Land to its district: a box first, else the nearest seed, the border wandered by noise. */
function districtGrid(tier: AtlasTier, districts: readonly District[], t?: Builder): string[] {
  // A landform that names its district gives it every tile it covers: the highest such landform over a tile wins.
  const owned = new Map<string, number>();
  const ownedAt = new Map<string, number>();
  for (const sh of t?.shapes ?? []) {
    const i = districts.findIndex((d) => d.name === sh.owner);
    if (i < 0) continue;
    for (const k of sh.keys) if ((ownedAt.get(k) ?? 0) <= sh.level) (owned.set(k, i), ownedAt.set(k, sh.level));
  }
  // Broad, gentle borders: a district reads as one piece of ground, not a patchwork.
  const wander = noise(`districts:${tier.id}`, 16);
  const rows = tier.island.rows;
  const [W, H] = [rows[0]!.length, rows.length];
  // Isles: land joined without its bridges. Ground goes only to a district whose seed is on its own isle.
  const isle = rows.map((l) => [...l].map(() => -1));
  const bridged = (c: number, r: number) => t?.paths.has(`${c},${r}`) ?? false;
  let isles = 0;
  for (let r0 = 0; r0 < rows.length; r0++) {
    for (let c0 = 0; c0 < rows[0]!.length; c0++) {
      if (rows[r0]![c0] === "~" || isle[r0]![c0]! >= 0 || bridged(c0, r0)) continue;
      const q: [number, number][] = [[c0, r0]];
      isle[r0]![c0] = isles;
      for (let i = 0; i < q.length; i++) {
        const [x, y] = q[i]!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const [nx, ny] = [x + dx, y + dy];
          if (rows[ny]?.[nx] === undefined || rows[ny]![nx] === "~" || isle[ny]![nx]! >= 0 || bridged(nx, ny)) continue;
          isle[ny]![nx] = isles;
          q.push([nx, ny]);
        }
      }
      isles++;
    }
  }
  const lvOf = (g: string) => ("5()".includes(g) ? 5 : "4{}".includes(g) ? 4 : "^[]".includes(g) ? 3 : "#<>".includes(g) ? 2 : 1);
  const grid = tier.areaAt.map((line, r) =>
    [...line].map((ch, c) => {
      if (ch === "-") return -1;
      const boxed = districts.findIndex((d) => d.box && c >= d.box.x && c < d.box.x + d.box.w && r >= d.box.y && r < d.box.y + d.box.h);
      if (boxed >= 0) return boxed;
      const mine = owned.get(`${c},${r}`);
      if (mine !== undefined && lvOf(rows[r]![c]!) >= 2) return mine;
      // The nearest district that takes this tile's height: colour changes where the ground steps.
      const lv = lvOf(rows[r]![c]!);
      let best = 0;
      let near = Infinity;
      const here = isle[r]![c]!;
      const takes = (d: District) => !d.box && (!d.levels || d.levels.includes(lv));
      const local = here >= 0 && districts.some((d) => takes(d) && isle[d.at.row]?.[d.at.col] === here);
      districts.forEach((d, i) => {
        if (!takes(d) || (local && isle[d.at.row]?.[d.at.col] !== here)) return;
        const dist = Math.hypot(c - d.at.col, r - d.at.row) + wander(c + i * 31, r) * 12;
        if (dist < near) [best, near] = [i, dist];
      });
      return best;
    }),
  );
  /** Connected pieces of the grid, 4 ways, where `same` holds between neighbours. */
  const pieces = (same: (a: [number, number], b: [number, number]) => boolean): [number, number][][] => {
    const seen = grid.map((l) => l.map(() => false));
    const out: [number, number][][] = [];
    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        if (seen[r]![c] || grid[r]![c]! < 0) continue;
        const piece: [number, number][] = [[c, r]];
        seen[r]![c] = true;
        for (let i = 0; i < piece.length; i++) {
          const [x, y] = piece[i]!;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const [nx, ny] = [x + dx, y + dy];
            if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[ny]![nx] || grid[ny]![nx]! < 0 || !same([x, y], [nx, ny])) continue;
            seen[ny]![nx] = true;
            piece.push([nx, ny]);
          }
        }
        out.push(piece);
      }
    }
    return out;
  };
  const most = (ids: number[]): number => {
    const n = new Map<number, number>();
    for (const i of ids) n.set(i, (n.get(i) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1])[0]![0];
  };
  // No pockets: a district's patch smaller than a building's plot goes to the district round it.
  // A bridge or deck takes the colour of the land at its ends, each half its own end's, spreading in along it from
  // both: over the gap never from the bank beside it, and never from the low ground under a deck.
  const decks = new Set((t?.blocks ?? []).filter((b) => b.span).flatMap((b) => Array.from({ length: b.w * b.h }, (_, i) => `${b.x + (i % b.w)},${b.y + Math.floor(i / b.w)}`)));
  const crossing = (c: number, r: number) => bridged(c, r) || decks.has(`${c},${r}`);
  const along = (x: number, y: number, nx: number, ny: number) =>
    lvOf(rows[y]![x]!) === lvOf(rows[ny]![nx]!) && (!t?.gaps.has(`${nx},${ny}`) || crossing(x, y));
  const front: [number, number][] = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (grid[r]![c]! >= 0 && !crossing(c, r)) front.push([c, r]);
  const done = new Set(front.map(([c, r]) => r * W + c));
  for (let i = 0; i < front.length; i++) {
    const [x, y] = front[i]!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || done.has(ny * W + nx) || grid[ny]![nx]! < 0 || !crossing(nx, ny) || !along(x, y, nx, ny)) continue;
      done.add(ny * W + nx);
      grid[ny]![nx] = grid[y]![x]!;
      front.push([nx, ny]);
    }
  }
  // Then each cross-section of a bridge one colour, its most common: the seam runs across a bridge, not along it.
  const sections = new Map<string, [number, number][]>();
  for (const [k, sec] of t?.across ?? []) {
    const [c, r] = k.split(",").map(Number) as [number, number];
    if (grid[r]![c]! >= 0) sections.set(sec, [...(sections.get(sec) ?? []), [c, r]]);
  }
  for (const cells of sections.values()) {
    const own = most(cells.map(([c, r]) => grid[r]![c]!));
    for (const [c, r] of cells) grid[r]![c] = own;
  }
  const all = pieces(([x, y], [nx, ny]) => grid[y]![x] === grid[ny]![nx]);
  const biggest = new Map<number, number>();
  for (const p of all) {
    const own = grid[p[0]![1]]![p[0]![0]]!;
    biggest.set(own, Math.max(biggest.get(own) ?? 0, p.length));
  }
  for (const piece of all) {
    // A district's own main piece is never a pocket, however small: the Keep is small.
    // Nor is ground a landform names: a small barrow is still its district's.
    if (piece.length >= 60 || piece.length === biggest.get(grid[piece[0]![1]]![piece[0]![0]]!) || owned.has(`${piece[0]![0]},${piece[0]![1]}`)) continue;
    const own = grid[piece[0]![1]]![piece[0]![0]]!;
    const round = piece.flatMap(([x, y]) =>
      [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => grid[y + dy!]?.[x + dx!] ?? -1).filter((i) => i >= 0 && i !== own),
    );
    if (round.length > 0) for (const [c, r] of piece) grid[r]![c] = most(round);
  }
  return grid.map((l) => l.map((i) => (i < 0 ? "-" : QUARTER[i]!)).join(""));
}

type Builder = ReturnType<typeof anyTier>;

/**
 * What tells a foe's ground before the foe (docs/world/land-design.md "Foes and their ground"): the props, and water
 * or wood tiles, any one of which within SIGN_REACH of a foe says what it is. The first is the one laid where none is.
 * Goblins are left out: burnt ground takes a camp built by hand, a lone flame reads as a lantern.
 */
const SIGNS: Partial<Record<string, readonly string[]>> = {
  spider: ["bones", "deadTree", "~"],
  snake: ["bush", "waterRock", "~"],
  lizard: ["skullSpike"],
  bee: ["bush", "tree", "T"],
  bear: ["rock", "logPile", "stump"],
  skull: ["skullSpike", "bones"],
  skullGuard: ["skullSpike", "bones"],
  shaman: ["hornTotem", "skullSpike"],
  gnoll: ["bones", "goblinHut"],
  imp: ["bones", "goldStone"],
};
const SIGN_REACH = 5;

/** A foe with none of its signs near gets the first of them a step off its spot, on its own ground, off the road. */
function signFoes(t: Builder): void {
  for (const d of t.dwellers) {
    const signs = SIGNS[d.kind];
    if (!signs || d.when || !FOES[d.kind]) continue;
    const near = (c: number, r: number) => Math.max(Math.abs(c - d.col), Math.abs(r - d.row)) <= SIGN_REACH;
    const shown =
      t.props.some((p) => signs.includes(p.art) && near(p.col, p.row)) ||
      t.grid.some((l, r) => Math.abs(r - d.row) <= SIGN_REACH && l.some((ch, c) => signs.includes(ch) && near(c, r)));
    if (shown) continue;
    const ground = t.at(Math.round(d.col), Math.round(d.row));
    const step = d.flip ? -1 : 1;
    const spot = [[step, 1], [-step, 1], [step * 2, 0], [-step * 2, 0], [0, 2]]
      .map(([dc, dr]) => [Math.round(d.col) + dc!, Math.round(d.row) + dr!] as const)
      .find(([c, r]) => ".#^456".includes(ground) && t.at(c, r) === ground && !t.props.some((p) => Math.abs(p.col - c) < 2 && Math.abs(p.row - r) < 2) && !t.fires.some((f) => Math.abs(f.col - c) < 3 && Math.abs(f.row - r) < 3) && !t.roadSet.has(`${c},${r}`) && !t.paths.has(`${c},${r}`));
    if (spot) t.prop(signs[0]!, spot[0], spot[1]);
  }
}

/** The atlas's builder, every foe's signs laid before the map is finished. */
function tierBuilder(...args: Parameters<typeof anyTier>): Builder {
  const t = anyTier(...args);
  const finish = t.finish;
  t.finish = (...a) => (signFoes(t), finish(...a));
  return t;
}

/**
 * The Lower Town: the title screen's island (introAtlas.ts MAP, its rows 2 to 18), tile for tile. Its sea west, north
 * and east is the town's ground ("~"); south of its beach, "w", is the bay, so its coast is the Harbour's shore.
 */
const LOWER_TOWN = [
  "~~~~~~55544444^^^^~~~~~~~~~",
  "~~~~^^555)4444^^^^^^~~~~~~~",
  "~~~~^^44444^^^^^^^^^##~~~~~",
  "~~~~^^^4444}^^^^^^^####~~~~",
  "~~~.^^^^^^^^^^^########.~~~",
  "~~..##^^^##^^^^]######..~~~",
  "~~....#####..########....~~",
  "~~....#####..######......~~",
  "~~...<####....#####>.....~~",
  "~~.......................~~",
  "~~.......................~~",
  "~~w......................~~",
  "~~w.........wwww........w~~",
  "~~ww.......wwwwwww.....ww~~",
  "~~wwww...wwwwwwwwww...www~~",
  "~~wwwwwwwwwwwwwwwwwwwwwww~~",
  "~~wwwwwwwwwwwwwwwwwwwwwww~~",
];

const UPPER_TOWN = [
  "...4444.....55555....ww..44...",
  "..444444www555555555wwwww444..",
  ".4444444www5555555555wwww4444.",
  ".4444444ww555555555555www4444.",
  ".4444444ww555555555555www4444#",
  ".4444444w5555555555555www4444#",
  ".444444ww55555555555544www444#",
  "..44444ww555555555555)4ww4444#",
  "..44444www5555wwwwwww44ww4444#",
  ".^^4444wwww555wwwwwwwwww44444#",
  ".^{444wwwwwwwwwwwwwwwww4444^^#",
  ".^^^444wwwwwwww44444444444^^^#",
  "..^^44444444444444444444^^^^^#",
  ".^^^^^^^444444444444444^^^^^^#",
  "^^^^^^^^^^4444444444^^^^^^^^^#",
  "^^^^^^^^^{4444444444}^^^^^^^##",
  "^^^^^^^^^^^^44444^^^^^^^^^^^]#",
  "^^^^^^^^^^^^^^^^^^^^^^^^^^^###",
  "^^^^^^^^^^^^^^^^^^^^^^^^^^^###",
  "^^^###^^^^^^^^^^^^^^^^^^^^^###",
  "#########^^^^^^^^^^^^^^^^^^^##",
  "######..^^^^^^^^^^^^^^^^^^^^##",
  "######>.^^^^^^^^^^^^^^^^^^^###",
  "...##...^^^^^^^^^^^^^^^^^^####",
  "........^^^^^^^^^^^^^^^^^^####",
  "w.....^^^^^^^^^^^^^^^^^^^#####",
  "ww....^^^^^^^^^^^^^^^^^^######",
  "##...######^^^^^^^^^##########",
  "##########[^^^^^^^^^]#########",
  "#############^^^^^############",
];

/** Ground drawn row by row in the map alphabet, its top-left at `x0`, `y0`: every tile authored, "~" the lowland, "w"
 *  water, a stair on the ground under it. */
function stamp(t: Builder, rows: readonly string[], x0: number, y0: number): void {
  rows.forEach((line, r) =>
    [...line].forEach((ch, c) => {
      t.drawn.add(`${x0 + c},${y0 + r}`);
      if (ch === "w") return t.pond(x0 + c, y0 + r, 1, 1);
      const way = "<>[]{}()".indexOf(ch);
      if (way < 0) return t.block((".#^45".indexOf(ch === "~" ? "." : ch) + 1) as 1 | 2 | 3 | 4 | 5, x0 + c, y0 + r, 1, 1);
      const level = ((way >> 1) + 2) as 2 | 3 | 4 | 5;
      t.block((level - 1) as 1 | 2 | 3 | 4, x0 + c, y0 + r, 1, 1);
      t.stair(level, x0 + c, y0 + r, way % 2 ? "R" : "L");
    }),
  );
}

/** Drawn rows widened to `w`, each column repeated where it falls; a stair keeps one copy, on its table's side, and
 *  the others are the ground under it. */
function widen(rows: readonly string[], w: number): string[] {
  const f = rows[0]!.length / w;
  return rows.map((line) =>
    Array.from({ length: w }, (_, x) => {
      const c = Math.floor(x * f);
      const ch = line[c]!;
      const way = "<>[]{}()".indexOf(ch);
      if (way < 0) return ch;
      const first = x === 0 || Math.floor((x - 1) * f) !== c;
      const last = Math.floor((x + 1) * f) !== c;
      return (way % 2 ? first : last) ? ch : ".#^4"[way >> 1]!;
    }).join(""),
  );
}

/** A ring of raised ground `width` thick round a hollow, a tile clear of every road laid so far, so each street is a pass. */
function rim(t: Builder, cx: number, cy: number, rx: number, ry: number, width: number, owner: string): void {
  const n = noise(`rim:${cx},${cy}`, 3);
  const keys = new Set<string>();
  for (let r = Math.floor(cy - ry - 1); r <= cy + ry + 1; r++) {
    for (let c = Math.floor(cx - rx - 1); c <= cx + rx + 1; c++) {
      const d = Math.hypot((c - cx) / rx, (r - cy) / ry) + n(c, r) * 0.06;
      if (d <= 1 && d >= 1 - width / ry) keys.add(`${c},${r}`);
    }
  }
  clearRoads(t, keys);
  t.shapes.push({ level: 2, keys, owner });
}

/** A way out three wide from `a` to `b` on the map's edge, at `level`, paved unless `track`: a gate the eye can follow
 *  off the map. */
function edgeWay(t: Builder, a: Cell, b: Cell, level: 1 | 2 | 3 | 4 | 5 = 1, track = false): void {
  const own = t.area[a.row]![a.col]!;
  t.cut(a, b, 3, (c) => {
    t.put(c.col, c.row, ".");
    t.area[c.row]![c.col] = own;
  });
  if (level > 1) {
    const [x0, x1, y0, y1] = [Math.min(a.col, b.col), Math.max(a.col, b.col), Math.min(a.row, b.row), Math.max(a.row, b.row)];
    const across = Math.abs(b.col - a.col) >= Math.abs(b.row - a.row);
    t.block(level, across ? x0 : x0 - 1, across ? y0 - 1 : y0, across ? x1 - x0 + 1 : 3, across ? 3 : y1 - y0 + 1);
  }
  if (track) t.track([a.col, a.row], [b.col, b.row]);
  else t.road([a.col, a.row], [b.col, b.row]);
}

function clearRoads(t: Builder, keys: Set<string>): void {
  for (const k of t.roadSet) {
    const [c, r] = k.split(",").map(Number) as [number, number];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) keys.delete(`${c + dc},${r + dr}`);
  }
}

/** Scatter `n` of a dweller round a spot, each walking a short beat. */
function crowd(t: Builder, rng: Rng, kind: string, at: Cell, n: number, spread: number, more: { color?: "blue" | "red" | "yellow" | "purple" | "black"; act?: string; walk?: boolean } = {}): void {
  for (let i = 0; i < n; i++) {
    const col = Math.round(at.col + (rng.next() * 2 - 1) * spread);
    const row = Math.round(at.row + (rng.next() * 2 - 1) * spread * 0.7);
    const to = more.walk === false ? undefined : { col: col + rng.int(7) - 3, row: row + rng.int(5) - 2 };
    t.who(kind, col, row, { ...(more.color && { color: more.color }), ...(more.act && { act: more.act }), ...(to && { to }), flip: rng.next() < 0.5 });
  }
}

/** A pawn at its knife facing the sheep it butchers, a tile off on its right, or on its left with `left`. */
function butcher(t: Builder, col: number, row: number, left = false): void {
  t.who("sheep", col + (left ? -1 : 1), row);
  t.who("pawn", col, row, { color: "blue", act: "knife", flip: left });
}

/** A woodcutter out from `home` to the tree beside `chop` on its right, or its left with `left`: it fells it, carries
 *  the logs home, rests, and goes again. */
function fell(t: Builder, home: Cell, chop: Cell, more: { left?: boolean; color?: Dweller["color"] } & Pick<Dweller, "when" | "unless"> = {}): void {
  const { left = false, color = "blue", ...shown } = more;
  // A tree stands at its tile's top-left corner. The axe's blade lands 52px out and 22px up from the pawn's feet, so
  // the trunk goes 0.875 tile off the pawn's middle and a sixth of a tile behind its feet: the blade bites the bark.
  t.prop("tree", chop.col + (left ? -0.375 : 1.375), chop.row + 0.6, { fixed: true });
  t.who("pawn", home.col, home.row, { color, act: "fell", to: chop, flip: left, ...shown });
}

/** A gold heap as the pack piles it, in tiles off its front stone: big rock behind it, nuggets about. Measured off the
 *  pack's own Pawn and Resources sheet. */
const HEAP = [[0, 0, 3], [1.2, -0.4, 5], [1.6, 0.3, 4], [2.2, 0.15, 4], [2.85, -0.55, 6], [3.1, 0.05, 2], [0.8, 0.7, 1], [1.75, -0.4, 2]] as const;

/** A heap running off to the right of the tile at `col`, `row`. */
function heap(t: Builder, col: number, row: number): void {
  for (const [dc, dr, n] of HEAP) t.prop(`ore${n}`, col + 0.8 + dc, row + dr - 0.25, { fixed: true });
}

/**
 * A rim the blobs drew smooth, frayed in bays and bulges: wall beside land becomes land where `seed`'s noise is over
 * `grow`, land beside wall becomes wall where it is under `bite`, except where `spare` holds. Run it before finish().
 */
function fray(t: Builder, seed: string, grow: number, bite: number, spare: (c: number, r: number) => boolean = () => false): void {
  const n = noise(seed, 2.5);
  const beside = (c: number, r: number, ch: string) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => t.at(c + dc!, r + dr!) === ch);
  const out: [number, number, string][] = [];
  t.grid.forEach((line, r) => line.forEach((ch, c) => {
    if (spare(c, r)) return;
    if (ch === "~" && n(c, r) > grow && beside(c, r, ".")) out.push([c, r, "."]);
    if (ch === "." && n(c, r) < bite && beside(c, r, "~")) out.push([c, r, "~"]);
  }));
  for (const [c, r, ch] of out) t.put(c, r, ch);
}

/** Every tile within two of raised ground or a deck: ground moved round a table's stairs makes finish() flatten it. */
function nearRaised(t: Builder, decks: readonly Cell[] = []): Set<string> {
  const near = new Set<string>();
  const add = (x: number, y: number) => { for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) near.add(`${x + dc},${y + dr}`); };
  for (const sh of t.shapes) for (const k of sh.keys) add(...(k.split(",").map(Number) as [number, number]));
  for (const d of decks) add(d.col, d.row);
  return near;
}

/**
 * The Keep, the castle's crown, after Kingdom Come's Talmberg and Pirkstein: the inner castle at the top of the hill
 * west of the Burg, the one ward of Highward that held, its gate shut until the Ember Key is carried. In through the
 * Keep Gate's barbican on the east onto the outer bailey: the porters' lodges, the Smithy, the Armoury, the Granary
 * and the steward's household round the square; the Stable Yard, the Kitchen Yard and the Drill Yard sunk under its
 * rim, the garrison on its ledge over the drill, the Chapel Close on its knoll to the west, the woodlot on the
 * terraces down to the shore. Through the inner gate in the ring of wall to the courtyard and the Keep's fire under
 * the great oak; up the landings onto the wall-walk all round, the hall and the bergfried on their rock on its north
 * side, the Watch Lift's tower at the walk's west end, the lookout at its east and the Sally Port down through it.
 */
function keepArea(): AreaMap {
  const rng = makeRng("area:keep");
  const t = tierBuilder("surface", rng, { cols: 64, rows: 44 });
  const { prop, who } = t;
  const blue = { color: "blue" } as const;
  const pinned = { fixed: true } as const;
  const wall = { ...blue, ...pinned } as const;

  // The outer bailey (^), the ring of wall round the courtyard (4) with the hall's rock (5) on its north side, the
  // yards and terraces sunk under the bailey's rim (#), the woodlot's woods on them (%).
  const land = [
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTTTTTTTTTTTT555TTT555TTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTT44T44TTTTTTT555TTT555TTTTT444TTTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTT444444444555555555555554444444TTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTT^^444444444455555555555555444444444^^^TTTTTTTTTTTTTTT",
    "TTTTTTTTT^^^^444444444455555555555555444444444^^^^TTTTTTTTTTTTTT",
    "TTTTTTTT^^^^^444444444(55555555555555)444444444^^^TTTTTTTTTTTTTT",
    "TTTTTTTT^^^^44444444444445555555555444444444444^^TTTTTTTTTTTTTTT",
    "TTTTTTT^^^^^44444444444444455555544444444444444^TTTTTTTTTTTTTTTT",
    "TTTTTT^^^^^^4444^^^^444444444444444444444^^^444^^^TTTTTTTTTTTTTT",
    "TTTTTT^44^^^4444^^^^^^4444^^^^^^^^4444^^^^^^44444^^^TTTTTTTTTTTT",
    "TTTTT^^4444^^44444^^^{4444}^^^^^^{4444}^^^^^44444^^^^TTTTTTTTTTT",
    "TTTTT^^4444^^4444444^^^^^^^^^^^^^^^^^^^^444444444^^^^TTTTTTTTTTT",
    "TTTT^^44444^^44444444^^^^^^^^^^^^^^^^^^4444444444^^^^^^TTTTTTTTT",
    "TTTT^^44444^^^4444444^^^^^^^^^^^^^^^^^^4444444444^^^^^^TTTTTTTTT",
    "TTTT^^^4444^^^4444444}^^^^^^^^^^^^^^^^{44444444^^^^^^^^^TTTTTTTT",
    "TTTTT^^4444}^^44444^^^^^^^^^^^^^^^^^^^^^^^^^444^^^^^^^^^^TTTTTTT",
    "TTTTT^^^^^^^^444^^^^^^^^^^^^^^^^^^^^^^^^^^^^444^^^^^^^^^^TTTTTTT",
    "TTTT^^^^^^^^^444^^^^4444^^^^^^^^^^^4444^^^^^444^^^^^^^^^^^TTTTTT",
    "TTTT^^^^^^^^^444444444444444^^^4444444444444444^^^^^^^^^^^TTTTTT",
    "TTT^^^^^^^^^^444444444444444^^^4444444444444444^^^^^^^^^^^TTTTTT",
    "TTT^^^^^^^^^{444444444444444^^^4444444444444444}^^^^^^^^^^^TTTTT",
    "TTT^^^^44^^^^^^^^^4444^^4444^^^4444^4444^^^^^^^^^^^^^^^^^^^TTTTT",
    "TTTT^^4444444444^^4444^^^444^^^444^^4444^^^^^^^^^^^^^4444^^TTTTT",
    "TTTT^44444444444^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^4444444^TTTTT",
    "TTT^{44444444444^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^44444444^^TTTT",
    "TTT^^^4444444444}^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^444444444^^TTT",
    "TTTT^^^^^##^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^{44444444^^^TTT",
    "TTTT^^^^^##########^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^TTT",
    "TTTTT^^^##########[^^^^^^^^^^^^^##^^^^^^^^^^^^^^^^^^^^^^^^^^^TTT",
    "TTTTT^^^############^^^^^^^^^^^########^^^^^^^^##^^^^^^^^^^^^TTT",
    "TTTTTT##############^^^^^^^^^^########[^^^^^^^########^444^^^TTT",
    "TTTTTT#############^^^^^^^^^^^^#########^^^^^#########4444^^TTTT",
    "TTTTTTT############^^^^^^^####^########^^^^^^^########4444}^TTTT",
    "TTTTTTTT########^^^^^^^^^^]############^^^^^^^]#######4444^^TTTT",
    "TTTTTTTT#######[^^^^^###############^^^^^#############^^^^^^TTTT",
    "TTTTTTTTT#########%%%####################%%#############TTTTTTTT",
    "TTTTTTTTTTT######%%%%%##################%%%%##########TTTTTTTTTT",
    "TTTTTTTTTTTTT#####%%%####################%%########TTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTT###############################TTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTTTTTT#######TTTTTT###########TTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTTTTTTTT####TTTTTTTTT#######TTTTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
  ];
  land.forEach((line, r) => [...line].forEach((ch, c) => ch === "T" || (t.ground("burg", c, r, 1, 1), ch === "%" ? t.put(c, r, "%") : stamp(t, [ch], c, r))));
  edgeWay(t, { col: 59, row: 29 }, { col: 62, row: 29 }, 3);
  // The road in from the barbican to the square, through the inner gate to the fire; the bailey's lanes off it.
  t.road([62, 29], [44, 29], [33, 26], [29, 24], [29, 15]);
  t.road([44, 29], [49, 22], [49, 14]);
  t.road([33, 26], [20, 22], [12, 20]);

  // The barbican: a tower either side of the road, one of Corwin's boys on the north one watching the Burg's road,
  // a guard walking the gate, the porters' lodges behind, lanterns in pairs in to the square.
  for (const r of [26, 33]) prop("tower", 56, r, { ...wall, scale: 1.3 });
  who("archer", 56, 26.25, { ...blue, perch: 2.4 });
  prop("barracks", 52, 26, wall);
  who("lancer", 58, 28, { ...blue, to: { col: 58, row: 30 } });
  prop("house2", 47, 25, wall);
  for (const r of [28, 30]) prop("sconce", 56, r, pinned);
  for (const [c, r] of [[51, 28], [51, 31], [41, 27], [41, 30], [27, 25], [31, 25]] as const) prop("sconce", c, r);
  // The Stable Yard sunk by the gate, empty since the horses rode for Kingsrest: the stalls in a row, the pen, a boy
  // hauling hay from stall to stall for no horse.
  prop("house1", 47, 34, wall);
  t.fences.push({ col: 50, row: 33, w: 4, h: 4, gate: 1 });
  prop("feedTrough", 52, 34, pinned);
  who("pawn", 48, 36, { ...blue, act: "wood", to: { col: 51, row: 35 } });
  // The Smithy and the Armoury along the bailey's east side: the smith at his anvil, the arms carried round to the
  // barracks an armful at a time.
  prop("house1", 51, 20, wall);
  who("pawn", 52, 21, { ...blue, act: "hammer" });
  for (const [c, r, art] of [[50, 16, "house3"], [53, 17, "house2"]] as const) prop(art, c, r, wall);
  who("pawn", 49, 18, { ...blue, act: "carry", to: { col: 16, row: 27 } });
  // The Granary and the steward's household round the square, his own house the empty one.
  for (const [c, r, art] of [[38, 24, "house2"], [41, 25, "house3"], [21, 24, "house1"], [24, 23, "house2"]] as const) prop(art, c, r, wall);
  who("pawn", 37, 26, { ...blue, act: "carry", to: { col: 33, row: 31 } });
  // The servants' houses in rows along the bailey's rims, wherever the castle's work left room for a door.
  for (const [c, r, art] of [[21, 28, "house3"], [24, 28, "house1"], [41, 29, "house2"], [44, 28, "house3"], [50, 12, "house1"], [56, 22, "house2"], [9, 7, "house3"], [10, 5, "house1"]] as const) prop(art, c, r, wall);
  // The steward's pen on the bailey's west side, a few sheep kept against the siege.
  t.fences.push({ col: 6, row: 18, w: 5, h: 4, gate: 2, gateW: 1 });
  prop("feedTrough", 8, 19, pinned);
  for (const [c, r] of [[7, 19], [9, 20]] as const) who("sheep", c, r);
  // The Chapel Close on its knoll: the Keep's chapel, its brother at the door, the steward's order nailed at the foot
  // of its stair where the household would read it.
  prop("monastery", 8, 14, wall);
  who("monk", 10, 15, { ...blue, to: { col: 7, row: 16 } });
  prop("deadTree", 6, 11, pinned);
  for (const c of [6, 10]) prop("sconce", c, 16);
  // The garrison in one line along its ledge's rim over the Drill Yard: the butts, the stores, the barracks Corwin keeps.
  prop("archery", 7, 25, wall);
  prop("house2", 10, 25, wall);
  prop("barracks", 13, 25, wall);
  // The Drill Yard sunk under it: Corwin's boys at their posts till he calls the drill, a broom handle each.
  [11, 13, 15, 17].forEach((c) => who("lancer", c, 30, { ...blue, act: "drill", to: { col: c, row: 33 } }));
  who("archer", 10, 33, { ...blue, act: "drill", to: { col: 12, row: 33 } });
  // The Kitchen Yard sunk south of the square: the kitchens in a row, the butcher at the steward's sheep, the hall's
  // dinner carried up to an empty hall.
  [32, 35].forEach((c, i) => prop(`house${i + 1}`, c, 33, wall));
  butcher(t, 36, 31);
  who("pawn", 33, 31, { ...blue, act: "meat", to: { col: 29, row: 9 } });
  // The woodlot on the terraces: the woodcutters fell at the woods' edge and stack by their hut.
  prop("house1", 24, 37, wall);
  fell(t, { col: 23, row: 38 }, { col: 21, row: 38 }, { left: true });
  fell(t, { col: 38, row: 37 }, { col: 39, row: 37 });

  // The ring of wall: towers at its corners and either side of the inner gate, the boys on the gate's.
  for (const [c, r] of [[13, 20], [45, 20], [12, 10], [46, 14]] as const) prop("tower", c, r, wall);
  for (const c of [26, 32]) {
    prop("tower", c, 22, { ...wall, scale: 1.3 });
    who("archer", c, 22.25, { ...blue, perch: 2.4 });
  }
  // The courtyard: the Keep's fire under the great oak, Corwin's lances at drill, lanterns up both landings.
  t.fires.push({ col: 29, row: 14 });
  prop("tree", 33, 15, { scale: 1.6, fixed: true });
  for (const [c, r] of [[21, 13], [26, 13], [33, 13], [38, 13]] as const) prop("sconce", c, r);
  // The galleries join the wall-walk above the drill, with stairs down into the court.
  prop("barracks", 17, 14, wall);
  prop("tower", 19, 14, wall);
  prop("archery", 42, 15, wall);
  prop("tower", 40, 14, wall);
  for (const c of [22, 36]) prop("barracks", c, 21, wall);
  for (const [c, r] of [[19, 17], [37, 16]] as const) who("lancer", c, r, { ...blue, act: "drill", to: { col: c + 2, row: r } });
  // The hall on its rock, the bergfried beside it, the buttery, two guards at an empty door.
  prop("castle", 29, 6, { ...wall, scale: 1.45 });
  prop("tower", 34, 5, { ...wall, scale: 1.7 });
  prop("tower", 24, 5, { ...wall, scale: 1.25 });
  prop("house3", 20, 6, wall);
  prop("barracks", 39, 6, wall);
  for (const c of [25, 34]) prop("sconce", c, 9, pinned);
  for (const c of [27, 32]) who("lancer", c, 9, blue);
  // The two stair turrets frame the hall from the courtyard below.
  for (const c of [23, 35]) prop("tower", c, 11, wall);
  // The wall-walk: the Watch Lift's winding tower at its west end, the lookout at its east, the Sally Port's stair
  // down through the lookout's tower.
  prop("tower", 14, 4, wall);
  prop("tower", 44, 4, wall);

  const notes: Note[] = [
    { at: { col: 42, row: 6 }, text: "Look east. One man is warm." },
    { at: { col: 12, row: 17 }, text: "Open to no one. Him least of all." },
  ];
  const exits: AreaExit[] = [
    { to: "burg", name: "Keep Gate", kind: "open", at: { col: 62, row: 29 } },
    { to: "steps", name: "Watch Lift", kind: "shortcut", at: { col: 14, row: 6 }, shut: "watchLiftOpen" },
    { to: "burg", name: "The Sally Port", kind: "shortcut", at: { col: 45, row: 5 }, opens: "sallyPortOpen" },
  ];
  const districts: District[] = [
    { name: "The Keep Gate", at: { col: 55, row: 29 }, levels: [3], palette: [3], dress: "greyfall", decor: 1 },
    { name: "The Bailey", at: { col: 33, row: 26 }, levels: [3], palette: [3], dress: "harbour", decor: 1 },
    { name: "The Drill Yard", at: { col: 13, row: 31 }, levels: [2], palette: [4], dress: "harbour", decor: 0.6 },
    { name: "The Kitchen Yard", at: { col: 34, row: 32 }, levels: [2], palette: [4], dress: "harbour", decor: 1.2 },
    { name: "The Courtyard", at: { col: 29, row: 14 }, levels: [3], palette: [3], dress: "harbour", decor: 1 },
    { name: "The Keep", at: { col: 29, row: 6 }, levels: [4, 5], palette: [2], dress: "harbour", decor: 1 },
    { name: "The Chapel Close", at: { col: 8, row: 13 }, levels: [4], palette: [2], dress: "harbour", decor: 1 },
  ];
  const tier = t.finish({ burg: 0.02 }, [{ col: 58, row: 29 }]);
  return { ...tier, area: "burg", entry: { col: 58, row: 29 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], streets: true, notes };
}

const CHAPEL = [
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTT4444TTTTTTTTTTTTT444TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTT^^444444TTTTTTTTTTT44444TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTT^^44444444^^TTTT4444444444444TTTTTTTTTTTTTTTTTTTTTTTTT^^TTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTT^^^^^^44444}^TTT444444444444444TTTTTTTTTTTTTTTTTTTTTTTT^^^TTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTT^^^^^^^^^^^^^T^^444444444444444^^TTTTTTTTTTTTTTTTT^TTT^^^^^^^^^^TT44TTTTT",
  "TTTTTTTTTTTTTTTT^^^^^^^^^^^^^^^444444444444444^^^TTTTTTTTTTTTTTTT^^^^^^^^^^^^^{44444TTTT",
  "TTTTTTTTTTTTTTTTT^^TT^T^^^^#^^^^^^^4444444^^^^^^^TT^^TTTTTTT^^^T^^^^^^^^^^^^^^^^^4^^TTTT",
  "TTT#^^^^TTTTTTTTTT^^^#^^###^^^^^^^{4444444}^^^^^^^^^^TT^TTT^^^^^^^^^^^^^^^^^^^^^^^##TTTT",
  "TT##^^^^##TTTTTTTT#^^^^^^^^^^^^^^^^^44444^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^##^^^^^^TTTTTT",
  "TT##^^^^]##TTTTTTTT##^^^^#^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^T^^^^#TT#^TT##TTTTTT",
  "T###^^######TTTTTTTTT^^^^^##^^^###^^^^^^^^^^^^^#^^^^^^^^^^^^^^^^TTTTTT^^^TTTTTTTTTTTTTTT",
  "T###########TTTTTTTTTTT####[^^####^^^^^^^###^^#[^^#^^^^^^^^###TTTTTTTTTTTTTTTTTTTTTTTTTT",
  "TT##########TTTTTTTTTT#############^^^^^^##########^^^^^^^^^^^TTTTTTTTTTTTTTTTTTTTTTTTTT",
  "T.########TTTTTTTTTTTTT###########[^^^^^^]###########^^^^^^^^^TTTTTTTTTTTTTTTTTTTTTTTTTT",
  "T..#####....TTTTTTTTTTT##############################^^^^^^^^^^TTTTTTTTTTTTTTTTTTTTTTTTT",
  "T...####>..TTTTTTTTTTTTT##############################^^^^^^^^^TTT^^^TTTTTTTTTTTTTTTTTTT",
  "T...........TTTTTTTTTTT################################^^^^^^^^T^^^^4TTTTTTT455TTTTTTTTT",
  "TT.........TTTTTTTTTTTT#################################^^^^^^^T^^^444^TTTT44455TTTTTTTT",
  "TTT.......TTTTTTTTTTTT########........###################^^^^^^^^^{44^^^^^T#4(55TTTTTTTT",
  "TT.........TTTTTTTTTT######..............################^^^^^^^^^^^^#^^^^44444^TTTTTTTT",
  "TTTT.....TTTTTTTTTTT#######>.............##############[^^^^^^^^^^^^^^^^^^444444TTTTTTTT",
  "TTTT......TTTTTTTTTTT#####.......www.....###############^^^^^^^^^^^^^^^^^^^^4444TTTTTTTT",
  "TTT........TTTT.TTTTT#######...wwwwwww....###############^^^^^^^^^^^^^^^^^^^444^TTTTTTTT",
  "TTT..............TTTTT######..wwwwwwww....################^^^^^^^^^^^^^^^^^^444#TTTTTTTT",
  ".................##########....wwwwwwww...################^^^^^^^^^^^^^^^^^44444TTTTTTTT",
  "..............TT############....wwwww.....###############^^^^^^^^^^^^^^^^^44444^TTTTTTTT",
  "...............T###########......ww......###############^^^^^^^^^^^^^^^^^^4444444TTTTTTT",
  "...............<############.............###############^^^^^^^^^^^^^^^^^^^444444TTTTTTT",
  "T................####T#####.............#################^^^^^^^^^^^^^^^^^^44444^TTTTTTT",
  "TTTTTT........T.TTTTTTT#######.####..##########^^^###^^^###^^^###^^^^^^^^^^^4444#TTTTTTT",
  "TTTTTTTTT.....TTTTTTTTTT#####################^^^^^^^^^^^###^^^]####^^^^^^^{4444#TTTTTTTT",
  "TTTTTTTTTTT..TTTTTTTTTTTT########TT#########^^^^^^^^^^^^############^^##^^^^TTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT#####...########[^^^^^^^^^^^^]##########^^^TT#^^^TTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT..........###TT####^^^^^^^^############^^^#TTT^^#TTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTT........<###TT###T######################^TTTT##TTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT..........TTTTTT###############TTTTT#####TTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT...........TTTTTTTT##########TTTTTTTT#####TTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTT............TTTTTTTTTTTTTTTTTTTTTTTTTT######TTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTTT#######TTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT..........TTTTTTTTTTTTTTTTTTTTTTTTTT#######TTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTT#######TTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTT#######TTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTTT######TTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTTTT###T#TTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT...........TTTTTTTTTTTTTTTTTTTTTTTTTT###TTTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTT..........TTTTTTTTTTTTTTTTTTTTTTTTTTTTT##TTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTT.......TTTTTTTTTTTTTTTTTTTTTTTTTTTTT###TTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT...TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT###TTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT...TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT#####TTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT...TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT#####TTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTT.....TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT#####TTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTT.....TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT###TTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTT.....TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT###TTTTTTTTTTTTTTTTTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT....TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
];

/**
 * The Chapel Ward, the castle's third area, after Dark Souls' Undead Parish: the
 * Keepers' ward past the Gun Bridge. In through the Cloister Gate, the Garth on its
 * hill over it, up the gate bastion onto the cloister walk, a height over the sunk
 * garth and its still pond, then up the lanterned stair onto the chapel terrace and
 * the Ward's bonfire at the chapel door: every way in the Ward starts at it. West
 * along the terrace, the Bell landing a height up and the Bell Stair into the
 * Belfry, where the Stone Warden keeps the bell; east, the shelf down onto the forge
 * yard under the Coppice, Brenna at her anvil, the Keepers feeding her forge with
 * wood and ore. The casting pit sunk in the yard's south end takes the causeway from
 * the walk, closing the loop, and the pier on to the Old Lift down to the Harbour;
 * off the walk's south side the Cell Row runs down to the Sisters' Stair.
 */
function chapel(): AreaMap {
  const rng = makeRng("area:chapel");
  const t = tierBuilder("surface", rng, { cols: 92, rows: 60 });
  const { prop, who } = t;
  const blue = { color: "blue" } as const;
  const keeper = { color: "purple" } as const;
  const pinned = { fixed: true } as const;
  const home = { ...blue, ...pinned } as const;

  t.ground("burg", 0, 0, 92, 60);
  stamp(t, CHAPEL.map((l) => l.replace(/T/g, ".")), 2, 2);
  CHAPEL.forEach((l, r) => [...l].forEach((ch, c) => ch === "T" && t.put(c + 2, r + 2, "T")));
  edgeWay(t, { col: 4, row: 30 }, { col: 1, row: 30 });
  edgeWay(t, { col: 33, row: 56 }, { col: 33, row: 58 });
  t.road([4, 30], [16, 30]);
  t.road([37, 39], [33, 43], [33, 55]);

  // The Cloister Gate: a tower each side, a lantern at each foot, the stakes for the taken that got up again, and the
  // Lay House where the taken were laid out. The skull guard keeps the bastion stair.
  for (const [c, r] of [[9, 27], [9, 33]] as const) prop("tower", c, r, blue);
  for (const [c, r] of [[11, 28], [11, 32]] as const) prop("sconce", c, r);
  for (const c of [13, 15]) for (const r of [28, 32]) prop("skullSpike", c, r, pinned);
  for (const [c, r] of [[14, 33], [16, 27]] as const) prop("bones", c, r);
  prop("house3", 13, 34, home);
  prop("house2", 11, 26, home);
  who("pawn", 16, 33, { ...keeper, act: "hammer", flip: true });
  who("skullGuard", 16, 29);

  // The Garth: graves in rows on the shoulder, the dead yew on the crown with the Keepers' last offering under it, the
  // Keeper digging the next, and the dead it dug up for wandering off. The lodge at the hill's foot.
  prop("deadTree", 8, 12, { scale: 1.6, fixed: true });
  prop("goldStone", 9, 13);
  for (const [c, r] of [[5, 15], [7, 15], [9, 15], [11, 15], [6, 17], [8, 17], [10, 17]] as const) prop("skullSpike", c, r, pinned);
  for (const [c, r] of [[4, 14], [12, 17]] as const) prop("bones", c, r);
  prop("tools", 11, 18);
  who("pawn", 11, 16, { ...keeper, act: "pickaxe", flip: true });
  who("pawn", 5, 18, { ...keeper, act: "pickaxe" });
  prop("house1", 6, 22, home);
  who("skull", 5, 16, { to: { col: 10, row: 16 } });

  // The cloister walk round the sunk garth: the ranges on its outer rims, the dorter on the lip over the garth, lanterns
  // at its corners, the taken Keepers walking the hours clear of the chapel's fire. In the garth, a yew at each corner
  // and gold by the still pond.
  for (const [c, r] of [[26, 20], [23, 23], [23, 26]] as const) prop(["house1", "house2", "house3"][r % 3]!, c, r, home);
  prop("house2", 24, 33, home);
  for (const r of [20, 23, 26, 29]) prop(["house3", "house1", "house2"][r % 3]!, 47, r, home);
  prop("house1", 42, 33, home);
  // The dorter flanks the foot of the sanctuary stairs, its two ranges facing the pond.
  for (const c of [31, 42]) prop("barracks", c, 21, home);
  for (const c of [34, 39]) prop("tower", c, 21, home);
  for (const [c, r] of [[25, 21], [44, 21], [27, 35], [44, 34]] as const) prop("sconce", c, r);
  // Low hedges follow the pond's banks, leaving the middle of each side open to the water.
  const hedge = (c: number, r: number, count: number, vertical = false): void => {
    for (let i = 0; i < count; i++) prop("bush", c + (vertical ? 0 : i * 0.7), r + (vertical ? i * 0.7 : 0), pinned);
  };
  for (const [c, r] of [[31, 24], [40, 24], [31, 31], [40, 31]] as const) prop("tree", c, r, { ...pinned, scale: 1.2 });
  for (const c of [31, 38]) {
    hedge(c, 24.6, 4);
    hedge(c, 31.5, 4);
  }
  for (const c of [30, 42]) for (const r of [26, 29]) hedge(c, r, 3, true);
  for (const [c, r] of [[35, 27], [38, 29]] as const) prop("waterRock", c, r, pinned);
  // Four planted quarters on the cloister terrace. The cross walk leads straight to the Coppice stair.
  for (const c of [50, 55]) for (const r of [21, 27]) {
    prop("tree", c, r, { ...pinned, scale: 1.3 });
    hedge(c - 1, r + 1, 4);
    hedge(c + (c === 50 ? -1 : 1), r - 0.5, 2, true);
  }
  for (const c of [50, 55]) prop("sconce", c, 24, pinned);
  for (const c of [50, 53, 56]) prop("tree", c, 32, pinned);
  who("monk", 52, 19, { ...keeper, to: { col: 52, row: 33 }, when: "warlordDead" });
  prop("goldStone", 40, 31);
  for (const [c, r, tc, tr] of [[25, 22, 25, 32], [28, 36, 44, 36], [27, 18, 37, 18]] as const) who("skull", c, r, { to: { col: tc, row: tr } });
  who("thief", 46, 23, { to: { col: 46, row: 33 } });
  for (const [c, r] of [[23, 31], [44, 30], [32, 36]] as const) prop("bones", c, r);
  // The south gallery carries the walk above the orchard end of the forge road.
  prop("tower", 49, 35, home);
  prop("barracks", 52, 35, home);
  prop("tower", 55, 35, home);
  who("shaman", 47, 35);
  // The Warlord dead, the Keepers come up the Sisters' Stair and walk the round themselves.
  for (const [c, r, tc, tr] of [[25, 22, 25, 32], [31, 37, 42, 37]] as const) who("monk", c, r, { ...keeper, when: "warlordDead", to: { col: tc, row: tr } });

  // The Cell Row: the Keepers' cells down each side of the lane to the stair head, one Keeper mending a door; gold left
  // in a cell and a thief who knows it.
  for (const [i, r] of [42, 45, 48].entries()) {
    prop(["house1", "house2", "house3"][i]!, 31, r, home);
    prop(["house2", "house3", "house1"][i]!, 36, r, home);
  }
  for (const r of [43, 46, 49]) {
    hedge(30, r, 3);
    hedge(36, r, 3);
  }
  who("pawn", 32, 43, { ...keeper, act: "hammer" });
  prop("goldStone", 38, 45);
  who("thief", 32, 46, { to: { col: 35, row: 46 } });
  who("monk", 34, 50, { ...keeper, when: "sistersStair" });

  // The chapel on its terrace, the Ward's fire at its door at the head of the lanterned stair, a Keeper bringing it
  // wood off the shelf. The priors' row along the terrace west of the chapel, yews behind it.
  // Twin stairs flank the sanctuary landing below the side chapels.
  prop("monastery", 40, 10, { ...home, scale: 1.6 });
  for (const c of [36, 44]) prop("monastery", c, 9, { ...home, scale: 0.9 });
  for (const c of [34, 46]) prop("tower", c, 8, home);
  for (const c of [37, 43]) prop("sconce", c, 11, pinned);
  for (const c of [37, 42]) hedge(c, 14, 2);
  hedge(48, 13, 3);
  for (const c of [31, 46]) {
    prop("tree", c, 17, pinned);
    hedge(c - 1, 17.5, 4);
  }
  for (const c of [38, 41]) prop("sconce", c, 16, pinned);
  t.fires.push({ col: 46, row: 13 });
  for (const [c, r] of [[47, 16], [51, 17], [44, 14], [49, 12]] as const) prop("sconce", c, r);
  who("pawn", 58, 14, { ...keeper, act: "wood", to: { col: 47, row: 13 } });
  who("monk", 41, 12, keeper);
  for (const [i, c] of [22, 26, 33].entries()) prop(["house1", "house2", "house1"][i]!, c, 13, home);
  for (const [c, r] of [[31, 9], [49, 9], [51, 12]] as const) prop("tree", c, r, pinned);
  // The Bell landing: the bell tower over the terrace's west end, lanterns at its stair, a Keeper carrying up wood.
  prop("tower", 21, 5, home);
  for (const [c, r] of [[29, 8], [30, 7]] as const) prop("sconce", c, r);
  prop("bones", 23, 6);
  who("pawn", 31, 11, { ...keeper, act: "wood", to: { col: 24, row: 6 } });

  // The Coppice: the Keepers fell its wood and carry it down to the piles on the shelf. Its crest watches the
  // Belfry over the trees.
  for (const [c, r] of [[57, 16], [62, 16]] as const) prop("logPile", c, r);
  fell(t, { col: 60, row: 13 }, { col: 68, row: 9 }, keeper);
  fell(t, { col: 63, row: 13 }, { col: 71, row: 8 }, keeper);
  fell(t, { col: 65, row: 12 }, { col: 76, row: 10 }, { ...keeper, left: true });
  fell(t, { col: 67, row: 13 }, { col: 79, row: 12 }, { ...keeper, left: true });
  for (const [c, r] of [[73, 7], [70, 9], [72, 12]] as const) prop("tree", c + 0.4, r + 0.6, pinned);
  prop("house1", 77, 13, home);
  prop("house2", 67, 10, home);
  prop("watchtower", 84, 8, pinned);
  who("pawn", 60, 17, { ...keeper, act: "wood", to: { col: 65, row: 31 } });

  // The forge yard: the foundry's sheds in one line along the west rim; the forge on its ledge, Brenna's anvil under
  // it and a Keeper at the second, the yard's stock between, the smith's gold by the forge door.
  for (const [i, r] of [23, 26, 29, 32].entries()) prop(["house1", "house2", "barracks", "house1"][i]!, i === 2 ? 65 : 64, r, home);
  prop("house3", 70, 21, home);
  prop("goldStone", 72, 22);
  for (const [c, r, art] of [[66, 28, "tools"], [67, 32, "woodPile"], [67, 24, "woodPile"], [72, 28, "goldStone"], [67, 30, "logPile"]] as const) prop(art, c, r);
  who("pawn", 67, 27, { ...keeper, act: "hammer", flip: true });
  for (const [c, r] of [[71, 31], [69, 33]] as const) prop("sconce", c, r);
  for (const [c, r] of [[61, 19], [72, 33]] as const) who("skull", c, r, { to: { col: c + 3, row: r } });
  // The ore bench up the yard's east side, the knoll over it with the old cut in its face: Keepers in with picks and out
  // with the ore to the heap, carriers taking it down the bench stair to the forge. Ore left lying on the knoll.
  prop("goldMine", 80, 23, pinned);
  heap(t, 76, 29);
  who("pawn", 78, 26, { ...keeper, act: "dig", to: { col: 80, row: 24 } });
  who("pawn", 79, 27, { ...keeper, act: "dig", to: { col: 81, row: 24 }, flip: true });
  who("pawn", 80, 30, { ...keeper, act: "dig", to: { col: 79, row: 24 } });
  who("pawn", 70, 27, { ...keeper, act: "fetch", to: { col: 78, row: 30 } });
  who("pawn", 68, 31, { ...keeper, act: "fetch", to: { col: 77, row: 31 } });
  prop("goldStone", 80, 21);
  prop("house2", 80, 32, home);
  // The casting pit, where the bells were cast and lowered down the pier: the mould, the founders' tools, a Keeper
  // breaking the old bell.
  prop("rock", 67.4, 36.6, { scale: 1.2, fixed: true });
  prop("tools", 65, 38);
  who("pawn", 66, 36, { ...keeper, act: "hammer" });
  // The pier: lanterns at the lift's head, the watchtower over the Harbour road; the lift running, Brenna's work goes
  // down it to Old Town.
  for (const [c, r] of [[66, 54], [70, 54]] as const) prop("sconce", c, r);
  prop("watchtower", 70, 46, pinned);
  prop("house1", 66, 49, home);
  who("pawn", 67, 39, { ...keeper, act: "gold", when: "oldLiftDown", to: { col: 68, row: 53 } });

  const notes: Note[] = [
    { at: { col: 6, row: 31 }, text: "Listen for the bell. Be wary of silence." },
  ];
  const exits: AreaExit[] = [
    { to: "burg", name: "Chapel Door", kind: "open", at: { col: 1, row: 30 } },
    { to: "harbour", name: "The Old Lift", kind: "shortcut", at: { col: 68, row: 55 }, opens: "oldLiftDown" },
    { to: "burg", name: "The Bell Stair", kind: "open", at: { col: 27, row: 6 } },
    { to: "harbour", name: "The Sisters' Stair", kind: "open", at: { col: 33, row: 58 }, opens: "sistersStair" },
  ];
  // One shade by height, olive in the gate and the cells to gold on the chapel terrace, so the climb reads.
  const ramp = [4, 3, 2, 1, 1];
  const districts: District[] = [
    { name: "The Cloister Gate", at: { col: 9, row: 30 }, levels: [1], palette: ramp, dress: "greyfall", decor: 1.5 },
    { name: "The Garth", at: { col: 8, row: 15 }, levels: [1, 2, 3], palette: ramp, dress: "barrowmoor", decor: 1.5 },
    { name: "The Cloister", at: { col: 35, row: 26 }, levels: [1, 2], palette: ramp, dress: "harbour", decor: 0.2, trees: 0 },
    { name: "The Chapel", at: { col: 40, row: 10 }, levels: [3, 4], palette: ramp, dress: "harbour", decor: 0.2, trees: 0 },
    { name: "The Coppice", at: { col: 74, row: 9 }, levels: [3, 4], palette: ramp, dress: "harbour", decor: 1.5 },
    { name: "The Forge Yard", at: { col: 68, row: 28 }, levels: [2, 3, 4, 5], palette: ramp, dress: "harbour", decor: 1.5 },
    { name: "The Cell Row", at: { col: 33, row: 45 }, levels: [1], palette: ramp, dress: "harbour", decor: 1.5 },
  ];
  const tier = lowStreets(t.finish({}, [{ col: 6, row: 30 }]));
  return { ...tier, area: "burg", entry: { col: 6, row: 30 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], streets: true, notes };
}

/**
 * The Ramparts, after Dark Souls' Undead Burg: the town's curtain wall along the Burg's north side, three tiles wide
 * over the drop, wandering with the hill. In from the Burg's crest at the Gate Yard, up onto the gate tower's landing
 * and the walk either way: west to the tower that faces the Keep across the water, the Sally Port's door in it; east
 * past the gun bastions the goblins hold to the rest before the Bull's Gate, where the wall turns south as the Bull's
 * Wall. Built two heights down and lifted onto the Burg's crest.
 */
function ramparts(): AreaMap {
  const rng = makeRng("area:ramparts");
  const [W, H] = [100, 50];
  const t = tierBuilder("surface", rng, { cols: W, rows: H });
  const { prop, who } = t;
  const blue = { color: "blue", fixed: true } as const;
  const black = { color: "black" } as const;

  // The walk's middle line, west tower to the Bull's Gate, a row for every two columns at its turns; broken at the
  // gate tower, whose landing joins its two halves.
  const west: [number, number][] = [[6, 43], [12, 43], [16, 41], [22, 41], [26, 43], [32, 43], [36, 41], [42, 41], [44, 40], [48, 40]];
  const east: [number, number][] = [[52, 40], [56, 40], [60, 42], [66, 42], [70, 40], [76, 40], [80, 42], [86, 42], [92, 43], [94, 44]];
  const wall = new Set<string>();
  const box = (set: Set<string>, x: number, y: number, w: number, h: number): void => {
    for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) set.add(`${c},${r}`);
  };
  for (const line of [west, east]) {
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1]!, line[i]!];
      const n = Math.max(Math.abs(c - a), Math.abs(d - b));
      for (let k = 0; k <= n; k++) box(wall, Math.round(a + ((c - a) * k) / n) - 1, Math.round(b + ((d - b) * k) / n) - 1, 3, 3);
    }
  }
  // The west tower's bastion and the gun bastions off the walk's north face.
  for (const [x, y, w, h] of [[3, 40, 5, 5], [24, 36, 4, 5], [66, 37, 4, 4], [82, 37, 4, 4]] as const) box(wall, x, y, w, h);
  const land: string[][] = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => (wall.has(`${c},${r}`) ? "^" : "T")));
  // The Gate Yard on the crest's level, the gate tower's landing a height up from it, its top between the walk's ends.
  for (let r = 43; r <= 48; r++) for (let c = 41; c <= 59; c++) land[r]![c] = ".";
  for (let r = 42; r <= 44; r++) for (let c = 44; c <= 56; c++) land[r]![c] = "#";
  for (let r = 39; r <= 41; r++) for (let c = 49; c <= 51; c++) land[r]![c] = "#";
  for (const [c, r, ch] of [[49, 41, "]"], [51, 41, "["], [43, 44, "<"], [57, 44, ">"]] as const) land[r]![c] = ch;
  land.forEach((line, r) => line.forEach((ch, c) => ch === "T" || (t.ground("burg", c, r, 1, 1), stamp(t, [ch], c, r))));
  t.road([50, 48], [50, 43], [50, 40]);
  t.road([48, 40], ...west.slice().reverse());
  t.road([52, 40], ...east);

  // The Gate Yard: the taken watch on its two towers still looking down the road, the heads of whoever came up
  // uninvited on stakes, a lantern at each stair's foot.
  for (const c of [42, 58]) {
    prop("tower", c, 47, blue);
    who("archer", c, 47.25, { ...black, perch: 1.85 });
  }
  for (const [c, r] of [[45, 47], [55, 47]] as const) prop("skullSpike", c, r);
  for (const c of [42, 58]) prop("sconce", c, 45);
  who("skull", 46, 46, { to: { col: 54, row: 46 } });
  // The gate tower over the road, its banner of watch gone grey.
  prop("tower", 50, 39, blue);
  // The West Walk to the tower facing the Keep, the Sally Port's door in its foot; a skull walking it.
  prop("tower", 5, 42, blue);
  who("skull", 20, 40, { to: { col: 36, row: 41 } });
  // The east walk: goblins up from the gap, the goblins' guns turned in on the walk off its bastions, the taken
  // archers on their towers.
  for (const [c, r] of [[25, 37], [83, 38]] as const) {
    prop("tower", c, r, blue);
    who("archer", c, r + 0.25, { ...black, perch: 1.85 });
  }
  prop("cannon", 67, 39, { fixed: true });
  prop("cannon", 69, 39, { fixed: true, flip: true });
  who("spear", 58, 40, { to: { col: 70, row: 41 } });
  who("torch", 66, 42, { to: { col: 74, row: 42 } });
  who("torch", 74, 41, { to: { col: 78, row: 40 } });
  // The rest before the Bull's Gate, the one fire on the wall: the goblins keep off it.
  t.fires.push({ col: 88, row: 41 });
  for (const r of [40, 42]) prop("sconce", 91, r);

  const notes: Note[] = [{ at: { col: 50, row: 46 }, text: "Boar ahead. Narrow way." }];
  const exits: AreaExit[] = [
    { to: "burg", name: "Rampart Gate", kind: "open", at: { col: 50, row: 48 } },
    { to: "burg", name: "The Sally Port", kind: "shortcut", at: { col: 5, row: 43 }, shut: "sallyPortOpen" },
  ];
  const districts: District[] = [
    { name: "The Gate Yard", at: { col: 50, row: 46 }, levels: [1, 2], palette: [4], dress: "greyfall", decor: 1 },
    { name: "The West Walk", at: { col: 20, row: 40 }, levels: [3], palette: [2], dress: "greyfall", decor: 0.3 },
    { name: "The Wall Walk", at: { col: 72, row: 41 }, levels: [3], palette: [2], dress: "greyfall", decor: 0.3 },
  ];
  const tier = t.finish({}, [{ col: 50, row: 47 }]);
  return { ...tier, area: "burg", entry: { col: 50, row: 47 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes };
}

/**
 * The Lower Burg, the first area of the castle, after Dark Souls' Undead Burg and
 * Dark Souls 3's Undead Settlement: Highward's outer town on the hill over Old
 * Town, fallen to the Grey (docs/world/highward/lore.md). Drawn tile by tile, each
 * place its own landform: in at the Burg Gate up Market Row to the creek, too deep
 * to wade; the Rookery's terrace east of it down to the east bridge, the Shambles'
 * ledge west of it reached only over the west bridge. Over the creek the tanneries'
 * vats and the mill, the Burg Square on its rock between them, the Burg's fire.
 * Behind it the well lane up to the Well, Bell Lane and Church Lane west under
 * Church Hill to the west alley and the Keep Gate; the back lane east to the
 * garrison's rise, the one way onto the Upper Street but Bell Lane's far end, and
 * the Crest over it holds the Rampart Gate. The folk the colour went out of still
 * work, till the Warlord falls.
 */
function burg(): AreaMap {
  const rng = makeRng("area:burg");
  const t = tierBuilder("surface", rng, { cols: 96, rows: 64 });
  const { prop, who } = t;
  const blue = { color: "blue" } as const;
  const black = { color: "black" } as const;
  const pinned = { fixed: true } as const;
  const home = { ...blue, ...pinned } as const;
  // The taken at their last work, harmless; the Warlord dead, they stop where they stand.
  const grey = (c: number, r: number, more: Pick<Dweller, "act" | "to" | "flip" | "returnAct"> = {}): void => {
    who("pawn", c, r, { ...black, ...more, unless: "warlordDead" });
    who("pawn", c, r, { ...black, flip: more.flip ?? false, when: "warlordDead" });
  };

  t.ground("burg", 0, 0, 96, 64);
  const BURG = [
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT^^^^^TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTTTT...TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT^^^^^^^^^^^^^TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TT.......TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT^^^^^^^^^^^^^^^TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TT.......TTTTTTTTTTTTTTTTTTTTTTTTT##TTTTTTT^^^^##^^^^^^^^^####TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TT........TTTTTTTTTTTTTTTTTTTTTTTT##TTT##TTT########^^^^^^]###TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTT.......TTTTTTTTTTTTTTTTTTTTT#######T####T##########^^#######TTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTT........TTTTTTTTTTTTTTTTTTTT##################################TTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTTT...TTTTTTTTTTTTTTTTTTTTTT######################################TTTTTTTTTTTTTTTTTTTTTTTTT",
    "TTT....TTTTTTTTTTTTT..TTTTTT#########################################TTTTTTTTTTTTTTTTTTTTTTT",
    "TTT...TTTT.TTTTTTT.......TTT.##########################################TT###TTTTTTTTTT#TTTTT",
    "TT....TTTT...TT..........TT.<##.#..#######.###################################TTTTTTTT#TTTTT",
    "T.....TTTT...TT....................#..####.######################################TTTT##TTTTT",
    "T..........................................###^^^^^^##^^^^^^############################TTTT",
    "TTT.........TT.......TT...................T##^^^^^^^##^^^^^^^############################TTT",
    "TTT.........TT..T...TT..T.................T#[^^^^^^^]#^^^^^^^]###########################TTT",
    "T.........................................T#############################################TTTT",
    "T........TTT####TT^^^^^T###TT..............#############################################TTTT",
    "T.......TTT####^^^^^^^^^^###TT.............#########..########..#########################TTT",
    "TT.....TTT######^^^^^^^^^^###T............<###....##..####......T.#####################.TTTT",
    "TTT....TTT#####[^^##^^^^^####T.....ww......TTT..TT.TT..TT..TT.TT.<###############TTT###>.TTT",
    "TTT.....TT############^#^##TT.....................................####################.....T",
    "TTT.....TT#################TT....................................#####################.....T",
    "TT......TTT##################T...................................###^^^^^^##^^^^^^####.....T",
    "TTT.......T#################TTT...................TTTTTTTT.......##^^^^^^^##^^^^^^^###....TT",
    "TTT.......TT.###############TTT.........TTTTTT....TTTTTTTTTTTT...#[^^^^^^^]#^^^^^^^]##....TT",
    "TTT.........<#######...##...TTTT........TTTTTT#########TTTTTTT..T#####################...TTT",
    "TTTT........................TTTT.......TTTTT#############TTTTTT.T#####################...TTT",
    "TTTT...................................TTTT################TTTT..######......#########....TT",
    "TTT...................................TTTT##################TTT.<######......#########>...TT",
    "TTT.....T........................TT...TTTT##################.....TTTTTTTTTTTTTTTTTTT......TT",
    "TT......TTTT.......T........TT........TTTT##################......TTTTTTTTTTTTTTTTTT.......T",
    "TT..TTT.TTTTT......TTTT..TTTTTTTTTT.........###############.......TTTTTTT...TTTTTTTTT..TT..T",
    "T...TTT.TTT.TTTT...TT.TTTT...TTTTT.........<###############>.....TTTTT........TTTTTTT..TT..T",
    "TT..TTT...............TTTT....................###########........TTT.............TTT..TTT..T",
    "TTTTTT................TTT.......................#######..........TTT..................TTTTTT",
    "TTTTT..................T.........................................TT...................TTTTTT",
    "TTTT........wwwwwwww...................................................................TTTTT",
    "TTTT......wwwwwwwwwwww..................................................................TTTT",
    "TTTT......wwwwwwwwwwww..................................................................TTTT",
    "TTT.........wwwwwwww..............ww.....ww..............................................TTT",
    "TTT.....................ww.w.....www.....ww..............................................TTT",
    "TTT..........ww....ww..wwwww.....wwwwwwwwwwwwww...www......w........ww.................wwTTT",
    "TTT...ww....www....wwwwwwwwwwww..wwwwwwwwwwwwwww..wwwww.wwwwwwwww...wwww......www...wwwwwTTT",
    "TTTwwwww..wwwww..wwwwwwwwwwwwwwwwwwwwwwwwwwww..wwwwwwwwwwwwwwwwwwwwwwwww..ww..www...wwwwwTTT",
    "TTTwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww............wwww...ww..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwTTT",
    "TTTwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwT............ww...............wwwwwwwwwwwwwwwwwwwwwwwwTTT",
    "TTT.....www^^4444444444444^^www####..............................^4444^^^wwwww^^44444444.TTT",
    "TTT.....^^^^{4444444444444}^^^^####..............................^4444}^^^^^^^^{44444444.TTT",
    "TTT...##^^^^^^^^^^^^^^^^^^^^^^^####..............................^^^^^^^^^^^^^^^^^^^^###.TTT",
    "TTT...##^^^^^^^^^^^^^^^^^^^^^^^]###..####....................####^^^^^^^^^^^^^^^^^^^^###.TTT",
    "TTT...##^^^^^^^^^^^^^^^^^^^########.#######..........###.....####^^^^^^^^^^^^^^^^^^^^###.TTT",
    "TTT...#[^^^^^^^^^^^^^^^^^^^########.########......#######....###[^^^^^^^^^^^^^^^^^^^^]##.TTT",
    "TTT...###^^^^^#########^^^^#######..########.....#####################^^^^^^############.TTT",
    "TTT...###^^^^^]########^^^^#######.<########.....#####################^^^^^^############.TTT",
    "TTT...###.....#########....#######..########>...<########.############......############.TTT",
    "TTT..<###.....#########....#######>...####.......######...############>....<############.TTT",
    "TTT.......................................................................................TT",
    "TTT.......................................................................................TT",
    "TTT.....T......TTTT....TT........TT.T..TT...........TTT.......TTTT..........TTTTTTT....TT..T",
    "TTTTTT..TTTTTTTTTTT....TTTT....TTTTTTT..TT..........TTTT..TTTTTTTTTTTT....TTTTTTTTTTTTTTTTTT",
  ];
  stamp(t, BURG.map((l) => l.replace(/T/g, ".")), 2, 2);
  BURG.forEach((l, r) => [...l].forEach((ch, c) => ch === "T" && t.put(c + 2, r + 2, "T")));
  // The two crossings carry the same street around both banks, from the market to the square.
  for (const c of [40, 64]) {
    t.bridge({ col: c, row: 41 }, { col: c, row: 49 }, 3);
    t.lane([c, 38], [c, 49]);
    for (const r of [42, 46]) for (const side of [-1, 1]) prop("sconce", c + side, r, pinned);
  }
  t.lane([40, 38], [64, 38]);
  t.lane([40, 49], [48, 49], [48, 52], [55, 52], [55, 51], [64, 51], [64, 49]);
  t.track([28, 59], [48, 59]);
  edgeWay(t, { col: 48, row: 61 }, { col: 48, row: 62 });
  edgeWay(t, { col: 52, row: 2 }, { col: 52, row: 1 }, 3);
  edgeWay(t, { col: 6, row: 20 }, { col: 1, row: 20 });
  // Reserve the streets through the woods. Highward strips the paving when it joins the wards.
  t.road([48, 61], [48, 47]);
  t.road([31, 11], [71, 11]);
  t.lane([33, 24], [66, 24]);
  t.lane([5, 17], [44, 17]);
  t.lane([31, 17], [31, 13]);
  t.lane([44, 17], [44, 24]);
  t.lane([32, 20], [44, 20]);
  t.lane([11, 31], [34, 31]);
  t.lane([8, 37], [24, 37], [24, 39], [39, 39], [39, 40]);
  t.lane([45, 42], [63, 42]);
  t.lane([65, 40], [65, 38], [88, 38]);
  t.lane([89, 23], [89, 33]);
  t.lane([19, 31], [19, 34]);

  // The turned watch above the gate, lanterns up Market Row and the gallows tree on its square.
  for (const c of [45, 50]) {
    prop("tower", c, 60, home);
    who("archer", c, 60.25, { ...black, perch: 1.85 });
  }
  for (const r of [50, 58]) for (const c of [47, 50]) prop("sconce", c, r, pinned);
  // The hall court opens west to the Shambles. Across the cartway the watch yard joins the Rookery.
  prop("barracks", 41, 54, home);
  prop("tower", 44, 54, home);
  grey(42, 56, { act: "carry", to: { col: 46, row: 51 } });
  prop("archery", 55, 55, home);
  prop("tower", 52, 55, home);
  who("archer", 52, 55.25, { ...black, perch: 1.85 });
  for (const [c, r, roof] of [[43, 48, 1], [57, 50, 1], [58, 47, 3]] as const) {
    prop(`house${roof}`, c, r, home);
  }
  prop("tree", 41.4, 59.6, { scale: 1.3, fixed: true });
  prop("tree", 55.4, 47.6, pinned);
  // Sellers at the foot of the hall, opposite the pig pen. Buyers cross the street between them.
  grey(46, 48, { act: "meat", flip: false });
  grey(46, 51, { act: "wood", flip: false });
  t.fences.push({ col: 51, row: 48, w: 4, h: 4, gate: 1 });
  who("pig", 52, 49, { to: { col: 52, row: 50 } });
  who("pig", 53, 50, { to: { col: 53, row: 49 } });
  grey(50, 49, { to: { col: 52, row: 52 } });
  grey(50, 51, { act: "gold", returnAct: "meat", to: { col: 47, row: 48 } });
  grey(49, 47, { act: "gold", returnAct: "wood", to: { col: 47, row: 51 }, flip: true });
  prop("deadTree", 53, 60.4, { scale: 1.3, fixed: true });
  for (const [c, r] of [[52, 60], [53, 61]] as const) prop("skullSpike", c, r, pinned);
  // Lanternport's traders come back up once the Warlord is dead.
  who("pawn", 47, 57, { ...blue, act: "meat", returnAct: "gold", when: "warlordDead", to: { col: 47, row: 51 } });
  who("pawn", 50, 50, { ...blue, act: "gold", returnAct: "wood", to: { col: 47, row: 52 }, when: "warlordDead" });

  // The Shambles and the Rookery, a hill-camp either side of Market Row, each its own ledges. The Shambles: a mound off
  // the market, the butchers' ledge along its rim over the valley, the slaughter pen on its far side, the smokehouse
  // knoll, the watch on its crest over the creek. The Rookery: shanties packed onto ledges stacked up its mound, the
  // thieves in the hollow between them, the lookout on its crest.
  for (const [i, [c, r]] of ([[11, 52], [15, 52], [19, 52], [23, 52], [27, 52], [18, 56], [22, 56], [34, 49], [68, 52], [72, 52], [76, 52], [80, 52], [84, 52], [60, 56], [64, 56], [68, 56], [79, 56], [83, 56], [87, 56]] as const).entries()) prop(`house${(i % 3) + 1}`, c, r, home);
  t.fences.push({ col: 30, row: 53, w: 5, h: 4, gate: 1 });
  prop("feedTrough", 32, 54, pinned);
  for (const [c, r] of [[31, 55], [33, 55]] as const) who("sheep", c, r);
  grey(28, 56, { act: "knife" });
  grey(28, 51, { act: "meat", returnAct: "gold", to: { col: 46, row: 49 } });
  prop("deadTree", 13, 54.4, { scale: 1.2, fixed: true });
  prop("tower", 16, 48, home);
  who("archer", 16, 48.25, { ...black, perch: 1.85 });
  for (const [c, r] of [[11, 59], [13, 58], [14, 60]] as const) who("skull", c, r);
  prop("skullSpike", 12, 60, pinned);
  for (const [c, r] of [[73, 58], [76, 58], [75, 57], [74, 59]] as const) who("thief", c, r, { flip: c > 74 });
  prop("tower", 88, 48, home);
  who("archer", 88, 48.25, { ...black, perch: 1.85 });

  // The watch houses stand upstream of the bridge mouths. The traders face them across the water.
  for (const c of [37, 67]) prop("tower", c, 40, home);
  for (const [c, r, roof] of [
    [32, 39, 2], [39, 37, 1], [43, 38, 3], [60, 38, 3], [63, 36, 2], [61, 49, 3],
  ] as const) prop(`house${roof}`, c, r, home);
  grey(42, 39, { act: "gold", returnAct: "meat", to: { col: 42, row: 49 } });
  grey(62, 50, { act: "gold", returnAct: "wood", to: { col: 62, row: 39 }, flip: true });
  const notes: Note[] = [
    { at: { col: 48, row: 56 }, text: "Thieves went east. Be wary of the hollow." },
    { at: { col: 48, row: 47 }, text: "Too deep. Seek a bridge." },
  ];

  // The tanneries: the tanners' row behind their soaking pond, its lane on to the west bridge, and the tanners carrying
  // the hides over it down to the market that buys nothing.
  for (const c of [10, 14, 18, 22]) prop(["house3", "house1", "house2"][c % 3]!, c, 36, home);
  grey(23, 41, { act: "meat", returnAct: "empty", to: { col: 22, row: 37 } });
  grey(24, 38, { act: "meat", returnAct: "gold", to: { col: 47, row: 48 }, flip: true });
  grey(9, 40, { act: "meat", returnAct: "empty", to: { col: 14, row: 37 } });
  // Under the bastion the creekside green, a great tree on it and a house either side, the lane on to the east bridge.
  for (const [c, r, roof] of [[47, 41, 2], [57, 41, 1]] as const) prop(`house${roof}`, c, r, home);
  prop("tree", 52.4, 40.6, { ...pinned, scale: 1.6 });
  for (const [c, r] of [[50.8, 41.2], [53.8, 41]] as const) prop("bush", c, r, pinned);
  // Highward has no loose log piles. Porters meet the cutters and supply the builders, market and garrison.
  for (const [c, art] of [[72, "house2"], [76, "house1"], [80, "house3"], [84, "house2"]] as const) prop(art, c, 37, home);
  // Leave the house and its door clear or the fitter drops the building they are repairing.
  grey(82.4, 37.2, { act: "hammer", flip: false });
  grey(86.6, 37.2, { act: "hammer", flip: true });
  grey(78, 40, { act: "wood", returnAct: "empty", to: { col: 86, row: 39 } });
  const taken = { color: "black", unless: "warlordDead" } as const;
  for (const [home, chop, left] of [[{ col: 73, row: 40 }, { col: 75, row: 33 }, true], [{ col: 71, row: 40 }, { col: 70, row: 36 }, true], [{ col: 85, row: 40 }, { col: 78, row: 34 }, false]] as const) {
    fell(t, home, chop, { ...taken, left });
    who("pawn", home.col, home.row, { ...black, when: "warlordDead" });
  }
  grey(78, 38, { act: "carry", to: { col: 72, row: 40 } });
  grey(79, 40, { act: "wood", returnAct: "empty", to: { col: 79, row: 17 } });
  grey(74, 42, { act: "wood", returnAct: "gold", to: { col: 44, row: 50 }, flip: true });
  grey(81, 40, { act: "wood", returnAct: "empty", to: { col: 77, row: 17 }, flip: true });
  prop("goldStone", 90, 40);

  // The Burg Square on its rock: the Burg's fire, the watch house, the watch's tower over the creek, a lantern either side.
  t.fires.push({ col: 52, row: 32 });
  // The watch house at its head, a house either side facing in, the old tree by the fire; the bastion runs out over the
  // creek lane with the watch's tower on its point.
  prop("barracks", 52, 29, home);
  for (const [c, r, roof] of [[46, 31, 1], [58, 31, 3]] as const) prop(`house${roof}`, c, r, home);
  prop("tree", 48.4, 33.6, { ...pinned, scale: 1.6 });
  prop("watchtower", 53, 35, pinned);

  // The well lane down from Bell Lane to the back lane, past the Well, where the market's dead were thrown; its houses
  // in a row facing the well.
  for (const [c, r] of [[36, 22], [40, 21], [37, 23], [39, 20]] as const) prop("bones", c, r);
  for (const c of [33, 37, 41]) prop("house3", c, 19, home);
  for (const c of [36, 39]) prop("sconce", c, 23);
  prop("goldStone", 35, 26);
  for (const [c, r] of [[35, 22], [37, 23], [34, 24]] as const) who("skull", c, r);
  prop("skullSpike", 36, 21, pinned);
  notes.push({ at: { col: 38, row: 24 }, text: "They went down the well. Their purses did not." });
  // The back lane east to the garrison's stair, the Keepers' houses along it.
  for (const c of [46, 50, 54, 58, 62]) prop(["house2", "house1", "house3"][c % 3]!, c, 22, home);
  // Bell Lane under Church Hill, the bell's folk's houses along it, a lantern at each end, a turn up to the Upper Street's stair.
  for (const c of [12, 16, 20, 24, 28]) prop(["house1", "house3", "house2"][c % 3]!, c, 16, home);
  for (const c of [10, 30]) prop("sconce", c, 16);
  // Church Lane along the hill's foot, its houses opposite, their doors on it.
  for (const c of [12, 17, 22, 27, 32]) prop(["house3", "house2", "house1"][c % 3]!, c, 30, home);
  // The west alley, the Keep Gate off it, gold in the blind yard at its head.
  prop("goldStone", 5, 5);
  for (const [c, r] of [[6, 6], [9, 6], [8, 8]] as const) who("spear", c, r);
  prop("goblinHut", 8, 4, pinned);

  // Church Hill: the burned chapel on its top, the Burg's dead in rows down its flank, a lantern at the stair's foot.
  prop("monastery", 22, 19, home);
  for (const r of [23, 25]) for (let c = r === 23 ? 14 : 15; c <= 28; c += 2) prop("skullSpike", c, r, pinned);
  for (const [c, r] of [[17, 24], [25, 24]] as const) prop("bones", c, r);
  prop("deadTree", 28.4, 19.4, { scale: 0.8, fixed: true });
  prop("sconce", 13, 28);
  who("skullGuard", 20, 24);
  for (const [c, r] of [[18, 24], [21, 23], [22, 24]] as const) who("skull", c, r);
  prop("goldStone", 25, 20);

  // The Upper Street: the watch officers' houses in a row under the Crest, lanterns along it.
  for (const c of [33, 37, 41, 46, 50, 54]) prop(["house2", "house3", "house1"][c % 3]!, c, c === 33 || c === 54 ? 10 : 9, home);
  prop("house1", 65, 10, home);
  for (const c of [43, 58]) prop("sconce", c, 12);
  for (const [c, r] of [[35, 10], [37, 11], [38, 10]] as const) who("thief", c, r, { flip: c > 36 });

  // The Steps: the Burg's houses in rows down off the Upper Street to the back lane, two shelves of them a height up,
  // the taken at their doors; the Rise the same south of the Garrison over the Mill's treeline.
  for (const [i, [c, r]] of ([[64, 14], [49, 15], [58, 15], [65, 17], [48, 18], [69, 22], [72, 22], [75, 22], [85, 23], [71, 25], [68, 28]] as const).entries()) prop(`house${(i % 3) + 1}`, c, r, home);
  grey(51, 19, { act: "carry", to: { col: 62, row: 19 } });
  grey(56, 15, { act: "hammer" });
  grey(77, 29, { act: "carry", to: { col: 84, row: 29 }, flip: true });
  grey(80, 25, { act: "hammer", flip: true });

  // The Garrison in one line along its north rim: a tower each end, the barracks, the stores, the butts. The watch
  // still drills on the yard in front, every man grey, their sergeant at the head; the drill stops when the Warlord falls.
  for (const c of [68, 88]) {
    prop("tower", c, 14, home);
    who("archer", c, 14.25, { ...black, perch: 1.85 });
  }
  prop("barracks", 72, 15, home);
  prop("house1", 76, 15, home);
  prop("archery", 80, 15, home);
  prop("house2", 84, 15, home);
  const drill = { ...black, act: "drill", unless: "warlordDead" } as const;
  const swordPosts = [[70, 17], [71, 18], [73, 17], [74, 18], [70, 19], [73, 19]] as const;
  swordPosts.forEach(([c, r], i) => who("warrior", c, r, { ...drill, flip: i % 2 === 1, to: { col: 72 + (i >> 1) * 2 + (i % 2), row: 20 } }));
  const lancePosts = [[83, 18], [85, 18], [87, 18], [84, 19], [86, 19]] as const;
  lancePosts.forEach(([c, r], i) => who("lancer", c, r, { ...drill, flip: false, to: { col: 82 + i, row: 20 } }));
  prop("woodPile", 78, 16, pinned);
  prop("goldStone", 87, 17);

  // The Crest: the Rampart Gate's towers, the turned watch on each.
  for (const c of [48, 55]) {
    prop("tower", c, 3, home);
    who("archer", c, 3.25, { ...black, perch: 1.85 });
  }

  const exits: AreaExit[] = [
    { to: "harbour", name: "Burg Gate", kind: "open", at: { col: 48, row: 62 } },
    { to: "burg", name: "Rampart Gate", kind: "open", at: { col: 52, row: 1 } },
    { to: "burg", name: "The Ladder", kind: "shortcut", at: { col: 95, row: 25 }, shut: "ladderDown" },
    { to: "burg", name: "Keep Gate", kind: "locked", at: { col: 1, row: 20 }, keys: ["minotaur"] },
  ];
  const districts: District[] = [
    { name: "Market Row", at: { col: 48, row: 55 }, levels: [1], palette: [4], dress: "burg", decor: 1.5 },
    { name: "The Rookery", at: { col: 74, row: 52 }, levels: [2, 3, 4, 5], palette: [3], dress: "burg", decor: 1.5 },
    { name: "The Shambles", at: { col: 20, row: 52 }, levels: [2, 3, 4, 5], palette: [3], dress: "burg", decor: 1.5 },
    { name: "The Creek", at: { col: 64, row: 45 }, levels: [1], palette: [4], dress: "burg", decor: 1 },
    { name: "The Tanneries", at: { col: 17, row: 39 }, levels: [1], palette: [4], dress: "burg", decor: 1.5 },
    { name: "The Mill", at: { col: 80, row: 40 }, levels: [1], palette: [4], dress: "burg", decor: 1.5 },
    { name: "The Burg Square", at: { col: 52, row: 31 }, levels: [2], palette: [4, 3], dress: "burg", decor: 1 },
    { name: "The Well", at: { col: 38, row: 23 }, levels: [1], palette: [4], dress: "burg", decor: 1.5 },
    { name: "Bell Lane", at: { col: 22, row: 14 }, levels: [1], palette: [4], dress: "burg", decor: 1.5 },
    { name: "Church Hill", at: { col: 21, row: 22 }, levels: [2, 3], palette: [4, 3, 2], dress: "barrowmoor", decor: 1.5 },
    { name: "The Upper Street", at: { col: 50, row: 11 }, levels: [2], palette: [4, 3], dress: "burg", decor: 1.5 },
    { name: "The Steps", at: { col: 53, row: 17 }, levels: [2, 3], palette: [4, 3], dress: "burg", decor: 1.2 },
    { name: "The Rise", at: { col: 76, row: 27 }, levels: [2, 3], palette: [4, 3], dress: "burg", decor: 1.2 },
    { name: "The Garrison", at: { col: 78, row: 19 }, levels: [2], palette: [4, 3], dress: "burg", decor: 1 },
    { name: "The Crest", at: { col: 52, row: 4 }, levels: [3], palette: [4, 3, 2], dress: "burg", decor: 1 },
  ];
  // Ridge groves above the streets, where lowland woods would cut holes in the terraces.
  for (const [c, r] of [
    [36, 7], [61, 9], [76, 13], [87, 22], [74, 28],
    [9, 12], [25, 13], [13, 20], [30, 25], [58, 29],
    [10, 49], [23, 49], [28, 51], [18, 58], [40, 52],
    [57, 54], [69, 49], [84, 49], [83, 54], [66, 58],
  ] as const) {
    prop("tree", c, r, { ...pinned, scale: 1.4 });
    prop("tree", c + 1.3, r + 0.7, pinned);
    prop("bush", c - 1, r + 1, pinned);
  }
  const tier = t.finish({ burg: 0.18 }, [{ col: 48, row: 60 }]);
  return { ...tier, area: "burg", entry: { col: 48, row: 60 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], streets: true, notes };
}

/**
 * Lanternport. Its hub is Lantern Point, after Firelink: a small headland in
 * the south-east corner where the Shore Road from the Landing comes in, the
 * lighthouse fire its bonfire. A shore path west to the town, and the Graves
 * road north to the Moor Gate, too hard to walk early and shut at its end.
 * The town is the bowl round the market, the castle climbing above it.
 */
function harbour(): AreaMap {
  const rng = makeRng("area:harbour");
  const t = tierBuilder("surface", rng, { cols: 94, rows: 132 });
  const { prop, who } = t;
  const blue = { color: "blue" } as const;

  // Land to the frame's edge, as the atlas packs its areas: only the bay, a creek and the coves are water.
  for (const [x, y, rx, ry] of [[36, 30, 34, 28], [34, 60, 31, 28], [34, 86, 31, 20], [40, 114, 36, 14], [16, 14, 14, 12], [75, 18, 16, 18], [60, 72, 14, 15], [11, 88, 9, 18], [16, 112, 14, 16], [75, 101, 15, 18], [70, 120, 16, 9], [50, 7, 15, 6], [6, 118, 5, 4]] as const) t.blob("harbour", x, y, rx, ry);
  lake(t, 30, 96, 12, 7);
  // The inlet between the village and the Graves, so the point is the one way round to them.
  lake(t, 58, 98, 4, 8);

  // One climb from the bonfire, after Firelink's stair: the bowl's north stairs onto Old Town, the Upper Town above
  // it, and the Burg Gate, Highward's gatehouse, on the hill's crown, its door facing the climb.
  t.shape(2, 33, 55, 21, 18, 0.3, "Old Town");
  t.shape(2, 46, 43, 8, 5, 0.3, "Old Town");
  t.shape(2, 32, 38, 16, 5, 0.2, "Old Town");
  // Low ground at the foot of the landing's west stair and of the ring's, and over the Old Lift.
  for (const sh of t.shapes) for (const k of [...sh.keys]) {
    const [c, r] = k.split(",").map(Number) as [number, number];
    if (c >= 55 || (c <= 27 && r >= 70) || (c >= 38 && r >= 72)) sh.keys.delete(k);
  }
  stamp(t, UPPER_TOWN, 16, 36);
  // The gatehouse's one bridge, over the moat from the Wind Ward onto the ledge under its stair.
  const keepBridge = t.span(4, 37, 45, 2, 2);
  // Behind the citadel, and north of the east lane's head, is only woods: nothing to find round there.
  t.block(1, 6, 32, 57, 4);
  t.block(1, 46, 36, 17, 4);
  for (let r = 32; r < 40; r++) for (let c = 27; c < 54; c++) if (t.at(c, r) === "." && (r < 36 || c >= 46 || t.drawn.has(`${c},${r}`))) t.put(c, r, "T");
  // The Northwood: a wooded upland west of the castle, the lookout crag on its crown, the empty cabins on a ledge
  // of their own by the Ember Gate road.
  stamp(t, [
    ".......^^^^...............",
    "....##^^^^^##.............",
    "..####^^^^^^###...........",
    ".####^^^^^^^^###..####....",
    ".####^^^^^^^^^#..######...",
    "####^^^^^^^^^^#..#######..",
    "####^^^^^^^^^###..######..",
    "#######^^^^^^]##..######..",
    ".#####[^^^^####..#######..",
    ".##############..########.",
    "..##############..#######.",
    "..##############..#######>",
    ".################..######.",
    "#################..#####..",
    "##################..####..",
    ".#################........",
    ".###################......",
    "..##################......",
    ".....#################....",
    ".......################>..",
    ".........#############....",
    ".............#####........",
    "............<#####........",
    ".............####.........",
  ], 5, 8);
  // The Mine Hills east: a worked hill, its quarried face stepping up in benches to a crest pushed north-east and a crag
  // on the crest, the lookout's, mines cut into the benches' corners and the crag's face, the cave under the crest, the
  // sea biting its east foot.
  stamp(t, [
    "~~~~~~~~~~~~~~55~~~~~~~~~~~~",
    "~~~~~~~~~~~^^55555^~~~~~~~~~",
    "~~~~~~~~~~^^555555^^^~~~~~~~",
    "~~~~~~~^^^^55555555^^^~~~~~~",
    "~~~~~^^^4(55545455544^^~~~~~",
    "~~~~~^444444^^4444444^^^^~~~",
    "~~~~^^4444444^^44444444}^~~~",
    "~~~~^{444444^^^^4444^^^^^^~~",
    "~~~~^^^4444^^^^^^^^^^^^^^^~~",
    "~~~~^^^^^^^^^^^^^^^^^^^##~~~",
    "~~~~#^^^^^^^^#^^^^^^^^^]#~~~",
    "~~~#[^^^^^^^##^^^^^^^^###~~~",
    "~~~###^^^^^^##^^^^^^^#####~~",
    "~~~####^^^#####^^^#######~~~",
    "~~~~###################~~~~~",
    "~~~~###############~~~~~~~~~",
    "~~~~~#############~~~~~~~~~~",
    "~~~~~################~~~~~~~",
    "~~~~~##################~~~~~",
    "~~~~~~################~~~~~~",
    "~~~~~~#################~~~~~",
    "~~~~~<###############~~~~~~~",
    "~~~~~~~############~~~~~~~~~",
    "~~~~~~~~~########~~~~~~~~~~~",
    "~~~~~~~~~~~####~~~~~~~~~~~~~",
  ], 61, 3);
  // The Moor Watch, Lantern Point's hill: the graves on its slope, the old watchtower on its crest, and sunk in the crest
  // the Charnel, where the hill's dead were stacked, two heights down. Up from the lychgate, onto the shoulder at its
  // south-west corner and the crest above it; then down off the crest's north wall onto the Charnel's ledge and down
  // again to its floor, the Moor Gate at its seaward end. Cliffs face south, so the way down runs south.
  const graves = [
    ".......###########...~~~",
    ".....#######^^^^####....",
    ".....###^^^^^^^^#######.",
    ".....###^^^^^^^^#######.",
    "....####^^^444444444####",
    "...#####^^444444444444##",
    "..#####^^444444444^^4444",
    "..#####^^444444##^^{4444",
    "...####^^4444###[^^^^^^^",
    "....##^^^444############",
    "...##^^^^444############",
    "...##^^^^444############",
    "....##^^^^444###########",
    ".....##^^^44444#########",
    "..#####^^{4444444~~####~",
    "...####^^^^^^^^^^~~~~~~~",
    "..####[^^^#########~~~~~",
    "~.#################~~~~~",
    "~..#################~#~~",
    "~...##################.~",
    "~...###################.",
    "~....#################..",
    "~.....###############...",
    "~......#############....",
    "~..........#######......",
    "~.........<#####........",
    "~.......................",
    "........................",
  ];
  stamp(t, graves, 62, 89);
  graves.forEach((l, r) => r < 21 && t.pond(62 + l.search(/[.~]*$/), 89 + r, 30, 1));
  // The hill names its district, so the Graves' colour runs to its edges rather than meeting Mine Hills' by distance.
  t.shapes.push({ level: 2, keys: new Set(graves.flatMap((l, r) => [...l].flatMap((ch, c) => (".~".includes(ch) ? [] : [`${62 + c},${89 + r}`])))), owner: "The Graves" });
  // West Fields steps down to the bay: the farmhouse on its knoll, the wheat on the terrace under it, the pastures at
  // the foot, a way down at either end.
  for (const [level, x0, y0, rows] of [[2, 4, 105, [
    ".........#######.......",
    "........##########.....",
    ".......###########.....",
    ".......############....",
    "......#############....",
    "....###############....",
    "..###################..",
    ".######################",
    ".######################",
    "#######################",
    "#######################",
    ".######################",
    ".######################",
    "..........#############",
    "............###########",
  ]], [3, 13, 106, ["..#####.", ".#######", "########", ".######."]]] as const) t.shapes.push({ level, keys: new Set(rows.flatMap((l, r) => [...l].flatMap((ch, c) => (ch === "#" ? [`${x0 + c},${y0 + r}`] : [])))), owner: "West Fields" });
  for (const [c, r, side] of [[23, 109, "R"], [27, 119, "R"], [4, 117, "L"]] as const) t.stair(2, c, r, side);
  // The Lower Town is the title screen's island, its beach on the bay: the first thing seen from the fire.
  // Widened from the title's island to span the bowl from the fields to the bend where the coast turns south.
  const [X0, W] = [6, 39];
  const sx = (c: number) => X0 + (c * W) / LOWER_TOWN[0]!.length;
  // Notches cut into the widened cliffs, top and foot, so no edge runs on straight.
  const ground = widen(LOWER_TOWN, W).map((l) => [...l]);
  for (const [c, r, ch] of [[23, 75, "."], [24, 75, "."], [30, 75, "."], [31, 75, "."], [17, 78, "^"], [18, 78, "^"], [24, 80, "#"], [25, 80, "#"], [29, 83, "."], [30, 83, "."], [15, 77, "^"], [15, 78, "{"], [16, 78, "4"], [17, 78, "4"], [18, 78, "4"]] as const) ground[r - 75]![c - X0] = ch;
  // Lookout Hill's foot runs on west and down the bay's west shore toward West Fields, its stair moved to the new end,
  // and a height higher over the mine on its shelf, a stair up its west end off the shelf.
  for (const [r, line] of [[78, "...##^^"], [79, "..##[^^^"], [80, ".<######"], [81, "..#######"], [82, "..#######"], [83, ".######"], [84, "#####"], [85, "###"], [86, "###"], [87, "###"], [88, "##"]] as const) {
    [...line].forEach((ch, i) => ch === "." || (ground[r - 75]![i] = ch));
  }
  stamp(t, ground.map((l) => l.join("")), X0, 75);

  // Paved only where the town is: the high street from the first houses along the bowl's foot to the Old
  // Lift, turning down into the fire square, and the castle's climb off it. Out in the country the ways are tracks,
  // kept clear but grass: the Ember Gate road north through the wood, and the farm road down between the fields.
  t.road([10, 74], [34, 74]);
  // East of the deck it starts at the foot of the landing's stair, never under its head.
  t.road([40, 74], [48, 74]);
  t.road([47, 74], [47, 82]);
  t.track([15, 118], [15, 113]);
  // The citadel's terraces go unpaved: only the east ring's town keeps its streets, the alley between its two rows of
  // houses.
  t.road([49, 42], [49, 61]);
  // The village's shore street, straight from the fire square down between its houses, round the inlet's
  // head and along the burned east lane to the Shore Road off Lantern Point's tip. The track out to the mine, and the
  // climb up the Graves to the Moor Gate, stay grass.
  t.road([47, 82], [47, 102]);
  t.road([47, 102], [47, 118], [53, 118], [53, 123], [71, 123], [71, 128]);
  t.bridge({ col: 71, row: 126 }, { col: 71, row: 128 }, 3);
  t.bridge({ col: 9, row: 74 }, { col: 1, row: 74 }, 3);
  t.bridge({ col: 36, row: 7 }, { col: 36, row: 1 }, 3);
  t.bridge({ col: 38, row: 86 }, { col: 38, row: 94 });
  // The climb starts at the fire: a landing at the foot of the bowl's north wall, a tile wider than the wall over it
  // and a stair up each of its outer ends onto Old Town, the castle above.
  t.block(2, 28, 72, 10, 1);
  t.stair(2, 27, 72, "L");
  // The east end steps down two rows onto the high street, its stair on the lower; the Old Lift lands in the corner
  // over it, by the watch tower.
  t.block(2, 37, 73, 1, 1);
  t.block(2, 37, 74, 2, 1);
  t.stair(2, 39, 74, "R");
  // Old Town goes unpaved, so the only streets on the heights are the east ring's crossroads. Off the landing a bridge
  // deck crosses the high street onto the island's east rim, so the two first heights meet; a walker along the street
  // goes up the landing's stairs and over.
  t.road([24, 73], [27, 73]);
  const decks = t.span(2, 35, 73, 2, 4);
  // A gate tower at the mouth of each pass, so from the fire the bowl's sides read as its ways out.
  for (const [c, r] of [[19, 76], [45, 77], [36, 84]] as const) prop("watchtower", c, r);
  // Copses on the rim and in the bowl's corners, so the hollow is green round the fire.
  for (const [x, y, rx, ry, d] of [[20, 71.5, 2, 1.5, 0.6], [41.5, 71.5, 1.5, 1, 0.7]] as const) t.grove(x, y, rx, ry, d);

  // The Harbour's one bonfire, first, so a fall at the Ring wakes here: on the Lower Town's shore under the Old Well.
  t.fires.push({ col: 22, row: 85 }, { col: 35, row: 15 }, { col: 66, row: 121 });

  // The Upper Town, after Whiterun, drawn tile by tile (UPPER_TOWN), three districts each a height up: the wide lower
  // circle with the gate, the chapel and the garrison; the Wind Ward's horseshoe round a moat; and on its own crag in
  // the moat the crown, Highward's gatehouse, reached only by its bridge and the stair off the ledge under it.
  // The Great Gate, a bastion jutting off the lower circle: a tower either side of the road through it, a stair up
  // each of its outer corners, a lantern at each stair's foot and the watch at its head.
  // Watchtowers round the outer wall and the town, and one at the crown's east front corner.
  // Each with its archer: on the platform of the crown's and of the outer towers, walking the foot of the rest. A
  // perched archer stands a quarter tile in front of its tower's base, so it draws over the tower.
  const watch = [[48, 40], [43, 61], [36, 71], [18, 64], [42, 43], [41, 50], [22.5, 55], [36, 61], [34, 41]] as const;
  const atop = new Set(["48,40", "36,71", "34,41", "22.5,55"]);
  // The landing's pinned against its stair's head, the first thing seen coming up it; the square's west corner tower
  // on the lip over the stair below, in line with the lancers' barracks, too tight a corner for the ground a tower keeps.
  const pinnedTowers = new Set(["36,71", "22.5,55"]);
  for (const [c, r] of watch) prop("tower", c, r, pinnedTowers.has(`${c},${r}`) ? { ...blue, fixed: true } : blue);
  for (const [c, r] of watch) {
    if (atop.has(`${c},${r}`)) who("archer", c, r + 0.25, { ...blue, perch: 1.85 });
    else who("archer", c - 1, r + 1, { ...blue, to: { col: c + 1, row: r + 1 } });
  }
  for (const [c, r] of [[25, 64], [37, 64]] as const) prop("sconce", c, r);
  for (const [c, r] of [[28, 64], [34, 64]] as const) who("lancer", c, r, blue);
  // The west wedge, between the rim and the Wind Ward, is the Chapel Close, run out west into the Chapel Spur: the
  // almshouse at the spur's root, the pilgrims' walk along its ridge between churchyard trees on the valley side, the
  // chapel alone at its tip.
  prop("monastery", 13, 53, blue);
  for (const x of [17.4, 20.4, 23.4]) prop("tree", x, 51.6, { fixed: true });
  // Under the spur: the sisters' headstones in a row along the ledge; their pool at the foot, and the door under the
  // altar staked shut till Ysolde tells of the way.
  for (const x of [12.4, 13.8, 17.2, 20.2]) prop("rock", x, 58.4, { scale: 0.55, fixed: true });
  for (const [c, r] of [[13, 62], [18, 60]] as const) prop("bush", c, r);
  prop("bones", 20, 62);
  prop("skullSpike", 11, 60, { fixed: true, unless: "sistersStair" });
  who("warrior", 17, 42, { ...blue, to: { col: 21, row: 44 } });
  // The Chapel Spur: a blade of rock run west off the Close over the valley, the pilgrims' walk along its ridge to the
  // chapel alone at its tip. The Sisters' Stair folds back under it: off the tip onto a ledge of the sisters' graves
  // along its south flank, down at the ledge's east end, and west along its foot past their pool to the door cut in the
  // rock beneath the altar, the sisters' old way to the Chapel Ward, shut until Ysolde tells of it. The castle's own
  // columns are in UPPER_TOWN.
  stamp(t, [
    "........",
    "........",
    "........",
    "......^^",
    "...^^^^^",
    "..^^^^^^",
    ".##^^^^^",
    ".#[^^^^^",
    ".####^^^",
    ".#######",
    ".#######",
    "..######",
    "..#.....",
    ".##.....",
    ".##...ww",
    ".......w",
    "..######",
  ], 8, 47);
  // The gate square is the garrison's training ground, a watchtower either side of its foot: its barracks on the east
  // rim and the lancers' in the south-west corner, pinned. The troops idle by their barracks till the drill is called,
  // then fall in: swordsmen sparring in pairs, a block of lancers at the thrust. Their sergeant walks the ranks. The
  // archers' range is behind the church, the butts on the meadow under the spur.
  prop("barracks", 40, 54, { ...blue, fixed: true });
  prop("barracks", 23, 62, { ...blue, fixed: true });
  prop("archery", 14, 44, { ...blue, fixed: true });
  const drill = { ...blue, act: "drill" } as const;
  const swordPosts = [[34, 54], [35, 54], [37, 54], [34, 55], [37, 55], [38, 55], [34, 56], [37, 56]] as const;
  const swordSpots = [28, 31].flatMap((c) => [54, 56].flatMap((r) => [[c, r, false], [c + 1, r, true]] as const));
  swordSpots.forEach(([c, r, flip], i) => who("warrior", swordPosts[i]![0], swordPosts[i]![1], { ...drill, flip, to: { col: c, row: r } }));
  const lancePosts = [[24, 59], [25, 58], [27, 59], [26, 60], [27, 62], [28, 63]] as const;
  const lanceSpots = [29, 31, 33].flatMap((c) => [[c, 60], [c, 62]] as const);
  lanceSpots.forEach(([c, r], i) => who("lancer", lancePosts[i]![0], lancePosts[i]![1], { ...drill, flip: false, to: { col: c, row: r } }));
  const bowPosts = [[11, 47], [10, 48], [12, 48], [9, 49], [11, 49], [13, 48]] as const;
  const bowSpots = [[10, 42], [10, 44], [10, 46], [8, 43], [8, 45], [8, 47]] as const;
  bowSpots.forEach(([c, r], i) => who("archer", bowPosts[i]![0], bowPosts[i]![1], { ...drill, flip: false, to: { col: c, row: r } }));
  // The sergeant's beat stops the day the Warlord falls.
  who("warrior", 27, 58, { ...blue, unless: "warlordDead", to: { col: 33, row: 58 } });
  // The Wind Ward, after Whiterun's: the town's great tree on a plaza facing the keep's bridge, and its drinkers; the
  // captains' houses out on the horseshoe's two arms, and a lancer at each stair head.
  prop("tree", 33.5, 49.4, { scale: 1.6, fixed: true });
  who("warrior", 28, 52, { ...blue, to: { col: 30, row: 52 } });
  prop("house2", 42, 39, blue);
  // The west arm is the town's woodyard: the Northwood's logs in one stack in a pen fenced close round it, and in the
  // arm's north-east corner behind it the yard's office, where the carrier waits and reports each full pile it brings
  // up from the cabins. A one-tile gate in the middle leaves a rail and a post either side of it, as the farm's pens
  // have. The office stands wholly on the plateau, the wood at its back, so it is pinned, the corner being too tight
  // for the clear ground a house keeps; the pen keeps a row off it, as that ground may not take a post.
  t.fences.push({ col: 17, row: 39, w: 5, h: 3, gate: 2, gateW: 1 });
  prop("logStack", 19, 40.3);
  prop("house1", 20, 37, { ...blue, fixed: true });
  who("pawn", 22, 38, { ...blue, act: "carry" });
  for (const [c, r] of [[20, 46], [35, 50], [37, 47]] as const) who("lancer", c, r, blue);
  who("lancer", 39, 46, { ...blue, to: { col: 42, row: 46 } });
  // The crown, after Dragonsreach: the keep behind a forecourt, the guardhouse on its west side and a tower at its east
  // corner, a garden either side, and off the south-west corner a porch over the drop where the watch looks down the
  // whole climb to the bay. The guardhouse is pinned against the crown's west edge, a row clear of the keep and the
  // gate's lancers: the crown is too narrow there for the ground a barracks keeps round it.
  prop("castle", 31, 39, blue);
  prop("barracks", 26, 42, { ...blue, fixed: true });
  for (const [c, r] of [[27.4, 37.6], [28.2, 38.8], [35.6, 38.6]] as const) prop("tree", c, r, { fixed: true });
  for (const [c, r] of [[26, 39], [37, 40]] as const) prop("bush", c, r);
  who("archer", 28, 45, blue);
  who("lancer", 38, 44, blue);
  // The Burg Gate stands open: a lancer either side of its door, the guard in the forecourt.
  for (const [c, r] of [[30, 42], [34, 43]] as const) who("lancer", c, r, blue);
  for (const c of [30, 33]) who("lancer", c, 41, blue);

  // Old Town: the busiest ground in Aurum. The market under the terraces, a smithy corner, cottages on every
  // spare ledge, folk at their trades, and the watch walking the stairs between the tiers.
  // Houses either side of the market row at the stairs' head.
  for (const [c, r, art] of [[20, 66, "house1"], [24, 67, "house3"], [40, 68, "house2"], [43, 67, "house1"]] as const) prop(art, c, r, blue);
  // The east ring's town: the east lane as its alley, a terrace of six houses down each side, and the ring's market
  // halfway along, a paved square with a street out of each side: the alley north and south, a stair east down to the
  // back street, a stair west up into the garrison's ward.
  // The terrace's head house is a hall under the east lane's tower: the Lane House, where the east lane's last folk
  // sleep. Pinned, as the strip between the rock and the road is its own width and no wider.
  // The east row is pinned a tile off the road, along the ring's lip.
  for (const [r, west, east] of [[44, "barracks", "house1"], [47, "house3", "house2"], [50, "house1", "house3"], [55, "house2", "house1"], [58, "house1", "house3"], [61, "house3", "house2"]] as const) {
    prop(west, 46, r, r === 44 ? { ...blue, fixed: true } : blue);
    prop(east, 52, r, { ...blue, fixed: true });
  }
  prop("goldStone", 52, 53);
  who("pawn", 51, 53, { color: "yellow", act: "meat", flip: true });
  who("pawn", 57, 52, { ...blue, act: "carry", to: { col: 58, row: 62 } });
  // The ring's east lip pushed out under the right-hand row, stepping as it goes.
  for (const [r, c] of [[46, 54], [47, 53], [47, 54], [48, 54], [49, 54], [60, 54], [61, 54], [62, 54]] as const) t.block(2, c, r, 1, 1);
  // Off the market a cross street down a stair off the ring to a back street along the lowland under it, a row of houses
  // down each side, the west row broken where the stair comes down.
  for (const [c, r, art] of [[56, 46, "house1"], [56, 49, "house3"], [56, 55, "house2"], [56, 58, "house1"], [56, 61, "house3"]] as const) prop(art, c, r, blue);
  // The east row stands only where the Mine Hills' foot leaves it room: the lower two pinned against it, clear of the
  // street, and last the Weighhouse, where the hill's loads are weighed before the castle road, clear of the landing
  // under the bench stair.
  t.ground("harbour", 61, 45, 1, 1);
  for (const [r, art] of [[46, "house2"], [49, "house1"], [52, "house3"]] as const) prop(art, 59, r, { ...blue, fixed: true });
  prop("barracks", 60, 62, { ...blue, fixed: true });
  t.block(1, 55, 52, 1, 1);
  t.stair(2, 55, 52, "R");
  t.road([58, 45], [58, 53], [58, 61]);
  t.road([56, 52], [58, 52]);

  // The Lower Town, as clusters each with its own life (after the Witcher's Oxenfurt): the paved market round the fire,
  // the Old Well in the hill's cave west of the square (up is the castle and the sky, down is the drowned), the west quarter's houses thinning out toward the archery butts, the east quarter's smithy,
  // garden and garrison, and the docks on the shore; a watchtower at each gate. Folk walk between them at their work.
  prop("goldStone", 37, 80);
  // The work is done out where its stuff is, the woods, the hills, the farm and the village's houses; the market
  // keeps a trader. The crowd that stood here once drew from rng, drawn still so the woods grown after keep their places.
  for (let i = 0; i < 10; i++) rng.next();
  who("pawn", 34, 79, { color: "yellow", act: "meat", to: { col: 30, row: 79 } });
  // The west quarter: close round the square, sparser toward the fields.
  for (const [c, r, art] of [[23, 76, "house2"], [20, 76, "house1"], [16, 76, "house3"], [12, 76, "house2"], [24, 82, "house3"], [21, 82, "house2"], [11, 82, "house1"], [24, 85, "house1"], [21, 85, "house3"], [27, 85, "house2"], [12, 86, "house3"]] as const) prop(art, c, r, blue);
  // Wren's butts: once the troll is dead Wren goes shooting in the Emberwood, and the target stands alone.
  prop("archery", 22, 102, blue);
  who("archer", 24, 104, { ...blue, unless: "trollKey" });
  prop("watchtower", 8, 77);
  who("lancer", 10, 75, { ...blue, to: { col: 15, row: 75 } });
  // The east quarter, where the shore street leaves the square: houses on the inlet's shore, the barracks, the gate's
  // watchtower.
  for (const [c, r, art] of [[57, 83, "house2"], [60, 83, "house1"], [54, 87, "house3"], [58, 87, "house2"]] as const) prop(art, c, r, blue);
  prop("barracks", 53, 84, blue);
  who("warrior", 51, 82, { ...blue, to: { col: 56, row: 82 } });
  prop("watchtower", 58, 75);
  // The watch along the main way.
  who("warrior", 42, 81, { ...blue, to: { col: 51, row: 81 } });

  // The Docks: fish huts along both shores of the bay, boats out on the water.
  for (const [c, r] of [[18, 90], [23, 91]] as const) prop("fishHut", c, r);
  for (const [c, r] of [[22, 97], [38, 98], [32, 101], [36, 93]] as const) prop("boat", c, r, { flip: c > 32 });
  // The boat to the sea cave, moored at the pier's end.
  prop("boat", 40, 94);
  // The merchant berth, empty three winters: the first ship ties up once the Warlord falls.
  prop("boat", 42, 98, { when: "warlordDead" });
  who("pawn", 21, 93, { ...blue, act: "meat" });
  who("turtle", 20, 92);
  who("rubberDuck", 28, 98);

  // The Northwood: woodcutters' cabins in the trees, a lookout on the crag.
  prop("house1", 22, 24, blue);
  prop("house1", 10, 22, blue);
  prop("house2", 25, 15, blue);
  prop("tower", 15, 13, blue);
  const gateOpen = { ...blue, when: "emberGateOpen" } as const;
  // The woodcutters out from their cabins' doors into the plateau's trees, and back with the logs to the pile by each
  // door. The ledge is narrow round the north cabin: one tree there clears the cabin's own roof.
  for (const [c, r] of [[12, 23], [24, 26], [26, 16]] as const) prop("logPile", c, r);
  // Each at its own spot round the door and the pile, never in a row.
  fell(t, { col: 9, row: 24 }, { col: 7, row: 13 });
  fell(t, { col: 11, row: 23 }, { col: 8, row: 18 });
  fell(t, { col: 21, row: 26 }, { col: 18, row: 19 });
  fell(t, { col: 23, row: 27 }, { col: 17, row: 26 });
  fell(t, { col: 24, row: 25 }, { col: 20, row: 29 });
  fell(t, { col: 25, row: 16 }, { col: 25, row: 20 }, { left: true });
  who("bear", 8, 18, { to: { col: 14, row: 26 } });
  t.grove(18, 22, 13, 9, 0.5);
  // The cleft between the Northwood and the cabins' ledge let out at its foot, one walker wide, onto the track, and
  // cleared of the wood along it so it reads as a way through.
  t.block(1, 25, 22, 1, 1);
  for (let r = 10; r <= 24; r++) for (let c = 20; c <= 25; c++) if (t.grid[r]![c] === "T") t.grid[r]![c] = ".";
  for (const [c, r] of [[26, 25], [27, 25], [28, 25], [27, 26]] as const) t.grid[r]![c] = ".";
  // The lumber camp at the wood's foot by the Ember Gate road, the cabins' logs stacked for the road.
  prop("logPile", 11, 68);

  // The goblins' camp in the meadow behind the Northwood: Emberwood's raiders dug in on the Harbour's side of the
  // Ember Gate, out of the town's sight.
  prop("goblinHut", 6, 7);
  // Two torches and a spear: winnable at the start, with nothing but the sword (three met at once killed in five seconds).
  for (const [c, r] of [[4, 9], [8, 9]] as const) who("torch", c, r, { unless: "emberGateOpen" });
  who("spear", 6, 10, { unless: "emberGateOpen" });
  // The gate open, the town keeps a watch on it.
  who("warrior", 37, 4, gateOpen);

  // The Mine Hills, the outside of a working mine: a mine cut into each bench's corner and the crag's face, the gold dug
  // out of sight inside, and diggers in and out of the doors with it, down the stairs to the stockpile at the camp. The
  // workings' grey spoil lies by each door. The deep face's cave under the crest is boarded up since its ore came up grey.
  prop("cave", 79, 12, { fixed: true });
  // The upper bench: the old mine in the crest's face, in its west corner.
  prop("goldMine", 70, 13, { fixed: true });
  for (const [c, r, scale] of [[67.4, 14.3, 1], [72.3, 14.3, 0.6]] as const) prop("rock", c, r, { scale, fixed: true });
  // The draws of the crowd that stood here once, so the woods grown after keep their places.
  for (let i = 0; i < 12; i++) rng.next();
  // The crest, split by a gully under the crag: its west half up the west stair, its east half only by the long way round
  // to the east stair, a mine cut into the crag's face on each, and the lookout on the crag's peak, up its stair off the
  // west half, over the sea the ships stopped coming in on.
  prop("watchtower", 76, 5, { fixed: true });
  who("archer", 76, 5.25, { ...blue, perch: 1.85 });
  for (const c of [72, 78]) prop("goldMine", c, 9, { fixed: true });
  for (const [c, r] of [[69.6, 10.4], [80.4, 10.4]] as const) prop("rock", c, r, { fixed: true });
  // The lower bench: the new mine in the corner between the upper bench's face and the sea, and a shed for the tools.
  prop("goldMine", 77, 18, { fixed: true });
  for (const [c, r] of [[74.6, 18.4], [75.3, 19.3]] as const) prop("rock", c, r, { fixed: true });
  prop("house3", 78, 21, blue);
  // The far shelf down the east stair, a step off the lower bench's corner: a mine over the sea.
  prop("goldMine", 83, 16, { fixed: true });
  prop("rock", 85.4, 16.4, { fixed: true });
  // Trees in clumps where the work leaves room: on the crag and its north slope, the east crest's end, the upper bench
  // below the cave, and the lower bench's corners.
  for (const [c, r] of [[74, 4], [78.2, 4.3], [72, 4], [80.6, 5.3], [80, 7], [81.2, 7.3], [80, 14], [81.3, 14.4], [78.2, 15.1],
    [68, 18], [69.2, 18.4], [68.4, 19.2], [80, 20], [81.4, 20.3], [81, 21.2], [72, 24], [73.3, 24.3], [72.6, 25.1]] as const)
    prop("tree", c, r, { fixed: true });
  // The miners' camp at the foot of the bench stair: their houses, the stockpile the diggers bring the gold down to,
  // and a carrier taking it on up the castle road to the forge. The one heap of gold on the hill is here.
  for (const [c, r, art] of [[74, 34, "house1"], [78, 33, "house2"]] as const) prop(art, c, r, blue);
  heap(t, 69, 32);
  for (const [c, r] of [[69, 33], [71, 33], [70, 30], [67, 33]] as const) prop("goldStone", c, r);
  // Each digger rests somewhere of its own about the camp between trips, not in a row.
  who("pawn", 68, 31, { ...blue, act: "dig", to: { col: 70, row: 14 } });
  who("pawn", 72, 30, { ...blue, act: "dig", to: { col: 77, row: 19 }, flip: true });
  who("pawn", 66, 33, { ...blue, act: "dig", to: { col: 83, row: 17 } });
  who("pawn", 71, 34, { ...blue, act: "dig", to: { col: 72, row: 10 }, flip: true });
  who("pawn", 76, 32, { ...blue, act: "dig", to: { col: 78, row: 10 }, flip: true });
  who("pawn", 32, 62, { ...blue, act: "fetch", to: { col: 74, row: 32 }, flip: true });

  // The Old Bridge: Saltreach's toll and trade post, its yellow militia looking over every load that crosses, the
  // carriers waiting their turn.
  prop("fishHut", 4, 70);
  prop("goldStone", 9, 69);
  who("lancer", 3, 75, { color: "yellow", to: { col: 3, row: 73 } });
  who("pawn", 6, 73, { color: "yellow", act: "meat" });
  who("pawn", 8, 75, { ...blue, act: "gold", flip: true });

  // West Fields: a farm on the farm road. The farmstead on its knoll with a copse beside it, paddocks of sheep and
  // pigs, and below them fenced fields in crop rows and fenced pastures, worked by farmhands.
  prop("house3", 16, 107, blue);
  prop("house1", 26, 110, blue);
  t.grove(25, 103, 2.5, 2, 0.9);
  t.fences.push({ col: 8, row: 98, w: 6, h: 4, gate: 2 }, { col: 15, row: 99, w: 5, h: 4, gate: 2 });
  for (const [c, r] of [[9, 99], [11, 100], [10, 100]] as const) who("sheep", c, r);
  for (const [c, r] of [[16, 100], [17, 101]] as const) who("pig", c, r);
  // The pastures, fenced to the fields' own edges, the flocks grazing in them. Every pen on the farm is gated at its foot.
  t.fences.push({ col: 4, row: 120, w: 10, h: 6, gate: 4 }, { col: 15, row: 121, w: 8, h: 5, gate: 3 });
  t.fences.push({ col: 6, row: 112, w: 8, h: 5, gate: 3 }, { col: 16, row: 113, w: 10, h: 5, gate: 4 }, { col: 28, row: 113, w: 9, h: 5, gate: 3 });
  for (const [c, r] of [[8, 123], [10, 122], [7, 124]] as const) who("sheep", c, r);
  butcher(t, 5, 122);
  butcher(t, 12, 124, true);
  for (const [c, r] of [[18, 123], [20, 124], [21, 123]] as const) who("pig", c, r);
  // Feed put out for the stock, and a hand hoeing each field.
  for (const [c, r] of [[9, 121], [19, 122], [12, 99], [18, 100]] as const) prop("feedTrough", c, r, { fixed: true });
  for (const [c, r] of [[8, 114], [22, 116], [31, 115]] as const) who("pawn", c, r, { ...blue, act: "pickaxe" });
  who("pawn", 26, 118, { ...blue, act: "meat", to: { col: 26, row: 112 } });

  // The Graves, after Firelink's graveyard on the slope behind the shrine: the path up from the point crosses the town's
  // own dead and goes down into the Charnel, the Moor Gate at its seaward end, shut from this side. The Grey's dogs,
  // come over the moor and not through the gate, in the Charnel, far past a new hero (three
  // gnolls and a shaman, 45 hp and 9 a blow apiece, two of them throwing). Foes rise again at every rest, so the gate
  // opened from Barrowmoor is what clears the hill for good: the dogs and the walking dead go, and a gravedigger comes up
  // to put it right.
  const held = { unless: "moorGateOpen" } as const;
  // The foot: a lantern either side of the lychgate where the road starts up, the gravedigger's cottage and yard, and a
  // grave half dug.
  for (const [c, r] of [[70, 116], [75, 116]] as const) prop("sconce", c, r);
  prop("house2", 79, 116, blue);
  prop("woodPile", 82, 115);
  prop("tools", 76, 118);
  prop("bones", 75, 117);
  who("pawn", 77, 118, { ...blue, act: "pickaxe", unless: "moorGateOpen" });
  // The town's dead on the slope, a plot either side of the road up: a stake at each grave's head in rows, as every
  // graveyard in the pack's art is marked, a gap between to walk them, bones the dead left climbing out, and a lantern
  // on up to the shoulder. No trees on the hill: a dead tree's art spans a tile each side, over the stakes and the cliffs.
  for (const [c, r] of [[66, 108], [68, 108], [70, 108], [68, 110], [70, 110], [75, 108], [77, 108], [79, 108], [81, 108], [75, 110], [77, 110], [79, 110], [81, 110]] as const) prop("skullSpike", c, r, { fixed: true });
  for (const [c, r] of [[69, 109], [76, 109], [80, 109]] as const) prop("bones", c, r);
  for (const [c, r] of [[76, 111], [67, 106]] as const) prop("sconce", c, r);
  // The dead walk the plots.
  who("skull", 71, 111, { ...held, to: { col: 76, row: 112 } });
  who("skull", 68, 112, { ...held, to: { col: 71, row: 112 } });
  who("gnoll", 76, 105, { ...held, to: { col: 79, row: 105 } });
  prop("goldStone", 73, 112);
  // The crest: the old watch still held, its tower and beacon the highest thing east of the castle, so the fire square
  // sees it, the last of the Moor Watch's bows on its roof, skulls staked at the head of the stair down.
  prop("tower", 76, 94, blue);
  who("archer", 76, 94.25, { ...blue, perch: 1.85 });
  prop("sconce", 79, 94);
  for (const [c, r] of [[83, 95], [84, 96]] as const) prop("skullSpike", c, r);
  who("bat", 73, 95, held);
  // The back shelf, under the crest's west wall: the hill's oldest dead along it, bones the walking dead dropped, and at
  // its dead end the crypt of the house that kept the Watch, its plot before it, one grave robbed and its gold left lying,
  // and one of the Watch's dead still crouched behind his shield over it.
  prop("house1", 75, 91, { color: "black", fixed: true });
  for (const [c, r] of [[68, 99], [68, 100], [69, 102], [71, 91], [73, 91]] as const) prop("skullSpike", c, r, { fixed: true });
  for (const [c, r] of [[71, 93], [69, 96], [70, 101]] as const) prop("bones", c, r);
  who("skullGuard", 70, 91);
  prop("goldStone", 72, 91);
  who("skull", 70, 99, { ...held, to: { col: 70, row: 93 } });
  // Below the shelf on the west, the last two graves dug before the Grey by the stair down, and up the strip the dead
  // who keep them, crouched at their shields with a lane either side.
  for (const r of [94, 98]) who("skullGuard", 66, r);
  for (const [c, r] of [[65, 103], [67, 103]] as const) prop("skullSpike", c, r, { fixed: true });
  for (const [c, r] of [[67, 93], [65, 104]] as const) prop("bones", c, r);
  // Behind the crest, the paupers' field: one row of graves with no names, dug up by robbers come over the moor with
  // the dogs, their hide hut pitched at the far end; gone with the dogs when the gate is opened.
  for (const c of [77, 79, 81]) prop("skullSpike", c, 91, { fixed: true });
  for (const c of [78, 80]) prop("bones", c, 92);
  prop("goblinHut", 83, 92, { ...held, fixed: true });
  who("thief", 77, 92, { ...held, to: { col: 81, row: 92 } });
  // The Charnel: the dogs' den on its floor, graves dug up for the rings and bones flung about. The Moor Gate's
  // barricade at its seaward end, timber stacked by it and a skull staked either side for its posts.
  for (const [c, r] of [[77, 100], [80, 99], [82, 101], [80, 102]] as const) prop("bones", c, r);
  // Their den a hide hut in the floor's west corner, gone with them when the gate is opened.
  prop("goblinHut", 75, 100, { ...held, fixed: true });
  for (const [c, r] of [[79, 101], [82, 100]] as const) who("gnoll", c, r, held);
  who("shaman", 80, 100, held);
  prop("woodPile", 82, 99);
  for (const c of [83, 85]) prop("skullSpike", c, 100, { fixed: true });
  // The gate open, the dead put back and the gravedigger at the plots.
  who("pawn", 72, 110, { ...blue, act: "pickaxe", when: "moorGateOpen", to: { col: 73, row: 112 } });

  // Lantern Point, the lighthouse on the south-east headland at the Graves road's foot, the cove's gold behind it. Dark
  // three winters, with no ship to light in; lit again the day the Warlord falls.
  // The road climbs the light from the west. The far stair drops into the gold cove.
  stamp(t, [
    "~~####~~~",
    "~~#####~~",
    "~~#####>~",
    "~<#####~~",
    "~~~###ww~",
    "~~wwwwwww",
    "~~wwwwwww",
    "~~wwwwwww",
    "~~~wwwwww",
  ], 73, 119);
  prop("tower", 77, 121, { ...blue, fixed: true });
  prop("sconce", 75, 122, { when: "warlordDead" });
  prop("house1", 68, 119, blue);
  prop("fishHut", 63, 121);
  who("archer", 77, 121.25, { ...blue, perch: 1.85 });
  for (const [c, r] of [[68, 121], [69, 122], [73, 125], [82, 124]] as const) prop("tree", c, r, { fixed: true });
  for (const [c, r] of [[67, 128], [74, 128]] as const) prop("boat", c, r, { flip: c > 71 });
  prop("goldStone", 84, 123);
  t.grove(82, 121, 1.5, 1.5, 0.8);
  t.grove(83, 118, 1.5, 1.5, 0.6);


  // The island is the Lower Town: what stood on its ground before goes, and its own folk and scenery come, as the
  // title screen draws them (introAtlas.ts, widened from X0, shifted down 73).
  const old = (c: number, r: number) => c >= X0 + 1 && c <= X0 + W - 2 && r >= 74 && r <= 91;
  t.props = t.props.filter((p) => !old(p.col, p.row));
  t.dwellers = t.dwellers.filter((d) => !old(d.col, d.row));
  t.fences = t.fences.filter((f) => !old(f.col, f.row));
  const pinned = { fixed: true } as const;
  prop("tower", sx(6.9), 75.9, { ...blue, ...pinned });
  who("archer", sx(6.9), 76.15, { ...blue, perch: 1.85 });
  prop("cave", sx(9.5), 80.9, { ...pinned, scale: 0.85 });
  // As the title draws the landfall now: a chapel on the ridge's first terrace, the butts a step above, the barracks on
  // the high terrace (a row down from the title's, whose top row is the high street here), a house at the climb's foot.
  prop("monastery", sx(20), 79.85, { ...blue, ...pinned });
  prop("barracks", sx(10.4), 75.85, { ...blue, ...pinned });
  prop("archery", sx(15.7), 76.85, { ...blue, ...pinned });
  prop("house1", sx(20.6), 84.85, { ...blue, ...pinned });
  prop("house2", sx(19.1), 87.25, { ...blue, ...pinned });
  prop("boat", sx(13.5), 87.6, pinned);
  // The mine on the west shelf, under the cliff the title sets it against, diggers in and out of it.
  prop("goldMine", 12, 80.35, { ...pinned, scale: 0.89 });
  who("pawn", 8.2, 81.6, { ...blue, act: "dig", to: { col: 12, row: 81 } });
  who("pawn", 11, 81.7, { ...blue, act: "dig", to: { col: 13, row: 81 }, flip: true });
  // The terrace up the new stair, scrub and a fallen stone under the tower.
  prop("bush", 12.2, 77.5, pinned);
  prop("rock", 11.6, 78.6, pinned);
  // The title's trees and stones, less those that land on a stair here, shut a nook off or stand on the causeway; the
  // stones a row down off the cliff faces they would land on here.
  for (const [c, r] of [[18.6, 3.5], [5.2, 6.6], [19.9, 4.8], [22.4, 6.2]] as const) prop("tree", sx(c), 73 + r, pinned);
  for (const [c, r] of [[9.4, 10.6], [18.6, 12.5], [3.3, 12.6], [22.6, 10.6]] as const) prop("bush", sx(c), 73 + r, pinned);
  for (const [c, r] of [[23, 13.6], [14.6, 10.3]] as const) prop("rock", sx(c), 73 + r, pinned);
  for (const [c, r] of [[12.2, 16.8], [16.4, 16.4], [8.6, 17.4], [24.6, 17]] as const) prop("waterRock", sx(c), 73 + r, pinned);
  // Each at its post, as the title has them, set off their buildings here by the title's own offsets (the town is wider,
  // its buildings are not): the monk before the chapel, a warrior before the barracks, an archer at the butts, a lancer
  // at the house by the climb, a pawn idling at the cave's mouth, another raising the house by the boat.
  who("monk", 34.6, 80.8, blue);
  who("warrior", 21, 76.75, { ...blue, to: { col: 19, row: 76.75 } });
  who("archer", 28.8, 77.75, blue);
  who("lancer", 37.4, 85.75, { ...blue, to: { col: 35.9, row: 85.75 } });
  who("pawn", 19.3, 81.85, blue);
  who("pawn", 34.8, 87.2, { ...blue, act: "hammer", flip: true });
  prop("fishHut", sx(9.8), 88.2, pinned);
  // The east pair a step down off the plateau, raised here where the title's is lowland.
  for (const [c, r] of [[13.5, 85.4], [15, 85.1], [40.8, 85.2], [42, 86.2]] as const) who("sheep", c, r);
  // The hill's west foot: the miners' house on the shelf, and a watchtower on the shore spur looking over the bay to the farm.
  prop("house2", 12, 84, blue);
  prop("watchtower", 7, 87, pinned);
  who("archer", 7, 87.25, { ...blue, perch: 1.85 });
  // The island's terraces carried round the bay's upper curve, the shore left as it lies: the west terrace down to the
  // north-west corner, its stair moved to the beach, and the east plateau out to the square.
  // Each row a run of its own length, so the cliffs step in and out like the island's.
  const raised = [[83, 12, 17], [84, 11, 16], [85, 11, 15], [86, 12, 15], [87, 13, 14], [80, 38, 40], [81, 37, 41], [82, 38, 40], [83, 39, 41]] as const;
  const under = (c: number, r: number) => raised.some(([y, a, b]) => r === y && c >= a && c <= b);
  t.blocks = t.blocks.filter((b) => !(b.level === 1 && under(b.x, b.y)));
  t.ways = t.ways.filter((w) => !(w.col === 14 && w.row === 83));
  for (const [y, a, b] of raised) t.block(2, a, y, b - a + 1, 1);
  t.block(1, 16, 86, 1, 1);
  t.stair(2, 16, 86, "R");

  // The fire square at the island's east foot, the hub: a lancer,
  // the shore street leaving it south.
  t.grove(56.5, 80, 0.8, 0.6, 1);
  who("lancer", 45, 77, blue);

  // The lookout halfway down the cliff path: a bench of logs over the sea, and what the last watch left.
  prop("logPile", 70, 71);
  for (const [c, r] of [[71, 73], [70, 74], [72, 72]] as const) prop("goldStone", c, r);

  // The village down the bay's east coast, on the one shore street from the fire to the lighthouse, lit by lanterns:
  // its head between a house and the garrison, houses down both sides, the docks, the market and Maren's pier on the
  // bay side, and the burned east lane where it turns for the point.
  for (const [c, r] of [[49, 84], [49, 89], [48, 96], [49, 105]] as const) prop("sconce", c, r);
  prop("house1", 44, 85, blue);
  prop("house3", 45, 88, blue);
  prop("fishHut", 51, 87);
  // A fish hut on stilts in the pond above Maren's post.
  prop("fishHut", 40, 90, pinned);
  for (const [c, r, art] of [[51, 90, "house2"], [51, 94, "house1"], [52, 98, "house3"]] as const) prop(art, c, r, blue);
  // A trader for each road opened, so the market by the docks fills as the hero's work goes on: Saltreach's fish
  // once the bull is beaten, ore down from the hills once the troll is dead.
  who("pawn", 44, 90, { color: "yellow", act: "meat", when: "bullWon", to: { col: 46, row: 90 } });
  who("pawn", 45, 95, { ...blue, act: "gold", when: "trollKey" });
  // The village builds: hammers at the houses down the street, timber carried down to them.
  who("pawn", 47, 88, { ...blue, act: "hammer", flip: true });
  who("pawn", 49, 90, { ...blue, act: "hammer", flip: false });
  who("pawn", 51, 98, { ...blue, act: "hammer", flip: true });
  who("pawn", 49, 92, { ...blue, act: "wood", to: { col: 49, row: 87 } });

  // The east lane, the village's last houses before the point, taken in the first nights: the taken carried its folk
  // off to the Gallows Yard and burned what they left. Its doors stay shut and no one walks it; the Warlord dead, they
  // come home.
  for (const [c, r, art] of [[41, 101, "house1"], [45, 101, "house2"], [43, 104, "house3"]] as const) prop(art, c, r, blue);
  for (const [c, r, art] of [[43, 108, "house1"], [52, 106, "house3"]] as const) prop(art, c, r, blue);
  const home = { ...blue, when: "warlordDead" } as const;
  who("pawn", 42, 102, home);
  who("pawn", 46, 103, { ...home, act: "hammer", flip: true });

  const exits: AreaExit[] = [
    { to: "saltreach", name: "Old Bridge", kind: "open", at: { col: 1, row: 74 } },
    { to: "barrowmoor", name: "Moor Gate", kind: "shortcut", at: { col: 84, row: 99 }, shut: "moorGateOpen" },
    { to: "emberwood", name: "Ember Gate", kind: "gate", at: { col: 36, row: 1 }, shut: "emberGateOpen" },
    { to: "burg", name: "The Old Lift", kind: "shortcut", at: { col: 39, row: 73 }, shut: "oldLiftDown" },
    { to: "burg", name: "The Sisters' Stair", kind: "gate", at: { col: 12, row: 60 }, shut: "sistersStair" },
    { to: "burg", name: "Burg Gate", kind: "open", at: { col: 31, row: 40 } },
    { to: "undercroft", name: "The Old Well", kind: "drop", at: { col: Math.round(sx(10)), row: 82 } },
    { to: "ingle", name: "The Ingle", kind: "open", at: { col: 23, row: 82 }, shut: "embersGiven" },
  ];
  // One shade by height over the whole Harbour, as the title paints its island: salt grass by the sea, greening up the
  // hills to a gold capital. Only the fenced crops and the Graves keep colours of their own.
  const ramp = [5, 3, 2, 1, 1];
  const districts: District[] = [
    { name: "The Upper Town", at: { col: 31, row: 60 }, levels: [2, 3], palette: ramp, dress: "harbour", decor: 2 },
    { name: "Old Town", at: { col: 36, row: 71 }, levels: [2], palette: ramp, dress: "harbour", decor: 2 },
    { name: "The Chapel Close", at: { col: 21, row: 54 }, levels: [3], palette: ramp, dress: "burg", decor: 1.5 },
    { name: "The Lower Town", at: { col: Math.round(sx(13)), row: 85 }, levels: [1], palette: ramp, dress: "harbour", decor: 0 },
    { name: "Lookout Hill", at: { col: Math.round(sx(13)), row: 78 }, levels: [2, 3, 4, 5], palette: ramp, dress: "harbour", decor: 0 },
    { name: "The Docks", at: { col: 44, row: 98 }, levels: [1], palette: ramp, dress: "saltreach", decor: 2 },
    { name: "West Fields", at: { col: 16, row: 112 }, palette: ramp, dress: "harbour", decor: 1 },
    // The fields and pastures, on the farm's own green (painted patches read as flat colour): the fields drawn in crop
    // rows, each fenced, a track between; unnamed, so no label sits on them.
    ...([[6, 112, 8, 5, true], [16, 113, 10, 5, true], [28, 113, 9, 5, true], [4, 120, 10, 6, false], [15, 121, 8, 5, false]] as const).map(([x, y, w, h, crops]): District => ({ name: "", at: { col: x + (w >> 1), row: y + (h >> 1) }, palette: [3], dress: "harbour", decor: 0.4, crops, box: { x, y, w, h } })),
    { name: "The Northwood", at: { col: 18, row: 30 }, levels: [1, 2, 3], palette: ramp, dress: "emberwood", decor: 1.5, groves: true },
    { name: "Mine Hills", at: { col: 74, row: 18 }, levels: [1, 2, 3, 4], palette: ramp, dress: "crags", decor: 2.5, trees: 0.06 },
    { name: "Lantern Point", at: { col: 73, row: 121 }, levels: [1, 2], palette: ramp, dress: "saltreach", decor: 1.5 },
    { name: "The Burg Gate", at: { col: 31, row: 43 }, levels: [2, 3, 4, 5], palette: ramp, dress: "harbour", decor: 0 },
    // The cliff path keeps the town's green, or the Graves' dead grass runs up it; unnamed, as the fields are.
    { name: "", at: { col: 69, row: 72 }, palette: ramp, dress: "harbour", decor: 1, box: { x: 61, y: 58, w: 20, h: 31 } },
    // Down into the Charnel the ground darkens a shade a height: the crest as the hill has it, the ledge teal, the
    // floor the web's dimmed teal (6), darker than any ground outside.
    { name: "The Charnel", at: { col: 80, row: 99 }, palette: [6, 6, 5, 4], dress: "barrowmoor", decor: 1, trees: 0, gloom: true, box: { x: 74, y: 95, w: 12, h: 9 } },
    // The Graves alone of the Harbour's hills keep no green: dead grass from the lychgate to the crest, the town's own
    // greens stopping at its foot.
    { name: "The Graves", at: { col: 76, row: 106 }, levels: [1, 2, 3, 4], palette: [4], dress: "barrowmoor", decor: 1.5, trees: 0, gloom: true },
  ];
  // Messages on the ground, after the Souls games: at the Old Well's cave, on the pier, at the Graves road's foot and on
  // the Watch's rock, and on the boards over the Mine Hills' deep face.
  const notes: Note[] = [
    { at: { col: Math.round(sx(9)), row: 83 }, text: "The Old Well, sunk in the hill's cave. A rope down; no way back up." },
    { at: { col: 39, row: 91 }, text: "Seek the stair beside the chapel. Ask the Mother." },
    // Shown once Ferrow's embers are carried, beside the fire they came off.
    { at: { col: 25, row: 86 }, text: "R: Heal" },
    { at: { col: 71, row: 117 }, text: "Our own dead ahead. Be wary of the crest." },
    { at: { col: 78, row: 95 }, text: "Fog ahead. Mind the wick." },
    { at: { col: 77, row: 13 }, text: "SHUT. Grey rock ahead. Do not dig. - D." },
  ];
  // One main street, the rest branches (docs/world/lanternport/lore.md, "The ways"): each way out a lane through the
  // woods, opening on a clearing where there is something to stop for, and every other lowland tile shut by trees.
  const lanes: readonly (readonly [number, readonly (readonly [number, number])[]])[] = [
    // The main street: the pier, the fire's beach, the square, the landing's stair.
    [2.6, [[38, 93], [37, 86], [22, 86], [17, 86]]],
    [2.6, [[37, 86], [46, 82], [47, 75], [40, 74]]],
    // West to the Old Bridge.
    [1.8, [[40, 74], [10, 74], [1, 74]]],
    // North round the castle's west side to the Ember Gate, the sisters' door, the goblins' meadow, the plateau's stair and
    // the woodcutters' cleft off it.
    [2, [[10, 74], [8, 68], [6, 60], [5, 50], [9, 42], [14, 34], [24, 33], [33, 28], [35, 15], [36, 1]]],
    [1.6, [[6, 62], [16, 62]]],
    [1.6, [[34, 6], [20, 4], [6, 7]]],
    [1.4, [[17, 33], [17, 31]]],
    [1.1, [[33, 27], [25, 24], [21, 15], [22, 6]]],
    // South down the west shore to the farm, and round the foot of the bay to the shore street.
    [1.8, [[9, 74], [4, 80], [4, 103], [24, 104], [27, 109], [27, 119], [3, 118]]],
    [1.4, [[4, 82], [7, 80]]],
    [1.6, [[27, 119], [40, 118], [47, 111]]],
    // North up the back street behind the ring to the miners' camp and the hills, and over the top to the Ember Gate road.
    [2, [[47, 79], [54, 76], [59, 70], [58, 62], [58, 44], [62, 37], [68, 32], [66, 27]]],
    [1.6, [[36, 19], [46, 24], [56, 23], [66, 27]]],
    // The cliff path, off the back street down the sea side to the village.
    [1.5, [[59, 62], [66, 65], [69, 72], [66, 80], [60, 85]]],
    // South down the shore street to the light, and up from it to the Graves.
    [2.2, [[47, 82], [47, 118], [53, 118], [53, 123], [71, 123], [83, 123]]],
    [1.6, [[49, 82], [60, 85]]],
    [1.8, [[71, 123], [73, 117], [72, 114]]],
  ];
  const clearings = [[45, 81, 5, 4], [23, 104, 3.5, 3.5], [11, 72, 2, 2], [11, 127, 3.5, 2.4], [21, 85, 5, 3.5], [5, 73, 4, 3], [35, 15, 3.5, 3.5], [6, 8, 4, 3], [14, 62, 3.5, 2.5], [70, 33, 5.5, 4], [69, 72, 3, 3], [46, 93, 4, 4], [68, 122, 4, 3], [77, 117, 4, 2.5]] as const;
  const wander = noise("harbour:lanes", 3);
  const off = (c: number, r: number, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) => {
    const along = Math.max(0, Math.min(1, ((c - ax) * (bx - ax) + (r - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.hypot(c - ax - along * (bx - ax), r - ay - along * (by - ay));
  };
  const open = (c: number, r: number): boolean =>
    clearings.some(([x, y, rx, ry]) => ((c - x) / rx) ** 2 + ((r - y) / ry) ** 2 <= 1 + wander(c, r) * 0.3)
    || lanes.some(([w, way]) => way.some((p, i) => i > 0 && off(c, r, way[i - 1]!, p) <= w + wander(c, r) * 0.5));
  // Planted before finish(), whose cleared squares would leave a green round every house: the woods come up to a step
  // off what stands there, and to the foot of no stair.
  const kept = new Set<string>();
  const near = (x: number, y: number, rad: number) => {
    for (let r = Math.floor(y - rad); r <= y + rad; r++) for (let c = Math.floor(x - rad); c <= x + rad; c++) if (Math.hypot(c - x, r - y) <= rad) kept.add(`${c},${r}`);
  };
  for (const p of t.props) {
    if (!/hut|house|barracks|archery/i.test(p.art)) near(Math.round(p.col), Math.round(p.row), 1.2);
    else for (let r = p.row - 2; r <= p.row + 2; r++) for (let c = p.col - 2; c <= p.col + 2; c++) kept.add(`${Math.round(c)},${Math.round(r)}`);
  }
  for (const d of t.dwellers) {
    const to = d.to ?? d;
    const n = Math.max(1, Math.ceil(Math.hypot(to.col - d.col, to.row - d.row) * 2));
    for (let i = 0; i <= n; i++) near(Math.round(d.col + ((to.col - d.col) * i) / n), Math.round(d.row + ((to.row - d.row) * i) / n), 1);
  }
  for (const w of t.ways) if (w.level === 2) near(w.col, w.row, 2.3);
  for (const f of t.fences) for (let r = f.row - 1; r <= f.row + f.h; r++) for (let c = f.col - 1; c <= f.col + f.w; c++) kept.add(`${c},${r}`);
  for (const k of [...t.roadSet, ...t.paths]) near(...(k.split(",").map(Number) as [number, number]), 1);
  const shut = (c: number, r: number) => t.at(c, r) === "T" || (t.at(c, r) === "." && !kept.has(`${c},${r}`) && !open(c, r));
  const planted = t.grid.flatMap((line, r) => line.flatMap((ch, c) => (ch === "." && shut(c, r) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => t.at(c + dc!, r + dr!) === "." && !shut(c + dc!, r + dr!)).length < 3 ? [[c, r] as const] : [])));
  for (const [c, r] of planted) t.put(c, r, "T");
  const tier = unnotch(t.finish({}, [{ col: 47, row: 81 }]));
  // The bridge is the island's own ground run out to the landing, not half Old Town's.
  const districtAt = districtGrid(tier, districts, t);
  const rim = districtAt[77]![35]!;
  for (const d of decks) districtAt[d.row] = districtAt[d.row]!.slice(0, d.col) + rim + districtAt[d.row]!.slice(d.col + 1);
  // Two branches to come back for. The miners bar the road over the top against the Northwood's goblins, and the bar lifts
  // from their side; the watch fences the cliff path at both ends while the dead walk the Graves under it.
  const locks: AreaMap["locks"] = [
    { name: "The Hill Road", cells: [22, 23, 24, 25].map((row) => ({ col: 54, row })), flag: "hillRoadOpen", from: { col: 58, row: 24 } },
    { name: "The Cliff Path", cells: [...[66, 67, 68, 69].map((col) => ({ col, row: 68 })), ...[65, 66, 67, 68].map((col) => ({ col, row: 79 }))], flag: "moorGateOpen", until: "the Moor Gate is open" },
  ];
  return { ...tier, area: "harbour", entry: { col: 38, row: 93 }, exits, districts, districtAt, decks: [...decks, ...keepBridge], streets: true, notes, locks };
}

/**
 * The Emberwood (docs/world/emberwood/design.md): two storeys cut by one river. The floor is the burnt maze; the Boughs are the
 * goblins' tables standing out of the smoke, joined by plank walks; the Ember Run splits the Harbour's bank from the
 * goblins', met only at its crossings. In off the Belfry at the Postern Crag, out by the Ash Road to the bull.
 */
function emberwood(): AreaMap {
  const rng = makeRng("area:emberwood");
  const t = tierBuilder("surface", rng, { cols: 128, rows: 72 });
  const { prop, who } = t;
  const blue = { color: "blue" } as const;

  t.blob("emberwood", 58, 36, 50, 31);
  t.blob("emberwood", 22, 52, 18, 14);
  t.blob("emberwood", 19, 20, 14, 15);
  // The neck the cutting runs along, between the hill's land and the wood's.
  ragged("neck", 31, 10, 7, 3, (c, r) => t.ground("emberwood", c, r, 1, 1));
  ragged("neck", 27, 6, 2.5, 1.5, (c, r) => t.ground("emberwood", c, r, 1, 1));
  // The gate camp's shore, down to the Ember Gate's bridge.
  ragged("camp", 40, 60, 17, 6, (c, r) => t.ground("emberwood", c, r, 1, 1));
  t.blob("emberwood", 96, 16, 14, 12);
  t.blob("emberwood", 113, 18, 11, 8);
  t.blob("emberwood", 110, 58, 16, 12);
  lake(t, 6, 6, 12, 9);
  // The Ember Run, edge to edge: the Pine Ford, the Treetop Walk, the Cinder Ford and the East Bridge are the crossings.
  river(t, [[0, 42], [10, 39], [18, 38], [26, 38], [34, 37], [42, 39], [48, 41], [53, 38], [58, 42], [62, 37], [66, 38], [74, 36], [82, 32], [90, 33], [98, 34], [108, 31], [118, 32], [127, 30]], 3);
  lake(t, 11, 58, 4, 3);
  // Coves in the west shore under Warren Hill and the north shore by the cutting.
  for (const [x, y] of [[6, 22], [5, 32], [49, 5], [17, 8]] as const) lake(t, x, y, 3, 2.5);
  // noise() hardly changes down a column; a transposed second one makes it wander both ways.
  const wavy = (seed: string, scale: number): ((c: number, r: number) => number) => {
    const [a, b] = [noise(seed, scale), noise(`${seed}:across`, scale)];
    return (c, r) => (a(c, r) + b(r, c)) * 0.7;
  };
  // The old cutting along the north coast, from Warren Hill's back to the Ash Road.
  const cutting: [number, number][] = [[22, 10], [27, 9], [32, 10], [37, 8], [43, 9], [49, 8], [54, 9], [59, 10]];
  // The shore and the Run's banks, read through a warp, wander in bays and headlands, clear of every crossing and exit.
  const [shoreX, shoreY] = [wavy("emberwood:shorex", 4), wavy("emberwood:shorey", 4)];
  const crossings = [[11, 32, 15, 43], [25, 30, 30, 43], [41, 33, 47, 45], [85, 26, 91, 39], [37, 62, 43, 71], [59, 0, 65, 9]] as const;
  // Nor under the landforms, where a bay leaves a stair on water and the finisher levels the table, or the gate camp.
  const landforms = [[25, 23, 12, 10], [26, 46, 8, 5], [78, 56, 7, 5], [111, 60, 11, 7], [92, 14, 11, 7], [41, 61, 13, 4]] as const;
  const was = t.grid.map((l) => [...l]);
  for (let r = 2; r < 70; r++) for (let c = 2; c < 126; c++) {
    if (crossings.some(([x0, y0, x1, y1]) => c >= x0 && c <= x1 && r >= y0 && r <= y1)) continue;
    if (landforms.some(([x, y, rx, ry]) => ((c - x) / (rx + 2)) ** 2 + ((r - y) / (ry + 2)) ** 2 <= 1)) continue;
    if (cutting.some(([x, y]) => Math.hypot(c - x, r - y) <= 3)) continue;
    const from = was[Math.round(r + shoreY(c, r) * 5)]?.[Math.round(c + shoreX(c, r) * 5)] ?? "~";
    if (from === "~" && was[r]![c] === ".") t.pond(c, r, 1, 1);
    else if (from === "." && was[r]![c] === "~") t.ground("emberwood", c, r, 1, 1);
  }
  // Coves in the Run's north bank under the bluff and the east shore under the crag, a spit off the ford's south bank.
  for (const [x, y, w, h] of [[33, 37, 2, 1], [125, 60, 1, 2]] as const) t.pond(x, y, w, h);
  t.ground("emberwood", 51, 37, 2, 1);

  // The Boughs. Warren Hill in two heights and Smoke Bluff across the Run, the Treetop Walk between them over the water.
  t.shape(2, 25, 23, 12, 10, 0.45, "Warren Hill");
  t.shape(2, 38, 25, 2.5, 2.5, 0.3, "Warren Hill");
  t.shape(3, 25, 20, 7, 5, 0.4, "Warren Hill");
  t.shape(2, 26, 46, 8, 5, 0.4, "Smoke Bluff");
  // Its back juts out under the dens.
  t.shape(2, 26, 51, 3, 2, 0.3, "Smoke Bluff");
  const treetop = t.span(2, 27, 32, 2, 10);
  // The Chief's Mound in the Burn, and the Ash Walk off it east onto the Postern Crag's first step.
  t.shape(2, 78, 56, 7, 5, 0.4, "The Burn");
  t.shape(2, 87, 56, 3, 2.5, 0.3, "The Burn");
  // The Postern Crag: the Belfry's stair lands on its crown, and it steps down in three ledges to the floor.
  t.shape(2, 111, 60, 11, 7, 0.3, "Postern Crag");
  // The first step runs out west to meet the Ash Walk, and buttresses its south face.
  for (const [x, y, rx, ry] of [[100, 57, 3, 2.5], [107, 66, 3, 1.8], [117, 67, 2.5, 1.8]] as const) t.shape(2, x, y, rx, ry, 0.3, "Postern Crag");
  t.shape(3, 112, 58, 7, 4.5, 0.25, "Postern Crag");
  t.shape(4, 113, 56, 3.5, 2, 0.15, "Postern Crag");
  const ashWalk = t.span(2, 89, 56, 10, 2);
  // Crag Foot: the rock rising in the north-east, two steps toward the Crags.
  t.shape(2, 92, 14, 11, 7, 0.45, "Crag Foot");
  for (const [x, y] of [[85, 22], [94, 22], [98, 21]] as const) t.shape(2, x, y, 2.5, 1.8, 0.3, "Crag Foot");
  t.shape(3, 93, 11, 6, 4, 0.4, "Crag Foot");

  // Old Pines, the one stand the goblins have not burnt, thick round the hermit's pool and a glade by the bears. Its
  // own rng, so the stand never moves what is laid after it.
  const pine = makeRng("area:emberwood:pines");
  for (let r = 44; r <= 68; r++) for (let c = 2; c <= 26; c++) if (((c - 14) / 12) ** 2 + ((r - 56) / 12) ** 2 <= 1 && t.at(c, r) === "." && pine.next() < 0.75 && Math.hypot(c - 12, r - 52) > 2.5) t.put(c, r, "T");

  // The gate road north over the Cinder Ford and up the Ash Road; the crag road east to Crag Foot; the Burn's road
  // round the mound to the crag's foot, and its track north over the East Bridge.
  const ashRoad: [number, number][] = [[52, 28], [61, 25], [57, 20], [64, 15], [59, 11], [62, 8]];
  t.road([40, 64], [40, 56], [44, 46], [44, 34], ...ashRoad);
  edgeWay(t, { col: 62, row: 8 }, { col: 62, row: 1 });
  t.road([52, 28], [76, 24], [88, 26], [100, 20]);
  t.road([40, 56], [62, 54], [76, 48], [88, 40], [88, 26]);
  t.road([62, 54], [68, 64], [92, 65], [100, 64]);
  t.bridge({ col: 44, row: 35 }, { col: 44, row: 43 }, 3);
  t.bridge({ col: 13, row: 34 }, { col: 13, row: 41 }, 2);
  t.bridge({ col: 88, row: 28 }, { col: 88, row: 37 }, 3);
  t.bridge({ col: 40, row: 64 }, { col: 40, row: 70 }, 3);
  t.road([28, 33], [28, 40]);

  const pinned = { fixed: true } as const;

  // Postern Crag: Highward's back door into the wood. The steward came this way with the Keep's key; his escort fell
  // on the second ledge, and the goblins keep a spear post at the first step's west end, where the Ash Walk leaves.
  // The crown's fire is the rest after the Stone Warden, out of the post's reach.
  t.fires.push({ col: 115, row: 56 });
  prop("tower", 110, 54, { ...blue, ...pinned });
  for (const c of [112, 117]) prop("sconce", c, 59, pinned);
  for (const [c, r] of [[106, 56], [118, 60], [103, 63], [120, 63], [108, 64]] as const) prop("deadTree", c, r, { scale: 0.7 });
  for (const [c, r] of [[109, 59], [111, 60], [107, 60], [113, 61]] as const) prop("bones", c, r);
  // What the escort carried for the road, where they fell.
  prop("goldStone", 116, 61, pinned);
  for (const [c, r] of [[104, 58], [116, 64]] as const) prop("rock", c, r);
  // A dead tree shuts the step's east end against the ledge, where a rock would lean on its face.
  prop("deadTree", 119, 58, { scale: 0.7 });
  // The wood comes down to the sea at the crag's east foot, so the shore lane ends below the boulders, not past them.
  for (const [c, r] of [[120, 55], [121, 55], [122, 55], [123, 55], [121, 56], [122, 56], [123, 56], [122, 57], [123, 57]] as const) t.put(c, r, "T");
  // Spears at the Burn's edge, the wood burnt back round them to its stumps, a fire still in the last of it.
  // A pike pair either side of the skulls, facing the crown they watch, and one walking the step's edge.
  for (const [c, r] of [[102, 60], [102, 62]] as const) who("spear", c, r);
  who("spear", 105, 61, { to: { col: 105, row: 64 } });
  prop("skullSpike", 103, 60);
  for (const [c, r] of [[100, 59], [106, 62], [99, 63]] as const) prop("stump", c, r);
  prop("flame", 101, 63);

  // The Burn: the goblins' war camp in the ash, huts round one great fire, the plunder on the Chief's Mound.
  for (const [c, r] of [[62, 51], [70, 47], [66, 60], [86, 52], [90, 60]] as const) prop("goblinHut", c, r, pinned);
  for (const [c, r] of [[60, 46], [72, 64], [86, 48], [66, 64], [92, 54]] as const) prop("deadTree", c, r, { scale: 0.7 });
  for (const [c, r] of [[62, 62], [68, 44], [84, 62], [90, 50]] as const) prop("stump", c, r);
  // A camp read from its edge in: a torch at each road's skulls, four round the fire facing in, thieves in the gaps
  // between the huts, the shaman and his gnoll on the hoard.
  who("torch", 60, 54, { flip: true });
  who("torch", 80, 48);
  for (const [c, r, flip] of [[66, 51, false], [66, 53, false], [70, 51, true], [70, 53, true]] as const) who("torch", c, r, { flip });
  who("thief", 64, 59, { to: { col: 64, row: 62 } });
  who("thief", 72, 61, { flip: true });
  who("shaman", 77, 55);
  who("gnoll", 80, 57, { to: { col: 75, row: 57 } });
  for (const [c, r] of [[78, 54], [79, 54]] as const) prop("goldStone", c, r);
  // A second ring of huts round the fire; the plunder heaped on the mound under a lookout, skulls in pairs where the
  // roads come in.
  for (const [c, r] of [[62, 58], [73, 46], [74, 64], [70, 64], [64, 45], [77, 65], [62, 47]] as const) prop("goblinHut", c, r, pinned);
  prop("watchtower", 82, 54, pinned);
  for (const [c, r] of [[78, 45], [82, 47]] as const) prop("goblinHut", c, r);
  for (const [c, r] of [[76, 56], [80, 55], [77, 58]] as const) prop("goldStone", c, r);
  for (const [c, r] of [[61, 53], [61, 56], [90, 63], [94, 63], [84, 46], [88, 44]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[69, 57], [64, 61], [75, 52]] as const) prop("bones", c, r);
  // The Chief's Mound is the hoard every warband brings home: the chief's hut at its head, the Palisade's timber and
  // tools, meat, gold heaped round the shaman, skulls at the head of each stair.
  prop("goblinHut", 78, 53, pinned);
  for (const [c, r, art] of [[74, 54, "woodPile"], [75, 57, "logStack"], [81, 58, "tools"], [83, 56, "meat"], [79, 59, "meat"], [74, 59, "woodPile"]] as const) prop(art, c, r, pinned);
  for (const [c, r] of [[73, 57], [83, 58]] as const) prop("skullSpike", c, r, pinned);
  // The village round the fire: horned skulls on poles for the lord up the road, and two pools the warm ground fills,
  // where the goblins sit and steam.
  for (const [c, r] of [[64, 50], [72, 50], [65, 55], [71, 55]] as const) prop("hornTotem", c, r, pinned);
  for (const [x, y] of [[66, 56], [69, 57]] as const) {
    t.pond(x, y, 2, 1);
    prop("steam", x + 1, y, pinned);
  }
  // The war band's pigs wallow in the pools' warm mud and root round the huts.
  for (const [c, r, to] of [[65, 58, { col: 63, row: 59 }], [71, 58, { col: 73, row: 60 }], [70, 59, { col: 68, row: 61 }]] as const) who("pig", c, r, { to });

  // The Palisade: the Harbour's lumber camp at the gate, overrun. Goblins camp in it in threes until the gate opens
  // (Dunn is in npcs.ts).
  t.fences.push({ col: 43, row: 58, w: 6, h: 4, gate: 2 });
  prop("logPile", 46, 59, pinned);
  prop("tower", 36, 64, blue);
  prop("house1", 47, 63, { ...blue, ...pinned });
  for (const [c, r] of [[34, 56], [37, 53], [48, 57], [51, 62]] as const) prop("stump", c, r);
  // Pikes across the gate road where it comes in from the north, a third walking the fence; torches round the fire.
  for (const [c, r, flip] of [[38, 55, true], [42, 55, false]] as const) who("spear", c, r, { flip, unless: "emberGateOpen" });
  who("spear", 46, 58, { to: { col: 51, row: 58 }, unless: "emberGateOpen" });
  for (const [c, r, flip] of [[41, 61, false], [43, 59, false], [45, 62, true]] as const) who("torch", c, r, { flip, unless: "emberGateOpen" });
  // The woodcutters' huts in a row along the camp's back, their tools where they dropped them; once the gate is open
  // they come back and fell the wood's edge again.
  for (const c of [30, 34, 50]) prop(c % 4 === 2 ? "house2" : "house1", c, 60, { ...blue, ...pinned });
  for (const [c, r] of [[40, 60], [53, 58]] as const) prop("tools", c, r);
  for (const [c, r] of [[32, 63], [45, 55]] as const) prop("stump", c, r);
  fell(t, { col: 33, row: 57 }, { col: 31, row: 55 }, { when: "emberGateOpen" });
  fell(t, { col: 50, row: 56 }, { col: 53, row: 54 }, { when: "emberGateOpen" });
  fell(t, { col: 44, row: 54 }, { col: 41, row: 52 }, { when: "emberGateOpen" });
  who("pawn", 48, 62, { ...blue, act: "wood", to: { col: 46, row: 66 }, when: "emberGateOpen" });
  who("pawn", 33, 65, { ...blue, act: "hammer", when: "emberGateOpen" });
  // The gate stands between two towers. Once it is open the yard works again: the stack by the lumber house, carriers
  // bringing the felled logs in, haulers taking them down the gate road, menders at the broken fence.
  prop("tower", 44, 64, { ...blue, ...pinned });
  prop("house2", 55, 57, { ...blue, ...pinned });
  prop("logStack", 52, 57.3, pinned);
  fell(t, { col: 31, row: 62 }, { col: 28, row: 61 }, { left: true, when: "emberGateOpen" });
  fell(t, { col: 36, row: 55 }, { col: 34, row: 53 }, { left: true, when: "emberGateOpen" });
  fell(t, { col: 55, row: 62 }, { col: 57, row: 61 }, { when: "emberGateOpen" });
  for (const [c, r] of [[50, 58], [48, 56]] as const) who("pawn", c, r, { ...blue, act: "carry", when: "emberGateOpen" });
  for (const [c, r, to] of [[51, 59, { col: 41, row: 64 }], [47, 58, { col: 39, row: 63 }]] as const) who("pawn", c, r, { ...blue, act: "wood", to, when: "emberGateOpen" });
  for (const [c, r] of [[45, 59], [51, 61]] as const) who("pawn", c, r, { ...blue, act: "hammer", when: "emberGateOpen" });

  // Old Pines: the one stand the goblins have not burnt. The hermit's hut by the pool, beasts, gold behind the bears.
  for (const c of [20, 21, 22]) t.put(c, 61, ".");
  prop("house3", 22, 60, { color: "purple", ...pinned });
  who("bear", 10, 48, { to: { col: 13, row: 47 } });
  who("bear", 8, 54);
  who("turtle", 13, 61, { to: { col: 16, row: 60 } });
  who("turtle", 11, 59);
  for (const [c, r] of [[8, 52], [15, 53]] as const) who("bee", c, r, { to: { col: c + 2, row: r - 1 } });
  prop("goldStone", 8, 46);
  // The oldest pine by the pool, stones; what the bears left.
  prop("tree", 17.5, 53.6, { scale: 1.6, fixed: true });
  // Younger pines round it and along the bears' side of the pool.
  for (const [c, r] of [[15.5, 52.4], [20, 52.8], [19.6, 55.6], [12.4, 50.6], [14.6, 49.8]] as const) prop("tree", c, r, pinned);
  for (const [c, r] of [[9, 57], [16, 64], [12, 55]] as const) prop("rock", c, r);
  for (const [c, r] of [[7, 50], [11, 47]] as const) prop("bones", c, r);
  for (const [c, r] of [[20, 57], [5, 61]] as const) prop("bush", c, r);

  // Smoke Bluff: the gnolls' perch over the Run, the Treetop Walk's south end. They lie along the north rim behind
  // boulders, shooting down on the Pine Ford road, their nests in a row at the back: gnawed bones ringing a hollow,
  // no roof, no fire; the Grey has the bluff's trees.
  for (const [c, r] of [[22, 48], [26, 49], [30, 48]] as const) for (const [dc, dr] of [[-1, 0], [1, 0], [0, -0.6], [0, 0.6]] as const) prop("bones", c + dc, r + dr, pinned);
  for (const [c, r] of [[21, 43], [24, 43], [31, 44]] as const) who("gnoll", c, r);
  for (const [c, r] of [[22, 42], [25, 42]] as const) prop("rock", c, r, pinned);
  prop("deadTree", 32, 43, { scale: 0.7, fixed: true });
  // The rest off the rim at their nests: one gnawing, one walking the row.
  who("gnoll", 27, 48, { flip: true });
  who("gnoll", 23, 46, { to: { col: 30, row: 46 } });
  prop("skullSpike", 26, 43);
  prop("watchtower", 29, 42, pinned);
  for (const [c, r] of [[20, 46], [33, 47], [23, 45]] as const) prop("deadTree", c, r, { scale: 0.6, fixed: true });
  for (const [c, r] of [[21, 44], [30, 45], [28, 50]] as const) prop("bones", c, r);

  // Warren Hill: Highward's old watch keep on the crest, taken for the warren, its hoard by the door; warrens on both
  // heights, a slinger on the walk, a watchtower over its end.
  prop("castle", 25.5, 18, { ...blue, ...pinned });
  // The crest is the larder: pigs rooting by the keep, meat on the racks, the crest fire's wood stacked by it.
  for (const [c, r] of [[21, 21], [23, 22]] as const) who("pig", c, r, { to: { col: c + 3, row: r + 1 } });
  for (const [c, r, art] of [[29, 21, "meat"], [31, 21, "meat"], [23, 24, "woodPile"]] as const) prop(art, c, r, pinned);
  // The warrens in terraces: along both rims of the lower height, and built against the crest's face.
  for (const [c, r] of [[16, 17], [15, 21], [16, 25], [35, 18], [36, 22], [35, 26], [19, 28], [23, 28], [31, 28], [35, 29]] as const) prop("goblinHut", c, r, pinned);
  // A torch at the foot of each stair onto the crest, three round its fire.
  who("torch", 17, 24, { flip: true });
  who("torch", 32, 25);
  for (const [c, r, flip] of [[24, 24, false], [28, 24, true], [26, 25, false]] as const) who("torch", c, r, { flip });
  who("spear", 27, 35, { to: { col: 28, row: 39 } });
  who("shaman", 27, 21);
  prop("watchtower", 31, 30);
  for (const [c, r] of [[22, 19], [29, 19]] as const) prop("goldStone", c, r);
  for (const [c, r] of [[20, 23], [33, 23], [23, 33], [22, 31], [31, 33]] as const) prop("skullSpike", c, r);
  // The larder's leavings tipped down the west stair.
  for (const [c, r] of [[16, 33], [14, 31], [17, 32]] as const) prop("bones", c, r);
  prop("logPile", 33, 24, pinned);
  // The newest warrens along the north rim, over the cutting.
  for (const [c, r] of [[22, 14], [27, 13], [32, 14]] as const) prop("goblinHut", c, r, pinned);

  // Cinder Ford: the last rest before the bull, on the north bank where the Ash Road starts; goblins watch the crossing.
  t.fires.push({ col: 48, row: 31 }, { col: 28, row: 8, name: "Warren Hill" });
  // The old timber landing round it, where Highward's road met the ford: stumps, a stack nobody came back for.
  for (const [c, r, art] of [[45, 29, "stump"], [51, 30, "stump"], [46, 33, "stump"], [51, 32.4, "logPile"], [44, 31, "rock"]] as const) prop(art, c, r);
  who("pig", 56, 42, { to: { col: 63, row: 41 } });
  prop("goblinHut", 50, 46);
  // The toll: pikes either side of the bridge's foot, a third warming at the watch fire.
  for (const [c, r, flip] of [[43, 45, false], [46, 45, true]] as const) who("spear", c, r, { flip });
  who("spear", 55, 47);
  // The toll on the south bank: a second hut, skulls either side of the bridge's foot, the post's watch fire.
  prop("goblinHut", 53, 48, pinned);
  prop("goblinHut", 46, 48, pinned);
  for (const c of [42, 47]) prop("skullSpike", c, 45);

  // The Ash Road: the goblins' way north to the bull they feed, its skulls and its watch; halfway, the steward's end.
  // Horned skulls in pairs the length of it, a pilgrim road to the horned lord at its head.
  // The road winds round the old timber stands, so the skulls follow its bends rather than a ruled line.
  for (const [c, r] of [[60, 24], [58, 19], [62, 13], [62, 8]] as const) for (const d of [-1, 1]) prop("hornTotem", c + d, r);
  for (const [c, r] of [[58, 20], [56, 19]] as const) who("spear", c, r);
  // The goblins' own short way down from the post to the ford, under the road's bend.
  t.track([50, 29], [53, 25], [56, 21]);
  prop("goblinHut", 67, 17, pinned);
  prop("goblinHut", 59, 17, pinned);
  for (const [c, r] of [[60, 17], [56, 11], [64, 22]] as const) prop("deadTree", c, r, { scale: 0.7 });
  // The steward's bones, and older ones.
  for (const [c, r] of [[66, 15], [61, 10], [62, 26]] as const) prop("bones", c, r);

  // Crag Foot: the last gnome prospectors, stragglers cut off from their kin: one hut on the rock, the shaft under its
  // south face and the ore they still stack, gold in its seams, a goblin post where the road leaves the wood.
  prop("gnomeHut", 92, 10);
  crowd(t, rng, "gnome", { col: 94, row: 12 }, 1, 3);
  for (const [c, r] of [[86, 8], [100, 8], [108, 14]] as const) prop("goldStone", c, r);
  // Their tower by the hut, the seam they work along the crest's north edge, the stone they broke out of it; their
  // huts in a row along the yard's back, under the crest's face.
  prop("gnomeTower", 96, 10, pinned);
  for (const [c, r] of [[90, 8], [93, 8]] as const) prop("goldStone", c, r, pinned);
  who("gnome", 91, 9, { to: { col: 94, row: 9 } });
  for (const [c, r] of [[89, 11], [95, 13], [90, 13]] as const) prop("rock", c, r);
  for (const c of [87, 91, 95]) prop("gnomeHut", c, 17, pinned);
  for (const [c, r, art] of [[93, 19, "tools"], [89, 19, "logPile"], [97, 19, "rock"]] as const) prop(art, c, r);
  prop("goldMine", 90, 22, pinned);
  heap(t, 93, 26);
  who("gnome", 94, 27, { to: { col: 91, row: 24 } });
  // The ore out of the shaft onto the heap, and the seam's stone carried down to the yard.
  who("gnome", 91, 27, { to: { col: 90, row: 24 } });
  who("gnome", 97, 21, { to: { col: 94, row: 26 } });
  prop("goblinHut", 80, 26);
  prop("goblinHut", 76, 29, pinned);
  prop("goblinHut", 72, 28, pinned);
  // Two at the post's fire, one walking the road to the East Bridge's head.
  for (const [c, r, flip] of [[83, 29, false], [85, 27, true]] as const) who("torch", c, r, { flip });
  who("torch", 80, 24, { to: { col: 87, row: 26 } });
  prop("skullSpike", 78, 24);

  // The Drawn Plank: the Treetop Walk barred at its north end, dropped for good from Warren Hill's side.
  // The Rockpile: the goblins heaped boulders on the Cinder Ford's bridge to hold the crossing, and roll them into the
  // Run when the bell of the keep on Warren Hill rings, as they answered a horn in the shafts. Until then the ford is
  // reached the long way round.
  const locks = [
    { name: "The Drawn Plank", cells: [{ col: 27, row: 35 }, { col: 28, row: 35 }], flag: "drawnPlankDown", from: { col: 28, row: 32 } },
    { name: "The Rockpile", cells: [38, 39].flatMap((row) => [43, 44, 45].map((col) => ({ col, row }))), flag: "rockpileDown", lever: { at: { col: 25, row: 18 }, verb: "Ring the bell" } },
    // The crag road fenced at both ends by the goblins while their lord lives: a branch to come back for, never a way round
    // Warren Hill.
    { name: "The Crag Road", guard: "minotaur", cells: [...[87, 88, 89].map((col) => ({ col, row: 33 })), ...[23, 24, 25, 26].map((row) => ({ col: 69, row }))] },
  ];
  // The Run whole beside the Rockpile, so its heap is the one way over and no bank goes round it.
  t.pond(46, 38, 2, 1);
  // A notch of shore under Crag Foot's north face that no way reaches: sea.
  t.pond(90, 7, 3, 1);
  // The old cutting along the north coast, from Warren Hill's back to the Ash Road: a woodcutter who hid from the goblins
  // there and never came out, the gold he hid with him.
  // A track that wanders with the coast, his camp at one bend and his bones a little on.
  t.track(...cutting);
  for (const [c, r] of [[36, 9], [38, 7]] as const) prop("goldStone", c, r);
  prop("logPile", 34, 8);
  prop("house1", 31, 9, { ...blue, ...pinned });
  prop("bones", 41, 10);
  prop("deadTree", 46, 8, { scale: 0.7 });
  const notes: Note[] = [
    { at: { col: 111, row: 55 }, text: "Gate barred behind me. I keep the key." },
    { at: { col: 38, row: 61 }, text: "Ran for the gate. Barred. No blame." },
    { at: { col: 63, row: 16 }, text: "Goblins on the ford. Something breathes in the smoke." },
  ];

  const districts: District[] = [
    // One wood floor, so district borders never cut the forest into patches; only raised ground changes colour,
    // following its cliffs. The Burn is scorched by its dead trees, its mound ash.
    { name: "The Palisade", at: { col: 40, row: 61 }, levels: [1], palette: [3], dress: "emberwood", decor: 2 , clearing: 3 },
    { name: "Old Pines", at: { col: 12, row: 52 }, levels: [1], palette: [3], dress: "emberwood", decor: 1.5, clearing: 4 },
    { name: "Smoke Bluff", at: { col: 26, row: 46 }, levels: [2], palette: [1], dress: "emberwood", decor: 2 , clearing: 3 },
    { name: "Warren Hill", at: { col: 24, row: 17 }, levels: [2, 3], palette: [3], dress: "emberwood", decor: 2 , clearing: 3 },
    { name: "Cinder Ford", at: { col: 48, row: 34 }, levels: [1], palette: [3], dress: "emberwood", decor: 2, clearing: 4 },
    { name: "The Ash Road", at: { col: 62, row: 16 }, levels: [1], palette: [3], dress: "greyfall", decor: 2, clearing: 3 },
    { name: "The Burn", at: { col: 72, row: 54 }, levels: [1, 2], palette: [3, 1], dress: "greyfall", decor: 2 , clearing: 3 },
    { name: "Crag Foot", at: { col: 94, row: 22 }, levels: [1, 2, 3], palette: [3], dress: "emberwood", decor: 2, clearing: 4 },
    { name: "Postern Crag", at: { col: 110, row: 62 }, levels: [1, 2, 3, 4], palette: [3], dress: "crags", decor: 1 , clearing: 3 },
  ];
  const rooms = districts.map((d) => ({ at: d.at, r: d.clearing ?? 6 }));
  // The dead stand under the Ash Road and behind Warren Hill is one wood, open only along its ways, each wandering wider
  // and narrower: the maze there left thin strips of trees standing between its clearings, like paths laid in trees.
  const stand = (c: number, r: number): boolean => (r <= 27 && c >= 38 && c <= 72) || (r <= 12 && c >= 20 && c < 38);
  const wobble = noise("emberwood:stand", 3);
  const ways = new Set<number>();
  const wide = (rad: number, jag: number, ...pts: [number, number][]): void => {
    for (let i = 0; i < pts.length; i++) {
      const [a, b] = [pts[Math.max(0, i - 1)]!, pts[i]!];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
      for (let s = 0; s <= steps; s++) {
        const [x, y] = [a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps];
        for (let r = Math.floor(y - rad - jag); r <= y + rad + jag; r++) for (let c = Math.floor(x - rad - jag); c <= x + rad + jag; c++) if (Math.hypot(c - x, r - y) <= rad + wobble(c, r) * jag) ways.add(r * 128 + c);
      }
    }
  };
  wide(1.6, 1, ...ashRoad);
  wide(1, 0.6, [52, 28], [76, 24]);
  wide(0.8, 0.7, ...cutting);
  // The post's watch fire and the steward's end off the road, the woodcutter's camp and the cutting's west mouth.
  wide(2.2, 1, [57, 20]);
  wide(2.6, 1.2, [66, 16]);
  wide(2.2, 1, [36, 8]);
  wide(2.4, 1, [22, 10]);
  // The north grove's trees, laid early, would stand on the cutting and wall it into pockets: the stand replants them.
  for (let r = 0; r <= 27; r++) for (let c = 20; c <= 72; c++) if (stand(c, r) && t.at(c, r) === "T") t.put(c, r, ".");
  const floor = maze(t, makeRng("area:emberwood:maze"), rooms);
  // The maze lays its lanes ruled; read through a warp, they bend.
  const [bendX, bendY] = [wavy("emberwood:bendx", 4), wavy("emberwood:bendy", 4)];
  const lane = (c: number, r: number): boolean => {
    const [x, y] = [Math.round(c + bendX(c, r) * 2.5), Math.round(r + bendY(c, r) * 2.5)];
    return stand(x, y) ? ways.has(r * 128 + c) : floor(x, y);
  };
  // finish() clears a square round every prop, folk and road tile, and the maze cuts its lanes ruled: the trees stand
  // back from both by a wandering reach, so no clearing's edge runs straight.
  const [reach, ripple] = [wavy("emberwood:reach", 3), wavy("emberwood:ripple", 2)];
  const held = new Map<number, number>();
  const hold = (c: number, r: number, rad: number): void => void held.set(r * 128 + c, Math.max(held.get(r * 128 + c) ?? 0, rad));
  for (const p of t.props) hold(Math.round(p.col), Math.round(p.row), 2.9);
  for (const d of t.dwellers) {
    const to = d.to ?? d;
    const n = Math.ceil(Math.hypot(to.col - d.col, to.row - d.row) * 2);
    for (let i = 0; i <= n; i++) hold(Math.round(d.col + ((to.col - d.col) * i) / Math.max(1, n)), Math.round(d.row + ((to.row - d.row) * i) / Math.max(1, n)), 1.5);
  }
  for (const f of t.fences) for (let r = f.row; r < f.row + f.h; r++) for (let c = f.col; c < f.col + f.w; c++) hold(c, r, 1.5);
  for (const f of t.fires) hold(f.col, f.row, 2.9);
  for (const k of [...t.roadSet, ...t.paths]) hold(...(k.split(",").map(Number) as [number, number]), 1.5);
  for (let r = 0; r < 72; r++) for (let c = 0; c < 128; c++) if (lane(c, r)) hold(c, r, 0);
  // A sheltered track skirts the west face of Warren Hill, from the ford to the cutting.
  const track = [[12, 32], [7, 29], [6, 25], [9, 21], [7, 17], [11, 13], [16, 12], [20, 10]] as const;
  for (let i = 1; i < track.length; i++) {
    const [x, y] = track[i - 1]!;
    const [u, v] = track[i]!;
    for (let j = 0; j < 6; j++) {
      const c = Math.round(x + (u - x) * j / 6), r = Math.round(y + (v - y) * j / 6);
      ragged("warren", c, r, 4, 3, (a, b) => {
        if (t.at(a, b) === "~") t.ground("emberwood", a, b, 1, 1);
      });
      hold(c, r, 1.7);
    }
  }
  // Glades where a lane would otherwise run ruled for ten tiles.
  for (const [c, r] of [[101, 47], [60, 31], [25, 54], [99, 52], [44, 24]] as const) hold(c, r, 2.2);
  const pines = (c: number, r: number): boolean => ((c - 13) / 10) ** 2 + ((r - 56) / 9) ** 2 <= 1;
  // Thickets the camps keep back from: between the Palisade and the Burn either side of the road, and between the
  // Palisade and the ford's toll post.
  const thicket = (c: number, r: number): boolean =>
    [[59, 61, 3.5, 4.5], [58, 48, 3, 4], [35, 50, 4, 2.5], [50, 51, 3.5, 2.5]].some(([x, y, rx, ry]) => ((c - x!) / rx!) ** 2 + ((r - y!) / ry!) ** 2 <= 1 + reach(c, r) * 0.3);
  const clearing = (c: number, r: number): boolean => {
    if (thicket(c, r)) return false;
    // The dead stand stays close round its ways, the old pines round their pool.
    const more = (1 + reach(c, r) * 0.6 + ripple(c, r) * 0.4) * (stand(c, r) ? 0.7 : pines(c, r) ? 0.4 : 1);
    for (let dr = -5; dr <= 5; dr++) for (let dc = -5; dc <= 5; dc++) {
      const rad = held.get((r + dr) * 128 + c + dc);
      if (rad !== undefined && Math.hypot(dc, dr) <= rad + more * (rad > 2 ? 0.5 : rad > 1 ? 1 : 1.3)) return true;
    }
    return false;
  };
  // The north bank is wood between its places: planted before finish(), whose cleared squares only stop new trees,
  // it keeps to the roads, the lanes, a step round what stands there and each named clearing.
  const close = new Map<number, number>();
  const near = (c: number, r: number, rad: number): void => void close.set(r * 128 + c, Math.max(close.get(r * 128 + c) ?? 0, rad));
  for (const p of t.props) near(Math.round(p.col), Math.round(p.row), /hut|house|tower|mine/i.test(p.art) ? 1.6 : 1.2);
  for (const d of t.dwellers) {
    const to = d.to ?? d;
    const n = Math.ceil(Math.hypot(to.col - d.col, to.row - d.row) * 2);
    for (let i = 0; i <= n; i++) near(Math.round(d.col + ((to.col - d.col) * i) / Math.max(1, n)), Math.round(d.row + ((to.row - d.row) * i) / Math.max(1, n)), 1);
  }
  for (const k of [...t.roadSet, ...t.paths]) near(...(k.split(",").map(Number) as [number, number]), 1);
  for (const f of t.fires) near(f.col, f.row, 2.2);
  for (const l of locks) for (const c of l.cells) near(c.col, c.row, 1.5);
  // The ford's camp round its fire, the post at the Ash Road's foot, the steward's end, the crag road's post, the
  // prospectors' yard.
  const glades = [[48, 31, 3.8, 2.8], [58, 19.5, 3.5, 2.6], [66, 16, 2.6, 2], [78, 27, 4.5, 2.4], [93, 24.5, 5, 2.8]] as const;
  // The crag road's two fences each fill the one gap in the wood.
  const beside = (c: number, r: number): boolean => (c >= 68 && c <= 70 && r >= 19 && (r < 23 || r > 26)) || (c >= 90 && r >= 28 && r <= 36);
  const bank = (c: number, r: number): boolean => {
    if (beside(c, r)) return false;
    if (glades.some(([x, y, rx, ry]) => ((c - x) / rx) ** 2 + ((r - y) / ry) ** 2 <= 1 + reach(c, r) * 0.35)) return true;
    // Along the crag road the road is the lane, and the ford's camp is its own clearing, not the maze's room.
    if (stand(c, r) ? ways.has(r * 128 + c) : lane(c, r) && (r < 22 || r > 30) && !(c < 56 && r < 38)) return true;
    const more = Math.min(0.9, Math.max(0.2, 0.3 + reach(c, r) * 0.6 + ripple(c, r) * 0.4));
    for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) {
      const rad = close.get((r + dr) * 128 + c + dc);
      if (rad !== undefined && Math.hypot(dc, dr) <= rad + more) return true;
    }
    return false;
  };
  for (let r = 13; r <= 37; r++) for (let c = 38; c <= 104; c++) {
    if (t.at(c, r) !== "." || landforms.some(([x, y, rx, ry]) => ((c - x) / (rx + 1)) ** 2 + ((r - y) / (ry + 1)) ** 2 <= 1)) continue;
    if (!bank(c, r)) t.put(c, r, "T");
  }
  // Nor a way round the fences by the north coast, off the Ash Road to Crag Foot's back.
  for (let r = 4; r <= 18; r++) for (let c = 69; c <= 80; c++) if (t.at(c, r) === ".") t.put(c, r, "T");
  // The south bank the same: the gate road, the way west through the pines to the Pine Ford, the bluff's foot and the
  // Burn's roads, each camp its own clearing.
  const south: [number, [number, number][]][] = [
    [1.4, [[40, 61], [30, 64], [22, 63], [19, 56], [18, 50], [14, 46], [13, 42]]],
    [0.8, [[14, 47], [8, 47]]],
    [1, [[41, 51], [35, 53], [30, 54], [22, 54], [19, 52]]],
    [1, [[18, 50], [18, 48]]],
    [1, [[35, 53], [35, 49]]],
    [1.2, [[92, 65], [100, 65]]],
  ];
  for (const [rad, pts] of south) for (let i = 1; i < pts.length; i++) {
    const [[ax, ay], [bx, by]] = [pts[i - 1]!, pts[i]!];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
    for (let j = 0; j <= n; j++) near(Math.round(ax + ((bx - ax) * j) / n), Math.round(ay + ((by - ay) * j) / n), rad);
  }
  for (const w of t.ways) if (w.level === 2) near(w.col, w.row, 2);
  // The hermit's door and the lumber house's, and where Wren, Fenn and Dunn stand (npcs.ts).
  for (const [c, r] of [[22, 60], [55, 57], [26, 41], [20, 61], [41, 65]] as const) near(c, r, 3);
  const camps = [[42, 60, 8, 4], [68, 53, 6.5, 5], [13, 53, 3.5, 3], [99, 64, 4, 2.5]] as const;
  for (let r = 40; r <= 70; r++) for (let c = 2; c <= 99; c++) {
    if (t.at(c, r) !== "." || camps.some(([x, y, rx, ry]) => ((c - x) / rx) ** 2 + ((r - y) / ry) ** 2 <= 1 + reach(c, r) * 0.35)) continue;
    const more = Math.min(0.9, Math.max(0.2, 0.3 + reach(c, r) * 0.6 + ripple(c, r) * 0.4));
    let kept = false;
    for (let dr = -4; dr <= 4 && !kept; dr++) for (let dc = -4; dc <= 4 && !kept; dc++) {
      const rad = close.get((r + dr) * 128 + c + dc);
      kept = rad !== undefined && Math.hypot(dc, dr) <= rad + more;
    }
    if (!kept) t.put(c, r, "T");
  }
  for (let r = 58; r <= 62; r++) for (let c = 19; c <= 24; c++) if (t.at(c, r) === "T") t.put(c, r, ".");
  const tier = t.finish({}, [{ col: 40, row: 64 }], clearing);
  const exits: AreaExit[] = [
    { to: "harbour", name: "Ember Gate", kind: "gate", at: { col: 40, row: 70 }, opens: "emberGateOpen" },
    { to: "burg", name: "The Postern", kind: "open", at: { col: 110, row: 55 }, shut: "wardenDead" },
  ];
  const wood: AreaMap = { ...tier, area: "emberwood", entry: { col: 40, row: 64 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [...treetop, ...ashWalk], notes, locks };
  // The Ash Road runs on off the wood's north shore into the hollow, the fog where it comes out of the pines.
  const forest = annex(wood, emberHollow(), 32, -38, [28, 29, 30, 31].map((col) => ({ col, row: 38 })));

  // Behind Crag Foot, the prospectors' road forks round flooded workings. Leave the Bull's east wall intact.
  const spur: [number, number, string][] = [];
  const bankAt = (x: number, y: number, w: number, h: number, tile: string) =>
    ragged("prospect", x, y, w, h, (c, r) => spur.push([c, r, tile]));
  bankAt(106, 22, 19, 19, "T");
  bankAt(110, 36, 17, 10, "T");
  for (const [x, y, w, h] of [
    [95, 38, 3, 7], [99, 33, 6, 5], [94, 26, 4, 7], [97, 19, 6, 6],
    [104, 12, 8, 6], [114, 15, 7, 6], [118, 24, 5, 7], [115, 31, 7, 5],
    [108, 34, 6, 5], [115, 39, 5, 6], [117, 46, 3, 6], [114, 49, 4, 3],
    [105, 22, 4, 9], [106, 29, 4, 4],
  ] as const) bankAt(x, y, w, h, ".");
  bankAt(98, 18, 2, 3, "T");
  bankAt(110, 16, 2, 3, "T");
  bankAt(100, 25, 2, 4, "~");
  bankAt(112, 23, 3, 5, "~");
  bankAt(106, 31, 2, 2, "T");
  const prospect = carved(forest, spur, "Crag Foot");
  for (const [col, row, art] of [
    [95, 35, "logPile"], [101, 32, "stump"], [103, 29, "rock"], [97, 21, "bush"],
    [93, 24, "stump"], [96, 15, "rock"], [100, 12, "rock"], [102, 9, "goldStone"],
    [105, 8, "goldStone"], [108, 10, "tools"], [112, 13, "logPile"], [116, 14, "stump"],
    [118, 18, "rock"], [117, 25, "bush"], [120, 27, "deadTree"], [116, 32, "rock"],
    [107, 20, "goldStone"], [104, 24, "stump"], [109, 33, "deadTree"], [113, 39, "logPile"],
  ] as const) prospect.props.push({ col, row, art, fixed: true });
  prospect.dwellers.push(
    { kind: "bear", col: 102, row: 13, to: { col: 108, row: 12 } },
    { kind: "snake", col: 96, row: 26 }, { kind: "snake", col: 117, row: 23 },
    { kind: "imp", col: 105, row: 20 }, { kind: "imp", col: 104, row: 10 },
  );
  return prospect;
}

const MOUNTAIN = [4, 3, 2, 1, 1] as const;

/**
 * The Tinker Rock, drawn: the gnomes' steps cut back north one above the other, Tinker Town's ground the first. The
 * climb switches back, every stair at the far end of its ledge from the last: on at the Works' west end, up at its
 * east, up at the Batteries' west, up at the Wheel Step's east onto the Bridgehead. The Hoist joins the Works' west end
 * to the Batteries' straight under the Wheel Step's stair. The Workshop knob to the north-west and the East Ridge to
 * the east stand apart on the fourth height, reached by gantries; the ridge steps down its south end to the Foothills.
 */
const TINKER_ROCK = [
  "wwwwwwwwwwwwwwwwwwwwwwwwwww555wwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
  "wwwwwwwwwwwwwwwwwwwwwwwwwww555wwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
  "wwwwwwwwwwwwwwwwwwwwwwwwwww555wwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
  "wwwww444444wwwwwwwwwwwwwwww555wwwwwwwwwwwwwwwwwwwwwwwwwwwwww",
  "wwww44444444wwwwwwwwww5555w555ww55wwwwwwwwwwwwwwwwwwwwwwwwww",
  "www444444444wwwwwwww5555555555555555wwwwwwwwwwwwwwwwwwwwwwww",
  "www4444444444wwwwwww55555555555555555ww55wwwwwwwwwwwwwwwwwww",
  "www4444444444wwwww55555555555555555555555wwwwwwwwwwwwwwwwwww",
  "wwww444444444wwwww55555555555555555555555wwwwwwwwwwwwwwwwwww",
  "wwwww44444444wwwww55555555555555555555555wwwwwwwwwwwwwwwwwww",
  "wwwww4444444wwwwww55555555555555555555555wwwwwwwwwwwwwwwwwww",
  "wwww44444444wwwwww555555555555555555555554444wwwwwwwwwwwwwww",
  "wwwwwwwwwwwwwwwwww445555555555445555555544444wwwwwwwwwwwwwww",
  "wwwwwwwwwwwwww4444444455554444444555555544444wwwwwwwwwwwwwww",
  "wwwwwwwwww44444444444445554444444445555554444wwwwwwwwwwwwwww",
  "...wwwwwwww4444444444444444444444444455554444wwwwwwwwwwwwwww",
  ".....www...444444444444444444444444444455)444wwwww4444^^^www",
  "..........44444444444444444444444444444444444wwww44444^^^www",
  "......^^^^44444444444444444444444444444444444wwwww44444^^##w",
  ".....^^^^^44444444444444444444444444444444444www#^444444^^##",
  "....^^^^^^444444444444444444444444^^444444444www#^444444^^#.",
  "...^^^^^^^444444^^44444444^^^4444^^^^44444444wwww^44444^^^#>",
  "...^^^^^^^44444^^^^^44444^^^^^44^^^^^^4444444wwww^^4444^^##.",
  "...^^^^^^^444^^^^^^^^444^^^^^^^^^^^^^^^444444wwww^^444^^^##.",
  "....^^^^^{444^^^^^^^^^^^^^^^^^^^^^^^^^^^^4444wwwww^^4444^^##",
  "....^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^wwww^^4444^^^^#",
  ".....^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^www^^^44444^^##",
  ".....^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^##ww^^4444^^^##",
  "...#^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^##ww^^44444}^##",
  "...#^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^]#www^^^^^^^^#.",
  "..##^^^^^^^^^^^^^^^^^^^^^^^^^##^^^^^^^^^^^^^###www^^^^^^^##.",
  "..##^^^^^^^^^^^^^^^^##^^^^^^####^^^^^^###^^^###w^^^^^^^##...",
  "..##^^^^^^^^^##^^^^####^^^^######^^^^####^^^##wwww^^^^^.....",
  "..#[^^^^^^^^^###^^######^^########^^#####^^^##wwww^^^^^^^^##",
  "..#######^^^#################################wwww^^^^^^^^^]#",
  "..###########################################www############",
  "...##########################################www##########..",
  "...##########################################www#########...",
  "..###########################################ww##########...",
  "#############################################...##########..",
  "#############################################..<#########...",
  "..####################...####################...............",
  "....###...###########.....###################...............",
  "..........##########.......####..#####..####................",
  ".........<#########.........##....###....##.................",
  ".............####..................#........................",
];

/** Tinker Town's ground from builder (22, 46): a terrace either side of the square in two steps, the yard up on its
 *  back step and the street's front row on its lip, a stair at each end of each step; the square and the alley north
 *  low between them. */
const TINKER_TOWN = [
  "......................................................",
  "......................................................",
  "............^^^^^.....................................",
  "........^^^^^^^^^.....................................",
  "........^^^^^^^^^^^....................^^^^...........",
  ".....^^^^^^^^^^^^^^##..................^^^^^^^^.......",
  "...##^^^^^^^^^^^^^^##................^^^^^^^^^^.......",
  "...##^^^^^^^^^^^^^^##..............##^^^^^^^^^^##.....",
  "....#^^^####^^^^^^^]#..............##^^^^^^^^^^]###...",
  "....########^^^^^^###..............##^^####^^^####....",
  "...##################..............##############.....",
  "...##################..............###############....",
  ".....################..............################...",
  "........#####...#####.............<#######..###.......",
  ".......<#####...#####>.................###..###>......",
  "......................................................",
  "......................................................",
  "......................................................",
  "......................................................",
  "......................................................",
  "......................................................",
];

function crags(): AreaMap {
  const rng = makeRng("area:crags");
  const t = tierBuilder("surface", rng, { cols: 112, rows: 90 });
  const { prop, who } = t;

  t.blob("crags", 72, 33, 40, 34);
  t.blob("crags", 24, 42, 22, 24);
  t.blob("crags", 56, 60, 40, 10);
  // The Southern Spur: a ridge running down off the town into the sea.
  for (const [x, y, rx, ry] of [[60, 74, 16, 7], [70, 82, 10, 5]] as const) t.blob("crags", x, y, rx, ry);
  for (const [x, y, rx, ry] of [[20, 80, 5, 3], [100, 82, 4, 3]] as const) t.blob("crags", x, y, rx, ry);
  // Land under the Workshop knob and the East Ridge, where the sea would take it, and the summit path out to the Peak.
  t.ground("crags", 47, 2, 13, 11);
  t.ground("crags", 92, 14, 15, 28);
  edgeWay(t, { col: 74, row: 6 }, { col: 74, row: 1 }, 5, true);

  stamp(t, TINKER_ROCK, 46, 0);
  stamp(t, TINKER_TOWN, 22, 46);
  // Sea under the Sky Bridge, its shore bitten into coves, ending at the ridge's stair, not in a dead end under the deck.
  for (const [a, b, bottom] of [[92, 93, 15], [94, 95, 14], [96, 99, 15], [100, 103, 13], [104, 107, 14], [108, 109, 15]] as const) {
    for (let c = a; c <= b; c++) t.pond(c, 11, 1, bottom - 10);
  }
  // The sea comes in over the ridge's north tip, so the strand ends at the ridge's stair.
  t.pond(105, 14, 5, 6);
  // Coves bitten into the Windward Shore, so its sea edge is not the map's own line.
  for (const [c, r, w, h] of [[108, 23, 2, 3], [109, 30, 1, 2], [108, 33, 2, 2], [108, 37, 2, 2], [108, 52, 2, 3]] as const) t.pond(c, r, w, h);
  // The gantries: timber decks on the fourth height out to the Workshop and the East Ridge, and the Sky Bridge, the
  // same made long, off the Bridgehead on the fifth.
  const decks = [...t.span(4, 56, 12, 2, 2), ...t.span(4, 91, 19, 5, 2), ...t.span(5, 87, 9, 24, 2)];

  // The foothills south-east, a knoll in the grove, and the West Shoulder over the bamboo.
  t.relief({ area: "crags", at: { col: 80, row: 64 }, rx: 9, ry: 4, levels: 2 });
  t.relief({ area: "crags", at: { col: 12, row: 30 }, rx: 6, ry: 5, levels: 2 });
  t.relief({ area: "crags", at: { col: 36, row: 26 }, rx: 7, ry: 5, levels: 3, core: { at: { col: 36, row: 25 }, r: 1.6 } });

  // Roads: in from the Crag Stair to the foot of the climb, Tinker Town, the grove and round to the shore; the town's
  // alley north off its square to the first stair; tracks to the mine's yard, the ridge's foot and the spur.
  t.road([2, 46], [20, 46], [23, 52], [23, 63], [70, 63], [98, 57]);
  t.road([20, 46], [20, 26]);
  t.road([50, 61], [50, 47], [54, 45]);
  t.track([57, 51], [63, 47], [68, 45]);
  t.track([86, 59], [90, 50], [92, 42]);
  t.track([56, 64], [57, 71]);
  t.track([62, 78], [69, 82]);
  t.bridge({ col: 6, row: 46 }, { col: 1, row: 46 }, 3);
  const pinned = { fixed: true } as const;

  // Crag Gate: the old toll on the goods going up, a watch now on what comes up. A tower either side of the road, the
  // toll hut, lanterns at the stair head, the first fire.
  t.fires.push({ col: 10, row: 49 });
  for (const c of [8, 14]) prop("gnomeTower", c, 42, pinned);
  for (const [c, r] of [[5, 40], [18, 52], [3, 51]] as const) prop("rock", c, r);
  for (const [c, r] of [[12, 53], [17, 40]] as const) prop("bush", c, r);
  prop("gnomeHut", 16, 49);
  prop("gnomeHut", 14, 52);
  for (const [c, r, art] of [[18, 49, "woodPile"], [18, 50, "logPile"]] as const) prop(art, c, r);
  for (const r of [44, 48]) prop("sconce", 4, r, pinned);
  who("gnome", 9, 44, { to: { col: 16, row: 46 } });

  // The Bamboo Grove: the bamboo-folk keeping their thicket against all comers, the bees' bones; the cane they cut for
  // the gnomes' gantry poles stacked where it was never fetched; two guns on the Shoulder's crown.
  for (const [c, r] of [[16, 22], [24, 24], [19, 30]] as const) who("panda", c, r, { to: { col: c + 3, row: r + 2 } });
  for (const [c, r] of [[10, 36], [28, 34]] as const) who("bee", c, r, { to: { col: c + 3, row: r - 2 } });
  for (const [c, r] of [[14, 26], [26, 28], [22, 31], [9, 32]] as const) prop("bones", c, r);
  for (const [c, r] of [[31, 31], [33, 31]] as const) prop("logPile", c, r);
  for (const c of [34, 38]) prop("cannon", c, 24);
  for (const [c, r] of [[36, 27], [11, 29]] as const) prop("goldStone", c, r);
  for (const [c, r] of [[42, 22], [27, 21], [8, 24]] as const) prop("rock", c, r);

  // Tinker Town at the rock's foot, after Lanternport: a terrace either side of the square in two steps, the yard and a
  // hut up on the back step and a row of huts on the front step's lip over the street, a stair at each end of each; the square with the fire and the
  // town's great tree, a tower on its corner; the street's south row and the back huts by the shore; an alley north off
  // the square to the first stair, lanterns paired up it.
  t.fires.push({ col: 48, row: 63 });
  for (const [c, r] of [[28, 53], [38, 53], [31, 58], [40, 58]] as const) prop("gnomeHut", c, r, pinned);
  for (const [c, r] of [[60, 53], [58, 57], [61, 58], [67, 58]] as const) prop("gnomeHut", c, r, pinned);
  for (const [c, r] of [[28, 67], [32, 68], [36, 67], [40, 68], [44, 67], [54, 68], [58, 67], [62, 68], [66, 67]] as const) prop("gnomeHut", c, r, pinned);
  prop("gnomeHut", 70, 67);
  prop("gnomeTower", 44, 58, pinned);
  prop("tree", 50.5, 65.6, { scale: 1.6, fixed: true });
  for (const r of [49, 52, 55]) for (const c of [47, 54]) prop("gnomeHut", c, r, pinned);
  for (const r of [48, 54]) for (const c of [49, 52]) prop("sconce", c, r, pinned);
  for (const r of [62, 65]) for (const c of [30, 38, 60, 68]) prop("sconce", c, r, pinned);
  t.fences.push({ col: 31, row: 50, w: 5, h: 3, gate: 2, gateW: 1 }, { col: 63, row: 51, w: 5, h: 3, gate: 2, gateW: 1 });
  for (const c of [33, 65]) prop("logStack", c, 51.3 + (c > 50 ? 1 : 0), pinned);
  for (const [art, c, r] of [["woodPile", 37, 52], ["goldStone", 62, 53]] as const) prop(art, c, r);
  // Wood stacked by the south row's doors, meat hung in the square.
  for (const [art, c, r] of [["woodPile", 30, 69], ["woodPile", 64, 69], ["meat", 46, 66], ["meat", 54, 65]] as const) prop(art, c, r);
  crowd(t, rng, "gnome", { col: 48, row: 62 }, 7, 9);
  for (const [c, r, to] of [[33, 56, [44, 61]], [64, 55, [53, 62]], [50, 58, [52, 46]]] as const) who("gnome", c, r, { to: { col: to[0], row: to[1] } });
  // The tinkers at the lift's gear in both yards, as if it will run again.
  for (const [c, r, flip] of [[32, 53, false], [35, 53, true], [64, 54, false]] as const) who("gnome", c, r, { act: "hammer", flip });

  // The mine cut into the back of a bay in the Works' foot, its ore carried out to the heap in the yard before it and
  // stacked for a lift that no longer takes it.
  prop("goldMine", 69, 41, pinned);
  heap(t, 71, 46);
  who("golem", 72, 49, { to: { col: 75, row: 49 } });
  for (const [c, r, to] of [[70, 46, 70], [66, 46, 68], [70, 48, 69]] as const) who("gnome", c, r, { to: { col: to, row: 43 } });
  for (const [c, r, art] of [[64, 42, "rock"], [72, 42, "logPile"]] as const) prop(art, c, r);

  // The Works, the second step: the miners' huts in its bays under the Batteries' face, ore and tools by their doors, a
  // gun on each shoulder of its rim, the gunners walking it.
  for (const [c, r] of [[59, 34], [66, 33], [75, 32], [85, 33]] as const) prop("gnomeHut", c, r, pinned);
  for (const [c, r] of [[56, 37], [79, 38]] as const) prop("gnomeHut", c, r);
  for (const [c, r] of [[62, 38], [80, 40], [88, 36], [68, 36]] as const) prop("goldStone", c, r);
  for (const [c, r, art] of [[73, 38, "ore2"], [77, 38, "ore4"], [68, 34, "woodPile"]] as const) prop(art, c, r);
  for (const [c, r] of [[64, 43], [75, 43], [81, 44], [87, 43]] as const) prop("cannon", c, r);
  crowd(t, rng, "gnome", { col: 70, row: 38 }, 3, 3, { walk: false });
  // The ore broken small by the tools, for a lift that no longer takes it.
  for (const [c, flip] of [[76, true], [71, false]] as const) who("gnome", c, 37, { act: "hammer", flip });
  who("gnome", 82, 39, { to: { col: 88, row: 39 } });
  who("gnome", 58, 40, { to: { col: 64, row: 40 } });
  // The Hoist's foot on the Works' west strip, its tower, the stair up barred from the Batteries.
  prop("gnomeTower", 51, 38);
  // The rock's west face over the grove, a wall walk: guns out over the bamboo, a lantern at the Hoist's foot. Under
  // it the cane yard, where the bamboo-folk stacked gantry poles for the gnomes and let no one near; scree off the
  // face, a stand of cane by the stream.
  for (const [c, r] of [[50, 22], [51, 30], [47, 39]] as const) prop("cannonSide", c, r);
  prop("sconce", 48, 35, pinned);
  for (const [c, r] of [[42, 37], [44, 38], [42, 40], [44, 41]] as const) prop("logPile", c, r);
  who("panda", 40, 39, { to: { col: 45, row: 40 } });
  who("panda", 38, 42, { to: { col: 43, row: 38 } });
  for (const [c, r] of [[49, 18], [48, 24], [49, 27], [47, 30], [44, 43]] as const) prop("rock", c, r);
  for (const [c, r] of [[45, 21], [46, 27], [44, 31]] as const) prop("bush", c, r);
  t.grove(43, 23, 3, 4, 0.55);

  // The Batteries, the third step, where the gnomes hold: a gun pair on each bastion jutting off the rim, the gunners'
  // huts in the bays of the Wheel Step's face behind, their stores and shot between, a tower at each end; a gnoll come
  // down off the Bridgehead at the west end, by the Hoist's head.
  for (const [c, r] of [[61, 32], [63, 32], [69, 32], [71, 32], [79, 32], [81, 32]] as const) prop("cannon", c, r);
  for (const c of [75, 86]) prop("cannonSide", c, 29);
  for (const [c, r] of [[62, 23], [73, 23], [80, 22]] as const) prop("gnomeHut", c, r, pinned);
  for (const [c, r] of [[67, 24], [56, 23]] as const) prop("gnomeHut", c, r);
  prop("gnomeTower", 52, 20);
  prop("gnomeTower", 85, 26, pinned);
  for (const [c, r] of [[62, 29], [70, 29], [80, 29]] as const) prop("woodPile", c, r);
  who("gnome", 60, 28, { to: { col: 72, row: 28 } });
  who("gnome", 76, 29, { to: { col: 88, row: 29 } });
  who("gnoll", 43, 28, { to: { col: 43, row: 25 } });

  // The Wheel Step: the wheel-keepers' huts in the bays under the Bridgehead's face, the wheel's timbers laid out where
  // the gnomes cut them loose, a gun on each of the rim's shoulders, a gnoll come down the stair at its east end.
  for (const [c, r] of [[58, 16], [65, 15], [76, 15]] as const) prop("gnomeHut", c, r, pinned);
  prop("gnomeHut", 82, 15);
  for (const c of [68, 70, 72, 74]) prop("logPile", c, 18);
  prop("bones", 78, 19);
  for (const [c, r] of [[68, 22], [85, 22], [62, 20]] as const) prop("cannon", c, r);
  prop("gnomeTower", 85, 19, pinned);
  who("gnoll", 83, 20, { to: { col: 87, row: 22 } });

  // The Workshop on its knob: the master tinker's yard, the half-built cage in it, wood and tools.
  t.fences.push({ col: 50, row: 4, w: 5, h: 3, gate: 2, gateW: 1 });
  prop("gnomeHut", 51, 9, pinned);
  prop("logStack", 52, 5.3, pinned);
  prop("woodPile", 56, 6);
  prop("rock", 57, 10);
  who("golem", 55, 9);

  // The Bridgehead: the fire, the gnomes' towers and toll huts either side of the summit path's foot, lanterns up the
  // path; a gun on each bastion of the south rim; the gatehouse over the Sky Bridge held by gnolls come over from
  // Greyfall, the toll gnomes' bones in its gate. The gnomes come back up once Old Bamboo falls.
  t.fires.push({ col: 74, row: 11 });
  for (const [c, r] of [[68, 7], [80, 6]] as const) prop("gnomeTower", c, r);
  for (const c of [71, 77]) prop("gnomeHut", c, 7, pinned);
  for (const c of [72, 76]) prop("sconce", c, 5, pinned);
  for (const [c, r] of [[70, 13], [82, 13], [66, 11]] as const) prop("cannon", c, r);
  for (const r of [7, 12]) prop("tower", 85, r, { color: "black" });
  for (const r of [9, 11]) prop("cannonSide", 84, r);
  for (const [c, r] of [[83, 8], [86, 13], [82, 12]] as const) prop("bones", c, r);
  who("gnoll", 84, 10, { to: { col: 84, row: 13 } });
  who("gnoll", 86, 11, { to: { col: 83, row: 11 } });
  for (const [c, r] of [[71, 12], [77, 10]] as const) who("gnome", c, r, { when: "bambooDead", to: { col: c, row: r + 2 } });

  // The East Ridge: a watch the length of the ridge, its fire by the tower, guns over the shore, the watch's hut,
  // a gnome on the watch.
  t.fires.push({ col: 99, row: 23 });
  prop("watchtower", 98, 20);
  for (const r of [21, 27]) prop("cannonSide", 100, r);
  prop("gnomeHut", 97, 26, pinned);
  prop("woodPile", 99, 27);
  who("gnome", 98, 32, { to: { col: 101, row: 33 } });

  // The Southern Spur: the gnomes' farms and the far watch over the sea.
  prop("watchtower", 70, 83);
  prop("gnomeHut", 67, 84, pinned);
  prop("sconce", 72, 82);
  for (const [c, r] of [[61, 70], [66, 72]] as const) prop("gnomeHut", c, r);
  for (const [c, r] of [[60, 81], [63, 84], [74, 85]] as const) prop("bush", c, r);
  prop("rock", 76, 80);
  prop("goldStone", 64, 79);
  who("gnome", 66, 80, { to: { col: 74, row: 82 } });

  // The Fallen Cage: the same frame as the Workshop's, split open on the downhill side.
  t.fences.push({ col: 78, row: 49, w: 5, h: 3, gate: 1, gateW: 3 });
  prop("logStack", 79, 50, pinned);
  prop("logPile", 83, 53, pinned);
  for (const [c, r] of [[77, 54], [78, 58], [82, 58]] as const) prop("stump", c, r, pinned);
  for (const [c, r] of [[81, 50], [80, 52], [79, 56]] as const) prop("goldStone", c, r, pinned);
  who("imp", 78, 53);
  who("imp", 82, 51);
  who("golem", 85, 55);
  who("golem", 94, 44);

  // The Foothills and the Windward Shore under the ridge: rock and scrub on the road, the fishers' huts and boats.
  for (const [c, r] of [[78, 60], [86, 63]] as const) who("turtle", c, r, { to: { col: c - 6, row: r + 2 } });
  who("snake", 92, 64);
  for (const [c, r] of [[76, 58], [88, 60], [92, 52], [84, 50]] as const) prop("rock", c, r);
  for (const [c, r] of [[80, 56], [90, 58], [74, 61]] as const) prop("bush", c, r);
  for (const [c, r] of [[101, 52], [106, 30]] as const) prop("fishHut", c, r, pinned);
  prop("boat", 108, 49, {});
  prop("boat", 110, 36, {});
  prop("logPile", 105, 47);
  prop("rock", 108, 26);
  who("turtle", 101, 46, { to: { col: 103, row: 44 } });
  // The one fisher left, between the hut and the boat.
  who("gnome", 102, 51, { to: { col: 105, row: 48 } });

  const notes: Note[] = [
    { at: { col: 8, row: 48 }, text: "Keep to the road. The guns don't." },
    { at: { col: 15, row: 27 }, text: "Not eaten. Only sat with." },
    { at: { col: 59, row: 63 }, text: "North, where the pines snapped. Leave the gold." },
    { at: { col: 52, row: 30 }, text: "Lift the bar. Others follow." },
    { at: { col: 53, row: 10 }, text: "Wheel, then cage, then gnome. Never otherwise." },
    { at: { col: 83, row: 11 }, text: "They came with the fog. Light the guns." },
    { at: { col: 97, row: 22 }, text: "Stay low. The Citadel counts." },
    { at: { col: 68, row: 82 }, text: "No ships. Watch the bridge." },
  ];
  const locks = [{ name: "The Hoist", cells: [{ col: 49, row: 33 }], flag: "hoistOpen", from: { col: 51, row: 31 } }];
  const exits: AreaExit[] = [
    { to: "emberwood", name: "Crag Stair", kind: "open", at: { col: 1, row: 46 } },
    { to: "peak", name: "The Tinker Peak", kind: "open", at: { col: 74, row: 1 } },
    { to: "greyfall", name: "Sky Bridge", kind: "high", at: { col: 110, row: 9 } },
  ];
  const districts: District[] = [
    // The rock's steps share one ramp by height: grass at the foot, green slopes, bare rock, a gold summit.
    { name: "The Bridgehead", at: { col: 76, row: 9 }, levels: [5], palette: MOUNTAIN, dress: "crags", trees: 0.14, decor: 2 },
    { name: "The Wheel Step", at: { col: 72, row: 20 }, levels: [4], palette: MOUNTAIN, dress: "crags", trees: 0.24, decor: 2.5 },
    { name: "The Workshop", at: { col: 53, row: 7 }, levels: [4], palette: MOUNTAIN, dress: "crags", decor: 1.5 },
    { name: "The Batteries", at: { col: 70, row: 29 }, levels: [3], palette: MOUNTAIN, dress: "crags", trees: 0.22, decor: 3 },
    { name: "The Works", at: { col: 72, row: 39 }, levels: [2], palette: MOUNTAIN, dress: "crags", trees: 0.26, decor: 3 },
    { name: "The East Ridge", at: { col: 99, row: 28 }, levels: [2, 3, 4], palette: MOUNTAIN, dress: "crags", trees: 0.2, decor: 3 },
    { name: "Crag Gate", at: { col: 8, row: 48 }, palette: [4], dress: "crags", decor: 2 },
    { name: "Bamboo Grove", at: { col: 20, row: 22 }, palette: [4, 3, 2], dress: "emberwood", decor: 2, clearing: 7 },
    { name: "Tinker Town", at: { col: 48, row: 63 }, palette: [4, 3, 2], dress: "harbour", decor: 2, clearing: 9 },
    { name: "The Fallen Cage", at: { col: 80, row: 52 }, box: { x: 75, y: 47, w: 11, h: 11 }, palette: [4], dress: "crags", decor: 1 },
    { name: "Foothills", at: { col: 82, row: 63 }, palette: [4], dress: "crags", decor: 2.5 },
    { name: "The Terraces", at: { col: 57, row: 73 }, levels: [2], palette: [1], dress: "harbour", decor: 1.5 },
    { name: "Windward Shore", at: { col: 104, row: 47 }, palette: [5], dress: "saltreach", decor: 2 },
  ];
  // The mountain stream: off the rock's west face, down past the bamboo to the sea in bends, a footbridge where the
  // north road crosses.
  river(t, [[45, 35], [41, 37], [37, 35], [33, 36], [28, 34], [24, 36], [20, 37], [16, 34], [12, 37], [8, 35], [4, 38], [1, 36]], 2);
  t.bridge({ col: 20, row: 33 }, { col: 20, row: 41 });
  // A tarn under the outcrops, and the gnomes' terraced plots on the southern spur, fenced, with their stock.
  lake(t, 14, 60, 3, 2);
  // The Terraces stand a step up off the spur, so their gold follows a cliff: as flat ground the colour met its neighbours in straight lines.
  for (const [x, y, rx, ry] of [[55, 74, 7, 3], [61, 76, 6, 3]] as const) t.shape(2, x, y, rx, ry, 0.7, "The Terraces");
  t.fences.push({ col: 50, row: 72, w: 5, h: 4, gate: 2, gateW: 1 }, { col: 57, row: 72, w: 5, h: 4, gate: 2, gateW: 1 });
  for (const c of [52, 59]) prop("feedTrough", c, 73, { fixed: true });
  for (const [c, r] of [[51, 74], [53, 73]] as const) who("sheep", c, r);
  for (const [c, r] of [[58, 73], [60, 74]] as const) who("pig", c, r);
  crowd(t, rng, "gnome", { col: 56, row: 77 }, 3, 2);
  // A mountain's foot, not a maze: rocky knolls with passes between, a bamboo thicket, scrub on the spur.
  const knolls = [[14, 34], [19, 57], [86, 70], [70, 76]] as const;
  for (const [c, r] of knolls) {
    t.relief({ area: "crags", at: { col: c, row: r }, rx: 3.5, ry: 2.5, levels: 2, core: { at: { col: c, row: r }, r: 1.2 } });
  }
  t.grove(20, 26, 9, 7, 0.7);
  t.grove(60, 80, 8, 3, 0.3);
  // A cove under the Sea Watch.
  t.pond(68, 86, 4, 2);
  // A rock outcrop standing up from the foot, a step higher than the knolls, and scrub copses in their lee.
  t.relief({ area: "crags", at: { col: 10, row: 54 }, rx: 4.5, ry: 3.5, levels: 3, core: { at: { col: 10, row: 54 }, r: 1.4 } });
  for (const [x, y, rx, ry] of [[16, 46, 3, 3], [100, 56, 4, 3], [80, 74, 3, 2]] as const) t.grove(x, y, rx, ry, 0.75);
  // The mountain wood: everything on the foot that is not a place, a road or a knoll's ground is pine and rock, so each
  // place is a clearing come into by its road, not a corner of one open lawn.
  const places: readonly (readonly [number, number, number, number])[] = [
    [10, 46, 8, 6], [20, 28, 13, 10], [12, 30, 9, 8], [36, 26, 10, 8], [42, 40, 5, 4], [48, 64, 28, 6], [50, 52, 7, 9],
    [28, 61, 2, 2], [44, 61, 2, 2], [55, 60, 2, 2], [70, 61, 2, 2],
    [69, 45, 7, 5], [14, 58, 6, 5], [10, 54, 7, 6], [57, 75, 13, 7], [70, 83, 6, 3], [80, 64, 12, 7], [80, 52, 6, 7], [93, 44, 7, 4],
    [91, 41, 3, 2], [64, 49, 3, 2], [74, 48, 3, 2], ...knolls.map(([c, r]) => [c, r, 6, 5] as const),
  ];
  const ragged = noise("crags:woods", 5);
  const lanes = new Set<string>();
  for (const k of [...t.roadSet, ...t.paths]) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) lanes.add(`${x + dc},${y + dr}`);
  }
  const open = (c: number, r: number): boolean =>
    lanes.has(`${c},${r}`) || c >= 101 + Math.sin(r * 0.45) * 2.5 + ragged(c, r) * 2 || places.some(([x, y, rx, ry]) => ((c - x) / rx) ** 2 + ((r - y) / ry) ** 2 <= 1 + ragged(c, r) * 0.35);
  for (let r = 14; r < 90; r++) for (let c = 0; c < 112; c++) if (t.at(c, r) === "." && !open(c, r)) t.put(c, r, "T");
  const tier = t.finish({}, [{ col: 6, row: 46 }]);
  return { ...tier, area: "crags", entry: { col: 6, row: 46 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks, notes, locks };
}

/** The Citadel's crag from builder (44, 2): the Lower City (#), the High City (^) and its sunk Champions' Pit, the Warlord's Hall (4)
 *  round its chasm (w), the Grey Keep (5) on its crag in the chasm. */
const CITADEL = [
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~wwww~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~wwwwwwwwwwwwwwww~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~4444wwww55555555wwww44444~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~4444wwww55555555wwww44444~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~##~~~~~~~~~4444wwww55555555wwww44444~~~~~~~~~~~~~~~~~~",
  "##############~~~~~~~~~4444wwww55555555wwww44444~~~~~~~~~~~~~~~~~~",
  "##############~~~~~~~~~4444wwww5555555544ww44444~~~~~~~~~~~~~~~~~~",
  "##############~~~~~~~~44444wwww55555555)4ww44444~~~~~~~~~~~~~~~~~~",
  "##############~~~~~~~~44444wwww5555555544ww44444~~~~~~~~~~~~~~~~~~",
  "~~~###########~~~~~~~~44444wwww4444444444www4444~~~~~~~~~~~~~~~~~~",
  "~~~###########~~~~~~~~44444wwww4444444444www4444^^^^^^^~~~~~~~~~~~",
  "~~~~~~~######^^^^^^^^^44444wwwwwwwwwwwwwwwww4444^^^^^^^#~~~~~~~~~~",
  "~~~~~~~######^^^^^^^^^444444444444wwww4444444444^^^^^^^#####~~~~~~",
  "~~~~~~~######^^^^^^^^^444444444444444444444444444^^^^^^#####~~~~~~",
  "~~~~~#######^^^^^^^^^^444444444444444444444444444^^^^^^^####~~~~~~",
  "~~~~~#######^^^^^^^^^{444444444444444444444444444}^^^^^^######~~~~",
  "~~~~~######[^^^^^^^^^^444444444444444444444444444^^^^^^^######~~~~",
  "~~~~~~######^^^^^^^^^^444444444444444444444444444^^^^^^^######~~~~",
  "~~~~~~######^^^^^^^^^^444444^^^4444444^^^4444444^^^^^^^^#####~~~~~",
  "~~~~~~######^^^^^^^^^^^^^444^^^^^^4444^^^^^^444^^^^^^^^^#####~~~~~",
  "~~~~~~~~####^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^]####~~~~~",
  "~~~~~~~~####^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^###~~~~~~~",
  "~~~~~~~~####^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^###~~~~~~~",
  "~~~~~~~###^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^####~~~~~~~",
  "~~~~~~~###^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#####~~~~~~",
  "~~~~~~~###^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^44444^^^^^^^#####~~~~~~",
  "~~~~~~~###^^^^^^^^^^^^^###########^^^^^^^^^444444^^^^^^#####~~~~~~",
  "~~~~~########^^^^^^^^^^###########^^^^^^^^{444444^^^^^^######~~~~~",
  "~~~~~########^^^^^^^^^^]#########[^^^^^^^^^444444^^^^^^######~~~~~",
  "~~~~~#######^^^^^^^^^^^###########^^^^^^^^^^4444^^^^^^^^^^###~~~~~",
  "~~~~~~######^^^^^^^^^^^###########^^^^^^^^^^^^^^^^^^^^^^^^###~~~~~",
  "~~~~~~######^^^^^^^^^^^###########^^^^^^^^^^^^^^^^^^^^^^^^####~~~~",
  "~~~~~~######^^^^^^^^^^^###########^^^^^^^^^^^^^^^^^^^^^^^^####~~~~",
  "~~~~~~######^^^^^^^^^^^###########^^^^^^^^^^^^^^^^^^^^^^^^####~~~~",
  "~~~~~~~~####^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#####~~~~~~",
  "~~~~~~~~####^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#####~~~~~~",
  "~~~~~~~~####^^^^^^^^^^^^^^^^^^###^^^^^^^^^^^^###^^^^^#######~~~~~~",
  "~~~~~~######^^^^^^^^^^^^^^^^^^###^^^^^^^^^^^^###^^^^^######~~~~~~~",
  "~~~~~~#########^^^^^###############^^^^^^^^#####^^^^^######~~~~~~~",
  "~~~~~~#########^^^^^###############^^^^^^^^#####^^^^^######~~~~~~~",
  "~~~~~~~###########################[^^^^^^^^]###############~~~~~~~",
  "~~~~~~~~###########################^^^^^^^^###############~~~~~~~~",
  "~~~~~~~~##################################################~~~~~~~~",
  "~~~~~~######################################################~~~~~~",
  "~~~~~<######################################################~~~~~~",
  "~~~~~~######################################################>~~~~~",
  "~~~~~~######################################################~~~~~~",
  "~~~~~~~###################################################~~~~~~~~",
  "~~~~~~~###################################################~~~~~~~~",
  "~~~~~~~~~~################~~~~##########################~~~~~~~~~~",
  "~~~~~~~~~~#############~~~~~~~##########~~~##########~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~#######~~~~~~~~~~~~~#######~~~~~~#######~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~####~~~~~~~~~~~~~###~~~~~~~~~~####~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
];

/** The Pits from builder (16, 44): the spoil rim (^), the bench (#), the floor round the Crater's water (w). */
const PITS = [
  "~~~~~~~~~~~~~~~www~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~www~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~www~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~www~~~~~~~~~~~~~",
  "~~~~~~~~~^^^^^^www^^^~~~~~~~~~~",
  "~~~~~~~~~^^^^^^www^^^^^^^^^^~~~",
  "~~~~~~~^^^^^^^^www^^^^^^^^^^^~~",
  "~~~~~~^^^^^####www####^^^^^^~~~",
  "~~~~~^^^^######www####^^^^~~##~",
  "~~~~~^^^#######www#####^^^~~##~",
  "~~###^^#####~~~www~~~###^^^~##~",
  "~~###^^^###~~~~www~~~~###^^^]#~",
  "~~###^^^###~~~wwwww~~~###^^^##>",
  "~<###^^^]#~~~~wwwww~~~~#[^^^##~",
  "~~##[^^^###>~~wwwww~~<###^^^##~",
  "~~###^^^###~~~wwwww~~~###^^^~~~",
  "~~###~^^^#####~~~~~~#####^^^~~~",
  "~~~~~~~^^^##############^^^~~~~",
  "~~~~~~~^^^^############^^^^~~~~",
  "~~~~~~~^^^^^^########^^^^^^~~~~",
  "~~~~~~^^^^^^^^^^^^^^^^^^^^^~~~~",
  "~~~~~~~~~^^^^^^^^^^^^^^^~~~~~~~",
  "~~~~~~~~~~~~^^^^^^^^^~~~~~~~~~~",
  "~~~~~~~~~~~~^^^~~~^^^~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
];

function greyfall(): AreaMap {
  const rng = makeRng("area:greyfall");
  const t = tierBuilder("surface", rng, { cols: 124, rows: 72 });
  const { prop, who } = t;
  const black = { color: "black" } as const;
  const pinned = { fixed: true } as const;
  const dark = { ...black, ...pinned } as const;
  // The taken at the last work they were doing, harmless: only the garrison fights. The Warlord dead, they stop where
  // they stand.
  const grey = (c: number, r: number, more: Pick<Dweller, "act" | "to" | "flip"> = {}): void => {
    who("pawn", c, r, { ...black, ...more, unless: "warlordDead" });
    who("pawn", c, r, { ...black, flip: more.flip ?? false, when: "warlordDead" });
  };

  // The rot-marsh round the Citadel's rock, and the ashen ground before its gate.
  t.blob("greyfall", 62, 36, 58, 34);
  for (const [x, y, rx, ry] of [[24, 62, 18, 10], [96, 8, 20, 7], [92, 64, 22, 8]] as const) t.blob("greyfall", x, y, rx, ry);
  t.blob("greyfall", 11, 44, 12, 18);
  // The east coast: coves bitten out of it, sea stacks off it.
  lake(t, 114, 34, 6, 10);
  for (const [x, y, rx, ry] of [[118, 18, 4, 6], [118, 56, 4, 5], [112, 66, 4, 3]] as const) t.blob("greyfall", x, y, rx, ry);
  // Rotfield: the rot the Cut spilled, winding down the old fields to the Pits, where it falls through the rim.
  river(t, [[27, 14], [33, 24], [29, 34], [32, 40], [32, 46]], 3);

  // The Citadel's crag, after Stormveil and Windhelm, drawn tile by tile (CITADEL). The Lower City's terraces on its
  // skirts; the High City walled on the second step, the Champions' Pit sunk in it and a bastion jutting off its south
  // face for the gate; the Warlord's Hall a horseshoe round a chasm of rot; in the chasm, on its own crag, the Grey
  // Keep, reached only by its bridge off the Hall and the stair off the ledge under it. A spur runs west from the Lower
  // City as a ridge for the gnomes' Sky Bridge to land on.
  t.shape(2, 38, 9, 12, 4, 0.5, "The Lower City");
  // Its south lip stepped back off the chapel in bays.
  for (const [c0, c1, bottom] of [[32, 34, 11], [38, 40, 10], [44, 46, 10]] as const) {
    for (let c = c0; c <= c1; c++) for (let r = bottom + 1; r <= 13; r++) t.shapes.at(-1)!.keys.delete(`${c},${r}`);
  }
  t.shapes.at(-1)!.keys.add("36,12");
  t.shapes.at(-1)!.keys.delete("42,13");
  // A stair down off the spur into the chapel's ground: Rotfield is come to from above.
  t.block(1, 46, 12, 1, 1);
  t.stair(2, 46, 12, "L");
  stamp(t, CITADEL, 44, 2);
  const keepBridge = t.span(4, 79, 13, 2, 2);
  // The Pits, after Iron Keep, drawn tile by tile (PITS): the Cut's works, a rim of spoil round a bench round the floor
  // and the Crater's black water, the rot falling through a gorge in the rim; spoil ramps up its outside west and east.
  stamp(t, PITS, 16, 44);
  // The Sky Bridge: the gnomes' high road from the west, landing on the spur, a fire where it lands.
  const decks = t.span(2, 1, 8, 36, 2);
  t.fires.push({ col: 39, row: 6 });
  t.shape(2, 15, 34, 5, 4, 0.4, "The Ashen Approach");
  // The blobs leave the outer coast ruled: the sea bites it in bays and bulges up to three deep, sparing high ground
  // (still lowland in the grid until finish).
  const wave = noise("greyfall:coast", 3);
  const authored = (c: number, r: number): boolean =>
    t.shapes.some((s) => s.keys.has(`${c},${r}`)) || t.blocks.some((b) => b.level > 1 && c >= b.x && c < b.x + b.w && r >= b.y && r < b.y + b.h);
  const coast = (side: number, cell: (i: number, j: number) => [number, number], from: number, to: number): void => {
    for (let i = from; i < to; i++) {
      const bite = Math.max(0, Math.round(1.5 + 3 * wave(i, side * 40)));
      let j = 0;
      while (j < 30 && t.at(...cell(i, j)) === "~") j++;
      for (let k = 0; k < bite && j + k < 30; k++) {
        const [c, r] = cell(i, j + k);
        if (t.at(c, r) !== "." || authored(c, r)) break;
        t.put(c, r, "~");
      }
    }
  };
  coast(0, (c, j) => [c, j], 1, 123);
  coast(1, (c, j) => [c, 71 - j], 1, 123);
  coast(2, (r, j) => [j, r], 3, 42);
  coast(3, (r, j) => [123 - j, r], 3, 69);

  // Roads: in at the Grey Gate over the rot to the Lower City's stair; along the Lower City; round the Pits' east ramp
  // down the Gallows avenue; the old farm road north to the chapel. On the heights, the gate avenue up off the bastion
  // to the Hall, the cross street under the Hall, and Lords' Row from the Counting House down the west ward.
  t.road([1, 44], [24, 44], [40, 44], [48, 47]);
  t.road([50, 48], [103, 48]);
  t.road([47, 57], [54, 60], [100, 60]);
  t.road([30, 44], [30, 20], [36, 16]);
  t.road([82, 22], [82, 43]);
  t.road([57, 25], [98, 25]);
  t.road([61, 15], [61, 38]);
  t.bridge({ col: 6, row: 44 }, { col: 1, row: 44 }, 3);
  t.bridge({ col: 30, row: 44 }, { col: 34, row: 44 }, 3);

  // The Ashen Approach: Highward's last sortie dead before the gate, and the dogs that eat them.
  prop("trollDead", 12, 38);
  for (const [c, r] of [[8, 38], [16, 41], [14, 50], [6, 52], [18, 55]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[10, 41], [18, 48], [9, 55], [15, 31], [4, 46], [7, 42], [13, 46]] as const) prop("bones", c, r);
  for (const [c, r] of [[5, 34], [17, 54], [8, 58]] as const) prop("deadTree", c, r, { scale: 0.7 });
  // The sortie's own camp, where it broke: its banners' poles, a tent's wreck, the dead in their line.
  prop("house2", 4, 39, black);
  for (const [c, r] of [[6, 40], [8, 40], [10, 40]] as const) who("skullGuard", c, r);
  for (const [c, r] of [[3, 36], [6, 36]] as const) prop("house1", c, r, black);
  for (const [c, r] of [[2, 41], [11, 36], [12, 42]] as const) prop("skullSpike", c, r);
  prop("woodPile", 9, 37);
  // The fire on the road in, between the gate and the Pits.
  t.fires.push({ col: 20, row: 44 });
  crowd(t, rng, "gnoll", { col: 10, row: 57 }, 4, 4);
  who("bat", 10, 50);
  who("bat", 14, 31);

  // Rotfield, after West Fields gone grey: the Citadel's fields in fenced plots of dead rows, a stake for a scarecrow in
  // each, the taken hoeing them, the farms in ruin, the dogs and the dead between.
  const fields = [[34, 20, 7, 5], [34, 31, 7, 5], [18, 20, 7, 5], [18, 31, 7, 5]] as const;
  for (const [c, r, w, h] of fields) {
    t.fences.push({ col: c, row: r, w, h, gate: 3, gateW: 1 });
    prop("skullSpike", c + 3, r + 1, pinned);
    grey(c + 1, r + 2, { act: "pickaxe" });
    grey(c + 5, r + 3, { act: "pickaxe", flip: true });
  }
  grey(26, 26, { act: "wood", to: { col: 26, row: 38 } });
  for (const [c, r, art] of [[27, 24, "house1"], [43, 24, "house2"], [44, 37, "house3"], [24, 37, "house1"]] as const) prop(art, c, r, black);
  for (const [c, r] of [[45, 30], [26, 42], [44, 20], [16, 27]] as const) prop("deadTree", c, r, { scale: 0.7 });
  for (const [c, r] of [[38, 44], [27, 46], [35, 38], [22, 28]] as const) prop("bones", c, r);
  crowd(t, rng, "skull", { col: 38, row: 37 }, 3, 3);
  // Dead wood across the foot of the fields, but for the gate the carts went through.
  for (let c = 33; c <= 51; c++) for (let r = 40; r <= 42; r++) if ((c < 41 || c > 43) && (r > 40 || c % 3) && t.at(c, r) === ".") t.put(c, r, "T");
  crowd(t, rng, "gnoll", { col: 45, row: 33 }, 3, 3);
  prop("trollDead", 46, 28);
  for (const [c, r] of [[32, 37], [28, 22]] as const) who("snake", c, r);

  // The Ruined Chapel under the spur, the Stilled's now: the Order's chapel, their dead staked in rows either side, a
  // bell's stake at the door, the brothers kneeling to the Grey.
  prop("monastery", 39, 16, { color: "purple" });
  for (const r of [14, 16]) for (const c of [31, 33, 35, 43, 45, 47]) prop("skullSpike", c, r, pinned);
  for (const [c, r] of [[32, 15], [46, 15]] as const) prop("bones", c, r);
  prop("sconce", 37, 18);
  who("monk", 40, 18, { color: "purple", to: { col: 44, row: 18 } });
  who("monk", 34, 17, { color: "purple" });
  who("shaman", 48, 17);

  // The Pits: headframes over the gorge on the rim, a shaft cut into the cliff under each ledge, spoil and timber and
  // tools on the bench. The diggers go in and out of the shafts and up the east ramp to the ore pile at its foot, where
  // nothing comes to take it; the overseers and a horned stand over them. On the rim by the gorge a goblin's fire.
  for (const [c, r] of [[23, 53], [40, 51]] as const) prop("watchtower", c, r, pinned);
  for (const [c, r] of [[26, 52], [36, 51], [28, 55], [36, 55]] as const) prop("cave", c, r, pinned);
  for (const [c, r] of [[25, 49], [41, 50], [23, 61], [42, 63]] as const) prop("rock", c, r);
  for (const [c, r] of [[29, 62], [39, 52]] as const) prop("woodPile", c, r);
  for (const [c, r] of [[34, 62], [25, 56]] as const) prop("tools", c, r);
  for (const [c, r] of [[27, 63], [37, 62], [31, 63]] as const) prop("rock", c, r);
  for (const [c, r] of [[22, 59], [42, 58]] as const) prop("skullSpike", c, r);
  heap(t, 47, 51);
  for (const [door, home] of [[[26, 53], [47, 53]], [[36, 52], [48, 54]], [[28, 56], [46, 54]], [[36, 56], [49, 53]]] as const) grey(home[0], home[1], { act: "dig", to: { col: door[0], row: door[1] } });
  for (const [c, r] of [[25, 60], [39, 60]] as const) who("taken", c, r);
  who("minotaurGuard", 30, 60, { to: { col: 35, row: 60 } });
  for (const [c, r] of [[31, 57], [33, 58]] as const) who("bombFish", c, r);
  prop("goblinHut", 39, 50, pinned);

  // The Lower City, Iron Keep's smelters along the foot of the High City's wall: a furnace house a bay, its furnace
  // banked in front, a smith at each hammering cold iron; carriers bringing the ore up the Pits' road to furnaces that
  // never take it. Under the bastion the gate square; down the street's south side the diggers' houses; east, the
  // goblins' quarter, a row of huts each side of its alley, empty since the night they ran.
  for (const c of [54, 60, 66, 72]) {
    prop("house1", c, c === 60 ? 44 : 42, dark);
    grey(c - 1, 45, { act: "hammer" });
  }
  for (const c of [57, 69]) prop("woodPile", c, 43);
  prop("tools", 63, 45);
  grey(55, 46, { act: "fetch", to: { col: 51, row: 46 } });
  grey(67, 46, { act: "fetch", to: { col: 52, row: 47 }, flip: true });
  for (const [c, r] of [[77, 44], [88, 44]] as const) prop("sconce", c, r);
  for (const c of [79, 86]) who("lancer", c, 45, black);
  for (const [c, r] of [[56, 51], [61, 53], [66, 51], [71, 49]] as const) prop(["house2", "house3"][c % 2]!, c, r, black);
  grey(58, 50, { to: { col: 70, row: 50 } });
  for (const r of [42, 45, 50]) for (const c of [91, 97]) prop("goblinHut", c, r);
  for (const [c, r] of [[93, 44], [96, 50], [94, 47]] as const) prop("bones", c, r);
  who("gnoll", 94, 50, { to: { col: 94, row: 42 } });
  for (const [c, r, art] of [[78, 53, "house1"], [84, 50, "house2"]] as const) prop(art, c, r, black);
  prop("bones", 81, 51);
  crowd(t, rng, "warrior", { col: 87, row: 50 }, 3, 3, black);
  // The east ledge under the Garrison: the guns out over the sea, the walk.
  for (const r of [26, 34]) prop("cannon", 103, r);
  who("archer", 102, 18, { ...black, to: { col: 102, row: 38 } });

  // The west ledge under the High City's wall, the wall walk: guns out over Rotfield, a lantern at each stair's foot, the
  // watch walking it.
  for (const r of [16, 26, 38]) prop("cannonSide", 52, r);
  for (const r of [19, 34]) prop("sconce", 53, r);
  who("lancer", 52, 14, { ...black, to: { col: 52, row: 40 } });
  // The Sky Bridge's head on the spur: the gnomes' toll hut, shut since Sunhold stopped sending, and the posts of the
  // Citadel's watch on it.
  prop("gnomeHut", 45, 8);
  for (const c of [42, 48]) prop("skullSpike", c, 11);
  prop("woodPile", 50, 11);
  // The High City, after Windhelm: towers with an archer on each at its north-east corner, on the bastions off either
  // end of its south face, and on its west buttress, a gun beside it out over Rotfield.
  for (const [c, r] of [[97, 14], [61, 39], [94, 39], [56, 27]] as const) {
    prop("tower", c, r, dark);
    who("archer", c, r + 0.25, { ...black, perch: 1.85 });
  }
  prop("cannonSide", 55, 25);
  // Lords' Row: the Counting House at its head, where the Citadel paid for the Cut, a clerk still at its door; down the
  // row the lords' houses either side, broken halfway by the Ash Square, where the city's great tree stands dead and
  // the lords' taken still stand drinking under it.
  prop("house3", 60, 15, dark);
  for (const c of [58, 63]) prop("sconce", c, 16);
  grey(59, 17);
  for (const [r, art] of [[20, "house1"], [23, "house3"], [32, "house2"], [35, "house1"]] as const) prop(art, 58, r, dark);
  for (const [r, art] of [[23, "house2"], [32, "house1"], [35, "house3"], [38, "house2"]] as const) prop(art, 64, r, dark);
  prop("deadTree", 59.5, 27.4, { scale: 1.6, fixed: true });
  for (const [c, r] of [[57, 26], [57, 29]] as const) prop("sconce", c, r);
  for (const [c, r] of [[60, 29], [63, 28], [63, 26]] as const) grey(c, r, { flip: c > 61 });
  for (const [c, r] of [[60, 33], [63, 36]] as const) grey(c, r, { flip: c > 61 });
  who("taken", 61, 31, { to: { col: 62, row: 19 } });
  // The Champions' Pit, sunk a height into the city, its gallery bridged across it: the horned fighting on its floor
  // for the lords still watching from the gallery and the rim.
  const gallery = t.span(3, 72, 28, 2, 8);
  who("minotaurGuard", 69, 32, { to: { col: 70, row: 34 } });
  who("minotaurGuard", 75, 33, { to: { col: 73, row: 31 } });
  for (const [c, r] of [[66, 27], [78, 27], [66, 36], [78, 36]] as const) prop("skullSpike", c, r, pinned);
  for (const [c, r] of [[69, 30], [76, 34]] as const) prop("bones", c, r);
  for (const [c, r] of [[72, 30], [73, 33], [69, 27], [76, 27], [70, 36]] as const) grey(c, r, { flip: c > 72 });
  // The gate avenue, lanterns paired up it from the bastion to the Hall; the bastion's towers either side of its head.
  for (const r of [31, 35]) for (const c of [80, 85]) prop("sconce", c, r, pinned);
  for (const c of [80, 85]) prop("tower", c, 41, dark);
  for (const c of [81, 84]) who("lancer", c, 39, black);
  who("taken", 82, 33, { to: { col: 82, row: 39 } });
  // The Gilt Market where the avenue meets the cross street under the Hall: the gold on its stalls cold to the touch,
  // its traders holding it out still to nobody.
  for (const [c, r] of [[77, 23], [80, 24], [85, 23], [78, 27]] as const) prop("goldStone", c, r);
  for (const [c, r] of [[76, 24], [86, 24]] as const) grey(c, r, { act: "gold", flip: c > 80 });
  for (const [c, art] of [[70, "house2"], [74, "house1"]] as const) prop(art, c, 24, black);
  // The Treasury Rock, raised a height out of the city east of the avenue: the Citadel's gold still heaped on it,
  // the warmest thing left after the crown, and the guard who never left it.
  for (const [c, r] of [[88, 28], [90, 28], [91, 30], [89, 30]] as const) prop("goldStone", c, r);
  who("skullGuard", 90, 29);
  for (const c of [88, 91]) prop("sconce", c, 27, pinned);
  // The Garrison in one line along the east rim: barracks, stores, the butts on the east bastion, the guns; the drill on
  // the yard in front, stopped the day the Warlord falls.
  prop("barracks", 96, 18, dark);
  prop("woodPile", 97, 21);
  prop("house1", 96, 26, dark);
  prop("archery", 98, 32, dark);
  prop("meat", 95, 30);
  for (const r of [16, 35]) prop("cannon", 99, r);
  for (let i = 0; i < 4; i++) who("warrior", 87 + i * 2, 34, { ...black, act: "drill", unless: "warlordDead", to: { col: 87 + i * 2, row: 36 } });
  for (const r of [33, 35]) who("archer", 95, r, black);
  who("lancer", 57, 24, { ...black, to: { col: 78, row: 24 } });
  prop("woodPile", 86, 38);
  // The fire in the forecourt by the Hall's east stair, the nearest to the Keep.
  t.fires.push({ col: 90, row: 23 });

  // The Warlord's Hall, the Palace of Kings: the court on the horseshoe's foot facing the Keep's bridge, its courtiers in
  // their rows bowing to the bridge and the seat past it; the old hall on the west arm, the stewards' house on the east,
  // a tower on each arm's end. The Warlord sits up in the Keep now, nearer his crown than them.
  for (const r of [17, 19]) for (const c of [73, 75, 77, 82, 84, 86]) grey(c, r, { flip: c > 80 });
  for (const c of [78, 81]) prop("sconce", c, 16, pinned);
  for (const c of [78, 81]) who("skullGuard", c, 20);
  prop("monastery", 68, 12, dark);
  prop("house3", 89, 12, dark);
  for (const [c, r] of [[68, 4], [90, 4]] as const) {
    prop("tower", c, r, dark);
    who("archer", c, r + 0.25, { ...black, perch: 1.85 });
  }
  crowd(t, rng, "monk", { col: 69, row: 17 }, 2, 2, { color: "purple" });

  // The guard holds the bridge so the fire beyond stays clear on a return to the Warlord.
  prop("castle", 78, 7, dark);
  for (const c of [78, 79]) who("skullGuard", c, 15);
  for (const c of [76, 83]) prop("sconce", c, 12, pinned);

  // The Gallows Yard under the crag's south face: an avenue of gibbets, the pens on its south side, the Lanternport
  // folk penned in them till the Warlord falls and they walk home; the yard's barracks and its watch.
  for (const c of [56, 60, 64, 68, 72, 76, 80, 84, 88, 92, 96]) prop("skullSpike", c, c % 8 === 0 ? 58 : 62, pinned);
  for (const c of [74, 82, 90]) t.fences.push({ col: c, row: 63, w: 6, h: 4, gate: 2 });
  for (const [c, r] of [[75, 64], [77, 65], [83, 65], [85, 64], [91, 64], [93, 65]] as const) who("pawn", c, r, { color: "blue", unless: "warlordDead" });
  for (const [c, r] of [[60, 60], [64, 61], [57, 59]] as const) who("pawn", c, r, { color: "blue", when: "warlordDead", to: { col: 48, row: 58 } });
  prop("barracks", 58, 56, black);
  t.fires.push({ col: 70, row: 58 });
  prop("tower", 101, 61, black);
  who("lancer", 58, 60, { ...black, to: { col: 96, row: 60 } });
  crowd(t, rng, "warrior", { col: 86, row: 58 }, 3, 3, black);
  // The last dry row of each column, the bitten coast under the yard.
  const shore = (c: number): number => {
    let r = 69;
    while (t.at(c, r) === "~") r--;
    return r;
  };
  for (const c of [34, 50, 66, 94]) prop("cannon", c, shore(c));
  // West of the pens the old gallows field, its posts in a row and its timber stacked; along the shore the yard's
  // quarters, the watch's houses, where nobody sleeps.
  for (const c of [50, 54, 58, 62]) prop("skullSpike", c, 65, pinned);
  for (const [c, r] of [[52, 66], [60, 66], [56, 64]] as const) prop("bones", c, r);
  prop("woodPile", 51, 63);
  prop("tools", 64, 64);
  for (const [c, art] of [[70, "house1"], [76, "house3"], [94, "house2"], [100, "barracks"]] as const) prop(art, c, Math.min(67, shore(c) - 1), black);
  who("warrior", 78, 67, { ...black, to: { col: 90, row: 67 } });
  // The east shore, the sea the Citadel's barges put out on: two wrecks in the cove, gulls' bones on the strand.
  for (const [c, r] of [[112, 30], [115, 39]] as const) prop("boat", c, r, { flip: r > 35 });
  for (const [c, r] of [[107, 22], [106, 46], [108, 52]] as const) prop("bones", c, r);

  // The ramparts' last towers on the marsh, archers on the walk.
  for (const [c, r] of [[25, 9], [14, 63]] as const) prop("tower", c, r, black);
  who("archer", 40, 7, { ...black, to: { col: 50, row: 7 } });
  who("lancer", 23, 30, { ...black, to: { col: 23, row: 16 } });

  const exits: AreaExit[] = [
    { to: "barrowmoor", name: "Grey Gate", kind: "locked", at: { col: 1, row: 44 } },
    { to: "crags", name: "Sky Bridge", kind: "high", at: { col: 1, row: 8 } },
    { to: "throne", name: "The Grey Keep", kind: "open", at: { col: 78, row: 8 }, keys: LORDS, crown: true },
  ];
  // The rock's tiers alternate stone colours so each step reads; the marsh below in its own; the fields their own.
  const districts: District[] = [
    { name: "The Grey Keep", at: { col: 78, row: 7 }, levels: [5], palette: [1], dress: "greyfall", decor: 1 },
    { name: "The Warlord's Hall", at: { col: 79, row: 18 }, levels: [4], palette: [2], dress: "greyfall", decor: 1 },
    { name: "The Counting House", at: { col: 61, row: 20 }, levels: [3], palette: [3], dress: "greyfall", decor: 1.5 },
    { name: "The Garrison", at: { col: 94, row: 30 }, levels: [3], palette: [3], dress: "greyfall", decor: 1.5 },
    { name: "The High City", at: { col: 82, row: 32 }, levels: [3], palette: [3], dress: "greyfall", decor: 1.5 },
    { name: "The Champions' Pit", at: { col: 72, row: 31 }, levels: [2], palette: [4], dress: "greyfall", decor: 1 },
    { name: "The Treasury Rock", at: { col: 89, row: 29 }, levels: [4], palette: [1], dress: "greyfall", decor: 0.5 },
    { name: "The Lower City", at: { col: 70, row: 48 }, levels: [2], palette: [5, 4], dress: "greyfall", decor: 2 },
    { name: "Rotfield", at: { col: 30, row: 30 }, levels: [1, 2], palette: [4, 3], dress: "greyfall", decor: 2.5 },
    ...fields.map(([x, y, w, h]): District => ({ name: "", at: { col: x + (w >> 1), row: y + (h >> 1) }, palette: [4], dress: "greyfall", decor: 0.4, crops: true, box: { x, y, w, h } })),
    { name: "The Pits", at: { col: 32, row: 56 }, levels: [1, 2, 3], palette: [5, 4, 3], dress: "crags", decor: 1.5, trees: 0 },
    { name: "Ruined Chapel", at: { col: 39, row: 15 }, levels: [1], palette: [5], dress: "barrowmoor", decor: 2, gloom: true },
    { name: "Gallows Yard", at: { col: 75, row: 62 }, levels: [1], palette: [5], dress: "greyfall", decor: 2 },
    { name: "The Ashen Approach", at: { col: 12, row: 52 }, levels: [1, 2], palette: [5, 4], dress: "barrowmoor", decor: 2.5 },
  ];
  // Dead wood in the fields' margins and before the gate; behind the crag only woods.
  for (const [x, y, rx, ry, d] of [[29, 30, 3, 5, 0.4], [10, 52, 6, 6, 0.3], [47, 22, 2, 3, 0.4], [104, 58, 4, 4, 0.4], [14, 26, 4, 4, 0.5], [50, 34, 3, 4, 0.5], [10, 18, 5, 4, 0.4], [22, 12, 4, 3, 0.4], [108, 40, 3, 6, 0.5], [108, 18, 3, 5, 0.5], [46, 64, 3, 3, 0.5]] as const) t.grove(x, y, rx, ry, d);
  const tier = t.finish({}, [{ col: 6, row: 44 }]);
  // The fitter would move it south into the bridge guards' resting radius.
  tier.fires.push({ col: 81, row: 6, name: "The Grey Keep" });
  const notes: Note[] = [
    { at: { col: 30, row: 60 }, text: "The lamps went out from the bottom up. Then came the cold." },
    { at: { col: 62, row: 16 }, text: "One scuttle a load. Refuse the leaves, even his." },
    { at: { col: 63, row: 47 }, text: "Bank the fires. Morning shift ahead." },
    { at: { col: 70, row: 61 }, text: "Hands free? The little ones first." },
    { at: { col: 80, row: 10 }, text: "We carried it up. Now the cold keeps the door." },
    { at: { col: 37, row: 19 }, text: "Once for the warm. Twice for yourself." },
    { at: { col: 80, row: 22 }, text: "No cage comes up light." },
  ];
  // The one way up is the Approach, the Pits, the Gallows Yard, the Lower City, the bastion. Each of these is a short way
  // back, barred on its far side.
  const down = (col: number, row: number): Cell[] => [-1, 0, 1].map((d) => ({ col, row: row + d }));
  const locks: AreaMap["locks"] = [
    { name: "The Rot Bridge", cells: down(32, 44), flag: "rotBridgeOpen", from: { col: 40, row: 44 } },
    { name: "The Ore Stair", cells: down(48, 46), flag: "oreStairOpen", from: { col: 54, row: 46 } },
    { name: "The Field Gate", cells: [41, 42, 43].map((col) => ({ col, row: 41 })), flag: "fieldGateOpen", from: { col: 42, row: 36 } },
    { name: "The Row Stair", cells: down(54, 18), flag: "rowStairOpen", from: { col: 60, row: 18 } },
    { name: "The Garrison Stair", cells: down(101, 22), flag: "garrisonStairOpen", from: { col: 95, row: 22 } },
  ];
  return { ...tier, locks, area: "greyfall", entry: { col: 6, row: 44 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [...decks, ...keepBridge, ...gallery], notes };
}

// The two stairs off the plaza climb round the guard court and meet at the Hall.
const SUN_STEPS = [
  "............############............",
  ".........#################..........",
  "......########################......",
  "......####^^^^^^^^^^^^^^^#####......",
  "....#####^^^^^^^^^^^^^^^^^^^####....",
  "....####^^^^^^^^4444^^^^^^^^####....",
  "..######^^^^^^44444444^^^^#######...",
  "..#####^^^^^^4444444444^^^^######...",
  "...####^^^^^^4444444444^^^^#####....",
  "...#####^^^^^^444444444^^^^^^^##....",
  "...#####^^^^^^44444444^^^^^^^^####..",
  "...#####^^^^^^^4444444^^^^^^^#####..",
  ".########^^^^^{4444444}^^^^^^#####..",
  ".########^^^^^^^^^^^^^^^^^^^#######.",
  "..#########^^^^^^^^^^^^^^^#########.",
  "...#########^^^^^^^^^^^^^##########.",
  "..<########[^^^^^^^^^^^^^]#########.",
  "...#########^^^^^^^^^^^^^#########..",
  "...#########^^^^^^^^^^^^^#######....",
  ".....###########################....",
  ".......#######################......",
  ".........###################........",
  "........<###################>.......",
  ".............#######................",
  ".............#######................",
];

function gilded(): AreaMap {
  const rng = makeRng("area:gilded");
  const t = tierBuilder("sky", rng, { cols: 112, rows: 72 });
  const { prop, who } = t;
  const gold = { color: "yellow" } as const;
  const black = { color: "black" } as const;

  // The two circuits meet at the Gold Market and the foot of the Sun Steps.
  t.blob("gilded", 12, 36, 7, 7);
  t.blob("gilded", 13, 30, 5, 4);
  t.blob("gilded", 32, 34, 11, 11);
  t.blob("gilded", 26, 37, 7, 8);
  t.blob("gilded", 36, 10, 13, 8);
  t.blob("gilded", 26, 58, 10, 8);
  t.blob("gilded", 64, 34, 20, 16);
  t.blob("gilded", 70, 8, 12, 6);
  t.blob("gilded", 64, 61, 11, 7);
  // A second road from the salt lift via the foundation works. Beyond the chapel the ward has split in two.
  t.blob("gilded", 44, 59, 8, 7);
  t.blob("gilded", 47, 54, 5, 5);
  t.blob("gilded", 84, 58, 7, 6);
  t.blob("gilded", 97, 63, 6, 5);
  // The Throne Isle: nothing but its black plaza, hung off the city's east end.
  t.blob("gilded", 98, 34, 8, 7);

  // Open sky between the quays. Keep the bridges wide enough to pass a porter.
  t.pond(18, 30, 3, 13);
  t.pond(42, 29, 4, 12);
  t.pond(35, 52, 3, 13);
  t.pond(51, 55, 4, 11);
  t.pond(56, 50, 18, 4);
  t.pond(74, 54, 5, 10);
  t.pond(90, 55, 3, 11);
  t.bridge({ col: 17, row: 36 }, { col: 23, row: 35 }, 4);
  t.bridge({ col: 32, row: 26 }, { col: 34, row: 16 }, 3);
  t.bridge({ col: 28, row: 43 }, { col: 26, row: 52 }, 3);
  t.bridge({ col: 41, row: 34 }, { col: 49, row: 34 }, 4);
  t.bridge({ col: 66, row: 19 }, { col: 68, row: 12 }, 3);
  t.bridge({ col: 64, row: 49 }, { col: 64, row: 56 }, 4);
  t.bridge({ col: 47, row: 10 }, { col: 60, row: 9 }, 3);
  t.bridge({ col: 6, row: 36 }, { col: 1, row: 36 }, 3);
  for (const [x, y, end, row] of [[31, 58, 42, 59], [48, 59, 58, 61], [71, 60, 80, 58], [88, 59, 95, 63]] as const) {
    t.bridge({ col: x, row: y }, { col: end, row }, 3);
  }
  t.road([26, 58], [31, 58], [42, 59], [48, 59], [58, 61], [60, 59], [68, 59], [71, 60], [80, 58]);
  t.road([88, 59], [95, 63]);
  // The Fallen Quarter's broken span, up to the Sun Steps' foot: its planks drop from the ward's end only. The ward
  // tipped as it fell, so the watch's shelf stands over one half and the observatory's mount over the other.
  t.bridge({ col: 79, row: 47 }, { col: 79, row: 55 }, 2);
  t.ground("gilded", 101, 61, 4, 4);
  t.ground("gilded", 103, 62, 3, 2);
  for (const [x0, y0, rows] of [[82, 54, [".####.", "######", "######", ".#####"]], [95, 59, [".####.", "######", "#######", ".######", "..####"]]] as const)
    t.shapes.push({ level: 2, keys: new Set(rows.flatMap((l, r) => [...l].flatMap((ch, c) => (ch === "#" ? [`${x0 + c},${y0 + r}`] : [])))), owner: "The Fallen Quarter" });
  for (const [c, r, side] of [[81, 56, "L"], [88, 57, "R"], [94, 61, "L"], [102, 62, "R"]] as const) t.stair(2, c, r, side);

  SUN_STEPS.forEach((line, i) => {
    const start = line.indexOf("#");
    t.ground("gilded", 46 + start, 18 + i, line.lastIndexOf("#") - start + 3, 1);
  });
  stamp(t, SUN_STEPS, 47, 18);
  // Keep the span's south watchtower on the terrace, short of the barred tiles.
  t.ground("gilded", 77, 35, 4, 4);
  t.block(2, 77, 35, 4, 4);
  // The Throne Isle, raised to the lower city's height and reached only by the Gilded Span.
  t.shape(2, 98, 34, 7, 6, 0.3, "The Throne Isle");
  const decks = t.span(2, 79, 33, 13, 2);
  // The isles' rims run smooth on their blobs: frayed, the bridges never cut, clear of the raised ground and the span.
  const raised = nearRaised(t, decks);
  fray(t, "gilded:rim", 0.2, -0.3, (c, r) => raised.has(`${c},${r}`) || t.paths.has(`${c},${r}`));

  // The main way through the isles: landing, market, the capital's west stair.
  t.road([1, 36], [20, 36], [32, 35], [48, 34], [50, 43], [64, 46], [76, 42]);
  t.road([26, 58], [28, 43], [35, 36], [32, 26], [34, 16]);
  t.road([45, 10], [47, 10], [60, 9], [68, 10], [66, 18]);
  t.road([64, 47], [64, 59]);
  t.road([78, 34], [99, 34]);
  t.road([50, 34], [57, 34], [60, 33], [65, 33], [71, 33], [74, 34], [78, 34]);
  t.road([56, 39], [74, 39]);
  t.road([62, 30], [65, 27], [68, 30]);

  // Cloud Landing: where the rope bridge from the Steps comes in.
  t.fires.push({ col: 11, row: 38 });
  for (const row of [33, 39]) prop("tower", 8, row, { ...gold, fixed: true });
  prop("barracks", 13, 29, gold);
  prop("tower", 14, 33, gold);
  who("archer", 14.25, 33.25, { ...gold, perch: 1.85 });
  for (const r of [34, 38]) prop("sconce", 7, r);
  who("lancer", 8, 36, { ...gold, to: { col: 17, row: 36 } });

  // The Gold Market: the gnome-kings' traders, their gold in heaps, their stores.
  for (const [c, r, art] of [[26, 30, "house1"], [30, 28, "house2"], [37, 29, "house3"], [32, 41, "house2"], [36, 40, "house1"]] as const) prop(art, c, r, gold);
  for (const [c, r] of [[29, 34], [34, 36], [39, 33], [27, 36]] as const) prop("goldStone", c, r);
  for (const [c, r] of [[32, 31], [24, 34]] as const) prop("meat", c, r);
  // The livestock pen at the market's edge: the city eats what it can keep on an isle.
  t.fences.push({ col: 23, row: 38, w: 5, h: 4, gate: 2, gateW: 1 });
  prop("feedTrough", 25, 39, { fixed: true });
  for (const [c, r] of [[24, 40], [26, 39]] as const) who("sheep", c, r);
  who("pawn", 29, 41, { ...gold, act: "knife" });
  t.fires.push({ col: 33, row: 33 });
  crowd(t, rng, "gnome", { col: 32, row: 34 }, 5, 6);
  crowd(t, rng, "pawn", { col: 31, row: 35 }, 3, 5, { ...gold, act: "gold" });
  for (const [c, r, art] of [[34, 27, "house1"], [23, 31, "house3"], [40, 39, "house2"]] as const) prop(art, c, r, gold);
  for (const [c, r] of [[25, 33], [36, 32], [31, 37]] as const) prop("goldStone", c, r);
  for (const [c, r, art] of [[37, 36, "meat"], [23, 37, "tools"]] as const) prop(art, c, r);
  for (const c of [21, 43]) for (const r of [34, 38]) prop("sconce", c, r);
  // What the market takes in goes up to the Sun Hall's hoard, to keep the isles in the air.
  for (const [c, r] of [[38, 34], [26, 35]] as const) who("pawn", c, r, { ...gold, act: "gold", to: { col: 60, row: 39 } });

  // The Bee Gardens: the kings' hives in a hanging grove, the swarm in its east end, the keepers' houses at its west.
  t.grove(36, 9, 10, 5, 0.25);
  prop("house3", 32, 8, gold);
  prop("house1", 30, 14, gold);
  crowd(t, rng, "bee", { col: 43, row: 7 }, 6, 3);
  who("monk", 32, 12, { ...gold, to: { col: 35, row: 15 } });
  for (const [c, r, art] of [[30, 10, "woodPile"], [43, 13, "tools"], [27, 13, "bush"], [45, 7, "bush"], [29, 6, "bush"]] as const) prop(art, c, r);
  for (const c of [31, 36]) prop("sconce", c, 16);
  who("pawn", 37, 15, { ...gold, act: "wood", to: { col: 30, row: 10 } });

  // Gnome Landing: where the lift comes up off the Tinker Peak.
  prop("gnomeTower", 22, 56);
  prop("gnomeHut", 30, 56);
  prop("gnomeHut", 24, 61);
  for (const [c, r] of [[29, 61], [21, 60]] as const) prop("goldStone", c, r);
  crowd(t, rng, "gnome", { col: 26, row: 59 }, 4, 4);
  // Stiltwater's salt comes up the lift by the sack, carried in to pack the foundations; a gnome at the lift's gear.
  for (const [c, r] of [[30, 44], [34, 42]] as const) who("pawn", c, r, { ...gold, act: "fetch", to: { col: 27, row: 57 } });
  who("gnome", 24, 57, { act: "hammer" });
  who("gnome", 29, 58, { act: "hammer", flip: true });
  prop("gnomeHut", 19, 56);
  for (const c of [24, 28]) prop("sconce", c, 52);
  for (const [c, r] of [[56, 44], [72, 44]] as const) who("pawn", c, r, { ...gold, act: "fetch", to: { col: 27, row: 57 } });

  // The salt presses and the gold they keep warm. Carriers work across the lower road.
  for (const c of [41, 48]) {
    prop("gnomeTower", c, 56);
    prop("gnomeHut", c, 62);
    prop("tools", c + 1, 57);
    who("gnome", c, 57, { act: "hammer" });
    who("pawn", c, 60, { ...gold, act: "carry", to: { col: 32, row: 58 } });
  }
  for (const c of [43, 46]) prop("goldStone", c, 58);
  // The broken ward has no way across to the throne.
  prop("tower", 85, 55, black);
  prop("house3", 81, 58, black);
  prop("house2", 86, 61, black);
  prop("deadTree", 97, 61);
  prop("bones", 94, 63);
  prop("bones", 84, 57);
  prop("stump", 79, 58);
  prop("goldStone", 87, 56);
  who("skullGuard", 84, 56);
  who("skull", 80, 57, { to: { col: 80, row: 61 } });
  prop("tools", 82, 60);
  prop("bones", 88, 60);
  prop("goldStone", 99, 66);
  who("skull", 84, 59, { to: { col: 87, row: 58 } });
  who("skull", 97, 60, { to: { col: 97, row: 62 } });
  who("imp", 96, 64);
  who("skullGuard", 98, 63);

  // The Gilded Gate, north: the yellow guard's garrison isle, its barracks and drill yard, off the city's ways.
  prop("barracks", 66, 7, gold);
  prop("tower", 60, 8, gold);
  prop("tower", 78, 8, gold);
  t.fires.push({ col: 72, row: 9 });
  for (let i = 0; i < 3; i++) who("lancer", 70 + i * 2, 7, { ...gold, act: "drill", to: { col: 70 + i * 2, row: 9 } });
  who("warrior", 74, 10, { ...gold, to: { col: 64, row: 10 } });
  for (const c of [60, 78]) who("archer", c, 8.25, { ...gold, perch: 1.85 });
  prop("archery", 75, 5, gold);
  prop("house1", 62, 11, gold);
  prop("meat", 69, 11);
  for (const c of [66, 70]) prop("sconce", c, 13);

  // The Sun Steps: the lower city, the guard's terrace, and the Sun Hall where the Sentinel stands.
  for (const [c, r, art] of [[54, 40, "house2"], [58, 41, "house1"], [71, 41, "house3"], [75, 40, "house2"], [54, 26, "house1"], [76, 26, "house3"]] as const) prop(art, c, r, gold);
  for (const [c, r] of [[53, 23], [77, 23]] as const) prop("tower", c, r, gold);
  const royal = { ...gold, fixed: true };
  prop("barracks", 53, 31, royal);
  prop("archery", 78, 31, royal);
  prop("monastery", 57, 27, royal);
  prop("castle", 65, 25, royal);
  for (const c of [56, 74]) prop("tower", c, 37, gold);
  for (const [c, r] of [[57, 33], [72, 31]] as const) prop("goldStone", c, r);
  for (const [c, r] of [[57, 23], [73, 23]] as const) who("archer", c, r, gold);
  who("warrior", 60, 38, { ...gold, to: { col: 70, row: 38 } });
  who("monk", 68, 33, gold);
  for (const [c, r] of [[49, 40], [80, 40], [54, 34], [78, 34], [58, 30], [72, 30]] as const) prop("sconce", c, r);
  for (const [c, r, art] of [[52, 27, "house2"], [72, 26, "house1"]] as const) prop(art, c, r, gold);
  for (const [c, r] of [[62, 28], [68, 28]] as const) prop("goldStone", c, r);
  for (const [c, r] of [[60, 39], [70, 39]] as const) who("pawn", c, r, { ...gold, act: "gold", to: { col: 65, row: 29 } });

  // The Sun Chapel, south: monks at the shrine fire under open sky.
  prop("monastery", 64, 60, gold);
  t.fires.push({ col: 64, row: 64 });
  for (const [c, r] of [[58, 62], [70, 62]] as const) prop("goldStone", c, r);
  crowd(t, rng, "monk", { col: 64, row: 63 }, 3, 4, gold);
  for (const [c, r, art] of [[56, 58, "house1"], [72, 58, "house3"]] as const) prop(art, c, r, gold);
  for (const [c, r] of [[61, 64], [67, 64], [62, 56], [66, 56]] as const) prop("sconce", c, r);
  for (const [c, r] of [[57, 63], [71, 64]] as const) prop("bush", c, r);
  who("pawn", 70, 65, { ...gold, act: "wood", to: { col: 65, row: 64 } });

  // The two watchtowers and archers look down the span.
  for (const [c, r] of [[79, 28], [79, 37]] as const) prop("tower", c, r, royal);
  for (const [c, r] of [[79, 32], [79, 34]] as const) who("archer", c, r, gold);
  who("lancer", 78, 34, { ...gold, to: { col: 75, row: 34 } });
  for (const r of [31, 37]) prop("sconce", 79, r);

  // The Throne Isle: black stone over the gold, imps round a seat the Warlord does not sit in, and the lords' guard, taken
  // at their posts: a bullman by the Throne Stair, two of the watch on their round.
  for (const [c, r] of [[95, 31], [102, 31]] as const) prop("tower", c, r, black);
  for (const [c, r] of [[94, 37], [98, 38], [102, 37], [92, 31], [104, 34]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[96, 36], [100, 32], [101, 36]] as const) prop("bones", c, r);
  crowd(t, rng, "imp", { col: 98, row: 34 }, 2, 3);
  who("skullGuard", 93, 33);
  who("minotaurGuard", 102, 34, { to: { col: 102, row: 36 } });
  who("taken", 96, 39, { to: { col: 101, row: 39 } });
  who("taken", 104, 36, { to: { col: 103, row: 38 } });

  const exits: AreaExit[] = [
    { to: "steps", name: "Cloud Bridge", kind: "open", at: { col: 1, row: 36 } },
    { to: "peak", name: "Gnome Lift", kind: "lift", at: { col: 26, row: 58 } },
    { to: "throne", name: "Throne Stair", kind: "lift", at: { col: 99, row: 34 }, keys: LORDS, crown: true },
    { to: "sunhall", name: "The Sun Hall", kind: "open", at: { col: 65, row: 27 } },
    { to: "sunhall", name: "The Gilded Span", kind: "open", at: { col: 95, row: 32 } },
  ];
  const districts: District[] = [
    // All gold and sunlight: the city in fresh green climbing to gold, the market, gate and chapel gold; the gardens
    // green; the Fallen Quarter and Throne Isle dark.
    { name: "The Sun Steps", at: { col: 64, row: 48 }, levels: [1, 2, 3, 4], palette: [2, 1, 1, 1], dress: "gilded", decor: 2 },
    { name: "The Throne Isle", at: { col: 98, row: 43 }, levels: [1, 2], palette: [4], dress: "greyfall", decor: 2 },
    { name: "Cloud Landing", at: { col: 12, row: 40 }, palette: [2], dress: "gilded", clearing: 4 },
    { name: "The Gold Market", at: { col: 32, row: 34 }, palette: [1], dress: "gilded", clearing: 7 },
    { name: "The Bee Gardens", at: { col: 36, row: 10 }, palette: [2], dress: "emberwood", clearing: 5 },
    { name: "Gnome Landing", at: { col: 26, row: 63 }, palette: [2], dress: "crags", clearing: 5 },
    { name: "The Gilded Gate", at: { col: 70, row: 8 }, palette: [1], dress: "gilded", clearing: 5 },
    { name: "Foundation Works", at: { col: 44, row: 58 }, palette: [1], dress: "crags", clearing: 5 },
    { name: "The Fallen Quarter", at: { col: 85, row: 58 }, palette: [4], dress: "greyfall", box: { x: 77, y: 50, w: 33, h: 21 } },
    { name: "The Sun Chapel", at: { col: 64, row: 61 }, palette: [1], dress: "gilded", clearing: 5 },
  ];
  // Leave the approaches clear for the guards and the carriers.
  avenue(t, [[14, 36], [16, 36]]);
  for (const c of [53, 77]) avenue(t, [[c, 43], [c, 46]], 1, 3);
  t.grove(39, 7, 5, 3, 0.45);
  who("lancer", 74, 29, gold);
  const tier = t.finish({}, [{ col: 6, row: 36 }]);
  // Keep the two through lanes above and below the fountain clear.
  tier.props.push(
    { art: "skyFountain", col: 65, row: 34 },
    { art: "skyBench", col: 60, row: 36 },
    { art: "skyBench", col: 70, row: 36 },
    { art: "skyVault", col: 73, row: 28 },
    { art: "skyEngine", col: 44, row: 56 },
    { art: "skyObservatory", col: 99, row: 62 },
    { art: "skyShrine", col: 39, row: 13 },
    { art: "skyTarget", col: 69, row: 5 },
    { art: "skyTarget", col: 71, row: 5 },
  );
  for (const [col, row] of [[37, 13], [41, 14], [38, 14], [40, 14], [61, 36], [69, 36]] as const)
    tier.props.push({ art: "skyFlowers", col, row });
  // The Gilded Span barred at the city's end until the Sentinel's Sun Key is carried: the Throne Isle is the far side of its hall.
  const locks = [
    { key: "sunSentinel", name: "The Gilded Span", cells: [{ col: 81, row: 33 }, { col: 81, row: 34 }] },
    { name: "The Broken Span", cells: [{ col: 78, row: 51 }, { col: 79, row: 51 }], flag: "brokenSpanDown", from: { col: 79, row: 54 } },
  ];
  decks.push(...[49, 50, 51, 52, 53].flatMap((row) => [78, 79].map((col) => ({ col, row, planks: "north" as const }))));
  return seated({ ...tier, area: "gilded", entry: { col: 6, row: 36 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks, locks, notes: [{ at: { col: 32, row: 34 }, text: "Weigh twice. Wait for both signals." }] });
}

function steps(): AreaMap {
  const rng = makeRng("area:steps");
  const t = tierBuilder("sky", rng, { cols: 112, rows: 64 });
  const { prop, who } = t;
  const blue = { color: "blue" } as const;
  const gold = { color: "yellow" } as const;

  // Between the Watch Lift and Cloud Pier the old high road and the barge route meet at the Broken Stair.
  t.blob("steps", 100, 16, 9, 6);
  t.blob("steps", 80, 21, 11, 8);
  t.blob("steps", 58, 18, 11, 9);
  t.blob("steps", 58, 40, 11, 8);
  t.blob("steps", 36, 32, 10, 8);
  t.blob("steps", 14, 46, 9, 7);
  // The hermit's path north and the wreckers' lower route.
  t.blob("steps", 26, 10, 6, 5);
  t.blob("steps", 88, 54, 8, 6);
  t.blob("steps", 82, 51, 5, 4);
  t.blob("steps", 91, 38, 6, 5);
  t.blob("steps", 39, 11, 5, 4);
  t.blob("steps", 50, 43, 6, 5);
  t.blob("steps", 17, 41, 6, 5);
  t.blob("steps", 17, 50, 7, 5);
  // Low Watch: the post that rides lowest, on the south way from the Graves to the lift.
  t.blob("steps", 34, 52, 8, 6);

  // The Broken Stair rises in two ragged steps; the Windward Rest stands level with its top, the Old Span between.
  t.shape(2, 80, 20, 9, 6, 0.4, "The Broken Stair");
  t.shape(3, 79, 18, 5, 3, 0.3, "The Broken Stair");
  t.shape(2, 58, 17, 9, 7, 0.4, "Windward Rest");
  t.shape(3, 59, 16, 5, 3, 0.3, "Windward Rest");
  const decks = t.span(3, 63, 17, 13, 3);
  // Fill the hollow behind the way-tower up to the Old Span.
  t.block(3, 74, 14, 9, 5);
  // The Bell Isle: a raised ruin on its own mound.
  t.shape(2, 36, 30, 6, 4, 0.35, "The Bell Isle");
  // A ledge on each isle that ends the road: the toll court at the pier, the watch's quarters by the lift,
  // the low post's yard, split where the isle sank.
  for (const [owner, x0, y0, rows, stairs] of [
    ["Cloud Pier", 97, 10, ["..####..", ".######.", "########", "####..##"], [[96, 12, "L"], [105, 13, "R"]]],
    ["Watch Isle", 16, 48, [".#####", "######", ".####."], [[15, 49, "L"], [22, 49, "R"]]],
    ["Low Watch", 31, 49, [".###....", "####..##", "####.###", ".###.###"], [[30, 51, "L"], [39, 52, "R"]]],
  ] as const) {
    t.shapes.push({ level: 2, keys: new Set(rows.flatMap((l, r) => [...l].flatMap((ch, c) => (ch === "#" ? [`${x0 + c},${y0 + r}`] : [])))), owner });
    for (const [c, r, side] of stairs) t.stair(2, c, r, side);
  }
  // The isles' rims run smooth on their blobs: frayed, clear of the raised ground and the span. The bridges come after.
  const raised = nearRaised(t, decks);
  fray(t, "steps:rim", 0.2, -0.3, (c, r) => raised.has(`${c},${r}`));

  // Fill the pinholes under the Old Span beside the east stair of Windward Rest.
  t.ground("steps", 68, 20, 3, 4);

  // Every bridge runs from well inside one isle to a stair's foot or deep into the next: a ragged rim never leaves one short.
  t.bridge({ col: 100, row: 16 }, { col: 110, row: 16 }, 3);
  t.bridge({ col: 97, row: 18 }, { col: 88, row: 27 }, 4);
  t.bridge({ col: 60, row: 24 }, { col: 58, row: 38 }, 3);
  t.bridge({ col: 54, row: 41 }, { col: 43, row: 35 }, 4);
  t.bridge({ col: 30, row: 36 }, { col: 15, row: 46 }, 4);
  t.bridge({ col: 36, row: 25 }, { col: 26, row: 11 }, 3);
  t.bridge({ col: 64, row: 43 }, { col: 88, row: 55 }, 4);
  t.bridge({ col: 28, row: 10 }, { col: 39, row: 11 }, 3);
  t.bridge({ col: 39, row: 11 }, { col: 50, row: 16 }, 3);
  t.bridge({ col: 88, row: 52 }, { col: 91, row: 38 }, 3);
  t.bridge({ col: 91, row: 38 }, { col: 87, row: 27 }, 3);
  t.bridge({ col: 87, row: 27 }, { col: 79, row: 28 }, 3);
  t.bridge({ col: 20, row: 51 }, { col: 32, row: 54 }, 3);
  t.bridge({ col: 38, row: 53 }, { col: 51, row: 45 }, 3);
  // The Toll Span: from the crossing's watch straight up to the pier, its planks dropped from the watch's end.
  t.bridge({ col: 97, row: 19 }, { col: 97, row: 38 }, 2);
  t.ground("steps", 98, 32, 1, 2);
  t.ground("steps", 104, 12, 4, 2);
  t.ground("steps", 95, 23, 1, 2);

  // A spur hidden behind the eastern graves ends at the wreckers' cache.
  for (const [i, width] of [4, 7, 9, 10, 10, 8, 6, 4].entries())
    t.ground("steps", 77 - Math.floor(width / 2), 34 + i, width, 1);
  t.bridge({ col: 66, row: 40 }, { col: 74, row: 38 }, 3);
  who("skullGuard", 75, 38);

  // Trails: down the Broken Stair, along the Span, and down the Bell Isle.
  t.road([88, 26], [80, 25], [77, 22]);
  t.road([76, 18], [64, 18]);
  t.road([31, 32], [41, 32]);

  // Cloud Pier: where the rope bridge from Sunhold lands; the guard's last post.
  t.fires.push({ col: 99, row: 18 });
  prop("tower", 99, 12, { ...gold, fixed: true });
  who("archer", 99.25, 12.25, { ...gold, perch: 1.85 });
  // The toll in gold nobody came for.
  for (const r of [14, 18]) prop("sconce", 107, r);
  prop("goldStone", 103, 12);

  // The Broken Stair: a ruined way-tower on each step, the wind's harpies (bats) about it.
  prop("tower", 75, 25, blue);
  prop("watchtower", 80, 19);
  for (const [c, r] of [[78, 27], [84, 22]] as const) prop("bones", c, r);
  who("bat", 82, 18);
  who("bat", 78, 28);
  who("skull", 84, 25, { to: { col: 76, row: 25 } });
  // What fell off the way-towers, and the dead on the steps under them.
  prop("rock", 86, 21);
  for (const [c, r] of [[76, 21], [81, 24], [88, 24], [72, 24], [83, 27]] as const) prop("bones", c, r);

  // The Windward Rest: a fire on the high isle, an old house where the steps' keepers slept.
  t.fires.push({ col: 58, row: 17 });
  prop("house3", 55, 15, gold);
  prop("goldStone", 62, 15);
  who("monk", 60, 17, { ...gold, to: { col: 56, row: 19 } });
  // The keepers' bunkhouse under the rest, the isle gone back to scrub.
  prop("house1", 54, 23, gold);
  for (const [c, r, art] of [[57, 25, "tools"], [50, 24, "bush"], [64, 25, "bush"]] as const) prop(art, c, r);

  // The Hanging Graves: the fallen of the Steps, laid out on a drifting field.
  for (const [c, r] of [[52, 38], [56, 36], [60, 37], [64, 39], [54, 43], [62, 44]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[58, 41], [50, 42], [66, 42]] as const) prop("bones", c, r);
  for (const [c, r] of [[50, 36], [67, 38]] as const) prop("deadTree", c, r, { scale: 0.7 });
  crowd(t, rng, "skull", { col: 58, row: 40 }, 4, 5);
  who("skullGuard", 58, 44);
  for (const [c, r] of [[56, 46], [60, 46], [64, 46], [66, 36]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[55, 39], [63, 41]] as const) prop("bones", c, r);

  // The Bell Isle: the ruin of the Steps' bell tower, its warden on the raised floor.
  prop("monastery", 36, 30, blue);
  for (const [c, r] of [[33, 29], [40, 29]] as const) prop("tower", c, r, blue);
  who("warrior", 36, 32, { ...blue, to: { col: 38, row: 32 } });
  who("bat", 32, 36);
  prop("rock", 29, 34);
  for (const [c, r] of [[34, 35], [39, 36], [43, 33]] as const) prop("bones", c, r);

  // Watch Isle: the Watch Lift down to the Keep, chained from here.
  t.fires.push({ col: 12, row: 47 });
  prop("tower", 17, 43, blue);
  prop("house2", 9, 44, blue);
  who("archer", 16, 45, blue);
  who("lancer", 9, 51, { ...blue, to: { col: 14, row: 51 } });
  // A watchman at the lift's chain, keeping it fast.
  who("pawn", 16, 47, { ...blue, act: "hammer", flip: true });
  // The watch's quarters and its wood; a second man at the chain, another feeding the fire, none of them relieved.
  prop("house1", 19, 49, blue);
  prop("woodPile", 8, 48);
  for (const [c, r] of [[13, 43], [23, 51]] as const) prop("sconce", c, r);
  who("pawn", 12, 45, { ...blue, act: "hammer" });
  who("pawn", 9, 49, { ...blue, act: "wood", to: { col: 12, row: 48 } });

  // Low Watch: the dead who held it, still about the post.
  prop("tower", 33, 51, { ...blue, fixed: true });
  who("skullGuard", 33, 52);
  who("skull", 29, 54, { to: { col: 39, row: 54 } });
  who("skull", 38, 49);
  for (const [c, r] of [[40, 53], [30, 56], [35, 56]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[33, 55], [41, 51]] as const) prop("bones", c, r);
  prop("goldStone", 37, 51);

  // The Hermit's Rock: an old monk who never went down, and what he kept.
  prop("house1", 26, 9, gold);
  prop("goldStone", 29, 12);
  who("monk", 24, 11, { ...gold, to: { col: 28, row: 12 } });
  for (const [c, r, art] of [[23, 8, "bush"], [30, 9, "bush"], [28, 8, "tools"]] as const) prop(art, c, r);

  // The abandoned watches on the two crossings.
  prop("tower", 39, 10, blue);
  prop("bones", 37, 12);
  prop("watchtower", 92, 37);
  prop("bones", 89, 39);
  prop("tools", 92, 40);
  who("skullGuard", 90, 37);
  prop("deadTree", 49, 45);
  prop("bones", 52, 44);

  // The Gold Wreck: a gnome barge that fell short of the isle and hangs off its edge in the sky, its timbers and gold
  // spilt across the rock, the imps picking it over.
  prop("boat", 97, 55, { scale: 1.6 });
  for (const [c, r] of [[86, 52], [90, 55], [84, 56], [92, 51], [93, 56]] as const) prop("goldStone", c, r);
  prop("woodPile", 92, 54);
  crowd(t, rng, "imp", { col: 89, row: 55 }, 3, 3, { act: "hammer", walk: false });
  for (const [c, r, art] of [[84, 53, "goldStone"], [89, 58, "goldStone"], [95, 52, "rock"]] as const) prop(art, c, r);

  const exits: AreaExit[] = [
    { to: "gilded", name: "Cloud Bridge", kind: "open", at: { col: 110, row: 16 } },
    { to: "burg", name: "Watch Lift", kind: "shortcut", at: { col: 14, row: 46 } },
  ];
  const districts: District[] = [
    // One colour an isle; the isles step from gold at the pier down to the Harbour's green.
    { name: "The Broken Stair", at: { col: 80, row: 30 }, levels: [1, 2, 3], palette: [4, 2, 1], dress: "crags", decor: 2.5 },
    { name: "Windward Rest", at: { col: 58, row: 8 }, levels: [1, 2, 3], palette: [3, 2, 1], dress: "gilded", decor: 2 },
    { name: "Cloud Pier", at: { col: 100, row: 21 }, levels: [1, 2], palette: [3], dress: "gilded", decor: 2 },
    { name: "The Hanging Graves", at: { col: 58, row: 47 }, levels: [1], palette: [4], dress: "barrowmoor", decor: 2.5 },
    { name: "The Bell Isle", at: { col: 36, row: 39 }, levels: [1, 2], palette: [3], dress: "harbour", decor: 2 },
    { name: "Watch Isle", at: { col: 14, row: 52 }, levels: [1, 2], palette: [2], dress: "harbour", decor: 2 },
    { name: "Toll Watch", at: { col: 95, row: 36 }, levels: [1], palette: [2], dress: "crags", decor: 2 },
    { name: "Low Watch", at: { col: 34, row: 57 }, levels: [1, 2], palette: [4], dress: "barrowmoor", decor: 2 },
    { name: "The Hermit's Rock", at: { col: 26, row: 14 }, levels: [1], palette: [2], dress: "gilded", decor: 2 },
    { name: "The Gold Wreck", at: { col: 88, row: 59 }, levels: [1], palette: [4], dress: "saltreach", decor: 2 },
  ];
  // Isles, not a maze: bare and wind-scoured, a lone tree here and there.
  const tier = t.finish({ steps: 0.04 }, [{ col: 104, row: 16 }]);
  tier.props.push(
    { art: "skyShrine", col: 28, row: 10 },
    { art: "skyRuin", col: 38, row: 13 },
    { art: "skyRuin", col: 90, row: 41 },
    { art: "skyVault", col: 78, row: 37 },
    { art: "goldStone", col: 78, row: 39 },
  );
  decks.push(...[26, 27, 28, 29, 30].flatMap((row) => [96, 97].map((col) => ({ col, row, planks: "north" as const }))));
  const locks = [{ name: "The Toll Span", cells: [96, 97].map((col) => ({ col, row: 28 })), flag: "tollSpanDown", from: { col: 97, row: 31 } }];
  return { ...tier, area: "steps", entry: { col: 104, row: 16 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks, locks, notes: [{ at: { col: 88, row: 59 }, text: "Gold, and therefore imps. Two lost at the ropes." }] };
}

function undercroft(): AreaMap {
  const rng = makeRng("area:undercroft");
  const t = tierBuilder("below", rng, { cols: 104, rows: 80 });
  const { prop, who } = t;
  const purple = { color: "purple" } as const;
  const u = "undercroft";

  // The Harbour's catacombs are the one place underground that people built: square halls and straight corridors
  // laid out on a cross from the well, torches in brackets along the walls. Only the Dig, the tunnel east that nobody
  // admits to, is rough rock, so it reads as the thing that does not belong.
  const halls: [number, number, number, number][] = [[46, 8, 13, 11], [8, 8, 13, 9], [8, 32, 28, 16], [70, 12, 28, 20], [40, 40, 24, 16], [68, 50, 22, 16]];
  for (const [x, y, w, h] of halls) t.ground(u, x, y, w, h);
  const corridors: (readonly (readonly [number, number])[])[] = [
    [[52, 18], [52, 40]],
    [[14, 27], [74, 27]],
    [[14, 27], [14, 16]],
    [[30, 52], [30, 64], [38, 64], [38, 78]],
    [[24, 27], [24, 32]],
    [[86, 31], [86, 50]],
    [[63, 52], [68, 52]],
    [[20, 47], [20, 52], [40, 52]],
  ];
  for (const way of corridors) tunnel(t, way);
  /** Torches along a corridor, on its north or west edge, every few tiles. */
  const sconces = (way: readonly (readonly [number, number])[]): void => {
    for (let i = 1; i < way.length; i++) {
      const [[x0, y0], [x1, y1]] = [way[i - 1]!, way[i]!];
      const len = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let d = 3; d < len - 1; d += 6) {
        const [c, r] = [x0 + Math.sign(x1 - x0) * d, y0 + Math.sign(y1 - y0) * d];
        prop("sconce", y0 === y1 ? c : c - 1, y0 === y1 ? r - 1 : r);
      }
    }
  };
  for (const way of corridors) sconces(way);

  // Two through routes, with offset crossings to flank the dead on the middle walks.
  for (const r of [35, 39, 43]) river(t, [[10, r], [33, r]], 2);
  for (const c of [16, 28]) t.bridge({ col: c, row: 33 }, { col: c, row: 46 });
  t.bridge({ col: 24, row: 33 }, { col: 24, row: 36 });
  t.bridge({ col: 22, row: 37 }, { col: 22, row: 40 });
  t.bridge({ col: 20, row: 41 }, { col: 20, row: 44 });
  // The Spider Pillars: a hall of square pillars in two rows.
  for (const x of [75, 81, 87, 93]) for (const y of [16, 22]) t.pillar(x, y, 2, 2);
  // The Drowned Chapel: a square pool, the chapel on its platform, a causeway out from the spine.
  lake(t, 52, 48, 9, 5);
  t.ground(u, 49, 46, 7, 5);
  t.bridge({ col: 52, row: 41 }, { col: 52, row: 46 });
  // The Ossuary: two shelves of bone raised against its north wall.
  t.shape(2, 74, 54, 4, 2.5, 0.3, "The Ossuary");
  t.shape(2, 83, 54, 4, 2.5, 0.3, "The Ossuary");
  // The smugglers' own cut, rough like the Dig, from the Nook's far corner to the cisterns' door; their cache on a ledge.
  burrow(t, u, [[19, 15], [23, 18], [25, 22], [24, 26]], 1.4);
  t.shapes.push({ level: 2, keys: new Set(["#####", "#####", ".####"].flatMap((l, r) => [...l].flatMap((ch, c) => (ch === "#" ? [`${16 + c},${8 + r}`] : [])))), owner: "Smugglers' Nook" });
  t.stair(2, 15, 9, "L");
  // The Dig: hacked out of the rock, ragged, off the Ossuary's corner.
  t.blob(u, 90, 72, 8, 5);
  passage(t, rng, u, [[84, 65], [86, 68], [88, 70]]);
  rubble(t, rng, 90, 72, 8, 5, 3);
  tunnel(t, [[96, 72], [102, 72]], 3);

  // The Well Bottom: where the rope comes down, a fire under the shaft of light, and what fell down the well.
  t.fires.push({ col: 52, row: 16 });
  for (const [c, r] of [[48, 10], [56, 10]] as const) prop("bones", c, r);
  prop("woodPile", 56, 17);
  who("rubberDuck", 49, 16);

  // The Cisterns: what lives in the black water, and the dead on the walkways.
  for (const r of [35, 39, 43]) who("bombFish", 12, r, { to: { col: 20, row: r } });
  who("turtle", 30, 39, { to: { col: 30, row: 43 } });
  crowd(t, rng, "skull", { col: 22, row: 37 }, 3, 2);
  for (const [c, r] of [[12, 37], [30, 41]] as const) prop("bones", c, r);
  t.fires.push({ col: 22, row: 46 });

  // Smugglers' Nook: a storeroom off the end of the gallery, the thieves' cache.
  for (const [c, r] of [[10, 10], [18, 9]] as const) prop("goldStone", c, r);
  prop("meat", 14, 14);
  prop("woodPile", 20, 9);
  crowd(t, rng, "thief", { col: 14, row: 12 }, 2, 2);

  // The Spider Pillars: still pools between the pillars, stone trees in its corners, what they caught, bats in the roof.
  for (const [x, y, rx, ry] of [[71.5, 13, 1.6, 1], [95.5, 19.5, 1.6, 1.5], [78.5, 25, 1.8, 1.1]] as const) pool(t, x, y, rx, ry);
  for (const [c, r] of [[73, 19], [72, 21], [96, 13], [91, 25]] as const) prop("deadTree", c, r, { scale: 0.7 });
  for (const [c, r] of [[73, 14], [85, 19], [93, 20], [80, 24], [90, 13]] as const) who("spider", c, r, { to: { col: c + 1, row: r + 1 } });
  for (const [c, r] of [[78, 19], [90, 25], [80, 29]] as const) prop("bones", c, r);
  who("bat", 88, 14);

  // The Drowned Chapel: a purple chapel under the Harbour's own streets, its priests walking the pool's edge.
  prop("monastery", 52, 49, purple);
  who("monk", 42, 42, { ...purple, to: { col: 62, row: 42 } });
  // Blind fish in the chapel's pool, turning under the causeway.
  for (const [c, r] of [[47, 47], [57, 50]] as const) who("bombFish", c, r, { to: { col: c + 4, row: r + 1 } });
  who("shaman", 60, 54);
  prop("goldStone", 44, 54);

  // The Ossuary: the Harbour's dead laid out in rows on the floor, skulls staked on the shelves, their warden.
  for (const [c, r] of [[72, 53], [76, 53], [81, 53], [85, 53]] as const) prop("skullSpike", c, r);
  for (const r of [59, 63]) for (const c of [71, 75, 79, 83, 87]) prop("bones", c, r);
  crowd(t, rng, "skull", { col: 78, row: 61 }, 3, 3);
  who("skullGuard", 78, 57, { scale: 1.4 });
  t.fires.push({ col: 70, row: 56 });

  // The Dig: the tunnel east that nobody admits to, its diggers and their spoil.
  prop("cave", 88, 70);
  prop("woodPile", 94, 72);
  prop("tools", 86, 74);
  prop("goldStone", 92, 75);
  crowd(t, rng, "gnoll", { col: 90, row: 73 }, 3, 3);

  const exits: AreaExit[] = [
    { to: "deeps", name: "Cistern Run", kind: "open", at: { col: 102, row: 72 } },
    { to: "ring", name: "Salt Drain", kind: "open", at: { col: 14, row: 10 }, opens: "saltDrainOpen" },
    { to: "hollow", name: "Flood Stair", kind: "shortcut", at: { col: 38, row: 78 }, shut: "floodStairOpen" },
  ];
  const districts: District[] = [
    { name: "The Well Bottom", at: { col: 52, row: 6 }, palette: [4], dress: "undercroft" },
    { name: "The Cisterns", at: { col: 22, row: 50 }, palette: [4], dress: "undercroft" },
    { name: "Smugglers' Nook", at: { col: 14, row: 6 }, palette: [4], dress: "undercroft" },
    { name: "The Spider Pillars", at: { col: 84, row: 10 }, palette: [4], dress: "undercroft" },
    { name: "The Drowned Chapel", at: { col: 52, row: 58 }, palette: [4], dress: "undercroft" },
    { name: "The Ossuary", at: { col: 78, row: 68 }, palette: [5], dress: "deeps" },
    { name: "The Dig", at: { col: 92, row: 79 }, palette: [5], dress: "undercroft" },
  ];
  const tier = stone(t.finish({}, [{ col: 52, row: 14 }]));
  return { ...tier, area: "undercroft", entry: { col: 52, row: 14 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes: [{ at: { col: 99, row: 72 }, text: "Dig east till it runs warm. Tell no one on the moor." }, { at: { col: 53, row: 16 }, text: "We threw the key down first. The web caught the other. It shone up to the street." }] };
}

function deeps(): AreaMap {
  const rng = makeRng("area:deeps");
  const t = tierBuilder("below", rng, { cols: 80, rows: 96 });
  const { prop, who } = t;
  const purple = { color: "purple" } as const;

  // The tombs under the moor, after the Catacombs and the Tomb of Giants: a descent that zig-zags down
  // the dark, each chamber below the last, the Weaver's at the bottom and the Sinking Stair under it.
  const chambers: [number, number, number, number][] = [[12, 22, 6, 4], [44, 16, 18, 10], [66, 40, 8, 10], [24, 46, 11, 7], [8, 64, 6, 5], [62, 62, 8, 6], [38, 78, 14, 9]];
  for (const [x, y, rx, ry] of chambers) t.blob("deeps", x, y, rx, ry);
  tunnel(t, [[8, 22], [1, 22]]);
  for (const way of [
    [[16, 22], [24, 22], [34, 23]],
    [[52, 23], [60, 28], [66, 36]],
    [[38, 23], [32, 32], [26, 42]],
    [[18, 52], [10, 58], [8, 62]],
    [[66, 50], [64, 56], [62, 60]],
    [[26, 52], [30, 64], [34, 72]],
    [[58, 66], [50, 72], [46, 76]],
  ] as const) passage(t, rng, "deeps", way);
  tunnel(t, [[38, 86], [38, 94]]);

  // The robbers' own cut, dug from their camp through to the kings' lower road.
  burrow(t, "deeps", [[12, 66], [19, 69], [25, 66], [31, 66]], 1.6);

  // The Ossuary's keeper stands on a gallery over the rows.
  t.shape(2, 66, 37, 4, 2.6, 0.3, "Ossuary Galleries");
  // The Great Barrow: a tomb in two steps, the lift on its crown, a stair at each front corner of each.
  t.shape(2, 44, 16, 12, 6, 0.5, "The Great Barrow");
  t.shape(3, 46, 13, 6, 3, 0.4, "The Great Barrow");
  // The Drowned Graves' black pool; the Weaver's vault pillared with webbed rock; fallen rock elsewhere.
  lake(t, 29, 46, 6, 3);
  lake(t, 24, 49, 3, 2);
  // The Weaver's vault: webbed rock standing in a ragged ring round her.
  for (const [x, y, w, h] of [[29, 74, 2, 1], [36, 72, 1, 1], [45, 74, 2, 2], [27, 81, 1, 2], [48, 81, 2, 1], [33, 85, 1, 1], [43, 85, 2, 1]] as const) t.pillar(x, y, w, h);
  rubble(t, rng, 66, 40, 8, 10, 4);
  rubble(t, rng, 62, 62, 8, 6, 4);
  rubble(t, rng, 24, 46, 11, 7, 3);

  // Cistern Mouth: where the Undercroft's tunnel comes up, a fire at the end of it.
  t.fires.push({ col: 12, row: 23 });
  prop("bones", 14, 20);

  // The Great Barrow: the old kings laid in rows, their guard still standing.
  t.fires.push({ col: 42, row: 12 });
  for (const [c, r] of [[38, 11], [49, 11], [38, 14], [49, 14]] as const) prop("skullSpike", c, r);
  prop("monastery", 46, 12, purple);
  for (const [c, r] of [[34, 19], [40, 19], [48, 19], [54, 19]] as const) prop("skullSpike", c, r);
  prop("bones", 44, 17);
  // The kings' graves in two ranks before the barrow, a stake at each head, facing the way down.
  for (const c of [32, 36, 40, 48, 52, 56]) for (const r of [22, 25]) prop("skullSpike", c, r);
  crowd(t, rng, "skull", { col: 44, row: 24 }, 3, 5);
  who("skullGuard", 34, 16);
  who("skullGuard", 53, 16, { flip: true });

  // The Ossuary Galleries: the common dead laid in rows down the gallery, a stake at the head of each row; their keepers.
  for (const [c, r] of [[63, 34], [69, 34], [63, 44], [69, 44]] as const) prop("skullSpike", c, r);
  for (const r of [36, 39, 42]) for (const c of [62, 65, 68, 71]) prop("bones", c, r);
  crowd(t, rng, "skull", { col: 66, row: 41 }, 3, 3);
  who("skullGuard", 66, 37);

  // The Drowned Graves: the shrine on the shore, its graves running down into the water, snakes at the water's edge.
  prop("tower", 20, 44, purple);
  for (const [c, r] of [[30, 42], [33, 43], [34, 46], [33, 49]] as const) prop("skullSpike", c, r);
  who("shaman", 22, 48);
  who("snake", 28, 50);
  // What swims down with Stillmere's water, over the drowned graves.
  for (const [c, r] of [[26, 46], [32, 47]] as const) who("bombFish", c, r, { to: { col: c + 3, row: r - 1 } });
  t.fires.push({ col: 18, row: 49 });

  // Robbers' Camp: grave-robbers round their fire with their haul.
  t.fires.push({ col: 8, row: 65 });
  t.fires.push({ col: 38, row: 92, name: "The Web Mouth" });
  for (const [c, r] of [[5, 63], [11, 66]] as const) prop("goldStone", c, r);
  prop("meat", 10, 62);
  crowd(t, rng, "thief", { col: 8, row: 64 }, 2, 2);
  prop("tools", 17, 67);
  prop("goldStone", 21, 70);
  prop("woodPile", 26, 67);

  // The Collapsed Hall: the roof come down, and what nests in the rubble.
  prop("cave", 62, 61);
  crowd(t, rng, "gnoll", { col: 62, row: 65 }, 3, 3);
  prop("goldStone", 67, 64);

  // The Weaver's Web: the deepest vault, bones of what it caught, its brood, the Weaver at the heart.
  // Still pools off the way through and stone trees round them, the brood at the water.
  for (const [c, r] of [[34, 76], [42, 76], [32, 80], [44, 81], [38, 84]] as const) prop("bones", c, r);
  for (const [x, y, rx, ry] of [[29.5, 75, 1.8, 1.1], [47.5, 82, 1.6, 1.1], [33.5, 83, 1.8, 1.1]] as const) pool(t, x, y, rx, ry);
  for (const [c, r] of [[29, 78], [47, 77], [31, 73], [45, 84]] as const) prop("deadTree", c, r, { scale: 0.7 });
  for (const [c, r] of [[31, 76], [41, 77], [46, 81], [35, 82], [44, 79]] as const) who("spider", c, r, { to: { col: c + 1, row: r + 1 } });
  for (const [c, r] of [[30, 79], [46, 79]] as const) prop("goldStone", c, r);

  const exits: AreaExit[] = [
    { to: "undercroft", name: "Cistern Run", kind: "open", at: { col: 1, row: 22 } },
    { to: "barrow", name: "The King's Stair", kind: "open", at: { col: 46, row: 14 } },
    { to: "web", name: "The Web", kind: "open", at: { col: 38, row: 94 } },
  ];
  const districts: District[] = [
    { name: "Cistern Mouth", at: { col: 12, row: 29 }, palette: [4], dress: "undercroft" },
    { name: "The Great Barrow", at: { col: 44, row: 4 }, palette: [5, 4, 3], dress: "deeps" },
    { name: "Ossuary Galleries", at: { col: 66, row: 46 }, palette: [4], dress: "deeps" },
    { name: "The Drowned Graves", at: { col: 24, row: 56 }, palette: [4], dress: "deeps" },
    { name: "Robbers' Camp", at: { col: 8, row: 72 }, palette: [4], dress: "undercroft" },
    { name: "The Collapsed Hall", at: { col: 62, row: 71 }, palette: [5], dress: "deeps" },
    { name: "The Weaver's Web", at: { col: 39, row: 83 }, palette: [5], dress: "deeps" },
  ];
  const tier = stone(t.finish({}, [{ col: 12, row: 22 }]));
  return { ...tier, area: "deeps", entry: { col: 12, row: 22 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes: [{ at: { col: 30, row: 18 }, text: "Cut over the arch: NO DEEPER THAN A GRAVE." }] };
}

function hollow(): AreaMap {
  const rng = makeRng("area:hollow");
  const t = tierBuilder("below", rng, { cols: 112, rows: 76 });
  const { prop, who } = t;
  const purple = { color: "purple" } as const;

  // The bottom of the world, after Ash Lake: a great still lake in the dark, shores on three sides
  // and bare rock on the fourth, the Shell Isle in the middle reached by two causeways.
  lake(t, 54, 38, 32, 16);
  const shores: [number, number, number, number][] = [[50, 8, 8, 4], [54, 18, 22, 5], [22, 36, 8, 12], [84, 16, 9, 6], [92, 42, 9, 7], [28, 62, 7, 5]];
  for (const [x, y, rx, ry] of shores) t.blob("hollow", x, y, rx, ry);
  // The Shell Isle and the Gold Shoals that carry the causeways.
  for (const [x, y, rx, ry] of [[54, 40, 9, 6], [40, 40, 3, 2], [74, 42, 3, 2]] as const) t.blob("hollow", x, y, rx, ry);
  // Stone pillars standing in the water: the drowned trees.
  for (const [x, y] of [[32, 30], [72, 30], [36, 50], [68, 52], [80, 34], [44, 26], [64, 25], [28, 42], [82, 46], [46, 54], [62, 55]] as const) t.pillar(x, y, 1, 2);

  burrow(t, "hollow", [[36, 18], [32, 13], [35, 8], [35, 5]]);
  tunnel(t, [[50, 8], [50, 1]]);
  tunnel(t, [[50, 10], [52, 18]]);
  for (const way of [
    [[40, 18], [28, 24], [22, 32]],
    [[68, 18], [84, 16]],
    [[86, 20], [92, 30], [92, 40]],
    [[22, 44], [24, 54], [28, 62]],
  ] as const) passage(t, rng, "hollow", way);
  t.bridge({ col: 24, row: 40 }, { col: 50, row: 42 });
  t.bridge({ col: 90, row: 42 }, { col: 58, row: 42 });

  // The Shell Isle rises in one step, a stair at each front corner; the Shell Below sleeps on top.
  t.shape(2, 54, 39, 7, 3.5, 0.55, "The Shell Isle");
  // The causeways draw as floor, so their sides read as a ruled shore: the lake's shores frayed, the causeways never cut.
  const raised = nearRaised(t);
  for (let i = 0; i < 2; i++) fray(t, "hollow:shoal", 0, -0.3, (c, r) => raised.has(`${c},${r}`) || t.paths.has(`${c},${r}`));

  // The Stair Foot: where the Sinking Stair comes down from the tombs; the last fire before the water.
  t.fires.push({ col: 52, row: 9 });
  prop("skullSpike", 47, 7);
  prop("skullSpike", 54, 7);

  // The North Shore: the long beach under the stair, the lake's turtles hauled out on it.
  for (const [c, r] of [[40, 18], [62, 19]] as const) who("turtle", c, r, { to: { col: c + 4, row: r + 1 } });
  prop("goldStone", 46, 16);
  prop("goldStone", 66, 17);

  // The Stone Grove: trees turned to stone, and what roots among them.
  for (const [c, r] of [[80, 13], [86, 12], [90, 16], [82, 19], [78, 17], [88, 20], [84, 11]] as const) prop("deadTree", c, r, { scale: 0.7 });
  for (const [x, y] of [[83, 15], [87, 17], [80, 20]] as const) t.pillar(x, y, 1, 1);
  who("lizard", 84, 16, { to: { col: 88, row: 18 } });
  prop("goldStone", 88, 19);

  // The West Shallows: no fire, only the gold glowing in the rock and the water, snakes at the edge, bats over the lake.
  for (const [c, r] of [[18, 30], [20, 42], [16, 36], [24, 46], [20, 33]] as const) prop("goldStone", c, r);
  who("snake", 24, 34);
  // Its north end off the way down: still pools in a clump of stone trees, the spiders' ground, bones round it.
  for (const [x, y, rx, ry] of [[16.5, 30.5, 1.8, 1.5], [20.5, 26, 1.6, 1]] as const) pool(t, x, y, rx, ry);
  for (const [c, r] of [[19, 31], [17, 33], [21, 27], [15, 29]] as const) prop("deadTree", c, r, { scale: 0.7 });
  for (const [c, r] of [[20, 30], [18, 27]] as const) prop("bones", c, r);
  for (const [c, r] of [[18, 28], [21, 29], [20, 33]] as const) who("spider", c, r, { to: { col: c + 1, row: r + 1 } });
  for (const [c, r] of [[62, 18], [74, 17]] as const) who("bat", c, r, { to: { col: c + 4, row: r + 1 } });

  // Pilgrims' Rest: those come down to pray to what sleeps here, their shrine on a knoll over the east shore.
  t.shape(2, 95, 39, 4.5, 3, 0.3, "Pilgrims' Rest");
  prop("monastery", 95, 40, purple);
  t.fires.push({ col: 90, row: 46 });
  crowd(t, rng, "monk", { col: 92, row: 44 }, 2, 3, purple);
  // The shaman keeps the way down to them, so the Pilgrims' fire can be rested at.
  who("shaman", 93, 31);
  prop("goldStone", 98, 47);

  // Sinkhole Landing: the Fen's water falls in above the causeway.
  t.fires.push({ col: 28, row: 63 });
  for (const [c, r] of [[25, 61], [31, 64]] as const) prop("bones", c, r);
  who("rubberDuck", 30, 60);
  crowd(t, rng, "skull", { col: 28, row: 62 }, 2, 2);

  // The lake: what swims in the still water.
  for (const [c, r] of [[36, 32], [70, 50], [62, 28]] as const) who("bombFish", c, r, { to: { col: c + 5, row: r } });
  who("paddleShark", 30, 46, { to: { col: 40, row: 48 } });
  who("harpoonShark", 76, 36, { to: { col: 68, row: 34 } });

  // The Shell Isle: gold round the sleeper, its young in the shallows, the Shell Below on the height.
  for (const [c, r] of [[48, 44], [60, 44]] as const) prop("goldStone", c, r);
  who("turtle", 54, 45);
  for (const [c, r] of [[50, 47], [58, 47]] as const) who("turtle", c, r, { scale: 0.6, to: { col: c + (c < 54 ? -3 : 3), row: r + 1 } });
  for (const [c, r] of [[40, 40], [74, 42]] as const) prop("goldStone", c, r);

  const exits: AreaExit[] = [
    { to: "undercroft", name: "Flood Stair", kind: "shortcut", at: { col: 35, row: 5 }, opens: "floodStairOpen" },
    { to: "web", name: "Sinking Stair", kind: "open", at: { col: 50, row: 2 } },
    { to: "shellisle", name: "The Shell", kind: "open", at: { col: 28, row: 65 } },
  ];
  const districts: District[] = [
    { name: "The Stair Foot", at: { col: 60, row: 8 }, palette: [4, 5], dress: "deeps" },
    { name: "The North Shore", at: { col: 54, row: 25 }, palette: [5, 3], dress: "hollow" },
    { name: "The Stone Grove", at: { col: 86, row: 24 }, palette: [5, 4], dress: "hollow" },
    { name: "The West Shallows", at: { col: 20, row: 43 }, palette: [3, 5], dress: "hollow" },
    { name: "Pilgrims' Rest", at: { col: 92, row: 52 }, palette: [4], dress: "hollow" },
    { name: "Sinkhole Landing", at: { col: 42, row: 62 }, palette: [4, 5], dress: "undercroft" },
    { name: "The Shell Isle", at: { col: 54, row: 49 }, palette: [5, 3], dress: "hollow", box: { x: 44, y: 34, w: 21, h: 13 } },
  ];
  const tier = stone(t.finish({}, [{ col: 50, row: 8 }]));
  return { ...tier, area: "hollow", entry: { col: 50, row: 8 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [] };
}

/**
 * Kingsrest's moor (docs/world/kingsrest/lore.md): barrows in dead thicket, each place its own landform. In at the
 * Moor Gate under the Watch's rock, the Wayshrine's knoll at the crossroads; north to Barrow Field's mounds, where
 * Corwin's forty lie, south to Gibbet Hill. The Mourners' Way runs up a hollow between its banks to the King's
 * Barrow and its cave; the Diggings east of it in their own spoil, the Troll's Grave under them, the Grey Road past
 * the Warlord's outpost to the Grey Gate. South the Burned Hamlet, the turf banks round the Dead Mere, and the Fen
 * Path down to the reeds.
 */
function barrowmoor(): AreaMap {
  const rng = makeRng("area:barrowmoor");
  const t = tierBuilder("surface", rng, { cols: 120, rows: 80 });
  const { prop, who } = t;
  const black = { color: "black" } as const;
  const blue = { color: "blue" } as const;
  const paid = { color: "yellow" } as const;
  const pinned = { fixed: true } as const;

  // Drawn tile by tile so no edge runs straight: "T" the dead thicket between the places, "#" a barrow, a bank or a
  // spoil heap, "^" a barrow's crown, "w" the meres.
  const land = [
    "~~~~~~~~~~~~~~~~~~~~~~~~T~~T~~~TT~~T~~~~~~~T~~~~~~~~T~~~~~~~~~TTT~~~~~T~~~~TTT~~~~~~~~~~~~~~~TT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTT~~~~~~TT~~~~~~TTTT~~~...~TTTTTTTT.TT~~~TTTT~~T",
    "~~~~~~~~~~~~~~~~~~~~~~...TTTTTTTTTTTTT~~~TTT~~~~~TTTTTT........TTTT......~~TTTT~TTT~~~~~~T~~~~TT~~~~~~TT",
    "~~~~~~~~~~~~~~TTT~~TT.....TTTTTTTTTTTTTTTTTTTTTTT.........................TTTTTTTTTTTT~~~TTTTTTTT~~~~~TT",
    "~~~~~~~~~~TT~TTTTTTT......T##TTTTTTTTTTTTTTTTTTTT.........................TTTTTTTTTTTTTTTT..TTTTTT~~~TTTT",
    "~~~~~~~~~~TTTTTTTTTT......#######TTTTTTTTTTTTTTT.....................T.....TTTTTTTTTTTTTTT...TTTTTTTTTTTT",
    "~~~~~~~~~~TTTTTTT###.......#####..TTTTTTTTTTTTTTT........#####......TT.......T.TTTTTTTTTTTT....TTTTTTTTTT~~~~TTT",
    "~~~~~~~~~~TTTTTT#####>......####>..TT..TTTTTTTTTT........######..^...T.........TTTTTTTTTTTT.....TTTTTT..TT~~~TTTT",
    "~~~~~~~~~~~TTT#####.........###........###TTTTTT........#######^^^^..........TTTTTTT.TTT.........TTT.....T~~TTTTTT",
    "~~~~~~~~~TTTT####.....................#####TTTTT........####^^^^^^^............TTT........................TTTTTTT",
    "~~~~~~~~~TTTT.##......................#####.TTTT........####^^^^^^^^#..........T...........................TTTTT",
    "~~~~~~~~TTTTTT.......................<#####............#####^^^^^^^^#......................................TTTTT",
    "~~~~~~~TTTTTTTT........................###............#######^^^^^^^#.....................................TTTTTT",
    "~~~~~~~TTTTTTT........................................######[^^^#####....................................TTTTTT",
    "~~~~~~~TTTTTT...........................T.............###############....................................TTTTTTT",
    "~~~~~~~T~~~~TTTT..#..................................<##############...................#..#...............TTTTTTT",
    "~~~~~~~~~~~~~TTT######.##......................TTTT....###########........T...........<####............<###TTTTTT",
    "~~~~~~~~~~~~~TT##########>.................TT....TTT.......#######........TT..T....T.....................###TTTT",
    "~~~~~~~~~~~~~T########...........######.TTTTT.....T.........#####...TT....TT..TTT..T.###................T.###TTT",
    "~~~~~~~~~~TTTT#######...........#######.TTTTT.........T.....#####..TTTTTTTTT.TTTTTTT######..............TT...TTT",
    "~~~~~~~~~~TTTT...##............<#######TTTTT....TTTTT.................TTTTTTTTTTTTTT######>............TTTTTTTTTTT",
    "~~~~~~~~~~~TTTTTT........T.......######TTTTTTTTTTTTTTT.TT.............TTTTTTTTTTTTT######..........T..TTTTTTTTTTTTT",
    "~~~~~~~~~TTTTTTTT...TT..T....TT......##TTTTTTTTTTTTTTTTTT.............TTTTTTTTTTTTT##..............TTTTTTTTTTTTTTTT",
    "~~~~~~~~TTTTTTT.....TTTTT...TTT.TTTTT..TTTTTTTTTTTTTTTTT...T....TTTTTTTTTTTTTTTTTTT..TTTTTT.....T..TTTTTTTTTTTTTTTT",
    "~~~~~~~TTTTTTT....TTTTTTT...TTTTTTTTTTTTTTTTTTTTTTTTTTTT........TTTTTTTTTTTTTTTTTTTTTTTTTTT.......TTTTTTTTT....TTT",
    "~~~~~~TTTTTTTT...TTTTTTT....TTTTTTTTTTTTTTTTTTTTTTTTTTTT#.......T###TTTTTTTTTTTTTTTTTTTTTTTTT.....TTTTT..T.......TTT",
    "~~~~~~T#TTTTTT....TTTTTTT....TTTTTTTTTTTTTTTTTTTTTTTTT####......####TTTTTTTTTTTTTTTTTTTTTTTTTT....TTTTT.#####......",
    "~~~~~~###TTTTT.....TTTTTT......TTTTTTTTTTTTTTTTTTTTTT#####......####TTTTTTTTTTTTTTTTTTTTTTTTTTT....TTTT.#####......",
    "~~~~~#####T####.....TTTTTTT.....TTTTTTTTTTTTTTTTTTTT#####.......####TTTTTTTTTTTTTTTTTTTTTTTTTTT....TT...#####.......",
    "~~~~###########>.....TTTTTTT.....TTTTTTTTTTTTTTTTTTT#####.......#####TTTTTTTTTTTTTTTTTTTTTTTTT....T.T..<###..........",
    "~~~###########......#####TTTT....TTTTTTTTTTTTTTTTTTT#####.......#####TTTTTTTTTTTTTTTTTTTTTTT..........................",
    "~~~########.........########TT...TTTTTTTTTTTTTTTTTTT#####......<#####TTTTTTTTTTTTTTTT##TT.............................",
    "~~~~~####............########>...TTTTTTTTTTTTTTTTTT######........####.TTTTTTTTT..T###########...TT....................",
    "~~~~~.................####......TTTTTTTTTTT######TT.#####>....T........TTTTTT.....###########....T....................",
    "~~~~T................T....T.....TTTTTTTT.########TTT....................TTTT.........########............###.......T..",
    "~~~T.....................T.......TTTTTT.<########TTT.....................TT.........<#####...........T...####........",
    "~~~~~.............................TTTTT....#####.TT................TT...............................TTTT.####......",
    "~~~~~..............................TTT..........TTT...............TTTT........TTTT.............TTTTTTTTTT.###>.....",
    "~~~~~~................T..................TTT....TT................TTTTT.....TTTTTT.............TTTTTTTTTTT........",
    "~~~~~~...............TT..................TTT..........T..........TTTTTTT..TTTTTTTT............TTTTTTTTTTTTTT...TTTT",
    "~~~~~~..............TTT.................TTTTT.......TTTT........TTTTTTTTTTTTTTTTT.........TTTTTTTTTTTTTTTTTT..TTTTT",
    "~~~~~~.............TTTT.................TTTTTT......TTTTT....TTTTTTTTTTTTTTTTTTTTT.TTT....TTTTTTTTTTTTTTTTTTTTTTTTT",
    "~~~~~~TTTT......T..TTTTTTTT......TTT..TTTTTTTTT...TTTTTTT....TTTTTTTTTTTTTTTTTTTTTTTTTT...TTTTTTTTTT~TTTTTT~~TTTT",
    "~~~~~~TTTTT.....TTTTTTTTTTTT....TTTTTTTTTTTTTTTTTTTTTTTTT....TTTTTTTTTTTTTTTTTTTTTTTTTTT..TTTTTTTT~~~~TTTT~~~TTT",
    "~~~~~~TTTTTTTTTTTTTTTTTTTTTT.......TTTTTTTTTTTTTTTTTTTTT.....TTTTTTTTTTTTTTTTTTTTTTTT.....TTTTTTT~~~~~TTT",
    "~~~~~~~TTTTTTTTTTTTTTTTTTTTTT.......TTTTTTTTTTTTTTTTTT......TTTTTTTTTTTTTTTTTTTTTTT.......TTTTT~~~~~~~~T",
    "~~~~~~TTTTTTTTTTTTTTTTTTTTTTT.............TTTTTTTTTTTT....TTTTTTTTTTTTTTTTTTTTTTTT.......TTTTTT",
    "~~~~~~TTT~~TTT~~T~~TTTTTTTTT...............TTTTTTTTTT....TTTTTTTTTTTTTTT###TTT###T......TTTTTTT",
    "~~~~~~TTT~~T~~~~~~~T~~TTTTTT....^^^^##.....TTTTTTTTTT...TTTTTTTTTTTTTTT#####T#####.....TTTTTTTT",
    "~~~~~~T~~T~~~~~~~~~~~~~~TTTTTT.^^^^^####...TTTTTTTTTT...TTTTTTTTTTTTTT#############.....TTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~TTTTTT.^^^^^]###....TTT##TTTT.....TTTTTTTTTTT##########...#>...TTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~TTTTT.########.....TT####TT........TTTTTTTTT..####.............TTTTT~~~~~~~TT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTT....####>....T#####TT.......########TTTT.................TTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTT......#.....TT.####>.......##########............wwww....TTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~TTTTTTT.............TTT...........<#########.........T..wwwwwwwwwTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTT...........................###.TT.............wwwwwwwwwwTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTT.............................TT.............wwwwwwwwwwwTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTTT..TTTT...............................TT....wwwwwwwwwTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTTTTTTTTT..#######.................TT.TTTT...wwwwwTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTTTTTTTTTT#######>................TTTTTTTT.TTTTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTTTTTTTTTT#######...............TTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTTTTTTTTTTTT###.T..........TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTT~~TTTTT~TTTTTTTTTTTT............TTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTT~~~~~TT~~~TTTTTTTTTTTTTT..........TTTTTTTTTTTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTTTTTT..........TTTTTTTTTTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTT...........TTTTTTTTTTTTTTTTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTTT........wwwwTTTTTTTTTTT~~TTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTTTTT.........wwwwwTTTT~~T~TT~~~~~~TT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TTTTT~TT.TT......TTwwwwTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~TT~T~~T.TTT.....TTTTTTTTT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~.~~~......~~~TT~T",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~......~~~TT",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~...~.",
  ];
  land.forEach((line, r) => [...line].forEach((ch, c) => ch === "~" || (t.ground("barrowmoor", c, r + 5, 1, 1), ch === "T" ? t.put(c, r + 5, "T") : stamp(t, [ch], c, r + 5))));

  t.road([1, 40], [6, 40], [12, 41], [20, 43], [30, 44]);
  t.road([30, 44], [29, 36], [27, 28], [26, 21]);
  t.road([18, 39], [17, 31], [18, 25]);
  t.road([30, 44], [32, 50], [35, 54]);
  t.road([30, 44], [42, 42], [50, 44], [58, 43]);
  t.road([26, 21], [38, 19], [50, 19]);
  t.road([58, 43], [60, 34], [62, 27]);
  t.road([58, 43], [56, 52], [55, 60]);
  t.road([38, 58], [46, 61], [55, 61]);
  t.road([55, 61], [58, 66], [60, 70], [60, 78]);
  t.road([55, 61], [66, 62], [74, 60]);
  t.road([58, 43], [68, 40], [78, 41], [88, 40]);
  t.road([74, 16], [83, 17], [92, 18]);
  t.road([92, 18], [94, 28], [95, 36], [92, 41]);
  t.road([88, 40], [98, 38], [108, 36], [118, 36]);
  t.road([83, 55], [87, 47], [88, 42]);
  t.bridge({ col: 6, row: 40 }, { col: 1, row: 40 }, 3);
  t.bridge({ col: 112, row: 36 }, { col: 118, row: 36 }, 3);
  t.bridge({ col: 60, row: 74 }, { col: 60, row: 78 }, 3);

  // A taken folk at its work, harmless; the Warlord dead, it stops where it stands.
  const taken = (kind: string, c: number, r: number, more: Pick<Dweller, "act" | "to" | "flip"> = {}): void => {
    who(kind, c, r, { ...black, ...more, unless: "warlordDead" });
    who(kind, c, r, { ...black, flip: more.flip ?? false, when: "warlordDead" });
  };

  // The Moor Gate: the Moor Watch's post outside Lanternport's barred gate, its tower on the rock over the road, a
  // lantern either side of the way in; the watch mend the bar and keep their fire fed.
  t.fires.push({ col: 10, row: 43 });
  for (const [c, r] of [[9, 34], [6, 43]] as const) {
    prop("tower", c, r, { ...blue, ...pinned });
    who("archer", c, r + 0.25, { ...blue, perch: 1.85 });
  }
  for (const r of [38, 42]) prop("sconce", 7, r);
  prop("barracks", 13, 38, { ...blue, ...pinned });
  prop("house1", 17, 39, { ...blue, ...pinned });
  prop("house2", 21, 41, { ...blue, ...pinned });
  prop("archery", 18, 43, { ...blue, ...pinned });
  prop("house3", 14, 45, { ...blue, ...pinned });
  prop("woodPile", 16, 45);
  prop("goldStone", 4, 36);
  who("lancer", 13, 44, { ...blue, to: { col: 18, row: 44 } });
  who("pawn", 4, 41, { ...blue, act: "hammer" });
  who("pawn", 16, 46, { ...blue, act: "wood", to: { col: 12, row: 44 } });
  who("pawn", 9, 44, { ...blue, act: "meat" });

  // The Wayshrine: the Old Law cut in a stone on its knoll, a lantern either side; the shrine fire at the crossroads
  // below, too near the gate's to rest at, and the dead walking their road past it.
  prop("rock", 24, 36, pinned);
  for (const c of [21, 27]) prop("sconce", c, 37);
  prop("bones", 23, 38);
  for (const [c, r] of [[28, 45], [34, 45], [27, 47]] as const) prop("bones", c, r);
  who("skull", 34, 43, { to: { col: 43, row: 42 } });
  // The wayside barrow on the lane east, a skull staked on it.
  prop("skullSpike", 45, 39);
  prop("cave", 44, 42, pinned);
  prop("goldStone", 46, 40);

  // Barrow Field: Corwin's forty under it, skulls staked on every mound; the gnolls dig into two of them for the
  // kings' gold, and the dead come up round the holes.
  for (const [c, r] of [[16, 12], [29, 10], [40, 14], [19, 21], [35, 24]] as const) {
    prop("skullSpike", c - 2, r);
    prop("skullSpike", c + 2, r);
    prop("bones", c, r + 1);
  }
  for (const [c, r] of [[29, 14], [40, 18], [15, 16], [15, 25], [34, 27]] as const) {
    prop("cave", c, r, pinned);
    prop("goldStone", c + 2, r + 1);
  }
  crowd(t, rng, "gnoll", { col: 33, row: 17 }, 3, 3);
  crowd(t, rng, "skull", { col: 22, row: 16 }, 3, 3);
  who("skullGuard", 21, 18);

  // Gibbet Hill: the hanging mound, its gallows trees on the crown, where the Watchman comes to look at the lights.
  for (const [c, r] of [[32, 53], [34, 55]] as const) prop("deadTree", c, r, { scale: 0.9, fixed: true });
  for (const [c, r] of [[37, 53], [38, 56], [31, 56]] as const) prop("skullSpike", c, r);
  prop("goldStone", 33, 54);
  for (const [c, r] of [[36, 58], [41, 56]] as const) prop("bones", c, r);
  who("skull", 40, 58, { to: { col: 44, row: 60 } });
  who("bat", 36, 51);

  // The Burned Hamlet: the moor's last village, black with old fire, its houses on their garths and along the lanes,
  // the burned ones left as their timbers; the dead at its doors.
  for (const [c, r, art] of [[47, 57, "house2"], [60, 58, "house1"], [64, 58, "house3"], [48, 64, "house2"], [53, 58, "house3"], [44, 61, "house1"], [57, 65, "house1"]] as const)
    prop(art, c, r, { ...black, ...pinned });
  prop("deadTree", 49, 61, { scale: 1.3, ...pinned });
  for (const [c, r] of [[48, 60], [47, 61], [62, 64]] as const) prop("woodPile", c, r, pinned);
  for (const [c, r] of [[59, 64], [45, 58]] as const) prop("stump", c, r);
  prop("goldStone", 65, 61);
  for (const [c, r, art] of [[55, 56, "house1"], [65, 63, "house2"], [45, 64, "house3"], [61, 63, "house3"], [54, 66, "house2"]] as const) prop(art, c, r, { ...black, ...pinned });
  for (const [c, r] of [[56, 60], [51, 62]] as const) who("skull", c, r, { to: { col: c + 3, row: r } });
  // The taken who walked here first, still at their chores; the Warlord dead, they stop where they stand.
  taken("pawn", 55, 63, { act: "hammer" });
  taken("pawn", 59, 62, { act: "meat", flip: true });
  taken("pawn", 50, 60, { act: "wood", to: { col: 53, row: 63 } });

  // The Mourners' Way: the hollow between its banks up to the King's Barrow, lanterns in pairs that nobody carries,
  // skulls staked on the banks, the dead walking it; the fire where the mourners stopped.
  for (const r of [31, 36, 40]) for (const c of [57, 63]) prop("sconce", c, r);
  for (const [c, r] of [[54, 30], [54, 35], [66, 32], [66, 36]] as const) prop("skullSpike", c, r);
  prop("goldStone", 55, 32);
  for (const [c, r] of [[60, 45], [65, 44]] as const) prop("bones", c, r);
  for (const [c, r] of [[59, 42], [61, 41]] as const) who("skull", c, r, { to: { col: c, row: r - 6 } });

  // The King's Barrow: the kings' dead on guard at its foot, the masks on its crown and walking the round behind it,
  // the cave at its foot down to where the Barrow King lies, and the rest before it.
  prop("cave", 62, 25, pinned);
  for (const [c, r] of [[53, 14], [70, 14], [56, 24], [68, 24]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[58, 13], [66, 12], [57, 21]] as const) prop("bones", c, r);
  for (const [c, r] of [[52, 21], [72, 21]] as const) who("skullGuard", c, r);
  for (const [c, r] of [[62, 14], [65, 16]] as const) who("shaman", c, r);
  who("shaman", 52, 9, { to: { col: 68, row: 8 } });
  prop("goldStone", 70, 8);
  t.fires.push({ col: 67, row: 26 });

  // The Diggings: men in Sunhold's pay dug into the barrows by the King's for the warm gold, their spoil thrown up in
  // a ring round their fire. Diggers go in at the holes and out to the heap; the carriers take it on to the store.
  t.fires.push({ col: 92, row: 19 });
  for (const [c, r] of [[107, 24], [86, 27]] as const) prop("cave", c, r, pinned);
  heap(t, 93, 24);
  prop("house3", 100, 24, { ...paid, ...pinned });
  prop("house1", 84, 19, { ...paid, ...pinned });
  for (const [c, r, art] of [[102, 15, "house2"], [84, 15, "house1"], [100, 16, "house3"], [81, 19, "house2"]] as const) prop(art, c, r, { ...paid, ...pinned });
  prop("tower", 102, 19, { ...paid, ...pinned });
  for (const [c, r] of [[91, 23], [99, 21]] as const) prop("goldStone", c, r);
  prop("tools", 89, 18);
  for (const [c, r] of [[88, 21], [96, 17]] as const) prop("woodPile", c, r);
  for (const [c, r, to, flip] of [[91, 20, [107, 25], false], [93, 17, [107, 25], true], [95, 20, [86, 28], true], [89, 23, [86, 28], false], [99, 23, [107, 25], false]] as const)
    who("pawn", c, r, { ...paid, act: "dig", to: { col: to[0], row: to[1] }, flip });
  for (const [c, r] of [[100, 26], [98, 27]] as const) who("pawn", c, r, { ...paid, act: "fetch", to: { col: 94, row: 24 }, flip: true });
  for (const [c, r, flip] of [[91, 14, false], [95, 14, true], [105, 25, false], [88, 27, true]] as const) who("pawn", c, r, { ...paid, act: "pickaxe", flip });
  who("lancer", 86, 17, { ...paid, to: { col: 86, row: 23 } });
  // Thieves where the road narrows below the Diggings, for the carriers who come down it alone.
  for (const [c, r, tc, tr] of [[93, 37, 95, 39], [95, 36, 96, 38]] as const) who("thief", c, r, { to: { col: tc, row: tr } });

  // The Troll's Grave: a troll the dead brought down on its mound, its bones picked, the dead still round it.
  prop("trollDead", 87, 38, pinned);
  for (const [c, r] of [[84, 37], [91, 39], [86, 42], [94, 42]] as const) prop("bones", c, r);
  prop("goldStone", 89, 37);
  crowd(t, rng, "skull", { col: 90, row: 43 }, 4, 2);
  who("skullGuard", 82, 40);

  // The Dead Mere: the turf bank over the sunk water, the drowned watch on its shore, things in the reeds. Once the
  // Moor Gate is open Lanternport sends its turf-cutters out again: they cut on the bank and stack by their hut.
  prop("watchtower", 86, 57, pinned);
  for (const [c, r, art] of [[72, 59, "house1"], [75, 61, "house3"], [69, 60, "house2"]] as const) prop(art, c, r, { ...blue, ...pinned });
  for (const [c, r] of [[75, 59], [69, 58]] as const) prop("woodPile", c, r);
  for (const [c, r, flip] of [[73, 54, false], [77, 53, true], [81, 54, false]] as const) who("pawn", c, r, { ...blue, act: "pickaxe", flip, when: "moorGateOpen" });
  for (const [c, r] of [[76, 56], [79, 57]] as const) who("pawn", c, r, { ...blue, act: "wood", to: { col: 74, row: 59 }, when: "moorGateOpen" });
  // The reeds' lizards and snake keep it till the cutters come back, and are gone from it after.
  for (const [c, r] of [[73, 62], [80, 57]] as const) who("lizard", c, r, { to: { col: c + 2, row: r }, unless: "moorGateOpen" });
  who("snake", 70, 61, { unless: "moorGateOpen" });
  who("bombFish", 82, 60, { to: { col: 85, row: 60 } });

  // The Grey Road: the Warlord's outpost before his gate, a tower on each rock either side of the road with the taken
  // on it, skulls staked along the way.
  for (const [c, r] of [[103, 32], [105, 40], [113, 34], [113, 39]] as const) {
    prop("tower", c, r, { ...black, ...pinned });
    who("archer", c, r + 0.25, { ...black, perch: 1.85 });
  }
  prop("barracks", 111, 32, { ...black, ...pinned });
  for (const [c, r, art] of [[111, 37, "house1"], [111, 42, "house2"], [109, 31, "archery"]] as const) prop(art, c, r, { ...black, ...pinned });
  for (const [c, r, flip] of [[107, 37, false], [101, 36, true]] as const) taken("pawn", c, r, { act: "hammer", flip });
  for (const [c, r] of [[112, 35], [109, 40]] as const) taken("pawn", c, r, { act: "wood", to: { col: 104, row: 37 }, flip: true });
  for (const c of [100, 108, 114]) for (const r of [34, 39]) prop("skullSpike", c, r);
  crowd(t, rng, "warrior", { col: 110, row: 37 }, 3, 2, black);
  who("lancer", 99, 37, { ...black, to: { col: 113, row: 37 } });
  // The road itself held: the taken walk it, and a bullman sworn to the Warlord keeps its middle.
  for (const [c, r] of [[103, 37], [110, 35]] as const) who("taken", c, r, { to: { col: c + 3, row: r + 1 } });
  who("minotaurGuard", 106, 38, { to: { col: 106, row: 35 } });

  // The Fen Path: down off the moor to the duckboards, a fire at their head, reeds round the pool.
  t.fires.push({ col: 58, row: 71 });
  for (const [c, r] of [[55, 69], [63, 70], [53, 73]] as const) prop("bush", c, r);
  for (const c of [58, 62]) prop("sconce", c, 74);

  const notes: Note[] = [{ at: { col: 25, row: 37 }, text: "No deeper than a grave. Kings below." }];

  const exits: AreaExit[] = [
    { to: "harbour", name: "Moor Gate", kind: "shortcut", at: { col: 1, row: 40 } },
    // After the Lordvessel: the King's horn and the Weaver's silk, one from each way out of the Harbour. Open from the Greyfall's side.
    { to: "greyfall", name: "Grey Gate", kind: "locked", at: { col: 118, row: 36 }, keys: ["barrowKing", "weaver"] },
    { to: "fen", name: "Barrow Path", kind: "open", at: { col: 60, row: 78 } },
    { to: "barrow", name: "Barrow Cave", kind: "lift", at: { col: 62, row: 26 } },
  ];
  // One colour a place, olive or green, never teal (it reads as water); the barrows a shade up.
  const districts: District[] = [
    { name: "The Moor Gate", at: { col: 12, row: 40 }, levels: [1, 2], palette: [3], dress: "harbour", decor: 2 },
    { name: "The Wayshrine", at: { col: 30, row: 44 }, levels: [1, 2], palette: [4], dress: "barrowmoor", decor: 2 },
    { name: "Barrow Field", at: { col: 26, row: 19 }, levels: [1, 2], palette: [4], dress: "barrowmoor", decor: 2 },
    { name: "Gibbet Hill", at: { col: 35, row: 56 }, levels: [1, 2, 3], palette: [4], dress: "greyfall", decor: 2 },
    { name: "The Burned Hamlet", at: { col: 55, row: 61 }, box: { x: 43, y: 55, w: 25, h: 13 }, palette: [3], dress: "greyfall", decor: 1.5 },
    { name: "The Mourners' Way", at: { col: 59, row: 40 }, levels: [1, 2], palette: [4], dress: "barrowmoor", decor: 2.5 },
    { name: "The King's Barrow", at: { col: 62, row: 12 }, levels: [1, 2, 3], palette: [3], dress: "barrowmoor", decor: 1.5 },
    { name: "The Diggings", at: { col: 92, row: 14 }, levels: [1, 2], palette: [3], dress: "harbour", decor: 2 },
    { name: "The Troll's Grave", at: { col: 88, row: 40 }, levels: [1, 2], palette: [4], dress: "barrowmoor", decor: 2.5 },
    { name: "The Dead Mere", at: { col: 81, row: 57 }, levels: [1, 2], palette: [4], dress: "fen", decor: 2 },
    { name: "The Grey Road", at: { col: 109, row: 38 }, levels: [1, 2], palette: [4], dress: "greyfall", decor: 2 },
    { name: "The Fen Path", at: { col: 61, row: 71 }, levels: [1], palette: [3], dress: "fen", decor: 2 },
  ];
  const tier = t.finish({}, [{ col: 6, row: 40 }]);
  return { ...tier, area: "barrowmoor", entry: { col: 6, row: 40 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes };
}

function fen(): AreaMap {
  const rng = makeRng("area:fen");
  const t = tierBuilder("surface", rng, { cols: 92, rows: 62 });
  const { prop, who } = t;
  const purple = { color: "purple" } as const;
  const yellow = { color: "yellow" } as const;

  // A spiral, unlike any other area: one narrow causeway of reed coiling inward through the black water,
  // two full turns, to the Chapel Mound and the sinkhole at its heart. In at the west, the moor's path off the north.
  const [cx, cy] = [46, 31];
  const coil: { c: number; r: number; a: number }[] = [];
  for (let a = Math.PI; a <= 4.3 * Math.PI; a += 0.05) {
    const rad = 30 - 2 * (a - Math.PI);
    coil.push({ c: cx + rad * Math.cos(a), r: cy + 0.72 * rad * Math.sin(a), a });
  }
  for (const p of coil) t.blob("fen", Math.round(p.c), Math.round(p.r), 4, 3);
  t.blob("fen", cx, cy, 8, 6);
  /** A point on the coil, `turns` of a turn past its outer end. */
  const on = (turns: number): Cell => {
    const p = coil[Math.min(coil.length - 1, Math.round((turns * 2 * Math.PI) / 0.05))]!;
    return { col: Math.round(p.c), row: Math.round(p.r) };
  };

  // The ways out, both off the lowest tier: the shingle causeway west to Saltreach, the duckboards north to the moor.
  const moor = on(0.17);
  t.bridge({ col: 14, row: cy }, { col: 1, row: cy }, 3);
  t.bridge({ col: moor.col, row: moor.row - 2 }, { col: moor.col, row: 1 }, 3);

  // The coil climbs a tier a district, each tier its own landform. A tier ends where the coil runs east-west,
  // the only place a stair can stand, and its first two columns are cut back off the coil's lower edge so
  // the stair up has lower ground above and below it.
  const near = (c: number, r: number) => {
    let best = coil[0]!;
    for (const p of coil) if ((p.c - c) ** 2 + (p.r - r) ** 2 < (best.c - c) ** 2 + (best.r - r) ** 2) best = p;
    return best;
  };
  const steps = [
    { k: 1, a: 1.5 * Math.PI, east: true },
    { k: 2, a: 2.5 * Math.PI, east: false },
    { k: 3, a: 3.5 * Math.PI, east: true },
  ];
  const heart = (c: number, r: number) => Math.hypot(c - cx, (r - cy) * 1.3) < 9;
  /** Ground drawn by hand over the coil: its tier, and the district it belongs to. */
  const drawn = new Map<string, { tier: number; quarter: number }>();
  /** The tier a tile of the coil belongs to, 0 to 3; the mound on the heart is the fifth height. */
  const tierAt = (c: number, r: number): number => {
    const own = drawn.get(`${c},${r}`);
    if (own) return own.tier;
    if (heart(c, r)) return 3;
    for (const st of steps) {
      const p = coil.find((q) => q.a >= st.a)!;
      if (Math.hypot(c - p.c, r - p.r) > 7) continue;
      const b = Math.round(p.c);
      const high = st.east ? c >= b : c < b;
      if (!high) return st.k - 1;
      // The notch: the higher tier's first two columns give everything below the coil's centre line to the
      // tier below, a straight cut, as the coil's ragged edge would leave the stair standing over water.
      const lip = st.east ? c - b < 2 : b - 1 - c < 2;
      return lip && r > p.r ? st.k - 1 : st.k;
    }
    const a = near(c, r).a;
    return a < 1.5 * Math.PI ? 0 : a < 2.5 * Math.PI ? 1 : a < 3.5 * Math.PI ? 2 : 3;
  };
  // The coil's arcs run smooth at its tops, bottoms and sides: the water bites their shores in bays, never so deep it
  // cuts the causeway or joins two turns, and clear of the stairs, the mound and the walks.
  const shoal = noise("fen:shoal", 2.5);
  const stairAt = steps.map((st) => coil.find((q) => q.a >= st.a)!);
  const keep = (c: number, r: number) => t.paths.has(`${c},${r}`) || Math.hypot(c - cx, (r - cy) * 1.3) < 14 || stairAt.some((p) => Math.hypot(c - p.c, r - p.r) < 6);
  const beside = (c: number, r: number, ch: string) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => t.at(c + dc!, r + dr!) === ch);
  for (const bite of [0, -0.3]) {
    const shore: [number, number][] = [];
    t.grid.forEach((line, r) => line.forEach((ch, c) => ch === "." && shoal(c, r) < bite && !keep(c, r) && beside(c, r, "~") && shore.push([c, r])));
    for (const [c, r] of shore) t.put(c, r, "~");
  }
  // Out on the open water west and north, well off the coil, the two causeways swell and pinch as shoal.
  for (const grow of [0, 0.4]) {
    const bank: [number, number][] = [];
    t.grid.forEach((line, r) => line.forEach((ch, c) => ch === "~" && (c < 11 || r < 7) && shoal(c, r) > grow && beside(c, r, ".") && bank.push([c, r])));
    for (const [c, r] of bank) t.put(c, r, ".");
  }
  /** Rows of "." "#" "^" ground and "~" water from `x0`, `y0`; a space leaves what is there. */
  const draw = (x0: number, y0: number, quarter: number, rows: readonly string[]) => rows.forEach((line, dr) => [...line].forEach((ch, dc) => {
    const [c, r] = [x0 + dc, y0 + dr];
    if (ch === "~") return t.pond(c, r, 1, 1);
    if (ch === " ") return;
    t.ground("fen", c, r, 1, 1);
    drawn.set(`${c},${r}`, { tier: ".#^".indexOf(ch), quarter });
  }));
  // The Old Quay: the drowned street's landing, two steps down to the water across from the militia's fire. Its plank
  // drops from this side only, and then the way in is a short one.
  draw(21, 29, 2, [
    "~~~####^",
    "...####^",
    "...####^",
    "...####^",
    "~..####^",
    "~....##^",
    "~~...##^",
    "~~~....^",
  ]);
  // The Cold Springs, off the Shallows by duckboards: the pools the fenfolk laid in while the water came up warm.
  draw(55, 46, 1, [
    "  #......",
    " ##.....~",
    "###....~~",
    "~~....~~~",
  ]);
  draw(46, 52, 5, [
    "~~~~~~~~~~~~....~~~~~~",
    "~~~####~~.........~~~~",
    "~########...~~.....~~~",
    "~########..~~~......~~",
    "~~#######..~~........~",
    "~~~######........~~..~",
    "~~~~............~~~..~",
    "~~~~~~~..........~~~~~",
  ]);
  // The offering walk stays below the mound until its last stair.
  draw(33, 29, 2, ["    ^^", "^^^^^^", "^^^^^^", "    ^^"]);
  draw(19, 30, 0, ["..", ".."]);
  draw(59, 50, 1, ["..", ".."]);
  t.bridge({ col: 21, row: 31 }, { col: 18, row: 31 });
  t.bridge({ col: 60, row: 49 }, { col: 60, row: 52 });
  const decks: AreaMap["decks"] = [
    ...[33, 34, 35, 36].flatMap((col) => [30, 31].map((row) => ({ col, row, planks: "east" as const }))),
    ...[19, 20].flatMap((col) => [30, 31].map((row) => ({ col, row, planks: "east" as const }))),
    ...[50, 51].flatMap((row) => [59, 60].map((col) => ({ col, row, planks: "north" as const }))),
  ];
  // A height with one stair drawn finds none of its own, so the way up to the Shallows is drawn with them.
  for (const [level, col, row, side] of [[2, 46, 11, "L"], [2, 58, 47, "R"], [2, 55, 57, "R"], [3, 27, 31, "L"], [4, 46, 20, "L"], [4, 38, 31, "L"]] as const) t.stair(level, col, row, side);
  const tierNames = ["Causeway Landing", "Eel Shallows", "The Drowned Village", "Lizard Warren"];
  for (let k = 1; k <= 3; k++) {
    const keys = new Set<string>();
    t.grid.forEach((line, r) => line.forEach((ch, c) => ch !== "~" && tierAt(c, r) >= k && keys.add(`${c},${r}`)));
    t.shapes.push({ level: k + 1, keys, owner: tierNames[k] });
  }
  // The Chapel Mound: the fifth height on the heart, the chapel on top, the sinkhole at its foot.
  t.shape(5, cx, cy - 1, 5, 3, 0.2, "The Chapel Mound");

  /**
   * A spot on the causeway: `turns` along the coil from its outer end, `along` tiles further on the way in, `out`
   * tiles toward the water outside the turn (negative: toward the inner side). Huts stand on the water side, boats
   * just off it, so each thing sits where the fen's folk would put it.
   */
  const spot = (turns: number, along = 0, out = 0): [number, number] => {
    const p = coil[Math.min(coil.length - 1, Math.round((turns * 2 * Math.PI) / 0.05))]!;
    const [nx, ny] = [Math.cos(p.a), 0.72 * Math.sin(p.a)];
    const [tx, ty] = [-Math.sin(p.a), 0.72 * Math.cos(p.a)];
    const [nl, tl] = [Math.hypot(nx, ny), Math.hypot(tx, ty)];
    return [Math.round(p.c + (tx / tl) * along + (nx / nl) * out), Math.round(p.r + (ty / tl) * along + (ny / nl) * out)];
  };
  const to = (c: [number, number]): Cell => ({ col: c[0], row: c[1] });

  // The fen's story runs inward along the causeway, from the living to the cult at its heart:
  // the militia's landing, the moor's dead buried at the Barrow Rise, the fishers of Eel Shallows, the village the
  // water took, the lizard-folk who guard the way, and the chapel praying to the Grey over the sinkhole.

  // Reed along the coil's outer edge where no one lives, and closing over the drowned village's end.
  for (const turns of [0.13, 0.28, 0.72, 1.06, 1.12, 1.18, 1.66]) {
    const [c, r] = spot(turns, 0, 2);
    t.grove(c, r, 3, 2, 0.4);
  }

  // Causeway Landing: Saltreach's militia holds the last dry ground where the shingle spit comes in. Their tower,
  // the fire they sit at, and a jetty on the water side: a fish hut, its boat moored below, the catch and the firewood.
  const landing = on(0.05);
  prop("tower", landing.col + 1, landing.row - 3, yellow);
  t.fires.push({ col: landing.col + 2, row: landing.row + 1 });
  who("lancer", 10, cy, { ...yellow, to: { col: 18, row: cy } });
  prop("fishHut", ...spot(0.09, 0, 2));
  prop("boat", ...spot(0.09, 0, 6), {});
  prop("meat", ...spot(0.09, -2, 1));
  prop("woodPile", ...spot(0.09, 2, 0));
  who("pawn", ...spot(0.09, 0, 0), { ...yellow, act: "knife" });
  who("pawn", ...spot(0.09, 2, -1), { ...yellow, act: "wood", to: { col: landing.col + 3, row: landing.row + 1 } });

  // The Barrow Rise: the moor's dead come down the Barrow Path, so the fen buries them here beside it, in a graveyard
  // laid out in rows: a stake for each grave, bones turned up between them, dead trees at its corners, the dead
  // risen and walking it.
  for (const along of [-2, 0, 2]) for (const out of [-2, 1]) prop("skullSpike", ...spot(0.2, along, out));
  for (const along of [-1, 1]) prop("bones", ...spot(0.2, along, -0.5));
  for (const along of [-4, 4]) prop("deadTree", ...spot(0.2, along, -1), { scale: 0.6 });
  who("skull", ...spot(0.2, -3, 2), { to: to(spot(0.2, 3, 2)) });
  who("skull", ...spot(0.2, 3, -2.5));

  // Eel Shallows: the fishers' stilt village along the outer turn's water side. Each hut has its boat moored off it
  // and its catch beside it; the village shares one fire and one woodpile at its middle, where the fishers gather.
  for (const turns of [0.38, 0.45, 0.55, 0.62]) {
    prop("fishHut", ...spot(turns, 0, 2));
    prop("boat", ...spot(turns, 0, 6), {});
    prop("meat", ...spot(turns, 2, 0));
  }
  t.fires.push(to(spot(0.5, 0, -1)));
  prop("woodPile", ...spot(0.5, 2, -2));
  for (const turns of [0.4, 0.6]) who("pawn", ...spot(turns, 0, 0), { ...yellow, act: "knife" });
  who("pawn", ...spot(0.5, -2, -1), { ...yellow, act: "wood", to: to(spot(0.5, 1, -2)) });
  // The catch walked out to the militia's landing for Stiltwater, and a hull mended on the bank.
  who("pawn", ...spot(0.42, 1, 0), { ...yellow, act: "meat", to: to(spot(0.1, 2, 1)) });
  who("pawn", ...spot(0.58, 0, 1), { ...yellow, act: "hammer", flip: true });
  who("bombFish", ...spot(0.5, 0, 7), { to: to(spot(0.55, 0, 7)) });
  who("turtle", ...spot(0.45, 0, 4));

  // The Drowned Village: the fen's old village, left as the water rose. Its houses still line both sides of the old
  // street, no fire lit, the drowned walking the lane; at its far end the reed has closed over it, snakes in the reed.
  for (const [turns, out, art] of [[0.82, 2, "house1"], [0.86, -2, "house2"], [1.03, -2, "house3"], [0.94, -2, "house1"], [0.98, 2, "house2"]] as const) prop(art, ...spot(turns, 0, out), purple);
  for (const turns of [0.84, 0.96]) prop("deadTree", ...spot(turns, 0, -3.5), { scale: 0.6 });
  prop("bones", ...spot(0.92, 0, 0));
  who("skull", ...spot(0.83, 0, 0), { to: to(spot(0.95, 0, 0)) });
  who("skull", ...spot(0.9, 2, 0));
  for (const turns of [1.08, 1.16]) who("snake", ...spot(turns, 0, -1));

  prop("boat", 20, 34, {});
  prop("woodPile", 23, 30);

  // The Cold Springs: no eggs in the pools now. The fenfolk sit by them yet, and one keeps the rock over them.
  for (const [c, r] of [[57, 53], [63, 55], [60, 58], [66, 58]] as const) prop("bush", c, r);
  for (const [c, r] of [[48, 54], [65, 56]] as const) prop("deadTree", c, r, { scale: 0.6 });
  prop("bones", 53, 55);
  who("lizard", 60, 56);
  who("lizard", 56, 54);
  who("lizard", 53, 56, { to: { col: 50, row: 56 } });

  // Lizard Warren: the lizard-folk guard the last turn for the chapel. A line of stakes at the top of the stair
  // warns the way off; past it their huts ring a fire, the kills and the bones round it, the shaman at its side.
  for (const out of [-2.5, 2.5]) prop("skullSpike", ...spot(1.3, 0, out));
  const hearth = spot(1.47, 0, 0);
  t.fires.push(to(hearth));
  // The Shell Stair's platform and the ground round it, kept clear as a road keeps clear: a hut fitted beside it would
  // stand on its rail, its roof over the deck.
  for (const r of [32, 33, 34, 35]) t.road([53, r], [57, r]);
  for (const [along, out] of [[-5, 2], [-3, -2.5], [3, -2.5], [5, 2], [0, 3]] as const) prop("goblinHut", ...spot(1.47, along, out));
  for (const [along, out] of [[-1, 1], [1, 1]] as const) prop("meat", ...spot(1.47, along, out));
  for (const [along, out] of [[-2, -1], [2, -1]] as const) prop("bones", ...spot(1.47, along, out));
  who("shaman", ...spot(1.47, 1, 0));
  crowd(t, rng, "lizard", to(spot(1.47, 0, 0)), 3, 2);
  for (const out of [-1.5, 1.5]) who("lizard", ...spot(1.32, 0, out));
  // Cold blood: one lies on a warm stone by the fire and does not stir till the sun reaches it.
  prop("rock", ...spot(1.4, 0, 1.5), { fixed: true });
  who("lizard", ...spot(1.4, 1, 1));
  who("monk", ...spot(1.6, 0, 0), { ...purple, to: to(spot(1.66, 0, 0)) });

  // The Chapel Mound: the purple chapel on its crown prays to the Grey over the sinkhole at its foot. A ring of stakes
  // round the sinkhole, offerings of bones at its rim, the cult's houses facing it, monks between, a guard on the stair.
  prop("monastery", cx, cy - 2, purple);
  t.fires.push({ col: cx - 4, row: cy + 3, name: "The Chapel Mound" });
  for (const [dc, dr] of [[-3, 3], [3, 3], [-3, 6], [3, 6]] as const) prop("skullSpike", cx + dc, cy + dr);
  for (const dc of [-1, 1]) prop("bones", cx + dc, cy + 6);
  for (const [dc, dr, art] of [[-7, 3, "house2"], [7, 3, "house3"]] as const) prop(art, cx + dc, cy + dr, purple);
  crowd(t, rng, "monk", { col: cx, row: cy + 2 }, 2, 1, purple);
  who("monk", cx - 5, cy + 5, { ...purple, to: { col: cx + 5, row: cy + 5 } });
  // Water carried from the coil's edge down to the sinkhole and poured in, the sisters and the fenfolk together.
  for (const [dc, kind] of [[2, "monk"], [0, "lizard"]] as const) who(kind, cx + dc * 3, cy + 8, { ...(kind === "monk" && purple), to: { col: cx + dc, row: cy + 5 } });
  for (const [c, r] of [[cx - 5, cy + 3], [cx + 8, cy + 6]] as const) who("lizard", c, r, { to: { col: cx + Math.sign(c - cx), row: cy + 5 } });
  // One of them on the far bank, between the house there and the water.
  who("monk", 38, 41, { ...purple, to: { col: 35, row: 42 } });
  who("skullGuard", cx + 4, cy + 1);

  // The black water: fish in the deep channels between the turns, out of the fishers' shallows.
  for (const turns of [0.85, 1.35]) who("bombFish", ...spot(turns, 0, -6), { to: to(spot(turns + 0.05, 0, -6)) });

  const exits: AreaExit[] = [
    { to: "saltreach", name: "Fen Causeway", kind: "open", at: { col: 1, row: cy } },
    { to: "barrowmoor", name: "Barrow Path", kind: "open", at: { col: moor.col, row: 1 } },
    { to: "hollow", name: "Fen Sinkhole", kind: "drop", at: { col: cx, row: cy + 4 } },
    { to: "shellisle", name: "The Shell Stair", kind: "lift", at: { col: 55, row: 33 }, guard: "shellBelow" },
  ];
  // Lighter as it climbs: the tileset's teal, olive, green, fresh green and gold, darkest to lightest.
  const districts: District[] = [
    { name: "Causeway Landing", at: on(0.08), palette: [5], dress: "saltreach", decor: 2.5 },
    { name: "Eel Shallows", at: on(0.5), palette: [4], dress: "fen", decor: 2.5 },
    { name: "The Drowned Village", at: on(1.0), palette: [3], dress: "fen", decor: 2.5 },
    { name: "Lizard Warren", at: on(1.45), palette: [2], dress: "fen", decor: 2.5 },
    { name: "The Chapel Mound", at: { col: cx, row: cy + 6 }, palette: [2], dress: "fen", decor: 1.5 },
    { name: "The Cold Springs", at: { col: 60, row: 57 }, palette: [4], dress: "fen", decor: 2.5 },
  ];
  const locks = [
    { name: "The Old Quay", cells: [30, 31].map((row) => ({ col: 20, row })), flag: "oldQuayDown", from: { col: 22, row: 33 } },
    { name: "The Chapel Walk", cells: [30, 31].map((row) => ({ col: 35, row })), flag: "chapelWalkDown", from: { col: 38, row: 31 } },
  ];
  const tier = t.finish({}, [{ col: 6, row: cy }]);
  // Colour follows the tiers: each district one height of the climb.
  const districtAt = tier.areaAt.map((line, r) =>
    [...line].map((ch, c) => (ch === "-" ? "-" : "5()".includes(tier.island.rows[r]![c]!) || (heart(c, r) && Math.hypot(c - cx, (r - cy + 1) * 1.6) < 6) ? "4" : String(drawn.get(`${c},${r}`)?.quarter ?? tierAt(c, r)))).join(""),
  );
  return { ...tier, area: "fen", entry: { col: 6, row: cy }, exits, districts, districtAt, decks, locks, notes: [{ at: { col: cx, row: cy + 6 }, text: "Keep the eggs dry. Keep the water going down. Soon everything rests." }] };
}

function saltreach(): AreaMap {
  const rng = makeRng("area:saltreach");
  const t = tierBuilder("surface", rng, { cols: 92, rows: 60 });
  const { prop, who } = t;
  const yellow = { color: "yellow" } as const;

  // A stilt town over the shallows, unlike any other area: no land to speak of, only timber platforms on piles,
  // each a room of its own, knotted together by boardwalks into a web of short ways and loops.
  const P = {
    landing: [80, 14, 6, 4],
    market: [66, 8, 5, 3],
    saltworks: [68, 26, 8, 5],
    lofts: [52, 16, 4, 3],
    village: [46, 32, 7, 5],
    gull: [30, 20, 4, 3],
    fort: [22, 43, 11, 7],
    cove: [10, 28, 5, 4],
    light: [13, 11, 8, 6],
    steps: [40, 48, 5, 3],
    spit: [58, 48, 6, 4],
    pens: [78, 40, 5, 3],
  } as const;
  for (const [x, y, rx, ry] of Object.values(P)) t.blob("saltreach", x, y, rx, ry);
  // The story the boardwalks tell. Saltreach lives off the sea and sells to the Harbour: the catch and the salt go
  // out over the Old Bridge, so the market and the saltworks crowd the landing. The fishers live at the heart, where
  // every walk meets. Pirates hold the far west; the militia hold the line against them, just: their fort faces the
  // cove, a watch on Gull Rock looks down on it, and the cove is joined to the town by one plank walk off that rock,
  // nothing else. A back walk from the drill yard leads to the smugglers below the village.
  const walk = (a: keyof typeof P, b: keyof typeof P) => t.bridge({ col: P[a][0], row: P[a][1] }, { col: P[b][0], row: P[b][1] });
  for (const [a, b] of [["landing", "market"], ["landing", "saltworks"], ["market", "lofts"], ["saltworks", "lofts"], ["lofts", "gull"], ["lofts", "village"], ["saltworks", "pens"], ["pens", "spit"], ["village", "spit"], ["village", "steps"], ["gull", "light"], ["gull", "cove"]] as const) walk(a, b);
  // The fort's walk lands at its east foot, so it never cuts through the piled rock.
  t.bridge({ col: 46, row: 34 }, { col: 29, row: 45 });
  t.bridge({ col: 84, row: 14 }, { col: 90, row: 14 }, 3);
  t.bridge({ col: 58, row: 50 }, { col: 58, row: 58 }, 3);

  // Lighthouse Rock keeps a landing between the keeper's stair and the one down to the walk.
  t.shape(2, 13, 10, 6.5, 4.2, 0.3, "Lighthouse Rock");
  t.shape(3, 12, 8, 2.5, 1.6, 0.25, "Lighthouse Rock");
  // The platforms and walks are drawn as shoal, so a ruled walk or a blob's flat top reads as a ruled coast: every
  // shore swells and is bitten in bays, the walks themselves never cut.
  const shoal = noise("saltreach:shoal", 2.5);
  const side = (c: number, r: number, ch: string): boolean => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => t.at(c + dc!, r + dr!) === ch);
  // Clear of the raised rocks by two tiles: ground moved round a table's stairs makes finish() flatten it.
  const rock = new Set<string>();
  for (const sh of t.shapes) for (const k of sh.keys) {
    const [x, y] = k.split(",").map(Number) as [number, number];
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) rock.add(`${x + dc},${y + dr}`);
  }
  const fray: [number, number, string][] = [];
  for (let r = 1; r < 59; r++) for (let c = 1; c < 91; c++) {
    if (rock.has(`${c},${r}`)) continue;
    if (t.at(c, r) === "~" && shoal(c, r) > 0 && side(c, r, ".")) fray.push([c, r, "."]);
    if (t.at(c, r) === "." && shoal(c, r) < -0.3 && side(c, r, "~") && !t.paths.has(`${c},${r}`)) fray.push([c, r, "~"]);
  }
  for (const [c, r, ch] of fray) t.put(c, r, ch);

  // The guns stand out over the cove. A low drill yard runs under the curtain to the gate tower.
  t.pond(17, 36, 10, 1);
  t.ground("saltreach", 12, 37, 20, 12);
  stamp(t, [
    "wwwwwwww~~~^^^^~~www",
    "ww~~~####^^^^^^###ww",
    "w#######^^^^^^^####w",
    "w#######^^^^^^^####~",
    "ww#####[^^^^^^^]###~",
    "ww#######^^^^^#####~",
    "w#################~~",
    "w~####~~##########~~",
    "w<####~<##########>~",
    "w~~~~~~~~~~~~~##~~~~",
    "www~~~~~~~~~~~~~~www",
    "wwww~~~~~ww~~~~~wwww",
  ], 12, 37);

  // Old Bridge Landing: the toll post where the Harbour's road comes in, the carts loading the town's goods for it.
  prop("tower", 84, 11, yellow);
  prop("house1", 77, 12, yellow);
  t.fires.push({ col: 80, row: 15 });
  for (const [c, r, art] of [[76, 15, "meat"], [78, 17, "woodPile"]] as const) prop(art, c, r);
  who("lancer", 82, 14, { ...yellow, to: { col: 88, row: 14 } });
  who("pawn", 66, 10, { ...yellow, act: "meat", to: { col: 77, row: 15 } });
  who("pawn", 81, 16, { ...yellow, act: "gold", to: { col: 87, row: 15 } });

  // The Fish Market: two boat berths, with the fish house between them and the through road behind.
  t.ground("saltreach", 60, 4, 13, 7);
  stamp(t, [
    "wwww~~~wwwwww",
    "w~~ww~~~ww~~w",
    "~~~ww~~~ww~~~",
    "~~~ww~~~ww~~~",
    "w~~~~~~~~~~~w",
    "~~~~~~~~~~~~w",
    "~~~~~~~www~~~",
  ], 60, 4);
  prop("fishHut", 66, 6, { fixed: true });
  prop("dryingRack", 70, 7, { fixed: true });
  for (const c of [63, 68]) prop("boat", c, 6, { fixed: true, flip: c > 66 });
  for (const [c, r] of [[62, 7], [66, 9], [69, 8]] as const) {
    prop("meat", c, r, { fixed: true });
    who("pawn", c - 1, r, { ...yellow, act: "knife" });
  }

  // The Saltworks: two fenced salt pans, each a shallow pond of seawater left to dry, fuel stacked for boiling,
  // the salt carried to the landing.
  t.fences.push({ col: 63, row: 24, w: 5, h: 4 }, { col: 69, row: 24, w: 5, h: 4 });
  for (const c of [64, 70]) t.pond(c, 25, 3, 2);
  for (const [c, r] of [[64, 28], [72, 28]] as const) prop("woodPile", c, r);
  // The draws of the axemen who stood here once, so the woods grown after keep their places.
  for (let i = 0; i < 10; i++) rng.next();
  who("pawn", 68, 23, { ...yellow, act: "gold", to: { col: 79, row: 16 } });
  // The rakers lift the dried salt off each pan's foot and bag it by the store; one feeds the boiling.
  for (const [c, r] of [[65, 28], [71, 28]] as const) who("pawn", c + 4, r + 2, { ...yellow, act: "fetch", to: { col: c, row: r } });
  who("pawn", 65, 29, { ...yellow, act: "wood", to: { col: 70, row: 28 } });

  // The Net Lofts: keep the crossroad below the timber shelf and the slip open to the south.
  t.ground("saltreach", 47, 10, 12, 10);
  stamp(t, [
    "ww###wwwwwww",
    "w#####wwwwww",
    "w######www~~",
    "~~#####~~~~~",
    "~<#####>~~~~",
    "~~~###~~~~~~",
    "~~~~~~~~~~~~",
    "~~~~~~~~~ww~",
    "w~~~~~~~~ww~",
    "ww~~~ww~~ww~",
  ], 47, 10);
  prop("house3", 50, 12, { ...yellow, fixed: true });
  prop("logPile", 52, 13, { fixed: true });
  prop("tools", 54, 18, { fixed: true });
  prop("boat", 56.5, 18, { fixed: true });
  who("pawn", 55, 18, { ...yellow, act: "hammer" });
  who("pawn", 58, 18, { ...yellow, act: "hammer", flip: true });
  // Timber off the Harbour's carts, carried in from the landing.
  who("pawn", 76, 17, { ...yellow, act: "wood", to: { col: 51, row: 13 } });

  // Netmakers' Village: the fishers' homes crowded round the fire at the heart of the town, the day's catch drying.
  t.ground("saltreach", 38, 25, 16, 12);
  stamp(t, [
    "wwww###ww~~~wwww",
    "ww#######~~wwwww",
    "ww#######~~wwwww",
    "w~#######~~~wwww",
    "~~######~~~~~~~w",
    "~<######>~~~~~~~",
    "~~~##~~~~~~~~~~~",
    "~~~~~~~~~~~~~~~w",
    "w~~~~~~~~~~~~~~~",
    "ww~~~~~~~~~~~~~~",
    "ww~~~~~~~~~~~~~w",
    "ww~~~~~~ww~~~~~w",
  ], 38, 25);
  t.pond(46, 37, 3, 1);
  for (const [c, r, art] of [[41, 27, "house1"], [44, 27, "house2"], [50, 30, "house3"], [41, 35, "house2"], [50, 35, "house1"]] as const) prop(art, c, r, { ...yellow, fixed: true });
  t.fires.push({ col: 44, row: 33 });
  prop("dryingRack", 52, 33, { fixed: true });
  for (const [c, r] of [[40, 32], [49, 32]] as const) prop("meat", c, r);
  crowd(t, rng, "pawn", { col: 46, row: 32 }, 4, 3, { ...yellow, act: "knife" });
  who("monk", 45, 33, yellow);
  // The catch carried from the village to the market, and back for more.
  who("pawn", 48, 30, { ...yellow, act: "meat", to: { col: 62, row: 9 } });
  prop("boat", 47, 37, { fixed: true });
  prop("boat", 54, 30, { flip: true });

  // Gull Rock: the patrol takes the upper path between the walks. The cove road skirts its foot.
  t.ground("saltreach", 25, 12, 12, 10);
  stamp(t, [
    "wwwww###wwww",
    "wwww##^^^www",
    "www##^^^^^ww",
    "ww####^^^^ww",
    "w####[^^^#ww",
    "~~~#######~~",
    "~~<#######>~",
    "~~~######~~~",
    "~~~~~~~~~~~~",
    "~~~~~~~~~~~w",
  ], 25, 12);
  prop("watchtower", 32, 14, { fixed: true });
  prop("cannon", 28, 16, { flip: true, fixed: true });
  who("archer", 28, 18, { ...yellow, to: { col: 34, row: 18 } });
  prop("bones", 33, 21);

  // Pirate Cove: the pirates' shacks, their tower standing in the water, their stolen haul and the boats they took it in.
  prop("pirateTowerWater", 4, 34);
  t.ground("saltreach", 4, 21, 14, 13);
  stamp(t, [
    "wwww###wwwwwww",
    "www######wwwww",
    "ww########ww~~",
    "w~~######~~~~~",
    "w~<######>~~~~",
    "w~~#####~~~~~~",
    "w~~~##~~~~~~~~",
    "w~~~~~~~~~~~~w",
    "w~~~~~~~~~~~ww",
    "w~~~~ww~~~~~ww",
    "w~~~~www~~~~~w",
    "ww~~wwwww~~~ww",
    "wwwwwwwww~~www",
  ], 4, 21);
  const black = { color: "black", fixed: true } as const;
  prop("house3", 9, 23, black);
  prop("house1", 13, 28, black);
  prop("goldStone", 11, 24, { fixed: true });
  prop("goldStone", 14, 31, { fixed: true });
  who("thief", 11, 25, { to: { col: 7, row: 25 } });
  who("thief", 12, 30, { to: { col: 15, row: 27 } });
  who("thief", 7, 29, { to: { col: 5, row: 27 } });
  prop("boat", 3, 27, { fixed: true });
  prop("boat", 10, 31, { fixed: true, flip: true });

  // The timber road runs above the tide. Its two spans meet on the rock where the bearers rest.
  t.ground("saltreach", 27, 5, 12, 7);
  stamp(t, [
    "www##^^wwwww",
    "ww##^^^##www",
    "w##[^^^^###w",
    "w###########",
    "###########w",
    "###www###www",
    "##wwwwwwwwww",
  ], 27, 5);
  t.stair(2, 18, 12, "R");
  t.ground("saltreach", 48, 7, 5, 4);
  stamp(t, ["###ww", "####w", "#####", "w####"], 48, 7);
  const decks: AreaMap["decks"] = [...t.span(2, 18, 9, 10, 2), ...t.span(2, 37, 7, 11, 2)].map((c) => ({ ...c, planks: "east" }));
  prop("logPile", 30, 6, { fixed: true });
  prop("stump", 31, 9, { fixed: true });
  prop("goldStone", 32, 6, { fixed: true });
  who("pawn", 30, 9, { ...yellow, act: "wood", to: { col: 17, row: 10 } });

  // Lighthouse Rock: the light on its crag at the town's north-west corner, warning ships off the pirates' water.
  prop("tower", 12, 7, yellow);
  t.fires.push({ col: 14, row: 10 });
  who("monk", 10, 11, yellow);
  // Wood for the light, up from the rock's foot.
  t.ground("saltreach", 16, 15, 4, 4);
  stamp(t, ["~~~~", "~~~~", "w~~~", "w~~w"], 16, 15);
  prop("boat", 16, 18, { fixed: true });
  prop("logPile", 19, 16, { fixed: true });
  prop("woodPile", 10, 12, { fixed: true });
  who("pawn", 18, 17, { ...yellow, act: "wood", to: { col: 13, row: 10 } });

  // The Militia Fort: the barracks on the piled rock, its guns turned west to the cove, the garrison drilling.
  prop("barracks", 23, 40, { ...yellow, fixed: true });
  prop("tower", 29, 40, { ...yellow, fixed: true });
  // A battery on the lower tier's west ledge toward the cove, three tiles apart, clear of the stairs' landings.
  for (const [c, r] of [[14, 40], [14, 43]] as const) prop("cannon", c, r, { flip: true });
  crowd(t, rng, "warrior", { col: 24, row: 45 }, 3, 2, yellow);
  who("archer", 29, 40.25, { ...yellow, perch: 1.85 });
  // Sunhold's sergeant drills them on the clock, facing the cove.
  for (const c of [18, 21, 24]) who("lancer", c, 47, { ...yellow, act: "drill", to: { col: c, row: 46 }, flip: true });

  // Smugglers' Steps: come in above the boat, then double back under the lookout to reach the haul.
  t.ground("saltreach", 36, 45, 13, 10);
  stamp(t, [
    "wwwww~~~~~~ww",
    "wwwww###>~~ww",
    "www~~###~~~ww",
    "ww~~<#######w",
    "w~~~~######ww",
    "~~~~~~##wwwww",
    "~~~ww~~~~~~ww",
    "w~~~~~~~~~~~w",
    "wwwww~~~~~~~w",
    "wwwwwwww~~~ww",
  ], 36, 45);
  for (const [c, r] of [[37, 50], [45, 53]] as const) prop("woodPile", c, r, { fixed: true });
  prop("goldStone", 46, 52, { fixed: true });
  who("thief", 41, 48, { to: { col: 46, row: 48 } });
  prop("boat", 35, 50, { fixed: true });

  // The back walk slips under the cannon line and lands just above the smugglers' boat.
  t.pond(30, 49, 1, 1);
  t.bridge({ col: 27, row: 48 }, { col: 38, row: 48 });
  for (let col = 29; col <= 37; col++)
    for (const row of [47, 48]) decks.push({ col, row, planks: "east" });

  // The Shingle Spit: the way out to the Fen, a militia post at its root, lizards coming up off the causeway.
  prop("watchtower", 54, 46);
  t.fires.push({ col: 59, row: 46 });
  who("lancer", 56, 48, { ...yellow, to: { col: 62, row: 48 } });
  who("lizard", 58, 57, { to: { col: 58, row: 55 } });

  // The Eel Pens: an eel-hole off the east walk, its keeper's hut.
  prop("fishHut", 83, 41);
  who("pawn", 78, 42, { ...yellow, act: "knife" });
  // The eels go up to the Saltworks to be packed in salt.
  who("pawn", 80, 39, { ...yellow, act: "meat", to: { col: 74, row: 29 } });

  // The sea: sharks keep offshore to the west, past the pirates; turtles in the quiet east water.
  for (const [c, r] of [[2, 18], [2, 44], [16, 54]] as const) who("harpoonShark", c, r, { to: { col: c + 4, row: r + 2 } });
  for (const [c, r] of [[86, 28], [88, 48]] as const) who("turtle", c, r);
  who("rubberDuck", 74, 34);
  // The finfolk's boat, in and out of the cove to trade with the pirates.
  who("seahorseBoat", 2, 38, { to: { col: 6, row: 31 } });

  const exits: AreaExit[] = [
    { to: "harbour", name: "Old Bridge", kind: "open", at: { col: 90, row: 14 } },
    { to: "fen", name: "Fen Causeway", kind: "open", at: { col: 58, row: 58 } },
  ];
  // One town on one timber: every platform the same green, the pirates' and smugglers' ground a shade darker.
  const districts: District[] = [
    { name: "Old Bridge Landing", at: { col: 80, row: 19 }, levels: [1], palette: [3], dress: "harbour", decor: 2 },
    { name: "The Fish Market", at: { col: 66, row: 4 }, levels: [1], palette: [3], dress: "saltreach", decor: 2 },
    { name: "The Saltworks", at: { col: 68, row: 31 }, levels: [1], palette: [3], dress: "harbour", decor: 1.5 },
    { name: "The Net Lofts", at: { col: 52, row: 12 }, levels: [1, 2], palette: [3], dress: "harbour", decor: 2 },
    { name: "Netmakers' Village", at: { col: 45, row: 31 }, levels: [1, 2], palette: [3], dress: "harbour", decor: 2 },
    { name: "Gull Rock", at: { col: 30, row: 18 }, levels: [1, 2, 3], palette: [3], dress: "saltreach", decor: 2.5 },
    { name: "Pirate Cove", at: { col: 10, row: 27 }, levels: [1, 2], palette: [4], dress: "saltreach", decor: 2 },
    { name: "Lighthouse Rock", at: { col: 12, row: 15 }, levels: [1, 2, 3], palette: [3], dress: "crags", decor: 2 },
    { name: "The Militia Fort", at: { col: 22, row: 48 }, levels: [1, 2, 3], palette: [3], dress: "harbour", decor: 1.5 },
    { name: "Smugglers' Steps", at: { col: 42, row: 50 }, levels: [1, 2], palette: [4], dress: "saltreach", decor: 2 },
    { name: "The Shingle Spit", at: { col: 59, row: 46 }, levels: [1], palette: [3], dress: "saltreach", decor: 2.5 },
    { name: "The Eel Pens", at: { col: 78, row: 44 }, levels: [1], palette: [3], dress: "fen", decor: 2 },
    { name: "The Wood Rest", at: { col: 32, row: 8 }, levels: [2, 3], palette: [3], dress: "saltreach", decor: 1 },
  ];
  const tier = t.finish({}, [{ col: 86, row: 14 }]);
  return { ...tier, area: "saltreach", entry: { col: 86, row: 14 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks };
}

/** The sea past the grotto's gate, where its daylight comes in from. */
export const SEA_MOUTH: Cell = { col: 33, row: 52 };
/** The grotto the boat drifted into, drawn by hand, every other tile of its box rock: a crescent beach round the tide's
 *  basin, and south between two jaws of rock, near enough to show from where a new game wakes, the open sea. */
const GROTTO = {
  x: [19, 49], y: [39, 58],
  tiles: [
    ...spans(".", 39, [[29, 39], [27, 40], [26, 41], [25, 42], [25, 42], [24, 43], [24, 43], [25, 42]]),
    ...spans("~", 45, [[31, 34], [29, 37], [27, 40], [30, 36], [31, 36], [27, 41], [23, 45], [21, 47], [20, 48], [19, 49], [19, 48], [20, 47], [22, 29], [24, 27]]),
    ...spans("~", 57, [[33, 40], [35, 38]]),
  ],
} as const;
const grotto = (put: (c: number, r: number, ch: string) => void): void => {
  const at = new Map(GROTTO.tiles.map(([c, r, ch]) => [`${c},${r}`, ch]));
  for (let r = GROTTO.y[0]; r <= GROTTO.y[1]; r++) for (let c = GROTTO.x[0]; c <= GROTTO.x[1]; c++) put(c, r, at.get(`${c},${r}`) ?? "%");
};

function landing(): AreaMap {
  const rng = makeRng("area:landing");
  const t = tierBuilder("below", rng, { cols: 80, rows: 50 });
  const { prop, who } = t;
  const l = "landing";

  // Where you wake with the tide, after the Asylum and the Stranded Graveyard: a sea cave, the way out of it narrow and
  // found, not shown. The grotto the boat drifted into; a tunnel to the goblins' chamber, another up to the hall where
  // they keep watch, then the castaway's camp, the first fire, and the cleft of gold beside it; south through
  // the flooded gallery to the antechamber, the Ring Gate at its end. Notes scratched on the rock by those who washed in
  // before, each where its lesson is needed; the sack and the map are Hollis's to teach.
  // Water-worn, not dug: each room a ragged chamber, a lobe off the bigger ones, and the ways between them wander and
  // pinch, so a fight room is come into through a narrow mouth.
  for (const [cx, cy, rx, ry] of [
    [34, 42, 8, 4], [27, 42, 3, 2.5],
    [18, 30, 6.5, 4.5], [14, 33, 3, 2.5],
    [21, 12, 6.5, 4], [17, 9, 3, 2],
    [45, 11, 6.5, 4.5],
    [58, 8, 2.5, 2],
    [44, 28, 8.5, 4.5], [38, 31, 3, 2],
    [66, 28, 4.5, 4.5],
  ] as const) chamber(t, l, cx, cy, rx, ry);
  for (const way of [
    [[33, 39], [32, 37], [31, 35], [33, 32], [28, 30], [23, 31]],
    [[18, 26], [17, 23], [18, 20], [21, 16]],
    [[45, 15], [43, 19], [46, 23]],
  ] as const) burrow(t, l, way);
  // Leave room for the north wall's face above the path to the gold.
  burrow(t, l, [[49, 10], [54, 8], [58, 8]], 2.5);
  // The narrow mouths into the camp and on to the antechamber.
  for (const way of [
    [[27, 13], [31, 12], [34, 11], [39, 12]],
    [[51, 28], [54, 30], [58, 29], [62, 28]],
  ] as const) burrow(t, l, way, 1.6);
  erode(t, l);
  // The gallery's flood in its middle, to be fought round.
  for (const [cx, cy, rx, ry] of [[43, 28, 2.6, 1.6], [46, 29, 2, 1.4]] as const) lake(t, cx, cy, rx, ry);
  grotto((c, r, ch) => {
    if (r >= t.grid.length) return;
    if (ch === ".") return t.ground(l, c, r, 1, 1);
    t.grid[r]![c] = ch;
    t.area[r]![c] = -1;
  });
  // The Ring Gate: the antechamber opens east into a cut tunnel running on off the map, straight into the Ring's own.
  tunnel(t, [[69, 28], [78, 28]]);
  openEdge(t, 79, 28);
  // Torches in the rock along the way, so the way out is the lit one; none by the grotto's fire or the camp's, the light there theirs.
  for (const [c, r] of [[30, 36], [34, 33], [13, 27], [23, 28], [22, 34], [16, 21], [22, 17], [26, 10], [17, 15], [34, 10], [48, 14], [57, 7], [42, 17], [46, 20], [36, 26], [50, 25], [37, 31], [46, 32], [56, 31], [63, 25], [70, 25], [63, 30], [74, 26]] as const) prop("sconce", c, r);

  // The grotto: the boat that drifted in, and fires left burning by whoever washed in before, up on the dry rock out
  // of the tide's reach. Rocks in the basin's corners, clear of the boat's way in, and a fall of rock off the north wall.
  prop("boat", 32, 46, { fixed: true });
  prop("woodPile", 27, 42, { fixed: true });
  for (const [c, r] of [[29, 41], [39, 42]] as const) prop("flame", c, r);
  for (const [c, r, scale] of [
    [28.4, 47.6, 1], [29.4, 47.75, 0.6], [38.6, 47.6, 1.2], [39.7, 47.75, 0.7],
  ] as const) prop("waterRock", c, r, { scale, fixed: true });
  for (const [c, r, scale] of [[39.3, 40.7, 0.9], [40.4, 41.4, 0.5]] as const) prop("rock", c, r, { scale, fixed: true });
  // Fish crowd to the gallery's warm flood.
  who("bombFish", 43, 28, { to: { col: 46, row: 29 } });
  // The goblins' chamber: one goblin, to learn the swing on, at its fire and the driftwood it burns.
  who("torch", 17, 30, { to: { col: 20, row: 29 } });
  prop("woodPile", 13, 31);
  for (const [c, r] of [[14, 33], [21, 28]] as const) prop("bones", c, r);
  // The watch hall: two goblins together, to learn the roll and the guard.
  who("torch", 19, 11, { to: { col: 24, row: 11 } });
  who("spear", 25, 13);
  prop("woodPile", 15, 9);
  // The castaway's camp: Hollis's fire, the first; whoever dies before lighting it wakes here all the same.
  t.fires.push({ col: 46, row: 10, name: "Castaway's Camp" });
  // The cleft off the camp: gold, for whoever looks.
  prop("goldStone", 58, 8);
  // The flooded gallery: three goblins round the pool, come down for the warm water.
  who("torch", 39, 29, { to: { col: 39, row: 26 } });
  who("spear", 49, 26);
  who("torch", 51, 31);
  // The antechamber before the Ring: the dead who went in before.
  for (const [c, r] of [[63, 26], [66, 31], [64, 31]] as const) prop("bones", c, r);
  for (const [c, r] of [[69, 26], [69, 30]] as const) prop("skullSpike", c, r);

  const notes: Note[] = [
    { at: { col: 36, row: 43 }, text: "W A S D: Move" },
    { at: { col: 46, row: 12 }, text: "Fire ahead. Leave wood for the next." },
    { at: { col: 32, row: 37 }, text: "Hold Space: Run" },
    { at: { col: 27, row: 31 }, text: "K: Attack" },
    { at: { col: 22, row: 30 }, text: "L: Strong attack" },
    { at: { col: 18, row: 24 }, text: "Tap Space: Dash" },
    { at: { col: 18, row: 21 }, text: "O: Parry, hold to guard" },
    { at: { col: 33, row: 12 }, text: "R: Heal" },
    // The way down to the pool: the lunge to reach the first of the three there, the whirl for when they close in.
    { at: { col: 44, row: 17 }, text: "K, then L: Lunge" },
    { at: { col: 45, row: 22 }, text: "K, K, then L: Whirl" },
    { at: { col: 57, row: 29 }, text: "C: See every combo" },
    { at: { col: 63, row: 28 }, text: "You drop your gold when you die. Return to where you fell to reclaim it." },
  ];
  const exits: AreaExit[] = [{ to: "ring", name: "Ring Gate", kind: "open", at: { col: 78, row: 28 } }];
  // Unnamed: no room's name shows walking in, and the fire goes by the Landing's own.
  const districts: District[] = [
    { name: "", at: { col: 34, row: 42 }, palette: [5], dress: "saltreach", decor: 0 },
    { name: "", at: { col: 17, row: 30 }, palette: [5], dress: "undercroft", decor: 0.4 },
    { name: "", at: { col: 21, row: 12 }, palette: [5], dress: "undercroft", decor: 0.4 },
    { name: "", at: { col: 44, row: 11 }, palette: [5], dress: "saltreach", decor: 0.8 },
    { name: "", at: { col: 44, row: 28 }, palette: [5], dress: "fen", decor: 0.8 },
    { name: "", at: { col: 64, row: 28 }, palette: [5], dress: "barrowmoor", decor: 0.6 },
  ];
  // Ashore beside the boat, where a new game wakes.
  const entry = { col: 35, row: 44 };
  const tier = stone(t.finish({}, [entry]));
  return { ...tier, area: "landing", entry, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes };
}

/**
 * The Bull's Ring, the sea cave's end and its own area: a round cavern, an arena,
 * fog across both its ways while the Cinder Troll holds it, the tunnel in from
 * the cave and the tunnel out to the sea channel, where the fishers' boat crosses to the Harbour.
 * Fall to him and you wash up in the Harbour; he waits, and the boat
 * sails back to him.
 */
function ring(): AreaMap {
  const rng = makeRng("area:ring");
  const t = tierBuilder("below", rng, { cols: 52, rows: 40 });
  const { prop, who } = t;

  t.blob("ring", 26, 20, 13, 10);
  // Cut straight where it meets the Landing's tunnel and the boat; worn and bending between.
  tunnel(t, [[1, 20], [5, 20]]);
  burrow(t, "ring", [[5, 20], [9, 19], [14, 21]]);
  // No rock capping the tunnel's west end: it runs on off the map, back to the Landing's.
  openEdge(t, 0, 20);
  burrow(t, "ring", [[36, 20], [40, 21], [43, 20]]);
  tunnel(t, [[43, 20], [48, 20]]);
  burrow(t, "ring", [[40, 21], [40, 26], [42, 28]]);
  // The sea channel at the tunnel's end, the fishers' boat moored in it.
  t.pond(47, 18, 4, 5);
  // The Hearth's water, warm, come up at the rim: a charge ends at it as at rock.
  for (const [c, r, rx, ry] of [[33, 13, 3, 1.8], [17, 26, 2.6, 1.8], [35, 26, 2.4, 1.6]] as const) pool(t, c, r, rx, ry);
  rubble(t, rng, 26, 20, 13, 10, 7);
  // Dry floor behind the rock at (31,15), or it stands with its back in the pool.
  t.ground("ring", 30, 14, 3, 1);
  // The drowned who washed in before.
  for (const [c, r] of [[16, 17], [19, 14], [29, 12], [36, 16], [34, 23], [19, 27]] as const) prop("sconce", c, r);
  for (const [c, r] of [[16, 24], [17, 25], [33, 14]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[23, 22], [29, 17], [27, 24], [22, 18]] as const) prop("bones", c, r);
  for (const [c, r] of [[6, 19], [43, 18]] as const) prop("sconce", c, r);
  prop("boat", 48, 20);
  // The warm water coming up through the floor where he sits.
  for (const [c, r] of [[25, 21], [28, 20], [33, 13], [17, 26], [35, 26]] as const) prop("steam", c, r, { fixed: true });
  t.bosses.push({ name: "Cinder Troll", area: "ring", col: 26, row: 20 });
  who("troll", 26, 20, { to: { col: 27, row: 20 } });
  // A note by the first rock in from the cave, (19,22) of the rubble: the lesson in the Ring's rocks.
  // And one a step short of where he comes down, 2 tiles round (26,20).
  const notes: Note[] = [
    { at: { col: 18, row: 21 }, text: "Seek a rock. Strike while he is dazed." },
    { at: { col: 23, row: 20 }, text: "Two blows. Then yours." },
  ];

  const exits: AreaExit[] = [
    { to: "landing", name: "Ring Gate", kind: "open", at: { col: 1, row: 20 } },
    { to: "harbour", name: "The Boat", kind: "lift", at: { col: 45, row: 20 }, guard: "troll" },
    { to: "undercroft", name: "Salt Drain", kind: "open", at: { col: 42, row: 28 }, shut: "saltDrainOpen" },
  ];
  const districts: District[] = [
    // No loose stones: the only rocks on this floor are the ones that stop a charge.
    { name: "The Bull's Ring", at: { col: 26, row: 20 }, palette: [5], dress: "barrowmoor", decor: 0 },
    { name: "The Sea Channel", at: { col: 46, row: 20 }, palette: [5], dress: "undercroft", decor: 0.5, box: { x: 40, y: 17, w: 12, h: 7 } },
    { name: "The Cave Tunnel", at: { col: 6, row: 20 }, palette: [5], dress: "undercroft", decor: 0.5, box: { x: 0, y: 17, w: 12, h: 7 } },
  ];
  const tier = stone(t.finish({}, [{ col: 3, row: 20 }]));
  // No fog: the Ring is the arena, walked straight into from the cave; the bull's guard on the boat holds the way on.
  const arena = { boss: "troll", gate: [], inside: { col: 24, row: 20 } };
  return { ...tier, area: "ring", entry: { col: 3, row: 20 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The Bull's Wall, after Dark Souls' Taurus Demon: the Outer Burg's boss room, the town wall's east run. Three tiles
 * wide over the drop, wandering with the hill it stands on: in off the Ramparts' walk under the Bull's Gate tower at
 * the wall's north-east corner, south down the Burg's east flank, out over the Gun Bridge to the Chapel Ward. The Rampart Boar holds it, the
 * goblins' guns on the bastions jutting off its turns: no way round him. Past him the Ladder drops off the wall's
 * bastion over the Mill.
 */
function bullwall(): AreaMap {
  const rng = makeRng("area:bullwall");
  const [W, H] = [48, 94];
  const t = tierBuilder("surface", rng, { cols: W, rows: H });
  const { prop, who } = t;
  const blue = { color: "blue", fixed: true } as const;

  // The wall's middle line, turn to turn, each leg a column for every two rows (a row for every two columns across);
  // the last leg is the Gun Bridge, straight. Three wide about it, the court at the Bull's Gate and the bastions off
  // the turns.
  const line: [number, number][] = [[9, 46], [9, 52], [9, 58], [11, 64], [7, 72], [10, 78], [9, 84], [9, 87], [21, 87]];
  const wall = new Set<string>();
  const lay = (c: number, r: number): void => void wall.add(`${c},${r}`);
  const box = (x: number, y: number, w: number, h: number): void => {
    for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) lay(c, r);
  };
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1]!, line[i]!];
    const n = Math.max(Math.abs(c - a), Math.abs(d - b));
    for (let k = 0; k <= n; k++) box(Math.round(a + ((c - a) * k) / n) - 1, Math.round(b + ((d - b) * k) / n) - 1, 3, 3);
  }
  const core = new Set(wall);
  box(5, 44, 8, 5);
  box(7, 41, 4, 3);
  // The court's east half, where the garrison's gatehouse stands.
  for (const [x, y, w, h] of [[11, 42, 5, 2], [13, 44, 6, 3], [12, 47, 5, 2]] as const) box(x, y, w, h);
  // The bastions: the boar's yard either side of its stretch, tower to the east and sty to the west, the guns' off two
  // turns, the powder store's off the last, the Gun Bridge's gatehouse and tower, and the Ladder's over the Mill.
  const bastions: [number, number, number, number][] = [
    [11, 54, 5, 5], [12, 53, 3, 1], [12, 59, 2, 1], [4, 58, 4, 4], [3, 59, 1, 2], [13, 62, 4, 5], [17, 63, 1, 3], [12, 76, 4, 5], [16, 77, 1, 3],
    [5, 80, 3, 4], [4, 81, 1, 2], [14, 83, 3, 3], [16, 89, 3, 3], [3, 69, 4, 3], [4, 68, 3, 1],
  ];
  for (const b of bastions) box(...b);
  const land = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => (wall.has(`${c},${r}`) ? "^" : "T")).join(""));
  land.forEach((row, r) => [...row].forEach((ch, c) => ch === "T" || (t.ground("burg", c, r, 1, 1), stamp(t, [ch], c, r))));
  t.road(...line);
  // The goblins' cannons on the bastions jutting off the wall, their powder beside: whose shot the chief calls down.
  for (const [c, r, pile] of [[16, 64, 16], [15, 78, 15]] as const) {
    prop("cannon", c, r, { fixed: true });
    prop("woodPile", pile, r);
  }
  // The garrison's towers: the Bull's Gate's over the court, the Gun Bridge's gatehouse off the bridge's north face and
  // its tower off the south, the boar's own on the bastion where the garrison fed it; the goblins' heads on stakes.
  for (const [c, r] of [[8, 42], [15, 85], [17, 91], [14, 56]] as const) prop("tower", c, r, blue);
  prop("barracks", 15, 45, blue);
  prop("house1", 5, 82, blue);
  for (const [c, r] of [[4, 60], [6, 59]] as const) prop("feedTrough", c, r, { fixed: true });
  for (const [c, r] of [[6, 48], [18, 85]] as const) prop("skullSpike", c, r);
  who("rampartBull", 10, 60);
  t.bosses.push({ name: "The Rampart Boar", area: "burg", col: 10, row: 60 });

  // On the court from the Ramparts' walk, before the fog.
  const notes: Note[] = [{ at: { col: 6, row: 46 }, text: "Boar ahead. Let it meet the stone." }];
  const exits: AreaExit[] = [{ to: "burg", name: "The Ladder", kind: "shortcut", at: { col: 4, row: 70 }, opens: "ladderDown", guard: "rampartBull" }];
  const districts: District[] = [
    { name: "The Bull's Wall", at: { col: 10, row: 60 }, palette: [5, 4, 3], gloom: true, dress: "greyfall", decor: 0.3, box: { x: 2, y: 50, w: 20, h: 35 } },
    { name: "The Bull's Gate", at: { col: 9, row: 46 }, levels: [3], palette: [2], dress: "greyfall", decor: 0.3 },
    { name: "The Gun Bridge", at: { col: 17, row: 87 }, levels: [3], palette: [2], dress: "greyfall", decor: 0.3 },
  ];
  const tier = t.finish({}, [{ col: 9, row: 46 }]);
  // Past the boar's line its charges crack the wall: the outer lane drops away down the run to the Gun Bridge, three
  // lanes become two, but for the stones beside where it stands. Where a gun's bastion holds the outer lane, the inner
  // one goes instead.
  const has = (c: number, r: number): boolean => core.has(`${c},${r}`);
  // Not beside a bastion: the lane by it is all that joins it to the wall.
  const on = (c: number, r: number): boolean => wall.has(`${c},${r}`);
  const fall: Cell[] = [];
  const rows = new Map<number, Cell[]>();
  for (const k of core) {
    const [c, r] = k.split(",").map(Number) as [number, number];
    if (r < 52 || r > 81 || Math.max(Math.abs(c - 10), Math.abs(r - 60)) <= 2) continue;
    if (!on(c + 1, r) && has(c - 1, r) && has(c - 2, r)) fall.push({ col: c, row: r });
    else if (!on(c - 1, r) && has(c + 1, r) && has(c + 2, r)) rows.set(r, [...(rows.get(r) ?? []), { col: c, row: r }]);
  }
  for (const [r, inner] of rows) if (!fall.some((f) => f.row === r)) fall.push(...inner);
  const arena = { boss: "rampartBull", gate: [], inside: { col: 10, row: 60 }, shifts: [{ at: 0.6, fall, hurt: 20, say: "The wall cracks" }] };
  const m: AreaMap = { ...tier, area: "burg", entry: { col: 9, row: 46 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
  stands(m, [[6, 44], [12, 47], [4, 58], [13, 57.6], [13.6, 65], [13, 79]]);
  return m;
}

/**
 * The Belfry, after Dark Souls' Bell Gargoyles: the Chapel Ward's boss room, over its bell roof. The bell loft on top of the
 * Chapel Ward's tower, in off the Bell Stair at its east side and out by the Postern stair at its west, the Stone
 * Warden squatting under the bell: cramped round the bell's timber frame, a turret at each back corner.
 */
function belfry(): AreaMap {
  const rng = makeRng("area:belfry");
  const t = tierBuilder("surface", rng, { cols: 30, rows: 22 });
  const { prop, who } = t;
  const blue = { color: "blue" } as const;

  // The loft's floor, broken off ragged where the roof came in; a turret raised on its own stump at each back corner.
  t.blob("burg", 15, 11, 9, 6);
  t.blob("burg", 8, 6, 3, 3);
  t.blob("burg", 22, 6, 3, 3);
  t.ground("burg", 18, 5, 2, 3);
  t.shape(2, 8, 6, 2.5, 2, 0.3);
  t.shape(2, 22, 5, 2.5, 2, 0.3);
  edgeWay(t, { col: 23, row: 11 }, { col: 28, row: 11 });
  edgeWay(t, { col: 6, row: 11 }, { col: 1, row: 11 });
  const raised = nearRaised(t);
  fray(t, "belfry:rim", 0.2, -0.3, (c, r) => raised.has(`${c},${r}`) || t.roadSet.has(`${c},${r}`));
  t.fences.push({ col: 12, row: 7, w: 5, h: 3 });
  for (const [c, r, scale] of [[13, 8, 1], [14.3, 8.2, 1.4], [15, 7.9, 0.9]] as const) prop("rock", c, r, { fixed: true, scale });
  for (const c of [8, 22]) prop("tower", c, 5, { ...blue, fixed: true });
  // What the roof dropped: its stones and the frame's spare timbers, heaped at the rim.
  for (const [c, r] of [[8, 14], [21, 14], [11, 16], [19, 16]] as const) prop("rock", c, r);
  for (const [c, r] of [[7, 10], [23, 8]] as const) prop("logPile", c, r);
  for (const [c, r] of [[9, 14], [20, 15]] as const) prop("bones", c, r);
  who("stoneWarden", 14, 13);
  t.bosses.push({ name: "The Stone Warden", area: "burg", col: 14, row: 13 });

  // Off the stair's head and the fog, so E at either goes on.
  const notes: Note[] = [{ at: { col: 27, row: 13 }, text: "Ring, and the stone sleeps. Try the joints." }];
  const exits: AreaExit[] = [
    { to: "burg", name: "The Bell Stair", kind: "open", at: { col: 28, row: 11 } },
    { to: "emberwood", name: "The Postern", kind: "gate", at: { col: 3, row: 11 }, guard: "stoneWarden", held: true },
  ];
  const districts: District[] = [
    { name: "The Bell Loft", at: { col: 14, row: 11 }, palette: [5, 3, 2], dress: "barrowmoor", decor: 0.6, box: { x: 5, y: 3, w: 19, h: 15 } },
    { name: "The Bell Stair", at: { col: 26, row: 11 }, palette: [3], dress: "harbour", decor: 0.3 },
    { name: "The Postern", at: { col: 2, row: 11 }, palette: [3], dress: "emberwood", decor: 0.3 },
  ];
  const tier = t.finish({}, [{ col: 27, row: 11 }]);
  // The warden's guard on the Postern holds the way on. When its mate wakes the bell comes down in its frame, still to be rung, and the roof's stones heap round its foot:
  // cover a dive breaks on.
  const rise = [{ col: 11, row: 12 }, { col: 12, row: 12 }, { col: 16, row: 12 }, { col: 17, row: 12 }, { col: 9, row: 9 }, { col: 19, row: 9 }];
  const arena = { boss: "stoneWarden", gate: [], inside: { col: 14, row: 11 }, bell: { col: 14, row: 8 }, shifts: [{ at: 0.5, rise, hurt: 16, say: "The bell falls" }] };
  return { ...tier, area: "burg", entry: { col: 27, row: 11 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The Ember Hollow, Emberwood's north end: a floor of ash in the burning pines, ringed by the goblins' fires, pinched
 * at its waist into two lobes, stands of pine and a knoll left standing to break the Ember Bull's rushes; in by the Ash
 * Road at its south gap, out by the gnomes' Crag Stair at its north. Built on its own grid and grown onto the wood.
 */
function emberHollow(): AreaMap {
  // Its seed from when it was an area of its own, so it is laid as it was.
  const rng = makeRng("area:trollpit");
  const t = tierBuilder("surface", rng, { cols: 60, rows: 46 });
  const { prop, who } = t;

  t.ground("emberwood", 2, 2, 56, 42);
  edgeWay(t, { col: 30, row: 38 }, { col: 30, row: 44 });
  edgeWay(t, { col: 30, row: 6 }, { col: 30, row: 1 });
  const hollow = { col: 30, row: 22, rx: 18, ry: 13 };
  const ragged = noise("trollpit:hollow", 3);
  const jag = noise("trollpit:jag", 2);
  const sway = noise("trollpit:sway", 2);
  // Stands of pine left in the hollow, a rush broken on each, and the rim's pines pressing in at its middle.
  const stands = [[21, 17, 4, 2.6], [39, 28, 4, 2.6], [22, 28, 3, 2], [12, 22, 8, 2.8], [48, 22, 8, 2.8]] as const;
  // The pines wall all but the hollow and the road through it.
  // The roads in and out wander through the pines, straight only at the map's edge where they leave it.
  const bend = (r: number) => (r <= 3 || r >= 42 ? 0 : Math.round(Math.sin(r * 0.55) * 1.6));
  // The hollow's own ellipse rounds its ends: a cut at fixed rows would rule them. Each tile is read a couple of
  // tiles off where it is, so the long flanks and the stands' flat crowns wander, and the road's verge with them.
  const open = (c0: number, r0: number): boolean => {
    // Skewed reads: noise() barely changes from one row to the next, which would leave the flanks ruled.
    const [c, r] = [c0 + jag(c0 + r0 * 3, r0) * 3, r0 + sway(c0, r0 + c0 * 3) * 2.5];
    return ((r < 14 || r > 30) && Math.abs(c - 30 - bend(r0)) <= 1.5) ||
      (((c - hollow.col) / hollow.rx) ** 2 + ((r - hollow.row) / hollow.ry) ** 2 < 1 + ragged(c, r) * 0.3 &&
        stands.every(([x, y, rx, ry]) => ((c - x) / rx) ** 2 + ((r - y) / ry) ** 2 > 1 + ragged(c, r) * 0.1));
  };
  // A knoll of ash at the north-east, its stairs found at its flanks: no rush climbs it.
  t.shape(2, 37, 14, 4, 2.5, 0.35);

  prop("bones", 36, 25);
  // The goblins who keep the bull: their huts and woodpiles on the rim, their spikes, and the vents glowing in the ash.
  for (const [c, r] of [[17, 13], [44, 29]] as const) prop("goblinHut", c, r);
  for (const [c, r] of [[20, 12], [40, 30], [15, 27]] as const) prop("woodPile", c, r);
  for (const [c, r] of [[24, 11], [36, 11], [18, 30], [43, 13]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[25, 21], [35, 18], [33, 29]] as const) prop("flame", c, r);
  for (const [c, r] of [[14, 18], [46, 26], [27, 19], [33, 25], [24, 25], [41, 21], [31, 14], [28, 31]] as const) prop("steam", c, r);
  // A dead pine alone mid-floor, south of where he waits: the nearest thing to break a rush on.
  prop("deadTree", 29, 26, { scale: 0.7, fixed: true });
  who("minotaur", 30, 21, { to: { col: 34, row: 23 } });
  t.bosses.push({ name: "The Ember Bull", area: "emberwood", col: 30, row: 21 });

  // Down the road from the fog, so E at the fog goes through it.
  const notes: Note[] = [{ at: { col: 31, row: 44 }, text: "Let him pass. Then strike. Be wary of ash." }];
  const exits: AreaExit[] = [{ to: "crags", name: "Crag Stair", kind: "open", at: { col: 30, row: 1 }, guard: "minotaur" }];
  const districts: District[] = [
    // Down to the road just past the fog, so a step through it is a step into the room.
    { name: "The Ember Hollow", at: { col: 30, row: 22 }, palette: [4], gloom: true, dress: "greyfall", decor: 1.5, box: { x: 10, y: 8, w: 41, h: 30 } },
    { name: "The Ash Road", at: { col: 30, row: 40 }, levels: [1], palette: [3], dress: "emberwood", decor: 1 },
    { name: "The Crag Stair", at: { col: 30, row: 4 }, levels: [1], palette: [3], dress: "crags", decor: 1 },
  ];
  const tier = t.finish({}, [{ col: 30, row: 42 }], open);
  // The bull's guard on the Crag Stair holds the way on. When he bellows a burning pine comes down off the east rim across the waist: less floor, one more wall.
  const rise = Array.from({ length: 4 }, (_, i) => ({ col: 36 + i, row: 22 }));
  const arena = { boss: "minotaur", gate: [], inside: { col: 30, row: 22 }, shifts: [{ at: 0.5, rise, hurt: 18, say: "The pines burn" }] };
  return { ...tier, area: "emberwood", entry: { col: 30, row: 42 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The King's Barrow: a boss room of its own, under the moor. The throne hall inside the greatest of the barrows,
 * round under its dome on a ring of pillars, the Barrow King risen off his throne in the middle; in by the Barrow
 * Cave's lift at its south, out by the King's Stair east and down into the Deeps.
 */
function barrow(): AreaMap {
  const rng = makeRng("area:barrow");
  const t = tierBuilder("below", rng, { cols: 50, rows: 36 });
  const { prop, who } = t;

  t.blob("barrow", 25, 17, 13, 9);
  // Up from the cave's lift the way bends worn through the rock; out east the King's Stair runs past the alcoves of his dead.
  burrow(t, "barrow", [[25, 25], [23, 29], [26, 31], [25, 33]]);
  passage(t, rng, "barrow", [[37, 17], [49, 17]]);
  chamber(t, "barrow", 44, 17, 4, 4);
  openEdge(t, t.grid[0]!.length - 1, 17);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    t.pillar(Math.round(25 + Math.cos(a) * 8), Math.round(17 + Math.sin(a) * 5.5), 2, 1);
  }
  for (const [c, r] of [[14, 13], [36, 13], [14, 21], [36, 21], [20, 9], [30, 9], [20, 25], [30, 25]] as const) prop("sconce", c, r);
  for (const [c, r] of [[22, 10], [28, 10]] as const) prop("skullSpike", c, r);
  for (const [c, r] of [[21, 20], [30, 15], [26, 22]] as const) prop("bones", c, r);
  who("barrowKing", 25, 16);
  // The grave totems round the hall: while one stands, no blade bites the king.
  for (const [c, r] of [[25, 10], [16, 21], [34, 21]] as const) who("graveTotem", c, r);
  t.fires.push({ col: 44, row: 17, name: "The King's Stair" });
  t.bosses.push({ name: "The Barrow King", area: "barrow", col: 25, row: 16 });

  const notes: Note[] = [{ at: { col: 26, row: 32 }, text: "The King's stones first. The dead will raise them again." }];
  const exits: AreaExit[] = [
    { to: "barrowmoor", name: "Barrow Cave", kind: "lift", at: { col: 25, row: 33 } },
    { to: "deeps", name: "The King's Stair", kind: "open", at: { col: 48, row: 17 }, guard: "barrowKing" },
  ];
  const districts: District[] = [
    { name: "The King's Barrow", at: { col: 25, row: 17 }, palette: [5, 4], dress: "barrowmoor", box: { x: 10, y: 6, w: 30, h: 24 } },
    { name: "The Barrow Cave", at: { col: 25, row: 32 }, palette: [4], dress: "deeps" },
    { name: "The King's Stair", at: { col: 45, row: 17 }, palette: [4], dress: "deeps" },
  ];
  const tier = stone(t.finish({}, [{ col: 25, row: 32 }]));
  // No fog: the whole land is the arena, walked straight into; the king's guard on the King's Stair holds the way on.
  // At his line four graves inside the pillars open under the floor, the hall's straight ways broken.
  const fall = [[20, 14], [21, 14], [29, 14], [30, 14], [19, 22], [20, 22], [30, 21], [31, 21]].map(([col, row]) => ({ col: col!, row: row! }));
  const arena = { boss: "barrowKing", gate: [], inside: { col: 25, row: 17 }, shifts: [{ at: 0.66, fall, hurt: 14, say: "The graves open" }] };
  return { ...tier, area: "barrow", entry: { col: 25, row: 32 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The Weaver's Web: a boss room of its own under the Deeps, a land apart. A cavern strung between stalagmites, in from
 * the Deeps' bottom at its north and out by the Sinking Stair at its south, down to the Drowned Hollow.
 */
function web(): AreaMap {
  const rng = makeRng("area:web");
  const t = tierBuilder("below", rng, { cols: 60, rows: 44 });
  const { prop, who } = t;

  // A ring of hollows round the web floor she hangs over: the landing north, a hollow each side, the stair's mouth south.
  for (const [cx, cy, rx, ry] of [[30, 14, 9, 3.5], [19, 24, 7, 5.5], [41, 24, 7, 5.5], [30, 32, 7, 3], [30, 23, 5, 3.5]] as const) chamber(t, "web", cx, cy, rx, ry);
  burrow(t, "web", [[24, 15], [19, 20]]);
  burrow(t, "web", [[36, 15], [41, 20]]);
  burrow(t, "web", [[20, 29], [25, 32]]);
  burrow(t, "web", [[40, 29], [35, 32]]);
  erode(t, "web");
  // Down from the Deeps and on to the Sinking Stair, both worn bending through the rock, straight only at the map's edge.
  tunnel(t, [[30, 2], [30, 4]]);
  burrow(t, "web", [[30, 4], [28, 7], [31, 11]], 1.5);
  burrow(t, "web", [[30, 34], [32, 37], [30, 40]], 1.5);
  tunnel(t, [[30, 40], [30, 42]]);
  // Stalagmites in each hollow, every leap and pounce broken on them, and a shelf of rock up out of each side hollow.
  for (const [c, r] of [[26, 14], [34, 14], [17, 22], [22, 27], [43, 27], [39, 21], [27, 31], [33, 31]] as const) t.pillar(c, r, 1, 1);
  t.shape(2, 16, 26, 3, 2, 0.3);
  t.shape(2, 44, 22, 3, 2, 0.3);
  prop("bones", 26, 29);
  for (const [c, r] of [[29, 4], [29, 39]] as const) prop("sconce", c, r);
  // What fell in, sucked dry, round the hollows' walls; the gold she keeps as she keeps anything, up on her shelves.
  for (const [c, r] of [[22, 13], [37, 13], [15, 20], [45, 26], [19, 30], [40, 30], [24, 33], [36, 33], [13, 23], [47, 25]] as const) prop("bones", c, r);
  for (const [c, r] of [[15, 25], [44, 21], [21, 16], [39, 16]] as const) prop("goldStone", c, r);
  who("weaver", 30, 23, { scale: 2.2 });
  t.bosses.push({ name: "The Weaver", area: "web", col: 30, row: 23 });

  const notes: Note[] = [{ at: { col: 31, row: 6 }, text: "Be wary of a taut thread." }];
  const exits: AreaExit[] = [
    { to: "deeps", name: "The Web", kind: "open", at: { col: 30, row: 3 } },
    { to: "hollow", name: "Sinking Stair", kind: "open", at: { col: 30, row: 42 }, guard: "weaver" },
  ];
  const districts: District[] = [
    { name: "The Weaver's Web", at: { col: 30, row: 22 }, palette: [5], dress: "deeps", box: { x: 10, y: 8, w: 41, h: 28 } },
    { name: "The Deeps' Floor", at: { col: 30, row: 4 }, palette: [5], dress: "deeps" },
    { name: "Sinking Stair", at: { col: 30, row: 40 }, palette: [4], dress: "hollow" },
  ];
  const tier = stone(t.finish({}, [{ col: 30, row: 5 }]));
  // Past her line the web floor gives under her, the hollows round it left: no leap of hers crosses the hole.
  const fall: Cell[] = [];
  for (let r = 25; r <= 27; r++) for (let c = 26; c <= 34; c++) if (((c - 30) / 3.6) ** 2 + ((r - 25.5) / 2) ** 2 <= 1 && tier.island.rows[r]![c] === ".") fall.push({ col: c, row: r });
  const arena = { boss: "weaver", gate: [], inside: { col: 30, row: 16 }, shifts: [{ at: 0.4, fall, hurt: 16, say: "The silk tears" }] };
  return { ...tier, area: "web", entry: { col: 30, row: 5 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The Shell Isle: the Shell Below's room of its own, an isle in a lake under the fen, a land apart. Over the causeway
 * from the Drowned Hollow, the stone trees on the isle, the turtle asleep in the middle of it; past it the Shell
 * Stair up to the Fen, the one way back up from the bottom of the world.
 */
function shellisle(): AreaMap {
  const rng = makeRng("area:shellisle");
  const t = tierBuilder("below", rng, { cols: 64, rows: 48 });
  const { prop, who } = t;

  t.blob("shellisle", 34, 24, 27, 19);
  lake(t, 34, 24, 23, 16);
  t.blob("shellisle", 34, 24, 13, 9);
  // Rock standing up out of the lake, no shore to it, so the finisher leaves it stone.
  for (const [c, r] of [[17, 14], [50, 15], [47, 33], [21, 34], [26, 11]] as const) t.blob("shellisle", c, r, 1, 1);
  // The causeway in off the Hollow's shore, kinked where it was laid out to the isle.
  t.bridge({ col: 1, row: 24 }, { col: 11, row: 24 }, 3);
  t.bridge({ col: 11, row: 24 }, { col: 22, row: 22 }, 3);
  openEdge(t, 0, 24);
  t.bridge({ col: 34, row: 15 }, { col: 34, row: 8 }, 3);
  t.blob("shellisle", 34, 6, 4, 3);
  for (const [c, r] of [[27, 20], [41, 20], [28, 29], [40, 29]] as const) prop("deadTree", c, r, { scale: 0.55 });
  for (const [c, r] of [[31, 27], [38, 22]] as const) prop("goldStone", c, r);
  // The Pilgrims' candles, in a ring round the sleeper and either side of the causeway's landing.
  for (const [c, r] of [[22, 22], [23, 25], [31, 18], [37, 18], [42, 22], [41, 26], [37, 29], [32, 29]] as const) prop("sconce", c, r);
  // What came looking for the gold before: a fishers' boat wrecked off the west shore, their bones on the isle.
  prop("boat", 15, 30, { flip: true });
  for (const [c, r] of [[30, 21], [38, 27], [34, 28], [37, 20]] as const) prop("bones", c, r, { fixed: true });
  for (const [c, r] of [[20, 16], [49, 21], [29, 35], [42, 34], [15, 20]] as const) prop("waterRock", c, r, { fixed: true });
  t.fires.push({ col: 9, row: 24, name: "The Causeway" });
  who("shellBelow", 34, 24, { scale: 1.3 });
  t.bosses.push({ name: "The Shell Below", area: "shellisle", col: 34, row: 24 });

  const notes: Note[] = [{ at: { col: 6, row: 23 }, text: "When it spins, seek a stone tree." }];
  const exits: AreaExit[] = [
    { to: "hollow", name: "The Shell", kind: "open", at: { col: 1, row: 24 } },
    { to: "fen", name: "The Shell Stair", kind: "lift", at: { col: 34, row: 5 }, guard: "shellBelow" },
  ];
  const districts: District[] = [
    { name: "The Shell Isle", at: { col: 34, row: 24 }, palette: [5, 3], dress: "hollow", box: { x: 19, y: 13, w: 31, h: 22 } },
    { name: "The Causeway", at: { col: 8, row: 24 }, palette: [4], dress: "hollow" },
    { name: "The Shell Stair", at: { col: 34, row: 6 }, palette: [4], dress: "undercroft" },
  ];
  const tier = stone(t.finish({}, [{ col: 4, row: 24 }]));
  // Past its line the lake rises over the isle's rim, two tiles deep, all but the causeway's and the stair's landings:
  // less isle to stand on, and the water nearer for every spin to end in.
  const [rows, solid] = [tier.island.rows, solidCells(tier)];
  const wet = (c: number, r: number) => [-2, -1, 0, 1, 2].some((dr) => [-2, -1, 0, 1, 2].some((dc) => rows[r + dr]?.[c + dc] === "~"));
  const fall: Cell[] = [];
  for (let r = 16; r <= 33; r++)
    for (let c = 21; c <= 48; c++)
      if (rows[r]![c] === "." && wet(c, r) && !solid.has(`${c},${r}`) && !(r >= 22 && r <= 26 && c <= 27) && !(c >= 31 && c <= 37 && r <= 18)) fall.push({ col: c, row: r });
  const arena = { boss: "shellBelow", gate: [], inside: { col: 34, row: 24 }, shifts: [{ at: 0.6, fall, hurt: 12, say: "The lake rises" }] };
  return { ...tier, area: "shellisle", entry: { col: 4, row: 24 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The Grey Keep's hall: the Grey Warlord's room of its own, a land apart. In off the Greyfall's crown at the hall's
 * south door, down the nave between the black towers, to the dais with the throne he does not sit in; behind it the
 * Throne Stair up to the Throne Isle in the sky.
 */
function throne(): AreaMap {
  const rng = makeRng("area:throne");
  const t = tierBuilder("surface", rng, { cols: 64, rows: 44 });
  const { prop, who } = t;
  const black = { color: "black" } as const;

  // The nave, an alcove bulging off each side of it, the door court at its foot and the dais at its head: no wall of
  // the hall runs straight, the woods having taken its outer walls.
  t.blob("throne", 32, 23, 22, 11);
  t.blob("throne", 11, 23, 5, 6);
  t.blob("throne", 53, 23, 5, 6);
  t.blob("throne", 49, 20, 3, 3);
  t.blob("throne", 15, 20, 3, 3);
  t.blob("throne", 32, 34, 8, 5);
  t.blob("throne", 32, 9, 14, 6);
  t.shape(2, 32, 8, 11, 4, 0.35);
  t.stair(2, 44, 10, "R");
  // The woods grown in at the dais's shoulders, so the way up from the nave narrows between them.
  for (const c of [22, 42]) (t.blob("throne", c, 13, 3, 2), t.grove(c, 13, 2.5, 1.6, 0.85));
  // A gallery stands in each alcove over the nave, and the woods have broken in at the hall's four corners.
  for (const c of [10, 54]) t.shape(2, c, 22, 4.5, 3.5, 0.35);
  for (const [c, r, rx, ry] of [[15.5, 15.5, 4.5, 2.2], [50, 15.5, 4, 2.2], [18.5, 31.5, 5.5, 2.6], [45.5, 31.5, 5.5, 2.6]] as const) t.grove(c, r, rx, ry, 1);
  edgeWay(t, { col: 32, row: 37 }, { col: 32, row: 42 });
  t.road([32, 42], [32, 14]);
  for (const r of [18, 28]) for (const c of [14, 23, 41, 50]) prop("tower", c, r, { ...black, fixed: true });
  prop("castle", 32, 7, { ...black, fixed: true });
  // Lanterns in pairs up the nave, the Grey's long dead heaped in the alcoves and under the dais.
  for (const r of [16, 24, 32]) for (const c of [29, 35]) prop("sconce", c, r);
  for (const [c, r] of [[24, 12], [40, 12], [17, 20], [47, 20], [17, 25], [47, 25]] as const) prop("skullSpike", c, r);
  // His avenue: the Grey's dead staked in two lines up to the dais, and the trunks that split the floor behind them.
  for (const r of [15, 18, 21, 24, 27, 30]) for (const c of [26, 38]) prop("skullSpike", c, r, { fixed: true });
  for (const [c, r, scale] of [[21, 23, 1.2], [43, 22, 1], [24, 32, 0.8], [39, 33, 1.1]] as const) prop("deadTree", c, r, { fixed: true, scale });
  for (const [c, r] of [[10, 22], [54, 22], [23, 30], [41, 30], [28, 22]] as const) prop("bones", c, r);
  who("warlord", 32, 21);
  t.bosses.push({ name: "The Grey Warlord", area: "throne", col: 32, row: 21 });

  const exits: AreaExit[] = [
    { to: "greyfall", name: "The Grey Keep", kind: "open", at: { col: 32, row: 42 } },
    { to: "gilded", name: "Throne Stair", kind: "lift", at: { col: 36, row: 9 }, guard: "warlord" },
  ];
  const districts: District[] = [
    { name: "The Grey Keep", at: { col: 32, row: 22 }, palette: [5, 4], gloom: true, dress: "greyfall", decor: 0.15, trees: 0, box: { x: 7, y: 4, w: 50, h: 35 } },
    { name: "The Keep Door", at: { col: 32, row: 40 }, levels: [1], palette: [4], dress: "greyfall", decor: 0.5 },
  ];
  const tier = t.finish({}, [{ col: 32, row: 40 }]);
  const notes: Note[] = [{ at: { col: 33, row: 39 }, text: "The sword is heavy by the throne. Step away to breathe." }];
  // At his line the vault comes down between each pair of towers, a tile's gap left by each: the nave closes in.
  const rise = [18, 28].flatMap((row) => [16, 43].flatMap((x) => Array.from({ length: 6 }, (_, i) => ({ col: x + i, row })))).filter((c) => tier.island.rows[c.row]![c.col] === ".");
  const arena = { boss: "warlord", gate: [], inside: { col: 32, row: 22 }, shifts: [{ at: 0.7, rise, hurt: 20, say: "The vault falls" }] };
  return { ...tier, area: "throne", entry: { col: 32, row: 40 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The Tinker Peak: Old Bamboo's room of its own, the rock's summit, a land apart. Up off the Crags' top step onto the
 * bamboo-ringed summit where the old panda sits, and past him the gnomes' crane, the Gnome Lift up into the clouds.
 */
function peak(): AreaMap {
  const rng = makeRng("area:peak");
  const t = tierBuilder("surface", rng, { cols: 56, rows: 44 });
  const { prop, who } = t;

  t.blob("peak", 28, 22, 18, 13);
  // The summit path winding up off the Crags, and the crane's landing a shelf of its own over the summit.
  for (const [cx, cy, rx, ry] of [[27, 36, 3, 2], [29, 39, 3, 2], [28, 7, 5, 4]] as const) t.blob("peak", cx, cy, rx, ry);
  edgeWay(t, { col: 28, row: 40 }, { col: 28, row: 42 });
  // Stands of bamboo his roll breaks on; a lookout of rock off the east rim and a lower ledge off the west, stairs at their flanks.
  for (const [cx, cy, rx, ry] of [[20, 17, 2.6, 1.6], [33, 15, 2.2, 1.4], [21, 28, 2.2, 1.6], [34, 28, 2.6, 1.6], [14, 22, 2, 2.4]] as const) t.grove(cx, cy, rx, ry, 1);
  t.shape(2, 40, 21, 3.5, 3, 0.35);
  t.shape(2, 22, 13, 3.5, 2.5, 0.7);
  prop("gnomeTower", 31, 6, { fixed: true });
  // The gnomes' winding gear by the crane: the old panda walked their wheel for bamboo.
  prop("gnomeHut", 25, 8);
  for (const [c, r] of [[33, 9], [24, 11]] as const) prop("logPile", c, r);
  prop("woodPile", 32, 11);
  for (const [c, r] of [[17, 25], [38, 13], [25, 32], [39, 30]] as const) prop("stump", c, r);
  // Round the rim, the bamboo he cut and left, the scrub, the crane's spare timber and tools.
  for (const [c, r] of [[16, 30], [43, 19], [36, 32]] as const) prop("stump", c, r);
  for (const [c, r] of [[13, 18], [44, 26], [12, 25], [42, 15]] as const) prop("bush", c, r);
  for (const [c, r, art] of [[29, 8, "logStack"], [27, 9, "tools"], [14, 15, "woodPile"]] as const) prop(art, c, r);
  who("oldBamboo", 28, 22);
  t.bosses.push({ name: "Old Bamboo", area: "peak", col: 28, row: 22 });

  const notes: Note[] = [{ at: { col: 29, row: 39 }, text: "Do not let him finish his dinner." }];
  const exits: AreaExit[] = [
    { to: "crags", name: "The Tinker Peak", kind: "open", at: { col: 28, row: 42 } },
    { to: "gilded", name: "Gnome Lift", kind: "lift", at: { col: 28, row: 6 }, guard: "oldBamboo" },
  ];
  const districts: District[] = [
    { name: "The Tinker Peak", at: { col: 28, row: 22 }, palette: [2], dress: "crags", decor: 1, box: { x: 9, y: 10, w: 38, h: 25 } },
    { name: "The Crane", at: { col: 28, row: 6 }, palette: [2], dress: "crags", decor: 0.5 },
    { name: "The Summit Path", at: { col: 28, row: 38 }, palette: [2], dress: "crags", decor: 1 },
  ];
  const tier = t.finish({}, [{ col: 28, row: 38 }]);
  const arena = { boss: "oldBamboo", gate: [], inside: { col: 28, row: 22 } };
  return { ...tier, area: "peak", entry: { col: 28, row: 38 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/**
 * The Sun Hall: the Sun Sentinel's room of its own, hung in the sky between Sunhold and the Throne Isle, a
 * land apart. In over the west bridge from the city's crown, the hall of gold between its two rows of towers, the
 * Sentinel behind its shield; out over the Gilded Span to the Throne Isle, its key in hand.
 */
function sunhall(): AreaMap {
  const rng = makeRng("area:sunhall");
  const t = tierBuilder("sky", rng, { cols: 64, rows: 30 });
  const { prop, who } = t;
  const gold = { color: "yellow" } as const;

  // The outer courts hang away from the treasury. Leave a full dodge lane around each plinth.
  t.blob("sunhall", 11, 15, 6, 6);
  t.blob("sunhall", 34, 15, 15, 10);
  t.blob("sunhall", 55, 15, 5, 5);
  for (const [left, right] of [[1, 8], [15, 22], [46, 53], [57, 62]] as const)
    t.bridge({ col: left, row: 15 }, { col: right, row: 15 }, 4);
  t.road([1, 15], [62, 15]);
  t.ground("sunhall", 23, 6, 23, 15);
  // Two ways onto the gallery, both clear of the south bays when the floor falls.
  stamp(t, [
    "......#########......",
    "...###############...",
    "..#################..",
    "..#####..###..#####..",
    ".<#####.......#####>.",
  ], 24, 7);
  for (const c of [25, 40]) stamp(t, [".###.", ".###.", "<###>"], c, 15);
  // The isles' rims frayed, the spans and the road never cut, clear of the gallery and the plinths.
  const raised = nearRaised(t);
  fray(t, "sunhall:rim", -0.1, -0.3, (c, r) => raised.has(`${c},${r}`) || t.paths.has(`${c},${r}`) || t.roadSet.has(`${c},${r}`));
  // The rear pair sit a row beyond the stair feet, with a ledge behind each base.
  for (const c of [23, 45]) {
    t.ground("sunhall", c - 1, 21, 3, 2);
    for (const r of [11, 21]) prop("tower", c, r, { ...gold, fixed: true });
  }
  for (const [c, r] of [[8, 12], [8, 18], [57, 12], [57, 18]] as const) prop("sconce", c, r);
  for (const [c, r] of [[12, 13], [27, 9], [31, 8], [36, 8], [41, 9], [42, 16]] as const) prop("goldStone", c, r);
  for (const c of [10, 55]) for (const r of [12, 18]) prop("tower", c, r, gold);
  t.fires.push({ col: 12, row: 17 });
  who("sunSentinel", 32, 15);
  t.bosses.push({ name: "The Sun Sentinel", area: "sunhall", col: 32, row: 15 });

  const notes: Note[] = [{ at: { col: 4, row: 14 }, text: "Three heavy blows for the shield. Or try behind." }];
  const exits: AreaExit[] = [
    { to: "gilded", name: "The Sun Hall", kind: "open", at: { col: 1, row: 15 } },
    { to: "gilded", name: "The Gilded Span", kind: "open", at: { col: 62, row: 15 }, guard: "sunSentinel" },
  ];
  const districts: District[] = [
    { name: "The Sun Hall", at: { col: 32, row: 15 }, palette: [1], dress: "gilded", decor: 0.8, box: { x: 18, y: 4, w: 33, h: 22 } },
    { name: "The West Bridge", at: { col: 4, row: 15 }, palette: [1], dress: "gilded" },
    { name: "The Gilded Span", at: { col: 59, row: 15 }, palette: [1], dress: "gilded" },
  ];
  const tier = t.finish({}, [{ col: 4, row: 15 }]);
  // When it throws its shield down the floor between the south towers drops away to the sky, three bays of it.
  const fall = [26, 32, 38].flatMap((x) => Array.from({ length: 20 }, (_, i) => ({ col: x + (i % 4), row: 19 + Math.floor(i / 4) }))).filter((c) => tier.island.rows[c.row]![c.col] === ".");
  const arena = { boss: "sunSentinel", gate: [], inside: { col: 32, row: 15 }, shifts: [{ at: 0.35, fall, hurt: 14, say: "The floor gives" }] };
  return { ...tier, area: "sunhall", entry: { col: 4, row: 15 }, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, arenas: [arena] };
}

/** Ground for `carved`: `rows` from `top` down, each its first and last column. */
function spans(ch: string, top: number, rows: readonly (readonly [number, number])[]): [number, number, string][] {
  return rows.flatMap(([a, b], i) => Array.from({ length: b - a + 1 }, (_, k): [number, number, string] => [a + k, top + i, ch]));
}

/** The hill a wall was built on: open water round the `on` districts turned to woods, two to five deep, a channel left
 *  before any other ground. */
function footed(m: AreaMap, on: readonly string[]): AreaMap {
  const deep = noise(`${m.area}:foot`, 4);
  const wall = (c: number, r: number): boolean => on.includes(m.districts[QUARTER.indexOf(m.districtAt[r]?.[c] ?? "-")]?.name ?? "");
  const near = (c: number, r: number, reach: number, is: (x: number, y: number) => boolean): boolean => {
    for (let y = r - 5; y <= r + 5; y++) for (let x = c - 5; x <= c + 5; x++) if (Math.hypot(x - c, y - r) <= reach && is(x, y)) return true;
    return false;
  };
  const cells: [number, number, string][] = [];
  m.island.rows.forEach((l, r) => [...l].forEach((ch, c) => {
    if (ch !== "~" || !near(c, r, 3.5 + deep(c, r) * 1.5, wall)) return;
    if (!near(c, r, 2, (x, y) => !"~T".includes(m.island.rows[y]?.[x] ?? "~") && !wall(x, y))) cells.push([c, r, "T"]);
  }));
  return carved(m, cells, on[0]!);
}

/** Trees and brush planted at `spots` on a finished map's own ground, no two alike: an old giant alone, a loose few, a
 *  crooked line, a thicket, a dead trunk with saplings come up round it. `dead` ground grows only the trunk. Nothing goes
 *  off the spot's own table, or where it would stand on or draw over a stair, a building, a note, a fire, folk or a way
 *  out. */
function stands(m: AreaMap, spots: readonly (readonly [number, number])[], dead = false): void {
  const rows = m.island.rows;
  const kept: Cell[] = [...m.fires, ...m.dwellers, ...m.dwellers.flatMap((d) => d.to ?? []), ...(m.notes ?? []).map((n) => n.at), ...m.exits.map((e) => e.at)];
  spots.forEach(([col, row], i) => {
    const rng = makeRng(`${m.area}:stand:${col}:${row}`);
    const ground = rows[Math.round(row)]?.[Math.round(col)];
    const plant = (art: string, dc: number, dr: number, scale: number): void => {
      const [c, r] = [col + dc, row + dr];
      const y = Math.round(r);
      if ([-0.45, 0, 0.45].some((k) => rows[y]?.[Math.round(c + k)] !== ground)) return;
      // A canopy covers the rows over its trunk.
      const high = art === "tree" ? 2.6 * scale : 1.4;
      const over = (at: Cell): boolean => Math.abs(at.col - c) < 1.6 && at.row < r + 1.2 && at.row > r - high;
      for (let k = y - Math.ceil(high); k <= y + 1; k++) for (let x = Math.round(c) - 1; x <= Math.round(c) + 1; x++) if ("<>[]{}()".includes(rows[k]?.[x] ?? "~")) return;
      if (kept.some((k) => over(k) || Math.hypot(k.col - c, k.row - r) < 1.6) || m.props.some((p) => /tower|house|barracks|castle|monastery/i.test(p.art) && over(p)) || m.props.some((p) => Math.hypot(p.col - c, p.row - r) < (art === "bush" || p.art === "bush" ? 0.7 : 1.1))) return;
      m.props.push({ art, col: c, row: r, scale, fixed: true });
    };
    const round = (art: string, n: number, near: number, far: number, small: number, big: number): void => {
      for (let k = 0; k < n; k++) {
        const [a, d] = [rng.next() * Math.PI * 2, near + rng.next() * (far - near)];
        plant(art, Math.cos(a) * d, Math.sin(a) * d * 0.8, small + rng.next() * (big - small));
      }
    };
    const kind = dead ? 4 : (i * 2 + Math.floor(rng.next() * 2)) % 5;
    if (kind === 0) (plant("tree", 0, 0, 1.6 + rng.next() * 0.3), round("bush", 2 + Math.floor(rng.next() * 3), 1, 2.4, 0.7, 1.2));
    if (kind === 1) (round("tree", 4, 0.4, 2.4, 0.8, 1.4), round("bush", 3, 0.8, 2.6, 0.7, 1.1));
    if (kind === 2) {
      const lean = rng.next() * 1.6 - 0.8;
      for (let k = 0; k < 4; k++) plant("tree", k * 1.3 - 2 + rng.next() * 0.5, k * lean * 0.6 + rng.next() * 0.7, 0.75 + rng.next() * 0.6);
      round("bush", 2, 1, 2.4, 0.8, 1.2);
    }
    if (kind === 3) (round("bush", 6, 0, 1.9, 0.7, 1.4), plant("tree", rng.next() - 0.5, -0.8, 0.9 + rng.next() * 0.4), round("rock", 2, 1.2, 2.4, 0.7, 1.2));
    if (kind === 4) (plant("deadTree", 0, 0, 0.8 + rng.next() * 0.3), round("tree", dead ? 0 : 2, 1.5, 2.6, 0.65, 0.9), round("bush", 3, 1.2, 2.6, 0.7, 1.1));
  });
}

/** A finished map's cells set by hand, each `[col, row, ground]`, open water out of every district, the rest in `district`. */
function carved(m: AreaMap, cells: readonly (readonly [number, number, string])[], district: string): AreaMap {
  const [rows, area, quarter] = [m.island.rows, m.areaAt, m.districtAt].map((g) => g.map((l) => [...l]));
  const code = m.areaAt.join("").replace(/-/g, "")[0]!;
  const d = QUARTER[m.districts.findIndex((x) => x.name === district)]!;
  for (const [c, r, ch] of cells) [rows![r]![c], area![r]![c], quarter![r]![c]] = [ch, ch === "~" ? "-" : code, ch === "~" ? "-" : d];
  const join = (g: string[][]): string[] => g.map((l) => l.join(""));
  return { ...m, island: { ...m.island, rows: join(rows!) }, areaAt: join(area!), districtAt: join(quarter!) };
}

/** Woods ringed by higher ground stand on it rather than in a pit cut down to the lowland: on the first table they are
 *  its woods; higher, its ground with the trees on it. */
function rooted(m: AreaMap): AreaMap {
  const rows = m.island.rows.map((l) => [...l]);
  const props = [...m.props];
  const lv = (ch: string): number => Math.max(".#^45".indexOf(ch), " <[{(".indexOf(ch), " >]})".indexOf(ch));
  const seen = new Set<string>();
  rows.forEach((l, r) =>
    l.forEach((ch, c) => {
      if (ch !== "T" || seen.has(`${c},${r}`)) return;
      const clump: Cell[] = [{ col: c, row: r }];
      seen.add(`${c},${r}`);
      let floor = Infinity;
      for (let i = 0; i < clump.length; i++) {
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const [x, y] = [clump[i]!.col + dc, clump[i]!.row + dr];
          const n = rows[y]?.[x] ?? "~";
          if (n !== "T") floor = Math.min(floor, n === "~" || n === "%" ? 0 : lv(n));
          else if (!seen.has(`${x},${y}`)) (seen.add(`${x},${y}`), clump.push({ col: x, row: y }));
        }
      }
      if (floor < 1 || floor === Infinity) return;
      for (const t of clump) {
        rows[t.row]![t.col] = floor === 1 ? "%" : ".#^45"[floor]!;
        if (floor > 1) props.push({ art: "tree", col: t.col, row: t.row, fixed: true });
      }
    }),
  );
  return { ...m, island: { ...m.island, rows: rows.map((l) => l.join("")) }, props };
}

/** Highward's woods closed up, so a tree always means a wall and open grass a way: a clump under `least` tiles is cleared,
 *  and a tile of lowland nearly ringed by woods, or a gap one wide through them, grows over. Ground anything stands on
 *  is kept, and so is any tile whose loss would part the ground round it. */
function thickened(m: AreaMap, least = 6): AreaMap {
  const rows = m.island.rows.map((l) => [...l]);
  const kept = new Set<string>();
  const hold = (c: Cell, by = 1): void => {
    for (let dr = -by; dr <= by; dr++) for (let dc = -by; dc <= by; dc++) kept.add(`${Math.round(c.col) + dc},${Math.round(c.row) + dr}`);
  };
  for (const p of m.props) if (!["tree", "bush", "rock"].includes(p.art)) footprint(p, true).forEach((c) => hold(c, 0));
  for (const d of m.dwellers) [d, ...(d.to ? [d.to] : [])].forEach((c) => hold(c));
  for (const c of [...m.fires, ...m.exits.map((e) => e.at), ...(m.notes ?? []).map((n) => n.at)]) hold(c, 2);
  rows.forEach((l, r) => l.forEach((ch, c) => "<>[]{}()".includes(ch) && hold({ col: c, row: r }, 2)));
  const wood = (c: number, r: number): boolean => rows[r]?.[c] === "T";
  // Eight round, in order, so a run of open tiles among them is one way through.
  const ring = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const;
  // Closing this tile would draw the wood's edge on that side out in one straight line.
  const levels = (c: number, r: number, side: number): boolean => {
    if (wood(c, r + side)) return false;
    let n = 1;
    for (const d of [-1, 1]) for (let x = c + d; wood(x, r) && !wood(x, r + side); x += d) n++;
    return n > 8;
  };
  const seen = new Set<string>();
  rows.forEach((l, r) => l.forEach((_, c) => {
    if (!wood(c, r) || seen.has(`${c},${r}`)) return;
    const clump: Cell[] = [{ col: c, row: r }];
    seen.add(`${c},${r}`);
    for (let i = 0; i < clump.length; i++) for (const [dc, dr] of ring) {
      const [x, y] = [clump[i]!.col + dc, clump[i]!.row + dr];
      if (wood(x, y) && !seen.has(`${x},${y}`)) (seen.add(`${x},${y}`), clump.push({ col: x, row: y }));
    }
    if (clump.length < least) for (const t of clump) rows[t.row]![t.col] = ".";
  }));
  for (let pass = 0; pass < 4; pass++) rows.forEach((l, r) => l.forEach((ch, c) => {
    if (ch !== "." || kept.has(`${c},${r}`)) return;
    const trees = ring.map(([dc, dr]) => wood(c + dc, r + dr));
    const between = (trees[0] && trees[4]) || (trees[2] && trees[6]);
    if (trees.filter(Boolean).length < 6 && !between) return;
    if ([-1, 1].some((side) => levels(c, r, side))) return;
    // One run of open ground round it, or none: closing the tile parts nothing.
    const ways = ring.map(([dc, dr]) => "#^45.<>[]{}()".includes(rows[r + dr]?.[c + dc] ?? "~"));
    if (ways.filter((w, i) => w && !ways[(i + 7) % 8]).length <= 1) rows[r]![c] = "T";
  }));
  return { ...m, island: { ...m.island, rows: rows.map((l) => l.join("")) } };
}

/** Every house on ground that holds it, as the fitter seats an unpinned one: its own ground a tile round, no cliff face
 *  over the row behind it, its door on walkable ground, clear of every other prop, folk, fire, note and way. A house
 *  standing wrong moves to the nearest spot within two tiles that holds it, or is left out. */
function seated(m: AreaMap): AreaMap {
  const house = (p: AreaMap["props"][number]): boolean => /^house[123]$/.test(p.art);
  const taken = new Set<string>();
  const hold = (c: number, r: number): void => void taken.add(`${Math.round(c)},${Math.round(r)}`);
  for (const p of m.props) if (!house(p)) footprint(p, true).forEach((c) => hold(c.col, c.row));
  for (const d of m.dwellers) [d, ...(d.to ? [d.to] : [])].forEach((c) => hold(c.col, c.row));
  for (const c of [...m.fires, ...m.exits.map((e) => e.at), ...(m.notes ?? []).map((n) => n.at)]) hold(c.col, c.row);
  for (const f of m.fences) for (let r = f.row - 1; r <= f.row + f.h; r++) for (let c = f.col - 1; c <= f.col + f.w; c++) hold(c, r);
  const fits = (c: number, r: number): boolean => standsWell(m.island.rows, c, r, taken);
  const props = m.props.filter((p) => !house(p));
  for (const p of m.props.filter(house)) {
    const [c0, r0] = [Math.round(p.col), Math.round(p.row)];
    const spot = [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [0, 2], [2, 0], [-2, 0], [1, -1], [-1, -1], [2, 1], [-2, 1], [0, -2]]
      .map(([dc, dr]) => [c0 + dc!, r0 + dr!] as const)
      .find(([c, r]) => fits(c, r));
    if (!spot) continue;
    const [c, r] = spot;
    props.push({ ...p, col: p.col + c - c0, row: p.row + r - r0 });
    for (let dc = -1; dc <= 2; dc++) for (let dr = -2; dr <= 2; dr++) hold(c + dc, r + dr);
  }
  return { ...m, props };
}

/**
 * Highward, one hill: the Lower Burg; the Ramparts, its town wall along the north, up from the Burg's crest at the
 * Rampart Gate; the Bull's Wall, the wall's east run down the Burg's flank, fogged at both ends; the Gun Bridge off its
 * foot down to the Chapel Ward south-east of the Burg, the Belfry over the bell roof; west of the Burg the Keep, the
 * inner castle, its gate road two steps up off the Burg's, barred until the Ember Key is carried. The Ladder drops off
 * the wall to the Mill, the Sally Port from the Keep's lookout across to the wall's west tower.
 *
 * Each ward is drawn in its own builder cells; annex() lays a room's (0, 0) at the land's (dc, dr) and moves the land
 * down and right when either is negative, so a ward's cells here are its builder cells plus every shift after it. The
 * carves below are in this map's cells, the empty sea over it is cut last, and areaMap() then pads by 3 for play
 * cells: `pnpm area burg --where` prints both.
 */
function highward(): AreaMap {
  const fog = [...[8, 9, 10].map((col) => ({ col, row: 50 })), ...[86, 87, 88].map((row) => ({ col: 20, row }))];
  const ways = ["The Ladder", "The Sally Port"];
  const outer = annex(annex(burg(), lifted(ramparts(), 2), 2, -47, [], ways), lifted(bullwall(), 2), 91, -2, fog, ways);
  const belfryOn = annex(frayed(unframed(chapel())), belfry(), 40, -28, [10, 11, 12, 13].map((row) => ({ col: 24, row })));
  const ward = annex(outer, belfryOn, 121, 33, [], ways, { ward: "chapel", weight: 1.3 });
  const whole = annex(ward, frayed(unframed(keepArea())), -64, 38, [], ways, { ward: "keep", weight: 2.1 });
  // Each two-tile ramp needs one stair mark. Another mark below it paints over its foot.
  const [x, y] = [177, 86];
  const bridge: [number, number, string][] = [];
  for (let r = y - 4; r <= y + 9; r++) for (let c = x; c <= x + 9; c++) bridge.push([c, r, "~"]);
  for (let k = 0; k < 4; k++) {
    for (let r = y + k; r <= y + k + 2; r++) bridge.push([x + 2 * k, r, r === y + k + 1 ? ")}]>"[k]! : "4^#."[k]!]);
    for (let r = y + k; r <= y + k + 3; r++) bridge.push([x + 2 * k + 1, r, "4^#."[k]!]);
    for (const c of [x + 2 * k, x + 2 * k + 1]) bridge.push([c, y + k - 1, "4^#."[k]!]);
  }
  for (let r = y + 4; r <= y + 6; r++) for (const c of [x + 8, x + 9]) bridge.push([c, r, "."]);
  const gate: [number, number, string][] = [];
  for (let k = 0; k < 2; k++) {
    for (let r = 66 + k; r <= 68 + k; r++) gate.push([61 + 2 * k, r, r === 67 + k ? "]>"[k]! : "#."[k]!]);
    for (let r = 66 + k; r <= 69 + k; r++) gate.push([62 + 2 * k, r, "#."[k]!]);
  }
  for (let r = 62; r <= 65; r++) for (const c of [61, 62]) gate.push([c, r, "#"]);
  // The stair comes down into a court walled from the Keep's shelf round to the creek; the gate in its south wall is the
  // one way in, off a causeway along the water.
  for (let r = 64; r <= 69; r++) for (let c = r < 67 ? 63 : 65; c <= 66; c++) gate.push([c, r, "."]);
  gate.push(...spans("#", 62, [[63, 71], [63, 72]]), ...spans("#", 64, [[67, 72], [67, 71], [67, 70], [67, 70], [67, 71], [67, 71], [66, 71], [66, 70]]), ...spans("#", 70, [[60, 64], [60, 64]]));
  for (let r = 70; r <= 72; r++) gate.push([65, r, "."]);
  gate.push(...spans(".", 72, [[61, 72], [60, 72], [61, 72], [63, 72]]));
  // The Mill's landing under the Ladder's bastion.
  const landing: [number, number, string][] = [];
  for (let r = 72; r <= 76; r++) for (let c = 157; c <= 160; c++) landing.push([c, r, "."]);
  const m = rooted(carved(carved(carved(unframed(whole, false), bridge, "The Gun Bridge"), gate, "The Keep Gate"), landing, "The Mill"));
  const lock = { key: "minotaur", name: "Keep Gate", cells: [{ col: 65, row: 71 }] };
  // No odds and ends left lying on the ground: gold, bones, meat, logs, tools, ore.
  const litter = /^(goldStone|bones|meat|woodPile|logPile|logStack|tools|stump|ore\d)$/;
  const hill = seated({ ...thickened(m), props: m.props.filter((p) => !litter.test(p.art)), locks: [...(m.locks ?? []), lock] });
  for (const col of [61, 68]) hill.props.push({ art: "tower", color: "blue", col, row: 70, fixed: true });
  // The open sea over the wall cut away, two rows kept.
  const top = Math.max(0, hill.island.rows.findIndex((l) => /[^~]/.test(l)) - 2);
  // No paving anywhere: the hill is walked on its own ground.
  const city = shifted(hill, 0, -top, hill.island.rows[0]!.length, hill.island.rows.length - top);
  // The chapel roof drops three flights onto the open gallery outside the Warden's fog.
  const stair: [number, number, string][] = [];
  for (let r = 18; r <= 30; r++) for (let c = 208; c <= 210; c++) stair.push([c, r, "4"]);
  for (let i = 0; i < 3; i++) for (let r = 19 + i; r <= 23 + i; r++) {
    const edge = r === 20 + i ? "}]>"[i]! : "^#."[i]!;
    stair.push([211 + 2 * i, r, "4^#"[i]!], [212 + 2 * i, r, edge]);
  }
  stair.push([213, 19, "^"], [215, 20, "#"]);
  for (let c = 217; c <= 226; c++) {
    const bend = Math.round(3 * Math.sin((c - 217) * Math.PI / 37));
    for (let r = 22 + bend; r <= 24 + bend; r++) stair.push([c, r, "."]);
  }
  // The headland under the loft: the rest, then over the Keepers' watch or round its foot, and up to the Warden's yard.
  stair.push(
    ...spans(".", 5, [[252, 256], [251, 258], [251, 259], [250, 260], [250, 260], [250, 259], [250, 260], [251, 261], [252, 260], [253, 260], [254, 261], [255, 261], [255, 260], [256, 261], [257, 262]]),
    ...spans(".", 20, [[242, 244], [235, 244], [233, 245], [231, 247], [222, 261], [222, 259], [224, 255], [227, 246], [228, 243], [230, 240], [233, 239], [235, 237]]),
    ...spans(".", 20, [[256, 262], [256, 261], [255, 261], [252, 261]]),
    ...spans(".", 27, [[250, 253]]),
    ...spans("#", 16, [[247, 251], [246, 253], [245, 254], [245, 255], [245, 255], [245, 255], [246, 254], [248, 251]]),
    [244, 21, "<"], [256, 21, ">"],
  );
  const gallery = footed(carved(footed(city, ["The Bull's Wall", "The Bull's Gate"]), stair, "The Bell Stair"), ["The Bell Loft", "The Bell Stair", "The Postern"]);
  gallery.fires.push({ col: 236, row: 26 });
  for (const [col, row] of [[233, 24], [239, 24], [250, 19]] as const) gallery.props.push({ art: "tower", color: "blue", col, row, fixed: true });
  // What the loft has dropped in the yard, heaped before the fog and down the way up to it; a Keeper has the fire.
  for (const [col, row, scale] of [[253, 7, 1.6], [254.2, 7.3, 1.1], [258, 11, 1.4], [256.6, 11.3, 0.9], [255, 14, 1.4], [256.1, 14.4, 0.9]] as const) gallery.props.push({ art: "rock", col, row, scale });
  stands(gallery, [[231, 28], [241, 27], [236, 22], [259, 20], [247, 17], [252, 18], [256, 7], [257, 13], [258, 17]]);
  gallery.dwellers.push({ kind: "monk", color: "blue", col: 235, row: 30 });
  return { ...gallery, roads: [], streets: false };
}

/** The boss playtest's ten fights, easiest first: the map each is fought on, the level and gold `pnpm paper` brings to it. */
export const TRIALS = [
  { kind: "troll", area: "landing", level: 2, gold: 0 },
  { kind: "rampartBull", area: "burg", level: 3, gold: 548 },
  { kind: "stoneWarden", area: "burg", level: 5, gold: 900 },
  { kind: "minotaur", area: "emberwood", level: 8, gold: 1327 },
  { kind: "oldBamboo", area: "crags", level: 12, gold: 3401 },
  { kind: "barrowKing", area: "landing", level: 14, gold: 4620 },
  { kind: "weaver", area: "landing", level: 16, gold: 5866 },
  { kind: "shellBelow", area: "landing", level: 17, gold: 7536 },
  { kind: "sunSentinel", area: "steps", level: 17, gold: 8458 },
  { kind: "warlord", area: "greyfall", level: 19, gold: 10093 },
] as const satisfies readonly { kind: string; area: AreaId; level: number; gold: number }[];

/** The Proving Ground's four standing stones, rested at to choose a foe: a land's foes at each. */
export const SANCTUARIES = [
  { name: "The High Halls", stone: { col: 15, row: 7 }, foes: ["sunSentinel", "warlord"] },
  { name: "Highward", stone: { col: 26, row: 7 }, foes: ["rampartBull", "stoneWarden"] },
  { name: "The Wilds", stone: { col: 5, row: 13 }, foes: ["minotaur", "oldBamboo"] },
  { name: "The Underneath", stone: { col: 29, row: 20 }, foes: ["troll", "barrowKing", "weaver", "shellBelow"] },
] as const satisfies readonly { name: string; stone: Cell; foes: readonly (typeof TRIALS)[number]["kind"][] }[];

/** The Proving Ground's buildings, woods and folk, for /boss and for the Ingle's west side, its two houses where each seats them. */
function dressProving({ prop, who }: Builder): void {
  const pin = (art: string, col: number, row: number, more: Parameters<typeof prop>[3] = {}) => {
    // A tree is drawn from its tile's corner: set it in the middle, short of the next tile.
    const mid = art === "tree" ? 0.45 : 0;
    prop(art, col + mid, row + mid, { fixed: true, ...more });
  };
  const blue = { color: "blue" } as const;
  // The High Halls: the Warlord's black keep between the Sentinel's gold towers, gold laid at the stone.
  pin("castle", 15, 3, { color: "black" });
  for (const c of [12, 18]) pin("tower", c, 5, { color: "yellow" });
  for (const [c, n] of [[13.4, 5], [16.6, 6]] as const) pin(`ore${n}`, c, 8.4);
  // Highward: the garrison's barracks and tower, its guns either side of the stone.
  pin("barracks", 25, 5, blue);
  pin("tower", 21, 6, blue);
  pin("cannonSide", 24, 8, { flip: true });
  pin("cannonSide", 28, 8);
  who("lancer", 22, 9, blue);
  pin("monastery", 8, 8, blue);
  // The Wilds: a wood close round its clearing, open to the stair.
  for (const [c, r] of [[4, 10], [5, 11], [3, 11], [6, 12], [2, 12], [3, 13], [2, 14], [7, 13], [2, 15], [3, 16], [3, 17], [4, 17], [5, 18], [4, 18]] as const) pin("tree", c, r);
  for (const [c, r] of [[4.2, 14.6], [6.4, 13.4]] as const) pin("bush", c, r);
  // The Underneath: the way in, its flames, and the dead about the stone. The cave is cut in the
  // two cliffs stacked there; it and the mine stand down on the floor at their cliff's foot, not halfway up it.
  pin("cave", 27.5, 16.3);
  for (const [c, r] of [[24, 20], [30, 15]] as const) pin("sconce", c, r);
  for (const c of [27, 31]) pin("hornTotem", c, 22);
  for (const [c, r] of [[24, 21], [28, 23], [30, 23]] as const) pin("bones", c, r);
  pin("skullSpike", 23, 21);
  pin("skullSpike", 26, 23);
  pin("deadTree", 33, 19);
  // The green under the fire, its mine and houses, and the beach.
  pin("goldMine", 18, 16.4);
  pin("house1", 9, 19, blue);
  pin("house3", 13, 20, blue);
  pin("fishHut", 14, 25);
  prop("boat", 20, 25);
  who("monk", 11, 14, blue);
  who("pawn", 14, 21, blue);
  for (const [c, r] of [[4, 21], [6, 22]] as const) who("sheep", c, r);
}

/** The Ingle: the Proving Ground to the west, and past the old road the kings' lost hall round the Great Fire, the chapel
 *  and the Kings' Court on one gallery over it, the forge and the sunk garden on the shelves below. A blank is sea. */
const INGLE = [
  "                                                                       ",
  "                                                                       ",
  "             5555                         4444            4444  44     ",
  "            5555555    44               44444444  444   44444444444    ",
  "           555555555  44444            444444444  4444  44444444444    ",
  "           555555555444444444          44444444444444444444444444444   ",
  "           55     55444444444        ^^^44444444444444444444444444444  ",
  "       ^^^^55  w  55444444444       ^^^^4444444^^44444^^4444444444444  ",
  "      ^^^^^454444455)44444444^^  ^^^^^^^^444444^^^^^^^^^444444444444   ",
  "      ^^^^^444444444444444444^^^^^^^^^^^^444444}^^^^^^^{4444444^^^^    ",
  "    ##^^^^{44444444444^^44444}^^^^^^^^^^^44444^^^^^^^^^^^444^^^####    ",
  "   ####^^^^^^^^4444^^^^^444^^^^^^^^^^^^^^^444^^^^^^^^^^^^44^#########  ",
  "  ######^^^^^^^^44^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^########## ",
  "  ######^^^^^^^^^^^^^####^^^^^#####^^^^^^^^^^^^^^^^^^^^^^^^^########## ",
  "  ######^^^^^^^^^^^^^#####^^^^#######^^^^^^^^^^^^^^^^^^^^^^^]######### ",
  "  #####[^^^^^^^^^^^^^]#######..#%%%#####^^^^^^^^^^^^^^^^^^^#########   ",
  "   #########^^^^^#########.....#%%%%#########^^^^^^^^^^^^^#########    ",
  "   ##########^^^##########.....##%%%%%######[^^^^^^^^^^^^^#########    ",
  "   .##..##################......##%%%%%########^^^^^^^^^############   ",
  "   .....##################>......##%%%###..######^^^^^########%%%%%%   ",
  "   ....<###############..........## %%##..<###################%%%%%%   ",
  "   .........####....###.........###  ##TT...############..######%%%%   ",
  "    .........##.....#####.......##    .TT.......######...<########..   ",
  "      .............    ####.....##    TTT.........###.......####..     ",
  "        ....    ...     #########     TT............................   ",
  "        ...               ###          T...........................    ",
  "                                       ..........wwwww..............   ",
  "                                        ........wwwwwww..........TT    ",
  "                                         ........wwwww.........TT      ",
  "                                          .......wwwww.........T       ",
  "                                          ......wwwwwwwww......        ",
  "                                           ......wwww..........        ",
  "                                           .................           ",
  "                                            ......   .......           ",
  "                                             ..         ..             ",
  "                                                                       ",
  "                                              ... ... ....             ",
  "                                             .... ... ...              ",
  "                                                  ...                  ",
  "                                                                       ",
  "                                                                       ",
];

/** The hub, its folk each in a place of their own. Bare grass between them is meant: one landmark to a terrace. */
function ingle(): AreaMap {
  const t = tierBuilder("surface", makeRng("area:ingle"), { cols: 71, rows: 41 });
  const { prop, who } = t;
  const pin = (art: string, col: number, row: number, more: Parameters<typeof prop>[3] = {}) => prop(art, col, row, { fixed: true, ...more });
  const blue = { color: "blue" } as const;
  INGLE.forEach((line, row) => [...line].forEach((ch, col) => ch !== " " && t.ground("ingle", col, row, 1, 1)));
  INGLE.forEach((line, row) => [...line].forEach((ch, col) => ch !== " " && ("T%".includes(ch) ? t.put(col, row, ch) : stamp(t, [ch], col, row))));
  dressProving(t);
  for (const { stone } of SANCTUARIES) pin("stone", stone.col, stone.row + 1);
  const birches = (cells: [number, number][]) => {
    for (const [c, r] of cells) pin("tree", c + 0.15 + ((c * 3 + r * 5) % 4) / 10, r + 0.45);
  };
  const all = (art: string, cells: [number, number][]) => {
    for (const [c, r] of cells) pin(art, c, r);
  };
  // The Great Fire first: it is the one the way in comes out by.
  t.fires.push({ col: 51, row: 13, name: "The Great Fire" }, { col: 13, row: 14, name: "The Proving Ground" });

  // The old hall, from the first king at its head to the last, headless, at its foot out in the sea: two lines of pillars
  // between them, either side of the fire and on down through the garden.
  pin("statue", 51, 6, { frame: 0, scale: 1.4 });
  pin("statue", 51, 37, { frame: 1, scale: 1.4 });
  for (const [r, west, east] of [[12, 0, 0], [16, 1, 0], [20, 0, 1], [24, 1, 0], [28, 0, 1], [32, 1, 1], [36, 0, 1]] as const) {
    pin("column", 47, r, { frame: west });
    pin("column", 55, r, { frame: east });
  }
  // The drums that fell: seats round the fire, and the rest where they came down.
  for (const [c, r, flip] of [[48.6, 11.4, false], [48.7, 14.8, true], [50.2, 15.7, false], [52, 15.7, true], [53.5, 14.8, false], [53.6, 11.2, true], [43, 14.9, false], [51, 21.5, false], [46, 25.2, true], [56.2, 28.8, false], [48.2, 32.4, true]] as const) pin("column", c, r, { frame: 2, flip });
  all("waterRock", [[51.9, 33.8], [50.3, 34.7], [53.1, 35.1], [44.3, 38], [54.1, 38.7], [57.9, 37.9]]);
  for (const c of [48, 54]) pin("brazierLit", c, 17.6);
  // The fire's store, and its carrier: out to whichever cutter's pile is full, and back with the logs.
  pin("logStack", 45.4, 12);
  who("pawn", 44, 13, { ...blue, act: "carry" });

  // The Old Road: the cutters' houses either side of it, the wood they fell in the hollow below.
  pin("house1", 34, 9, blue);
  pin("house3", 38, 12, blue);
  pin("logPile", 36, 12);
  fell(t, { col: 36, row: 11 }, { col: 31, row: 11 }, { left: true });
  pin("logPile", 41, 16);
  fell(t, { col: 42, row: 17 }, { col: 39, row: 17 }, { left: true });
  birches([[37, 6], [38, 6], [36, 7], [37, 7], [38, 7], [39, 7], [40, 9], [33, 8]]);
  all("stump", [[37.4, 16.3], [41.2, 18.2], [40, 19], [33, 11.4]]);
  all("bush", [[36.6, 8.4], [40.4, 13.4], [35.4, 15.2], [38.6, 9.2]]);

  // The Cloister: the chapel in its birches, the sisters' stones along the ledge, a spur of it walling the road's end.
  pin("monastery", 45, 4, { color: "purple" });
  for (const x of [41.2, 42.1, 43]) pin("rock", x, 7.4, { scale: 0.55 });
  birches([[40, 5], [39, 5], [39, 4], [40, 4], [41, 4], [40, 3], [41, 3], [42, 3], [42, 2], [43, 2], [47, 4], [47, 3], [42, 9], [41, 9], [43, 9], [42, 10], [43, 10]]);

  // The Kings' Court: firs behind the shut keep, a bowl for each lord in a crescent before it.
  pin("castle", 61, 4, blue);
  for (const c of [57, 65]) pin("tower", c, 4, blue);
  for (const [c, r, lord] of [[57.6, 6.2, "trollKey"], [59.1, 7.2, "hornedKey"], [61, 7.6, "weaverDead"], [62.9, 7.2, "bambooDead"], [64.4, 6.2, "sentinelDead"]] as const) {
    pin("brazier", c, r, { unless: lord });
    pin("brazierLit", c, r, { when: lord });
  }
  all("fir", [[50, 4], [52.2, 4.3], [51.2, 3.4], [56, 3], [58, 2.5], [59.1, 2.1], [60.2, 2.5], [61.2, 2.1], [62.4, 3.1], [63.4, 3], [64.2, 2.4], [65.2, 2.1], [66, 3.3], [67, 5.2], [67.8, 6.4], [67, 7.3], [58.3, 10], [57.4, 11]]);

  // The Cold Forge, in the lee of the court's cliff: alight once Brenna brings her iron down.
  pin("furnace", 64, 11, { frame: 0, unless: "wardenDead" });
  pin("furnace", 64, 11, { frame: 1, when: "wardenDead" });
  pin("anvil", 63, 13);
  pin("house2", 66, 13, blue);
  for (const [c, r, n] of [[66, 11.3, 4], [66.8, 11.6, 2], [60.2, 17.4, 5], [61.1, 17.7, 2]] as const) pin(`ore${n}`, c, r);
  pin("logStack", 61.4, 12);
  who("pawn", 63, 17, { ...blue, act: "wood", to: { col: 62, row: 13 } });
  all("pine", [[68, 11.3], [68, 12.8], [67.6, 14.2], [67, 15.3], [66, 16.4], [66.2, 17.6], [62, 18.3], [61, 19.4], [61, 21], [63, 21.4]]);
  all("stump", [[62.4, 16.2], [59.6, 18.5]]);

  // The Sunk Garden: the hall's fallen end, its pool, the stones for those not seen again, the fisher's shore.
  pin("deadTree", 43, 26);
  for (const [c, r] of [[41, 27], [43, 28.5], [44, 27.4]] as const) pin("rock", c, r);
  pin("fishHut", 60, 30);
  pin("dryingRack", 58, 28);
  who("pawn", 60, 31, { ...blue, act: "carry", to: { col: 57, row: 29 } });
  pin("house2", 62, 26, blue);
  // Moss's hut, and the watch's boat that brought Hollis off the rocks.
  pin("gnomeHut", 56, 26, { when: "mossIn" });
  pin("boat", 40, 29.6, { when: "wardenDead" });
  for (const [c, r] of [[60, 24], [59, 27], [64, 24]] as const) who("sheep", c, r);
  birches([[44, 20], [45, 21], [57, 19], [58, 20], [41, 23], [40, 25], [40, 26], [42, 29], [43, 31], [44, 33], [65, 26], [66, 25], [67, 24], [62, 30], [61, 31], [58, 33], [59, 32]]);
  all("bush", [[48.6, 25.4], [54.6, 26.4], [47.2, 30.4], [56.6, 31.4], [49, 21.4], [53.4, 20.6], [46, 22.7], [42.6, 24], [45.6, 18.8]]);

  // The west's own woods. The Garrison: firs shoulder to shoulder in its north corners.
  all("fir", [[22, 5], [23, 5], [23, 6], [24, 4], [28, 5], [28, 6]]);
  // The chapel over the green, and a birch wood in the crook of the pit's wall.
  birches([[6, 8], [6, 9], [6, 10], [7, 11], [8, 12], [8, 13], [23, 16], [22, 17], [23, 17]]);
  // The Underneath: firs along the rim of the pit.
  all("fir", [[33, 22], [33, 23], [25, 24], [26, 24], [27, 24], [31, 24], [26, 25], [27, 25], [28, 25]]);

  const entry = { col: 51, row: 11 };
  const exits: AreaExit[] = [{ to: "harbour", name: "The Ingle", kind: "open", at: { col: 51, row: 9 } }];
  // One ground to a height, so a colour changes only where the land steps; the pit alone is dead earth.
  const palette = [5, 3, 2, 1, 1];
  const wild = { decor: 0.3, trees: 0 } as const;
  const districts: District[] = [
    // The hollow's wood, before the pit it runs up to: a boxed district takes every tile in its box, first come.
    { name: "", at: { col: 35, row: 18 }, levels: [2], palette: [4, 3, 2, 1, 1], dress: "emberwood", groves: true, box: { x: 32, y: 15, w: 7, h: 7 } },
    { name: "The Underneath", at: { col: 28, row: 22 }, levels: [1], palette: [4], dress: "barrowmoor", decor: 0, trees: 0, box: { x: 23, y: 15, w: 9, h: 9 } },
    { name: "The Proving Ground", at: { col: 13, row: 15 }, levels: [1, 2, 3], palette, dress: "harbour", decor: 0, trees: 0 },
    { name: "The High Halls", at: { col: 15, row: 6 }, levels: [4, 5], palette, dress: "gilded", decor: 0, trees: 0 },
    { name: "The Garrison", at: { col: 25, row: 7 }, levels: [4, 5], palette, dress: "burg", decor: 0, trees: 0 },
    { name: "The Wilds", at: { col: 4, row: 14 }, levels: [2], palette, dress: "emberwood", decor: 0.6, trees: 0 },
    { name: "The Old Road", at: { col: 35, row: 12 }, levels: [2, 3], palette, dress: "burg", ...wild },
    { name: "", at: { col: 65, row: 20 }, levels: [2], palette, dress: "crags", groves: true, box: { x: 62, y: 18, w: 7, h: 5 } },
    { name: "The Sunk Garden", at: { col: 48, row: 25 }, levels: [1, 2], palette, dress: "fen", decor: 1.2, trees: 0 },
    { name: "The Cold Forge", at: { col: 63, row: 15 }, levels: [2], palette, dress: "crags", ...wild },
    { name: "The Hearth", at: { col: 51, row: 13 }, levels: [3], palette, dress: "harbour", decor: 0, trees: 0 },
    { name: "The Cloister", at: { col: 45, row: 6 }, levels: [4], palette, dress: "burg", ...wild },
    { name: "The Kings' Court", at: { col: 60, row: 6 }, levels: [4], palette, dress: "harbour", decor: 0, trees: 0 },
  ];
  const notes: Note[] = [
    { at: { col: 41, row: 25 }, text: "Leave room." },
    { at: { col: 65, row: 8 }, text: "Five bowls. Count what burns." },
  ];
  const built = t.finish({}, [entry]);
  // The islets stay bare: finish() plants any ground no walk reaches, and a birch grew through each pillar.
  const tier = { ...built, island: { ...built.island, rows: built.island.rows.map((l, r) => (r > 35 ? l.replaceAll("T", ".") : l)) } };
  return { ...tier, area: "ingle", entry, exits, districts, districtAt: districtGrid(tier, districts, t), decks: [], notes, roads: [] };
}

const BUILT: Partial<Record<AreaId, () => AreaMap>> = { harbour, emberwood, crags, greyfall, gilded, steps, undercroft, deeps, hollow, barrowmoor, fen, saltreach, landing, burg: highward, ring, barrow, web, shellisle, throne, peak, sunhall, ingle };

/** The areas that have a map of their own so far. */
export const MAPPED_AREAS = Object.keys(BUILT) as AreaId[];

/** An area's own map, the same every time. */
const made = new Map<AreaId, AreaMap>();

/** Areas up on the hill or deep in the wood, not on the shore: the sea round them is woods instead. */
const HILL: ReadonlySet<AreaId> = new Set(["throne", "peak", "burg"]);

/** Every tile of open sea reached from the map's edge (above row `top`, if given) turned to woods of the nearest
 *  district's kind; a pond stays water. */
function wooded(m: AreaMap, top = Infinity): AreaMap {
  const rows = m.island.rows.map((l) => [...l]);
  const queue: Cell[] = [];
  const fringe = noise("burg:forest", 4);
  const take = (col: number, row: number): void => {
    if (rows[row]?.[col] !== "~" || row >= top) return;
    // The forest follows the Burg's slopes, stopping at the creek and the neighbouring wards.
    if (m.area === "burg") {
      const x = col - m.entry.col, y = row - m.entry.row;
      if (Math.abs(x) > 51 + 5 * fringe(row, col) || Math.abs(y + 16 + 2 * fringe(col, row)) < 3) return;
    }
    rows[row]![col] = "T";
    queue.push({ col, row });
  };
  for (let c = 0; c < rows[0]!.length; c++) (take(c, 0), take(c, rows.length - 1));
  for (let r = 0; r < rows.length; r++) (take(0, r), take(rows[0]!.length - 1, r));
  for (let i = 0; i < queue.length; i++) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) take(queue[i]!.col + dc, queue[i]!.row + dr);
  // A boss room's mist covers its district: the woods take only the open districts round it.
  const owner = m.districtAt.map((l) => [...l].map((ch) => (ch !== "-" && m.districts[QUARTER.indexOf(ch)]?.box ? "-" : ch)));
  const spread = queue.filter((c) => owner[c.row]![c.col] === "-" && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => (owner[c.row + dr!]?.[c.col + dc!] ?? "-") !== "-"));
  for (const c of spread) owner[c.row]![c.col] = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => owner[c.row + dr!]?.[c.col + dc!] ?? "-").find((x) => x !== "-")!;
  for (let i = 0; i < spread.length; i++) {
    const c = spread[i]!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [x, y] = [c.col + dc, c.row + dr];
      if (rows[y]?.[x] !== "T" || owner[y]![x] !== "-") continue;
      owner[y]![x] = owner[c.row]![c.col]!;
      spread.push({ col: x, row: y });
    }
  }
  const districtAt = owner.map((l, r) => l.map((ch, c) => (rows[r]![c] === "T" && m.island.rows[r]![c] === "~" ? ch : m.districtAt[r]![c]!)).join(""));
  return { ...m, island: { ...m.island, rows: rows.map((l) => l.join("")) }, districtAt };
}

/** No scattered woods on a note or the two rows south of it, whose canopy would draw over the paper: the scatter in
 *  finish() runs before an area's notes are known, so which tiles it wooded shifts with every prop added. */
function clearNotes(m: AreaMap): AreaMap {
  if (m.base === "rock" || !m.notes?.length) return m;
  const rows = m.island.rows.map((l) => [...l]);
  for (const n of m.notes) for (let dr = 0; dr <= 2; dr++) for (let dc = -1; dc <= 1; dc++) if (rows[n.at.row + dr]?.[n.at.col + dc] === "T") rows[n.at.row + dr]![n.at.col + dc] = ".";
  return { ...m, island: { ...m.island, rows: rows.map((l) => l.join("")) } };
}

// Keep authored coordinates for the atlas, travel and old saves. Only play uses the continuous floor.
const caverns: Partial<Record<AreaId, [x: number, y: number, depth: number]>> = {
  landing: [0, 0, 1], ring: [80, 8, 1],
  undercroft: [108, 50, 2], barrow: [216, 54, 2],
  deeps: [216, 100, 3], hollow: [110, 142, 4],
  web: [224, 200, 3], shellisle: [144, 222, 5],
};

export function cavernDepth(area: AreaId): number | undefined {
  return caverns[area]?.[2];
}

/** NW corner, downhill direction, upper and lower lands, length in tiles (three per flight). */
export const DESCENTS = [
  [121, 50, "south", "ring", "undercroft", 6],
  [218, 89, "south", "undercroft", "deeps", 6], [269, 79, "south", "barrow", "deeps", 6],
  [208, 120, "east", "undercroft", "deeps", 6],
  [145, 134, "south", "undercroft", "hollow", 6], [217, 225, "north", "web", "hollow", 6],
  [135, 232, "south", "hollow", "shellisle", 9],
] as const;

const sky: Partial<Record<AreaId, [number, number]>> = {
  steps: [0, 40], gilded: [130, 20], sunhall: [210, 2],
};

export function mapCell(area: AreaId, at: Cell): Cell {
  const offset = caverns[area] ?? sky[area] ?? surface[area];
  return offset ? { col: at.col + offset[0], row: at.row + offset[1] } : at;
}

export function savedCell(m: AreaMap, at: Cell): Cell & { area: AreaId } {
  const code = m.areaAt[Math.round(at.row)]?.[Math.round(at.col)] ?? "-";
  if (!m.regions) return { area: m.area, col: at.col, row: at.row };
  const area = AREAS[AREA_CODE.indexOf(code)]?.id ?? m.area;
  const [x, y] = caverns[area] ?? sky[area] ?? surface[area] ?? [0, 0];
  return { area, col: at.col - x, row: at.row - y };
}

function compose(first: AreaId, parts: Partial<Record<AreaId, readonly [number, number, ...number[]]>>, width: number, height: number, outside: string) {
  const grid = (fill: string) => Array.from({ length: height }, () => Array<string>(width).fill(fill));
  const regions = Object.keys(parts) as AreaId[];
  const floor = grid(outside), owner = grid("-"), quarter = grid("-");
  const join = (g: string[][]) => g.map((row) => row.join(""));
  const m: AreaMap = {
    ...areaMap(first), regions, districts: [], exits: [], fires: [], props: [], dwellers: [], fences: [],
    notes: [], bosses: [], arenas: [], locks: [], decks: [], roads: [],
  };
  for (const id of regions) {
    const [x, y] = parts[id]!;
    const src = id === "peak" || id === "throne" ? unframed(lifted(areaMap(id), 3)) : areaMap(id);
    const part = shifted(src, x, y, 0, 0);
    const code = AREA_CODE[AREAS.findIndex((a) => a.id === id)]!;
    const base = m.districts.length;
    src.island.rows.forEach((line, r) => [...line].forEach((ch, c) => {
      if (outside === "~" && ch === "~") return;
      // The treasury stands at crown height; its gallery is the fifth table.
      floor[y + r]![x + c] = id === "sunhall" ? ("45()~"[".#<>T".indexOf(ch)] ?? ch) : ch;
      const land = src.areaAt[r]![c]!;
      owner[y + r]![x + c] = land === "-" && ch === "." ? code : land;
      const d = QUARTER.indexOf(src.districtAt[r]![c]!);
      if (d >= 0) quarter[y + r]![x + c] = QUARTER[base + d]!;
    }));
    m.districts.push(...part.districts);
    m.exits.push(...part.exits.filter((e) => !parts[e.to]));
    m.locks!.push(...part.locks ?? []);
    m.fires.push(...part.fires);
    m.props.push(...part.props);
    m.dwellers.push(...part.dwellers);
    m.fences.push(...part.fences);
    m.notes!.push(...part.notes ?? []);
    m.bosses.push(...part.bosses);
    m.arenas!.push(...part.arenas ?? []);
    m.decks.push(...part.decks);
    m.roads.push(...part.roads);
  }
  const finish = (): AreaMap => ({ ...m, island: { ...m.island, rows: join(floor) }, areaAt: join(owner), districtAt: join(quarter) });
  return { m, floor, owner, quarter, finish };
}

const lowlands = { saltreach: [0, 70], fen: [96, 106], barrowmoor: [68, 0] } as const;
const mountain = { crags: [0, 60], peak: [50, 0] } as const;
const citadel = { greyfall: [0, 60], throne: [52, 0] } as const;
const surface: Partial<Record<AreaId, readonly [number, number]>> = { ...lowlands, ...mountain, ...citadel };

function southernCoast(): AreaMap {
  const { m, floor, owner, quarter, finish } = compose("saltreach", lowlands, 194, 174, "~");
  const lay = (x: number, y: number, sx: number, sy: number, planks?: "north" | "east") => {
    floor[y]![x] = ".";
    owner[y]![x] = owner[sy]![sx]!;
    quarter[y]![x] = quarter[sy]![sx]!;
    if (planks) m.decks.push({ col: x, row: y, planks });
  };
  // The Fen Causeway is the only crossing between the two spits.
  for (let y = 136; y <= 137; y++) for (let x = 69; x <= 86; x++) {
    if (x < 78) lay(x, y, 61, 134, "east");
    else lay(x, y, 97, 140, "east");
  }
  for (const [y, west, east, end] of [
    [136, 60, 87, 89], [137, 60, 87, 90], [138, 60, 87, 92],
    [139, 61, 88, 95], [140, 63, 88, 95], [141, 66, 90, 95],
  ] as const) {
    for (let x = west; x <= 68; x++) lay(x, y, 61, 134);
    for (let x = east; x <= end; x++) lay(x, y, 97, 140);
  }
  // The last reed beds break the plank road into two spans.
  for (let y = 86; y < 106; y++) {
    const bank = Math.max(0, 4 - Math.abs(y - 96));
    for (let x = 130 - bank; x <= 132 + bank; x++) lay(x, y, 131, y < 96 ? 84 : 107, bank ? undefined : "north");
  }
  for (const [col, row] of [[128, 96], [134, 95], [64, 139], [88, 140]] as const)
    m.props.push({ art: "bush", col, row });
  return finish();
}

function stronghold(land: "crags" | "greyfall"): AreaMap {
  const keep = land === "greyfall";
  const { m, floor, owner, quarter, finish } = compose(land, keep ? citadel : mountain, keep ? 130 : 118, keep ? 138 : 156, "~");
  const x = keep ? 83 : 77;
  const upper = x + 4;
  // The Keep stands over its chasm: a court before the door, a stair down to it off each arm of the terrace round it.
  // The Peak's path climbs a bare shoulder to a ledge, and drops off it into the hollow at the bamboo's edge.
  const way = keep
    ? [
        ...spans("4", 47, [[85, 89], [83, 91], [82, 92], [81, 93], [81, 93], [81, 93], [81, 93], [83, 91]]),
        ...spans("5", 49, [[77, 79], [76, 80], [76, 80], [76, 80], [76, 80], [76, 80], [76, 80], [76, 81], [76, 98], [76, 98], [77, 97], [78, 94], [80, 88], [82, 84], [81, 85], [80, 86], [80, 86], [80, 85]]),
        ...spans("5", 49, [[95, 97], [94, 98], [94, 98], [94, 98], [94, 98], [94, 98], [94, 98], [93, 98]]),
        [81, 52, ")"], [93, 52, "("],
      ] as const
    : [
        ...spans("4", 47, [[79, 83], [79, 84], [78, 85], [78, 86], [78, 87], [78, 88], [79, 88], [80, 88], [81, 88], [80, 87], [81, 86]]),
        ...spans("5", 52, [[74, 77], [73, 78], [72, 79], [72, 79], [71, 79], [71, 78], [72, 80], [72, 81], [73, 82], [74, 83], [75, 84], [74, 84], [73, 84], [73, 83], [74, 82]]),
        [80, 55, ")"],
      ] as const;
  const [low, high] = [[48, upper], [keep ? 71 : 61, x]] as const;
  const from = [low, high].map(([r, c]) => [owner[r]![c]!, quarter[r]![c]!] as const);
  for (const [c, y, ch] of way) {
    floor[y]![c] = ch;
    [owner[y]![c], quarter[y]![c]] = from[ch === "4" ? 0 : 1]!;
  }
  if (keep) {
    // The Grey's watch on the terrace, one arm walked and one left open; the Keep's gate towers either side of the door.
    for (const col of [78, 96]) m.props.push({ art: "tower", color: "black", col, row: 58, fixed: true });
    for (const col of [84, 90]) m.props.push({ art: "tower", color: "black", col, row: 49, fixed: true });
    for (const [col, row] of [[82, 50], [92, 51], [87, 58]] as const) m.props.push({ art: "bones", col, row });
    m.dwellers.push({ kind: "taken", col: 78, row: 55, to: { col: 78, row: 51 } });
  } else {
    // The cane Old Bamboo cut on his way up, and what he left of it.
    for (const [col, row, art] of [[74, 54, "stump"], [76, 57, "stump"], [73, 56, "logPile"], [83, 52, "stump"], [84, 53, "logPile"], [83, 56, "stump"], [80, 62, "woodPile"], [76, 64, "stump"]] as const) m.props.push({ art, col, row });
  }
  const across = (col: number, row: number) => [-1, 0, 1].map((dx) => ({ col: col + dx, row }));
  m.arenas![0]!.gate = across(upper, 46);
  if (keep) m.locks!.push({ name: "The Grey Keep", crown: LORDS, cells: across(x, 62) });
  const joined = finish();
  stands(joined, keep ? [[84, 52], [91, 53], [81, 58], [92, 59], [77, 50], [97, 51], [86, 57]] : [[74, 53], [72, 57], [81, 60], [74, 65], [85, 51], [83, 48], [85, 55], [78, 62]], keep);
  return joined;
}

function skyWorld(): AreaMap {
  const { m, floor, owner, quarter, finish } = compose("gilded", sky, 288, 114, "~");
  const sentinel = m.arenas!.find((a) => a.boss === "sunSentinel")!;
  // Coordinates in Sunhold's unpadded plan. The two bridges turn north off the crown and south to Throne Isle.
  const at = (x: number, y: number) => mapCell("gilded", { col: x + 3, row: y + 3 });
  const lay = (x: number, y: number, tile: string, id: "steps" | "gilded" | "sunhall", district: string) => {
    const { col, row } = at(x, y);
    floor[row]![col] = tile;
    owner[row]![col] = AREA_CODE[AREAS.findIndex((a) => a.id === id)]!;
    quarter[row]![col] = QUARTER[m.districts.findIndex((d) => d.name === district)]!;
  };
  // The old edge roads meet on a timber deck. Ownership changes over open sky.
  for (let x = -21; x < -3; x++) for (let y = 35; y <= 37; y++) {
    const west = x < -9;
    lay(x, y, ".", west ? "steps" : "gilded", west ? "Cloud Pier" : "Cloud Landing");
    m.decks.push(at(x, y));
  }

  // The King's road leaves the east side of the castle at its own height.
  for (let y = 20; y <= 27; y++) for (let x = 67; x <= 69; x++) lay(x, y, "4", "gilded", "The Sun Steps");
  for (let y = 17; y <= 20; y++) for (let x = 67; x <= 87; x++) lay(x, y, "4", "gilded", "The Sun Steps");
  for (let y = -3; y <= 20; y++) for (let x = 84; x <= 87; x++) {
    if (y < 6) lay(x, y, "4", "sunhall", "The West Bridge");
    else lay(x, y, "4", "gilded", "The Sun Steps");
  }

  // A watch at the turn, with the four-tile road clear between the towers.
  for (let y = 13; y <= 22; y++) for (let x = 80; x <= 91; x++) {
    if (Math.abs(x - 85.5) + Math.abs(y - 17.5) <= 8) lay(x, y, "4", "gilded", "The Sun Steps");
  }
  for (const x of [82, 89]) m.props.push({ art: "tower", color: "yellow", ...at(x, 16) });
  m.props.push({ art: "skyShrine", ...at(82, 20) }, { art: "goldStone", ...at(89, 20) });

  // The west bridge is four tiles across before it narrows at the far gate.
  const across = (x: number) => [-4, -3, -2].map((y) => at(x, y));
  sentinel.gate = [at(97, -5), ...across(97)];
  m.locks!.push({ guard: "sunSentinel", name: "The Gilded Span", cells: across(143) });
  // A pair of stair courts down to the black towers. Each flight has a landing on either flank.
  const court = (x: number, y: number, top: string, low: string, left: string, right: string) => {
    for (let dy = -3; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > 8) continue;
      const ch = dy <= 0 && Math.abs(dx) <= 2 ? top : dy === 0 && dx === -3 ? left : dy === 0 && dx === 3 ? right : low;
      lay(x + dx, y + dy, ch, "sunhall", "The Gilded Span");
    }
  };
  for (let y = -4; y <= 6; y++) for (let x = 145; x <= 148; x++) lay(x, y, "4", "sunhall", "The Gilded Span");
  court(146, 8, "4", "^", "{", "}");
  for (let y = 12; y <= 20; y++) for (let x = 144; x <= 147; x++) lay(x, y, "^", "sunhall", "The Gilded Span");
  court(146, 23, "^", "#", "[", "]");
  for (const [x, y] of [[146, 7], [146, 22]] as const) {
    for (const dx of [-5, 5]) m.props.push({ art: "tower", color: y === 7 ? "yellow" : "black", ...at(x + dx, y) });
    m.props.push({ art: "goldStone", ...at(x, y + 4) });
  }
  // A deserted watch between the stairs and Throne Isle.
  for (let dy = -5; dy <= 5; dy++) for (let dx = -7; dx <= 7; dx++) {
    if (dx * dx + dy * dy * 2 < 55) lay(124 + dx, 30 + dy, "#", "sunhall", "The Gilded Span");
  }
  m.props.push({ art: "tower", color: "black", ...at(124, 27) }, { art: "bones", ...at(122, 32) }, { art: "skullSpike", ...at(127, 32) });
  for (let x = 102; x <= 146; x++) {
    const y = 26 + Math.round((146 - x) / 6);
    for (let i = -1; i <= 1; i++) {
      m.decks.push(at(x, y + i));
      if (x <= 108) lay(x, y + i, "#", "gilded", "The Throne Isle");
      else lay(x, y + i, "#", "sunhall", "The Gilded Span");
    }
  }
  return finish();
}

function underneath(): AreaMap {
  const { m, floor, owner, quarter, finish } = compose("landing", caverns, 296, 270, "%");
  // A rock a cavern sets alone on its floor is meant, as the Ring's that stop the troll's charge: the trim keeps it.
  const lone = new Set<string>();
  floor.forEach((line, y) => line.forEach((ch, x) => {
    if (ch === "%" && ![[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(([c, r]) => floor[r!]?.[c!] === "%")) lone.add(`${x},${y}`);
  }));

  // Only cut through rock, leaving the authored floors, shores and stairs untouched at either end.
  const t = tierBuilder("below", makeRng("underneath"), { cols: floor[0]!.length, rows: floor.length });
  // Behind the grate a tidal pool gives way to the town's squared masonry.
  t.ground("ring", 121, 36, 3, 12);
  chamber(t, "ring", 119, 49, 9, 6);
  pool(t, 115, 49, 3, 3);
  t.ground("undercroft", 121, 52, 3, 9);
  t.ground("deeps", 210, 120, 8, 4);
  t.ground("undercroft", 145, 127, 3, 11);
  burrow(t, "hollow", [[146, 137], [145, 147]]);
  chamber(t, "hollow", 146, 141, 6, 4);

  // Above the well, four sluices round a dry crossing. The west gallery doubles back to the smugglers.
  const u = "undercroft";
  t.ground(u, 159, 43, 3, 17);
  t.ground(u, 147, 39, 27, 9);
  t.ground(u, 153, 33, 15, 21);
  for (const x of [154, 162]) for (const y of [35, 45]) {
    t.pond(x, y, 5, 7);
    t.pillar(x + 2, y + 2, 1, 2);
  }
  t.ground(u, 137, 41, 11, 4);
  t.ground(u, 137, 42, 3, 22);
  t.ground(u, 126, 61, 14, 4);
  t.ground(u, 132, 51, 13, 7);
  for (const x of [134, 141]) t.pillar(x, 53, 2, 2);

  // A second way into Graveroad above the Dig, between the paired burial cells.
  t.ground(u, 202, 78, 3, 11);
  t.ground(u, 202, 86, 19, 4);
  chamber(t, u, 210, 87, 4, 4);
  t.ground(u, 218, 87, 4, 3);
  t.ground("deeps", 218, 90, 4, 16);
  t.ground("deeps", 213, 91, 14, 17);
  for (const y of [91, 97, 103]) for (const x of [208, 227]) t.ground("deeps", x, y, 5, 5);
  for (const y of [93, 99, 105]) for (const x of [214, 224]) t.pillar(x, y, 2, 2);
  t.ground("deeps", 218, 105, 3, 9);
  t.ground("deeps", 218, 111, 12, 4);
  t.ground("deeps", 227, 112, 3, 11);

  // Paired piers frame the descent from the barrow. The last pair stands in the water.
  t.ground("barrow", 264, 69, 8, 4);
  t.ground("barrow", 269, 71, 3, 15);
  t.ground("deeps", 255, 84, 19, 14);
  t.ground("deeps", 263, 97, 3, 12);
  for (const x of [259, 268]) {
    t.pond(x - 2, 92, 6, 4);
    for (const y of [86, 90, 94]) t.pillar(x, y, 2, 2);
  }

  // The silk runs out above a flooded gallery. The two banks meet again at the broken pier.
  t.ground("web", 253, 194, 3, 10);
  burrow(t, "web", [[254, 242], [249, 248], [236, 248], [229, 242], [218, 242], [218, 236]]);
  chamber(t, "web", 232, 245, 10, 7);
  pool(t, 232, 243, 4, 3);
  t.ground("web", 217, 226, 3, 11);
  burrow(t, "hollow", [[218, 226], [214, 217], [220, 207], [217, 195], [219, 190], [208, 184]]);
  chamber(t, "hollow", 218, 206, 10, 9);
  pool(t, 215, 206, 4, 5);
  pool(t, 224, 204, 2, 3);

  // A drowned cloister closes the loop around the lake without crossing its central shrine.
  burrow(t, "hollow", [[140, 204], [151, 204], [156, 208], [163, 208]]);
  t.ground("hollow", 160, 200, 25, 17);
  t.pond(164, 204, 17, 9);
  for (const x of [164, 172, 179]) for (const y of [204, 211]) t.pillar(x, y, 2, 2);
  burrow(t, "hollow", [[183, 208], [192, 208], [198, 202], [198, 188]]);
  chamber(t, "hollow", 198, 200, 5, 5);

  // A dry lip round the sinkhole gives way to a causeway over the black water.
  burrow(t, "hollow", [[138, 204], [138, 215], [132, 223], [136, 232]]);
  chamber(t, "hollow", 132, 222, 7, 5);
  lake(t, 135, 238, 11, 10);
  t.ground("hollow", 135, 225, 3, 11);
  t.ground("shellisle", 135, 236, 3, 10);
  chamber(t, "shellisle", 136, 245, 5, 4);
  t.ground("shellisle", 136, 244, 10, 4);
  for (const x of [130, 140]) for (const y of [234, 240]) t.pillar(x, y, 2, 2);

  const dress: Partial<Record<AreaId, string>> = {
    ring: "The Sea Channel", undercroft: "The Cisterns", barrow: "The King's Stair", deeps: "The Great Barrow",
    web: "Sinking Stair", hollow: "The North Shore", shellisle: "The Causeway",
  };
  const districts = AREAS.map((a) => QUARTER[m.districts.findIndex((d) => d.name === dress[a.id])] ?? "-");
  for (let r = 0; r < floor.length; r++) for (let c = 0; c < floor[r]!.length; c++) {
    const ch = t.grid[r]![c]!;
    if (ch === "%" || floor[r]![c] !== "%") continue;
    floor[r]![c] = ch;
    if (ch === "~") continue;
    const i = t.area[r]![c]!;
    owner[r]![c] = AREA_CODE[i]!;
    quarter[r]![c] = districts[i]!;
  }
  for (const [col, row] of [[121, 41], [123, 41], [121, 57], [123, 57], [145, 131], [147, 131], [269, 78], [271, 78], [261, 88], [267, 88], [261, 96], [267, 96], [217, 232], [219, 232], [135, 231], [137, 231]] as const)
    m.props.push({ art: "sconce", col, row });
  for (const [art, col, row] of [
    ["boat", 115, 49], ["goldStone", 113, 56], ["woodPile", 119, 49], ["bones", 124, 48], ["goldStone", 112, 47],
    ["skullSpike", 257, 88], ["skullSpike", 271, 88], ["bones", 262, 90], ["bones", 267, 91],
    ["bones", 217, 200], ["bones", 223, 211], ["deadTree", 215, 200], ["deadTree", 222, 210], ["goldStone", 214, 212], ["goldStone", 222, 200],
    ["bones", 228, 246], ["skullSpike", 237, 243], ["flame", 239, 246], ["bones", 235, 249],
    ["deadTree", 128, 222], ["goldStone", 135, 224], ["goldStone", 134, 245], ["goldStone", 138, 245],
    ["waterRock", 132, 236], ["waterRock", 140, 238],
  ] as const) m.props.push({ art, col, row });
  for (const [col, row] of [[152, 42], [168, 42], [159, 53], [161, 53], [137, 57], [139, 57],
    [216, 95], [222, 95], [217, 106], [222, 106], [162, 203], [182, 203], [162, 213], [182, 213],
    // The long halls and the Weaver's nave, too dark to read a foe in.
    [184, 63], [197, 63], [188, 70], [204, 84], [214, 86], [197, 197], [196, 202], [238, 121], [247, 122],
    [247, 221], [261, 221], [243, 229], [264, 229]] as const)
    m.props.push({ art: "sconce", col, row });
  for (const row of [93, 99, 105]) for (const col of [210, 229]) {
    m.props.push({ art: "bones", col, row }, { art: "skullSpike", col, row: row - 1 });
  }
  for (const [col, row] of [[133, 56], [170, 43], [230, 105], [168, 215], [174, 215]] as const)
    m.props.push({ art: "goldStone", col, row });
  m.props.push({ art: "woodPile", col: 143, row: 56 }, { art: "boat", col: 170, row: 207 },
    { art: "waterRock", col: 177, row: 206 }, { art: "deadTree", col: 184, row: 211 });
  m.dwellers.push(
    { kind: "thief", col: 138, row: 54, to: { col: 138, row: 51 } },
    { kind: "skull", col: 212, row: 99, to: { col: 216, row: 99 } },
    { kind: "skullGuard", col: 222, row: 103 },
    { kind: "snake", col: 180, row: 203 },
    { kind: "turtle", col: 167, row: 214, to: { col: 174, row: 214 } },
    { kind: "skullGuard", col: 264, row: 91 },
    { kind: "spider", col: 219, row: 203, to: { col: 221, row: 201 } },
    { kind: "spider", col: 220, row: 209, to: { col: 220, row: 205 } },
  );
  const bars = (x: number, row: number) => [x - 1, x, x + 1].map((col) => ({ col, row }));
  m.locks = [
    { name: "Salt Drain", cells: bars(122, 42), from: { col: 122, row: 47 }, flag: "saltDrainOpen" },
    { name: "The King's Stair", guard: "barrowKing", cells: bars(270, 77), from: { col: 270, row: 81 }, flag: "kingsStairOpen" },
    { name: "Sinking Stair", guard: "weaver", cells: bars(218, 233), from: { col: 218, row: 229 }, flag: "sinkingStairOpen" },
    { name: "Flood Stair", flag: "floodStairOpen", cells: bars(146, 133), from: { col: 146, row: 138 } },
  ];
  // Wear pockets into long banks, not into the path. Leave a spine between neighbouring rooms.
  const rng = makeRng("underneath:scree");
  const barred = m.locks.flatMap((l) => l.cells);
  const wet = new Set(m.props.filter((p) => p.art === "boat" || p.art === "waterRock").map((p) => `${Math.floor(p.col)},${Math.floor(p.row)}`));
  const source = floor.map((row) => row.slice());
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
    const wear = noise(`underneath:rim:${dx},${dy}`, 1.6);
    for (let r = 2; r < floor.length - 2; r++) for (let c = 2; c < floor[r]!.length - 2; c++) {
      if (source[r]![c] !== ".") continue;
      const bank = source[r + dy]![c + dx];
      if (bank !== "%" && bank !== "~") continue;
      if (source[r + dx]![c + dy] !== "." || source[r - dx]![c - dy] !== ".") continue;
      if (barred.some((b) => Math.abs(b.col - c) <= 2 && Math.abs(b.row - r) <= 2)) continue;
      // A quiet stretch of noise still gets a notch before the seventh straight tile.
      const straight = [-4, -3, -2, -1, 1, 2].every((k) => floor[r + k * dx]?.[c + k * dy] === "." && floor[r + dy + k * dx]?.[c + dx + k * dy] === bank);
      const n = straight ? 0.4 : dx ? wear(r, c) : wear(c, r);
      if (n < -0.06) continue;
      const depth = n > 0.65 && bank === "%" ? 3 : n > 0.25 ? 2 : 1;
      for (let i = 1; i <= depth; i++) {
        const x = c + dx * i, y = r + dy * i;
        if (floor[y]?.[x] !== bank || floor[y + dy]?.[x + dx] !== bank || wet.has(`${x},${y}`)) break;
        if ([-1, 1].some((k) => source[y + dx * k]?.[x + dy * k] !== bank)) break;
        if (bank === "~" && (floor[y + 2 * dy]?.[x + 2 * dx] !== "~" || (i === 2 && floor[y + 3 * dy]?.[x + 3 * dx] !== "~"))) break;
        floor[y]![x] = ".";
        owner[y]![x] = owner[r]![c]!;
        quarter[y]![x] = quarter[r]![c]!;
        if (dy !== -1 && rng.next() < 0.08) {
          for (let j = 0; j < 3; j++) m.props.push({
            art: "rock", col: x + 0.3 + rng.next() * 0.4, row: y + 0.5 + rng.next() * 0.2,
            scale: j === 0 ? 0.6 : 0.25 + rng.next() * 0.2,
          });
        }
      }
    }
  }
  // Trim narrow rock fingers but keep points with a broad base. A second pass clears any newly detached tips.
  const cutRock = (x: number, y: number, c: number, r: number) => {
    floor[y]![x] = floor[r]![c]!;
    owner[y]![x] = owner[r]![c]!;
    quarter[y]![x] = quarter[r]![c]!;
  };
  const trim = (tips: boolean) => {
    for (let y = 1; y < floor.length - 1; y++) for (let x = 1; x < floor[y]!.length - 1; x++) {
      if (floor[y]![x] !== "%" || lone.has(`${x},${y}`)) continue;
      const sides = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const;
      const open = sides.filter(([c, r]) => floor[r]![c] === ".");
      const base = sides.find(([c, r]) => floor[r]![c] === "%");
      if (base) {
        if (!tips || open.length < 3) continue;
        const [c, r] = base;
        const dx = c - x, dy = r - y;
        if (floor[r + dx]![c + dy] === "%" && floor[r - dx]![c - dy] === "%") continue;
      }
      const neighbour = open[0] ?? sides.find(([c, r]) => floor[r]![c] === "~");
      if (!neighbour) continue;
      cutRock(x, y, ...neighbour);
    }
  };
  trim(true);
  // Tie the stair mouths back into the banks after erosion, including the piers on the causeway.
  for (const [row, left, right] of [
    [50, 118, 119], [51, 117, 120], [52, 116, 120], [53, 110, 120], [53, 125, 126], [54, 125, 126],
    [50, 126, 129], [51, 124, 128], [52, 124, 127],
    [89, 213, 217], [90, 207, 217], [91, 215, 217],
    [90, 221, 224], [91, 221, 223],
    [80, 272, 273], [81, 273, 273], [82, 273, 273], [89, 223, 224],
    [118, 211, 211], [119, 211, 212], [123, 209, 212], [124, 209, 212], [125, 209, 213], [126, 210, 212],
    [229, 220, 220], [230, 220, 221],
    [234, 132, 134], [235, 132, 134], [234, 138, 139], [235, 138, 139], [236, 133, 134], [236, 138, 139],
  ] as const) floor[row]!.fill("%", left, right + 1);
  // Keep both banks of the salt drain accessible without joining them across the wall.
  for (const row of [44, 45]) for (const col of [113, 114]) cutRock(col, row, 116, 45);
  // Keep the change of land on the stair, even where two authored maps overlap.
  for (const [col, row, direction, from, to, length] of DESCENTS) {
    const east = direction === "east";
    for (let i = 0; i < length; i++) {
      const c = col + (east ? i : 1), r = row + (east ? 1 : i);
      const down = direction === "north" ? length - 1 - i : i;
      const land = AREAS.findIndex((a) => a.id === (down < length / 2 ? from : to));
      // Two abreast through the throat. Flare the banks at each landing.
      for (let side = -2; side <= 3; side++) {
        const x = c + (east ? 0 : side), y = r + (east ? side : 0);
        const landing = i < 2 || i >= length - 2;
        // A north wall casts its cliff face onto the next row; cut that row too.
        if (side < (landing || east ? -1 : 0) || side > (landing ? 2 : 1)) {
          floor[y]![x] = "%";
          continue;
        }
        floor[y]![x] = ".";
        owner[y]![x] = AREA_CODE[land]!;
        quarter[y]![x] = districts[land]!;
      }
    }
  }
  // Keep one full row clear below the cliff face at the feet of both flights.
  for (let row = 54; row <= 56; row++) for (let col = 112; col <= 121; col++) cutRock(col, row, 122, 57);
  for (let col = 141; col <= 151; col++) for (const row of [138, 139, 140]) cutRock(col, row, 146, 140);
  // The silk gallery fans out at the lake. Leave the barred end only as wide as its gate.
  for (const row of [225, 226]) for (const col of [216, 221]) cutRock(col, row, 218, row);
  const flood = (col: number, row: number, width: number) => {
    floor[row]!.fill("~", col, col + width);
    owner[row]!.fill("-", col, col + width);
    quarter[row]!.fill("-", col, col + width);
  };
  // The grave road splits round a sunken bier. Keep both aisles open to the burial cells.
  for (let row = 98; row <= 101; row++) flood(217, row, 3);
  m.props.push({ art: "goldStone", col: 218, row: 102 });
  // Spillways either side of the dry tongue at the foot of the Flood Stair.
  for (let row = 141; row <= 143; row++) {
    flood(143, row, 2);
    flood(148, row, 2);
  }
  m.props.push({ art: "deadTree", col: 142, row: 141 }, { art: "goldStone", col: 150, row: 142 });
  // No isolated shingle between the causeway and the lake.
  for (const [col, row] of [[139, 237], [133, 238], [133, 239]] as const) flood(col, row, 1);
  // Walk behind the cistern pool, round the barrow stake and along the flooded gallery's bank.
  for (const col of [182, 183]) for (const row of [60, 61]) cutRock(col, row, 181, 61);
  for (const col of [243, 245]) cutRock(col, 62, 244, 62);
  for (const col of [210, 211]) for (const row of [200, 201, 202, 203]) cutRock(col, row, 212, 200);
  for (const col of [248, 249]) for (const row of [141, 142]) cutRock(col, row, 247, 142);
  // Leave a dry rim round the silk gallery's pool instead of isolated stones at its corners.
  for (let col = 234; col <= 237; col++) for (const row of [238, 239]) cutRock(col, row, 232, 239);
  for (const col of [230, 236]) cutRock(col, 244, 231, 244);
  // The lake laps against the high island and the outer lip of Shell Isle. No false paths on the far bank.
  for (const [row, col, width] of [
    [176, 160, 9], [177, 160, 3], [177, 167, 2],
    [228, 167, 1], [229, 167, 1], [230, 165, 1], [231, 163, 2], [232, 161, 1], [233, 160, 1],
    [229, 190, 1], [230, 190, 1], [231, 192, 3], [232, 197, 1], [233, 199, 1],
    [238, 197, 1], [239, 199, 1], [246, 204, 1],
  ] as const) flood(col, row, width);
  // The old mine at the seam of the two maps lost its west wall recess to the lake's rim.
  for (const row of [161, 162, 163]) for (const col of [220, 221]) cutRock(col, row, 223, 163);
  // The grotto goes down after the wear, which would notch its beach into teeth.
  const beach = quarter[44]![35]!;
  grotto((c, r, ch) => {
    floor[r]![c] = ch;
    owner[r]![c] = ch === "." ? AREA_CODE[AREAS.findIndex((a) => a.id === "landing")]! : "-";
    quarter[r]![c] = ch === "." ? beach : "-";
  });
  m.props.push(...([[28.5, 52, 1.6], [27.4, 52.4, 0.8], [39.5, 51.7, 1.1], [42, 53, 0.7]] as const).map(([col, row, scale]) => ({ art: "waterRock", col, row, scale })));
  // Corner-only joins draw as two cliffs touching. Cut back the weaker tip, favouring lone cover.
  const support = (x: number, y: number) =>
    [floor[y]![x - 1], floor[y]![x + 1], floor[y - 1]?.[x], floor[y + 1]?.[x]].filter((v) => v === "%").length;
  let cut: boolean;
  do {
    cut = false;
    for (let y = 1; y < floor.length; y++) for (let x = 0; x < floor[y]!.length; x++) {
      if (floor[y]![x] !== "%" || floor[y - 1]![x] === "%") continue;
      for (const c of [x - 1, x + 1]) {
        if (floor[y - 1]![c] !== "%" || floor[y]![c] === "%") continue;
        const lower = support(x, y), upper = support(c, y - 1);
        const trimLower = lower > 0 && (!upper || lower < upper);
        const col = trimLower ? x : c, row = trimLower ? y : y - 1;
        if (floor[y]![c] === ".") cutRock(col, row, c, y);
        else cutRock(col, row, x, y - 1);
        cut = true;
        if (trimLower) break;
      }
    }
  } while (cut);
  trim(false);
  // The wear leaves the shores in one-tile teeth, and a shore of teeth reads as a comb: each is widened to two or three
  // where its bank allows, then notches still one wide are filled and spits go under.
  const [boxX, boxY] = [GROTTO.x, GROTTO.y];
  const still = new Set([...m.props, ...m.dwellers, ...m.fires, ...m.bosses, ...m.notes!.map((n) => n.at), ...barred].map((p) => `${Math.floor(p.col)},${Math.floor(p.row)}`));
  // No fish on dry land: one set down there goes to the nearest water, and a beat stops at the bank.
  m.dwellers = m.dwellers.map((d) => {
    if (d.kind !== "bombFish") return d;
    const near = (at: Cell): Cell => {
      let best = at, far = Infinity;
      for (let r = at.row - 6; r <= at.row + 6; r++) for (let c = at.col - 6; c <= at.col + 6; c++) {
        const k = Math.hypot(c - at.col, r - at.row);
        if (k < far && [-1, 0, 1].every((i) => floor[r]?.[c + i] === "~" && floor[r + i]?.[c] === "~")) [best, far] = [{ col: c, row: r }, k];
      }
      return best;
    };
    const from = floor[d.row]?.[d.col] === "~" ? { col: d.col, row: d.row } : near(d);
    if (!d.to) return { ...d, ...from };
    let to: Cell = from;
    const n = Math.max(Math.abs(d.to.col - from.col), Math.abs(d.to.row - from.row));
    for (let i = 1; i <= n; i++) {
      const at = { col: Math.round(from.col + ((d.to.col - from.col) * i) / n), row: Math.round(from.row + ((d.to.row - from.row) * i) / n) };
      if (floor[at.row]?.[at.col] !== "~") break;
      to = at;
    }
    return { ...d, ...from, to };
  });
  // A fish keeps the water it swims, a tile round its beat.
  const swum = new Set(m.dwellers.filter((d) => d.kind === "bombFish").flatMap((d) => {
    const to = d.to ?? d;
    const n = Math.max(Math.abs(to.col - d.col), Math.abs(to.row - d.row), 1);
    return Array.from({ length: n + 1 }, (_, i) => [Math.round(d.col + ((to.col - d.col) * i) / n), Math.round(d.row + ((to.row - d.row) * i) / n)] as const);
  }).flatMap(([c, r]) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => `${c + dx},${r + dy}`))));
  const tooth = (x: number, y: number, ch: string, other: string): boolean =>
    floor[y]![x] === ch && !still.has(`${x},${y}`) && !(x >= boxX[0] && x <= boxX[1] && y >= boxY[0] && y <= boxY[1]) &&
    [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([c, r]) => floor[r!]![c!] === other).length >= 3;
  const each = (visit: (x: number, y: number) => void): void => {
    for (let y = 1; y < floor.length - 1; y++) for (let x = 1; x < floor[y]!.length - 1; x++) visit(x, y);
  };
  for (const [ch, other] of [[".", "~"], ["~", "."]] as const) {
    const teeth: [number, number][] = [];
    each((x, y) => tooth(x, y, ch, other) && teeth.push([x, y]));
    for (const [x, y] of teeth) {
      const base = ([[0, -1], [0, 1], [-1, 0], [1, 0]] as const).find(([dx, dy]) => floor[y + dy]![x + dx] === ch);
      if (!base || !tooth(x, y, ch, other)) continue;
      const [dx, dy] = base;
      for (const [c, r] of [[x + dy, y + dx], [x - dy, y - dx]] as const) {
        if (floor[r]![c] !== other || still.has(`${c},${r}`) || swum.has(`${c},${r}`) || floor[r + dy]![c + dx] !== ch) continue;
        // Water never eats a bank less than three deep: a path runs along it.
        if (ch === ".") cutRock(c, r, x, y);
        else if ([1, 2, 3].every((k) => [-1, 0, 1].every((j) => floor[r - dy * k + dx * j]?.[c - dx * k + dy * j] === "."))) flood(c, r, 1);
      }
    }
  }
  const settle = (): void => {
    for (let worn = true; worn;) {
      worn = false;
      each((x, y) => {
        if (!tooth(x, y, "~", ".") || swum.has(`${x},${y}`)) return;
        const [c, r] = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].find(([c, r]) => floor[r!]![c!] === ".")!;
        cutRock(x, y, c!, r!);
        worn = true;
      });
      each((x, y) => {
        if (!tooth(x, y, ".", "~")) return;
        flood(x, y, 1);
        worn = true;
      });
    }
  };
  settle();
  // What that leaves running straight for six tiles bellies out near the middle, two deep on the longest.
  for (const [ax, ay] of [[1, 0], [0, 1]] as const) for (const side of [-1, 1]) {
    const bank = (x: number, y: number): boolean => floor[y]?.[x] === "." && floor[y + ax * side]?.[x + ay * side] === "~";
    const runs: [number, number, number][] = [];
    each((x, y) => {
      if (!bank(x, y) || bank(x - ax, y - ay)) return;
      let n = 1;
      while (bank(x + ax * n, y + ay * n)) n++;
      if (n >= 6) runs.push([x, y, n]);
    });
    for (const [x, y, n] of runs) {
      const wide = Math.floor(n / 3) + (n % 3 === 2 ? 1 : 0), mid = Math.floor((n - wide) / 2);
      let from = mid;
      const cells = (deep: number, trim: number) => Array.from({ length: wide - 2 * trim }, (_, i) => [x + ax * (from + trim + i) + ay * side * deep, y + ay * (from + trim + i) + ax * side * deep] as const);
      const all = (ch: string, deep: number): boolean => cells(deep, 0).every(([c, r]) => floor[r]?.[c] === ch && !still.has(`${c},${r}`) && !swum.has(`${c},${r}`) && !(x >= boxX[0] && x <= boxX[1] && y >= boxY[0] - 1 && y <= boxY[1]));
      const fits = (ch: string, deep: readonly number[]): boolean =>
        [0, -1, 1, -2, 2, -3, 3].some((d) => (from = mid + d) >= 1 && from + wide < n && deep.every((k) => all(ch, k)));
      const long = n >= 9 && wide >= 4;
      // A spit into the water or, where that is narrow, a bay into the bank; two tiles or more kept past either.
      if (fits("~", [1, 2, 3])) {
        for (const [c, r] of cells(1, 0)) cutRock(c, r, x, y);
        if (long && all("~", 4)) for (const [c, r] of cells(2, 1)) cutRock(c, r, x, y);
      } else if (fits(".", [0, -1, -2])) {
        for (const [c, r] of cells(0, 0)) flood(c, r, 1);
        if (long && all(".", -3)) for (const [c, r] of cells(-1, 1)) flood(c, r, 1);
      }
    }
  }
  settle();
  // Two shores too shallow for that to bend: the Shell Isle's north bank and the North Shore's middle.
  for (const [col, row, width] of [[163, 243, 2], [173, 186, 3], [173, 185, 2]] as const) flood(col, row, width);
  // Pockets the wear left sealed in the rock, seen as scraps of wall out in the dark: rock again.
  const open = new Set([`${m.entry.col},${m.entry.row}`]);
  for (const at of open) {
    const [x, y] = at.split(",").map(Number) as [number, number];
    for (const [c, r] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) if ((floor[r]?.[c] ?? "%") !== "%") open.add(`${c},${r}`);
  }
  each((x, y) => {
    if (floor[y]![x] === "%" || open.has(`${x},${y}`)) return;
    floor[y]![x] = "%";
    owner[y]![x] = quarter[y]![x] = "-";
  });
  // A note in the rock, or under a wall and so on its drawn face, goes to the nearest clear floor.
  m.notes = m.notes!.map((n) => {
    const clear = (c: number, r: number): boolean => floor[r]?.[c] === "." && floor[r - 1]?.[c] !== "%";
    if (clear(n.at.col, n.at.row)) return n;
    const near = [-3, -2, -1, 0, 1, 2, 3].flatMap((dy) => [-3, -2, -1, 0, 1, 2, 3].map((dx) => ({ dx, dy })))
      .filter(({ dx, dy }) => clear(n.at.col + dx, n.at.row + dy)).sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))[0];
    return near ? { ...n, at: { col: n.at.col + near.dx, row: n.at.row + near.dy } } : n;
  });
  // A boat is three tiles long: one with an end on the bank is pushed off it.
  m.props = m.props.map((p) => {
    const afloat = (col: number): boolean => [-1, 0, 1].every((d) => floor[Math.floor(p.row)]?.[Math.floor(col) + d] === "~");
    const off = p.art === "boat" ? [0, 1, -1].find((d) => afloat(p.col + d)) : 0;
    return off ? { ...p, col: p.col + off } : p;
  });
  // A wall's face is drawn over the row at its foot, so a rock there would hang on it.
  m.props = m.props.filter((p) => p.art !== "rock" || [0, 1].every((up) => floor[Math.floor(p.row) - up]?.[Math.floor(p.col)] !== "%"));
  return finish();
}

let below: AreaMap | undefined;
let above: AreaMap | undefined;
let coast: AreaMap | undefined;
let brasscrag: AreaMap | undefined;
let greyKeep: AreaMap | undefined;
/** The default entry for each shared map, without building its terrain. */
export function playMapId(area: AreaId): AreaId {
  if (caverns[area]) return "landing";
  if (sky[area]) return "steps";
  if (area in lowlands) return "saltreach";
  if (area in mountain) return "crags";
  if (area in citadel) return "greyfall";
  return area;
}

export function playMap(area: AreaId): AreaMap {
  const id = playMapId(area);
  const world = id === "landing" ? (below ??= underneath())
    : id === "steps" ? (above ??= skyWorld())
    : id === "saltreach" ? (coast ??= southernCoast())
    : id === "crags" ? (brasscrag ??= stronghold("crags"))
    : id === "greyfall" ? (greyKeep ??= stronghold("greyfall"))
    : null;
  return world ? { ...world, area, entry: mapCell(area, areaMap(area).entry) } : areaMap(area);
}

export function areaMap(id: AreaId): AreaMap {
  const build = BUILT[id];
  if (!build) throw new Error(`${AREAS.find((a) => a.id === id)?.name ?? id} has no map yet`);
  // A map on the sea or in the sky floats in it; underground, the rock round the caverns already does.
  if (!made.has(id)) {
    // Building swaps the island in use; whoever asked is still walking theirs.
    const was = islandInUse();
    const m = clearNotes(build());
    // Keep outdoor rest fires, but leave small flames and their light underground.
    if (m.base !== "rock") m.props = m.props.filter((p) => p.art !== "sconce" && p.art !== "flame");
    useIsland(was);
    // The Harbour's north edge is woods behind the castle hill, not the sea; the Ingle has the sea along its south.
    made.set(id, m.base === "rock" ? m : HILL.has(id) ? wooded(pad(m, 3)) : id === "harbour" ? wooded(pad(m, 3), 6) : pad(m, 3));
  }
  return made.get(id)!;
}
