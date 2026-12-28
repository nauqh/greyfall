import { describe, expect, it } from "vitest";

import { FLYING, FOES, MAPPED_AREAS, NPCS, tileDistance, STRAT_COLS, canStep, clearOfHigher, SEA_KINDS, AREAS, areaMap, beatOf, cavernDepth, DESCENTS, inTheWay, playMap, playMapId, mapCell, savedCell, districtOf, cellKey, edges, findPath, footprint, illSeated, isSlope, isWalkable, level, shown, solidCells, stairLean, stairsUnderHigh, stepsFrom, sunkWoods, unreached, useIsland, walked, type AreaId, type AreaMap, type Cell, MOVED } from "../src/index.ts";

const reach = walked;

function blockedCells(m: AreaMap): Set<number> {
  return new Set([...solidCells(m)].map((k) => {
    const [col, row] = k.split(",").map(Number);
    return cellKey({ col: col!, row: row! });
  }));
}

it("groups every dev destination under exactly one of the nine playable maps", () => {
  const entries = new Set(MAPPED_AREAS.map(playMapId));
  expect(entries.size).toBe(9);
  expect(new Set([...entries].map((id) => playMap(id).island)).size).toBe(9);
  for (const id of MAPPED_AREAS) expect(playMap(id).island).toBe(playMap(playMapId(id)).island);
});

it.each(["saltreach", "crags", "greyfall"] as const)("walks the joined surface from %s without changing saved coordinates", (first) => {
  const m = playMap(first);
  useIsland(m.island);
  expect(unreached(m)).toEqual([]);
  expect(stairsUnderHigh(m)).toEqual([]);
  const seen = reach(m.entry, blockedCells(m));
  for (const area of m.regions!) {
    expect(playMap(area).island).toBe(m.island);
    expect(m.exits.some((e) => e.to === area)).toBe(false);
    const src = areaMap(area);
    for (const { col, row } of [src.entry, ...src.fires, ...src.exits.map((e) => e.at)]) {
      const at = mapCell(area, { col, row });
      expect(savedCell(m, at)).toEqual({ area, col, row });
      expect(seen.has(cellKey(at)), `${area} at ${col},${row}`).toBe(true);
    }
  }
});

it("opens the Old Quay from the Drowned Village only, and halves the walk to the Warren", () => {
  const m = areaMap("fen");
  useIsland(m.island);
  const [quay] = m.locks!;
  const steps = (shut: Set<number>) => {
    const far = new Map([[cellKey(m.fires[0]!), 0]]);
    const q: Cell[] = [m.fires[0]!];
    for (const c of q) for (const n of stepsFrom(c)) if (!far.has(cellKey(n)) && !shut.has(cellKey(n))) far.set(cellKey(n), far.get(cellKey(c))! + 1), q.push(n);
    return far;
  };
  const solid = blockedCells(m);
  const shut = steps(new Set([...solid, ...quay!.cells.map(cellKey)]));
  const open = steps(solid);
  const warren = cellKey(m.fires[2]!);
  expect(shut.get(cellKey(quay!.from!))).toBeGreaterThan(100);
  expect(open.get(warren)! * 2).toBeLessThan(shut.get(warren)!);
});

// A name point on a tunnel claims no ground, and the next place over takes the whole chamber.
it.each(["undercroft", "deeps", "hollow"] as const)("gives every place in %s its own floor", (id) => {
  const m = areaMap(id);
  const own = new Map<string, number>();
  m.island.rows.forEach((line, row) => [...line].forEach((ch, col) => {
    const name = "~%T".includes(ch) ? undefined : districtOf(m, col, row)?.name;
    if (name) own.set(name, (own.get(name) ?? 0) + 1);
  }));
  for (const d of m.districts) expect(own.get(d.name) ?? 0, d.name).toBeGreaterThan(40);
});

it("leaves Smugglers' Nook by its own cut with the gallery shut", () => {
  const m = playMap("undercroft");
  useIsland(m.island);
  const shut = new Set([...blockedCells(m), ...[11, 12, 13, 14, 15, 16, 17].map((col) => cellKey(mapCell("undercroft", { col, row: 21 })))]);
  const seen = reach(mapCell("undercroft", { col: 14, row: 13 }), shut);
  expect(seen.has(cellKey(mapCell("undercroft", { col: 24, row: 30 })))).toBe(true);
});

it.each(MAPPED_AREAS)("keeps something in every pen in %s, and room for its beasts", (id) => {
  const m = areaMap(id);
  for (const f of m.fences) {
    const inside = (c: Cell) => c.col > f.col && c.col < f.col + f.w - 1 && c.row > f.row && c.row < f.row + f.h - 1;
    const at = (c: Cell) => ({ col: Math.round(c.col), row: Math.round(c.row) });
    const water = m.island.rows.some((l, row) => [...l].some((ch, col) => ch === "~" && inside({ col, row })));
    const held = m.dwellers.some((d) => inside(at(d))) || m.props.some((p) => inside(at(p)));
    expect(held || water, `${f.col},${f.row}`).toBe(true);
    if (m.dwellers.some((d) => (d.kind === "sheep" || d.kind === "pig") && inside(at(d)))) expect(Math.min(f.w, f.h), `${f.col},${f.row}`).toBeGreaterThanOrEqual(4);
  }
});

it("requires the timber bridge to walk from Stiltwater to Stillmere", () => {
  const m = playMap("saltreach");
  useIsland(m.island);
  const shut = blockedCells(m);
  for (const d of m.decks) if (d.planks === "east") shut.add(cellKey(d));
  expect(reach(m.entry, shut).has(cellKey(playMap("fen").entry))).toBe(false);
});

it.each(["crags", "greyfall"] as const)("keeps the boss and sky crossing beyond the fog in %s", (area) => {
  const m = playMap(area);
  useIsland(m.island);
  const arena = m.arenas![0]!;
  const blocked = blockedCells(m);
  const lift = m.exits.find((e) => e.kind === "lift")!;
  expect(lift.guard).toBe(arena.boss);
  expect(reach(m.entry, blocked).has(cellKey(lift.at))).toBe(true);
  const outside = reach(m.entry, new Set([...blocked, ...arena.gate.map(cellKey)]));
  expect(outside.has(cellKey(arena.inside))).toBe(false);
  expect(outside.has(cellKey(lift.at))).toBe(false);
  if (area === "greyfall") {
    const lock = m.locks!.find((l) => l.crown)!;
    expect(lock.crown).toEqual(["barrowKing", "weaver", "oldBamboo", "sunSentinel"]);
    const barred = reach(m.entry, new Set([...blocked, ...lock.cells.map(cellKey)]));
    expect(barred.has(cellKey(arena.inside))).toBe(false);
    for (const fire of m.fires) expect(barred.has(cellKey(fire))).toBe(true);
  }
});

it("joins the sky from the Watch Lift to the Throne Stair around solid scenery", () => {
  const m = playMap("steps");
  expect(m.exits.map((e) => e.name)).toEqual(["Watch Lift", "Gnome Lift", "Throne Stair"]);
  expect(illSeated(m)).toEqual([]);
  expect(stairsUnderHigh(m)).toEqual([]);
  useIsland(m.island);
  const solid = blockedCells(m);
  const seen = reach(m.entry, solid);
  const stranded: Cell[] = [];
  m.island.rows.forEach((line, row) => [...line].forEach((_, col) => {
    const key = cellKey({ col, row });
    if (isWalkable(col, row) && !solid.has(key) && !seen.has(key)) stranded.push({ col, row });
  }));
  expect(stranded).toEqual([]);
  for (const p of m.props) if (p.art === "goldStone") expect(seen.has(cellKey(p)), `Gold at ${p.col},${p.row}`).toBe(true);
  for (const e of m.exits) expect(seen.has(cellKey(e.at)), e.name).toBe(true);
});

it.each(["gilded", "sunhall"] as const)("can lose either stair flight in %s without cutting off the upper floors", (id) => {
  const m = areaMap(id);
  useIsland(m.island);
  const solid = blockedCells(m);
  const floor = reach(m.entry, solid);
  m.island.rows.forEach((line, row) => [...line].forEach((_, col) => {
    if (!isSlope(col, row)) return;
    const shut = new Set([...solid, cellKey({ col, row })]);
    expect(reach(m.entry, shut).size, `Without stair at ${col},${row}`).toBe(floor.size - 1);
  }));
});

it("seats the four Sun Hall archer towers a tile inside the rim", () => {
  const m = playMap("sunhall");
  useIsland(m.island);
  const towers = m.props.filter(p => p.art === "tower" && p.fixed && savedCell(m, p).area === "sunhall");
  expect(towers).toHaveLength(4);
  for (const { col, row } of towers) {
    for (let y = row - 1; y <= row + 1; y++) for (let x = col - 1; x <= col + 1; x++) {
      expect(isWalkable(x, y) && level(x, y) === level(col, row), `tower at ${col},${row} overhangs ${x},${y}`).toBe(true);
    }
  }
});

it("keeps both tiles of every sky stair clear of props and overhanging towers", () => {
  const m = playMap("steps");
  useIsland(m.island);
  m.island.rows.forEach((line, row) => [...line].forEach((_, col) => {
    if (!isSlope(col, row)) return;
    const over = m.props.filter((p) => {
      const dx = Math.abs(p.col - col), dy = p.row - row;
      if (p.art === "tower") return dx <= 1 && dy >= 0 && dy <= 3;
      return dx === 0 && (dy === 0 || dy === 1);
    });
    expect(over, `stair at ${col},${row}`).toEqual([]);
  }));
});

it("keeps the sky landmarks on level ground and two clear lanes on each side of the fountain", () => {
  const m = playMap("gilded");
  useIsland(m.island);
  const solid = blockedCells(m);
  for (const p of m.props.filter((p) => p.art.startsWith("sky"))) {
    for (const c of footprint(p)) {
      expect(isWalkable(c.col, c.row) && !isSlope(c.col, c.row), p.art).toBe(true);
      expect(level(c.col, c.row), p.art).toBe(level(p.col, p.row));
    }
  }
  const seen = reach(m.entry, solid);
  const vaults = m.props.filter((p) => p.art === "skyVault");
  expect(vaults).toHaveLength(2);
  for (const vault of vaults) {
    expect(solid.has(cellKey(vault))).toBe(true);
    expect(seen.has(cellKey({ col: vault.col, row: vault.row + 1 }))).toBe(true);
  }
  const fountain = m.props.find((p) => p.art === "skyFountain")!;
  for (const dy of [-2, -1, 1, 2]) for (let dx = -4; dx < 4; dx++) {
    const a = { col: fountain.col + dx, row: fountain.row + dy };
    const b = { col: a.col + 1, row: a.row };
    expect(canStep(a, b) && canStep(b, a) && !solid.has(cellKey(a)) && !solid.has(cellKey(b))).toBe(true);
  }
});

it("keeps sky saves in regional coordinates from every entrance", () => {
  const m = playMap("steps");
  expect(areaMap("steps").fires.map(({ col, row }) => [col, row])).toEqual([[102, 21], [61, 20], [15, 50]]);
  for (const area of ["steps", "gilded", "sunhall"] as const) {
    const part = playMap(area);
    expect(part.island).toBe(m.island);
    expect(savedCell(part, part.entry).area).toBe(area);
    for (const { col, row } of areaMap(area).fires) {
      const at = mapCell(area, { col, row });
      expect(part.fires).toContainEqual(expect.objectContaining(at));
      expect(savedCell(m, at)).toEqual({ area, col, row });
    }
  }
});

it("holds both roads to Throne Isle until the Sentinel falls and keeps the return open after the collapse", () => {
  const m = playMap("gilded");
  useIsland(m.island);
  const arena = m.arenas!.find((a) => a.boss === "sunSentinel")!;
  const throne = m.exits.find((e) => e.to === "throne")!.at;
  const solid = blockedCells(m);
  const gates = m.locks!.flatMap((l) => l.cells.map(cellKey));
  const outside = reach(m.entry, new Set([...solid, ...gates, ...arena.gate.map(cellKey)]));
  for (const f of m.fires) expect(outside.has(cellKey(f))).toBe(true);
  expect(outside.has(cellKey(arena.inside))).toBe(false);
  const fighting = reach(arena.inside, new Set([...solid, ...gates, ...arena.gate.map(cellKey)]));
  expect(fighting.has(cellKey(throne))).toBe(false);
  const inside = reach(m.entry, new Set([...solid, ...gates]));
  expect(inside.has(cellKey(arena.inside))).toBe(true);
  expect(inside.has(cellKey(throne))).toBe(false);
  const span = m.locks!.find((l) => l.key === "sunSentinel")!;
  const fall = arena.shifts!.flatMap((s) => s.fall ?? []).map(cellKey);
  const open = reach(arena.inside, solid);
  const collapsed = reach(arena.inside, new Set([...solid, ...fall]));
  expect(collapsed.size).toBe(open.size - fall.length);
  const after = reach(arena.inside, new Set([...solid, ...fall, ...span.cells.map(cellKey)]));
  expect(after.has(cellKey(throne))).toBe(true);
  expect(after.has(cellKey(m.entry))).toBe(true);
});

it("keeps Sunhold's saved fires and bars only Throne Isle before the Sentinel falls", () => {
  const m = areaMap("gilded");
  useIsland(m.island);
  expect(m.fires.map(({ col, row }) => [col, row])).toEqual([[14, 41], [36, 36], [75, 12], [67, 67]]);
  const span = m.locks!.find((lock) => lock.key === "sunSentinel")!;
  const seen = reach(m.entry, new Set([...blockedCells(m), ...span.cells.map(cellKey)]));
  for (const f of m.fires) expect(seen.has(cellKey(f))).toBe(true);
  expect(m.exits.filter((e) => !seen.has(cellKey(e.at))).map((e) => e.name)).toEqual(["Throne Stair", "The Gilded Span"]);
});

it("walks the whole Underneath on one floor, with no internal exits or changes to saved fire locations", () => {
  const m = playMap("landing");
  useIsland(m.island);
  const solid = blockedCells(m);
  const seen = reach(m.entry, solid);
  const stranded: Cell[] = [];
  m.island.rows.forEach((line, row) => [...line].forEach((tile, col) => {
    if (tile !== "." || !isWalkable(col, row)) return;
    const key = cellKey({ col, row });
    if (!solid.has(key) && !seen.has(key)) stranded.push({ col, row });
  }));
  expect(stranded).toEqual([]);
  for (const p of m.props) if (p.art === "goldStone") expect(seen.has(cellKey(p)), `Gold at ${p.col},${p.row}`).toBe(true);
  const below = AREAS.filter((a) => a.tier === "below").map((a) => a.id);
  for (const area of below) {
    const part = playMap(area);
    expect(part.island).toBe(m.island);
    expect(seen.has(cellKey(part.entry)), area).toBe(true);
    for (const { col, row } of areaMap(area).fires) {
      const at = mapCell(area, { col, row });
      expect(m.fires).toContainEqual(expect.objectContaining(at));
      expect(savedCell(m, at)).toEqual({ area, col, row });
      expect(seen.has(cellKey(at))).toBe(true);
    }
  }
  const cleft = mapCell("landing", { col: 58, row: 8 });
  expect(m.props).toContainEqual(expect.objectContaining({ art: "goldStone", ...cleft }));
  expect(seen.has(cellKey(cleft))).toBe(true);
  for (const e of m.exits) expect(below).not.toContain(e.to);
  for (const c of [...m.bosses, ...m.exits.map((e) => e.at)]) expect(seen.has(cellKey(c))).toBe(true);
});

it("can bypass the well corridor and Cistern Run through the sluices and burial cells", () => {
  const m = playMap("undercroft");
  useIsland(m.island);
  const shut = new Set(m.locks!.flatMap((l) => l.cells.map(cellKey)));
  for (let i = -2; i <= 2; i++) {
    shut.add(cellKey({ col: 160 + i, row: 71 }));
    shut.add(cellKey({ col: 214, row: 122 + i }));
  }
  const seen = reach(m.entry, shut);
  for (const at of [{ col: 160, row: 43 }, { col: 220, row: 99 }, playMap("deeps").entry])
    expect(seen.has(cellKey(at))).toBe(true);
});

it("never joins rock walls only at a corner", () => {
  const maps = new Set(MAPPED_AREAS.map((area) => playMap(area).island.rows));
  const corners: string[] = [];
  for (const rows of maps) for (let y = 1; y < rows.length; y++) {
    const above = rows[y - 1]!, row = rows[y]!;
    for (let x = 1; x < row.length; x++) {
      const nw = above[x - 1] === "%", ne = above[x] === "%";
      const sw = row[x - 1] === "%", se = row[x] === "%";
      if (nw !== ne && nw === se && ne === sw) corners.push(`${x},${y}`);
    }
  }
  expect(corners).toEqual([]);
});

it("lays the caverns' loose rocks on open floor and the water's in water, none up a wall's face", () => {
  const m = playMap("landing");
  const tile = (col: number, row: number) => m.island.rows[Math.floor(row)]?.[Math.floor(col)];
  const stray = m.props.filter((p) =>
    (p.art === "rock" && (tile(p.col, p.row) !== "." || tile(p.col, p.row - 1) === "%")) ||
    (p.art === "waterRock" && tile(p.col, p.row) !== "~"));
  expect(stray).toEqual([]);
  expect(m.notes!.filter(({ at }) => tile(at.col, at.row) !== "." || tile(at.col, at.row - 1) === "%").map((n) => n.at)).toEqual([]);
  expect(m.props.filter((p) => p.art === "boat" && [-1, 0, 1].some((d) => tile(p.col + d, p.row) !== "~")).map((p) => [p.col, p.row])).toEqual([]);
});

it("keeps the caverns' fish in the water, start to end of their beats", () => {
  const { island: { rows }, dwellers } = playMap("landing");
  const fish = dwellers.filter((d) => d.kind === "bombFish");
  expect(fish.length).toBeGreaterThan(0);
  expect(fish.flatMap((d) => [{ col: d.col, row: d.row }, d.to ?? d]).filter((c) => rows[c.row]?.[c.col] !== "~")).toEqual([]);
});

it("leaves no one-tile teeth along the caverns' shores", () => {
  const { island: { rows }, props } = playMap("landing");
  const held = new Set(props.map((p) => `${Math.floor(p.col)},${Math.floor(p.row)}`));
  const teeth: string[] = [];
  rows.forEach((line, y) => [...line].forEach((ch, x) => {
    const other = ch === "." ? "~" : ch === "~" ? "." : null;
    if (!other || held.has(`${x},${y}`)) return;
    if ([line[x - 1], line[x + 1], rows[y - 1]?.[x], rows[y + 1]?.[x]].filter((s) => s === other).length >= 3) teeth.push(`${x},${y}`);
  }));
  expect(teeth).toEqual([]);
});

it("keeps the Ring's lone rocks for the troll's charge to break on", () => {
  const rows = playMap("ring").island.rows;
  for (const [col, row] of [[31, 15], [37, 18], [19, 22], [23, 26], [21, 27], [30, 25]] as const) {
    const at = mapCell("ring", { col, row });
    expect(rows[at.row]![at.col]).toBe("%");
  }
});

it("keeps the seven descents clear, including both ways down to Hearthdeep", () => {
  const m = playMap("landing");
  useIsland(m.island);
  const solid = solidCells(m);
  expect(cavernDepth("landing")).toBe(1);
  expect(DESCENTS.map(([, , , , area]) => cavernDepth(area))).toEqual([2, 3, 3, 3, 4, 4, 5]);
  for (const [col, row, direction, from, to, length] of DESCENTS) {
    expect(cavernDepth(to)!).toBeGreaterThan(cavernDepth(from)!);
    expect(length % 3).toBe(0);
    for (const lane of [1, 2]) {
      let previous: Cell | undefined;
      for (let i = -1; i <= length; i++) {
        const along = direction === "north" ? length - 1 - i : i;
        const at = direction === "east" ? { col: col + along, row: row + lane } : { col: col + lane, row: row + along };
        const key = `${at.col},${at.row}`;
        expect(solid.has(key), key).toBe(false);
        expect(savedCell(m, at).area, key).toBe(i < length / 2 ? from : to);
        if (previous) expect(canStep(previous, at) && canStep(at, previous), key).toBe(true);
        previous = at;
      }
    }
  }
});

it("only changes depth on the seven stairways, never through a gap in a bank", () => {
  const m = playMap("landing");
  useIsland(m.island);
  const rows = m.island.rows;
  const depth = (col: number, row: number) => cavernDepth(savedCell(m, { col, row }).area);
  let crossings = 0;
  rows.forEach((line, y) => [...line].forEach((tile, x) => {
    if (tile !== "." || !isWalkable(x, y)) return;
    const here = depth(x, y);
    if (isWalkable(x + 1, y) && depth(x + 1, y) !== here) crossings++;
    if (isWalkable(x, y + 1) && depth(x, y + 1) !== here) crossings++;
  }));
  expect(crossings).toBe(2 * DESCENTS.length);
});

it("breaks up the merged cavern walls as well as the shorelines", () => {
  const m = playMap("landing");
  const rock = m.island.rows;
  // A rock a cavern's own map sets alone on its floor stays alone.
  const authored = new Set<number>();
  for (const a of AREAS.filter((a) => cavernDepth(a.id) !== undefined)) {
    const own = areaMap(a.id).island.rows;
    own.forEach((line, row) => [...line].forEach((tile, col) => {
      if (tile === "%" && ![line[col - 1], line[col + 1], own[row - 1]?.[col], own[row + 1]?.[col]].includes("%")) authored.add(cellKey(mapCell(a.id, { col, row })));
    }));
  }
  let tips = 0;
  rock.forEach((line, y) => [...line].forEach((tile, x) => {
    if (tile !== "%" || authored.has(cellKey({ col: x, row: y }))) return;
    const sides = [line[x - 1], line[x + 1], rock[y - 1]?.[x], rock[y + 1]?.[x]];
    const connected = sides.filter((side) => side === "%").length;
    if (!connected) throw new Error(`Detached wall at ${x},${y}`);
    if (connected === 1) tips++;
  }));
  expect(tips).toBeLessThanOrEqual(203);
  // The land survey counts woods but skips rock. Both are solid edges here.
  const rows = m.island.rows.map((line) => line.replaceAll("%", "T"));
  const rim = edges({ ...m, island: { ...m.island, rows } });
  expect(rim.runs).toBeLessThanOrEqual(3.5);
  expect(rim.flats).toBeLessThanOrEqual(1.5);
  expect(rim.run.n, rim.run.at).toBeLessThanOrEqual(11);
});

it("keeps the drain and both lake approaches barred until opened", () => {
  const m = playMap("landing");
  useIsland(m.island);
  const shut = (names: string[]) => new Set(m.locks!.filter((l) => names.includes(l.name)).flatMap((l) => l.cells.map(cellKey)));
  const drain = m.locks!.find((l) => l.name === "Salt Drain")!;
  expect(drain.guard).toBeUndefined();
  expect(drain.flag).toBe("saltDrainOpen");
  const bars = shut(["Salt Drain"]);
  const seen = reach(m.entry, bars);
  expect(seen.has(cellKey(m.exits.find((e) => e.name === "The Boat")!.at))).toBe(true);
  expect(seen.has(cellKey(drain.from!))).toBe(false);
  expect(reach(playMap("undercroft").entry, bars).has(cellKey(drain.from!))).toBe(true);
  expect(seen.has(cellKey(playMap("ring").entry))).toBe(true);
  expect(seen.has(cellKey(playMap("undercroft").entry))).toBe(false);
  const lake = cellKey(playMap("hollow").entry);
  expect(reach(m.entry, shut(["Sinking Stair", "Flood Stair"])).has(lake)).toBe(false);
  for (const gate of ["Sinking Stair", "Flood Stair"]) expect(reach(m.entry, shut([gate])).has(lake)).toBe(true);
});

// The scene draws a building from its colour's sheet, so one with no colour has no art and crashes the map.
it.each(MAPPED_AREAS)("gives every building on %s a colour", (id) => {
  const buildings = new Set(["archery", "barracks", "castle", "house1", "house2", "house3", "monastery", "tower"]);
  expect(areaMap(id).props.filter((p) => buildings.has(p.art) && !p.color).map((p) => `${p.art} ${p.col},${p.row}`)).toEqual([]);
  // And only a building: a coloured prop is drawn from a building sheet, which nothing else has.
  expect(areaMap(id).props.filter((p) => !buildings.has(p.art) && p.color).map((p) => `${p.art} ${p.col},${p.row}`)).toEqual([]);
});

it.each(MAPPED_AREAS)("leaves every way out, fire, note and dweller of %s in reach round the solid props", (id) => {
  const m = areaMap(id);
  useIsland(m.island);
  const shut = new Set([...solidCells(m)].map((k) => cellKey({ col: Number(k.split(",")[0]), row: Number(k.split(",")[1]) })));
  const seen = reach(m.entry, shut, m);
  const byOne = (c: Cell) => [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => seen.has(cellKey({ col: c.col + dc, row: c.row + dr }))));
  for (const e of m.exits) expect(byOne(e.at), `${id} exit ${e.name}`).toBe(true);
  for (const f of m.fires) expect(byOne(f), `${id} fire ${f.col},${f.row}`).toBe(true);
  for (const n of m.notes ?? []) expect(byOne(n.at), `${id} note ${n.at.col},${n.at.row}`).toBe(true);
  for (const n of NPCS.flatMap((x) => [{ id: x.id, area: x.area, at: x.at }, ...(x.later ?? []).map((s) => ({ id: x.id, area: s.area, at: s.at }))])) {
    if (n.area === id && n.at) expect(byOne(n.at), `${id} ${n.id}`).toBe(true);
  }
});

it("keeps Highward's porters on fixed routes and changes traders when the Warlord falls", () => {
  const m = areaMap("burg");
  useIsland(m.island);
  const posts = solidCells(m);
  const jobs = m.dwellers.filter((d) => d.returnAct || d.act === "carry");
  for (const d of jobs) {
    expect(d.to, `porter at ${d.col},${d.row}`).toBeDefined();
    const to = d.to!;
    const path = findPath(d, to, (c) => posts.has(`${c.col},${c.row}`));
    // The scene skips a beat if the detour is too long.
    expect(path?.length, `${d.col},${d.row}`).toBeLessThanOrEqual(2 * (Math.abs(to.col - d.col) + Math.abs(to.row - d.row)) + 8);
  }
  const traders = jobs.filter((d) => d.returnAct);
  expect(traders.filter((d) => shown(d, new Set())).map((d) => d.color)).toContain("black");
  expect(traders.filter((d) => shown(d, new Set(["warlordDead"]))).map((d) => d.color)).toEqual(["blue", "blue"]);
});

it.each([...new Set(MAPPED_AREAS.map(playMapId))])("lets all who walk in %s do it round what stands there", (id) => {
  const m = playMap(id);
  useIsland(m.island);
  const posts = inTheWay(m);
  const stood = m.dwellers.filter((d) => d.to && !FOES[d.kind] && !SEA_KINDS.has(d.kind) && !FLYING.has(d.kind) && !beatOf(d, posts));
  expect(stood.map((d) => `${d.color} ${d.kind} at ${d.col},${d.row} to ${d.to!.col},${d.to!.row}`)).toEqual([]);
});

it("keeps Lower Burg packs together and beyond the reach of workers and traders", () => {
  const m = areaMap("burg");
  useIsland(m.island);
  const posts = solidCells(m);
  const folk = NPCS.flatMap((n) => n.area === "burg" ? [n.at] : []);
  for (const d of m.dwellers) {
    if (FOES[d.kind]) continue;
    folk.push(d);
    if (d.to) folk.push(d.to, ...(findPath(d, d.to, (c) => posts.has(`${c.col},${c.row}`)) ?? []));
  }
  // The Lower Burg is 96 by 64, with its entry at (48, 60) before the wards are joined.
  const camps = m.dwellers.filter((d) => FOES[d.kind] && Math.abs(d.col - m.entry.col) < 48 && d.row >= m.entry.row - 60);
  expect(camps).toHaveLength(20);
  for (const foe of camps) {
    const at = `${foe.kind} at ${foe.col},${foe.row}`;
    expect(camps.filter((other) => other !== foe && tileDistance(foe, other) <= 4).length, at).toBeGreaterThanOrEqual(2);
    expect(Math.min(...folk.map((p) => tileDistance(foe, p))), at).toBeGreaterThan(FOES[foe.kind]!.leash);
  }
});

it("leaves both halves of each Highward stair clear", () => {
  const m = areaMap("burg");
  useIsland(m.island);
  m.island.rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (!isSlope(c, r)) return;
    const side = "<[{(".includes(ch) ? 1 : -1;
    const height = level(c, r);
    expect([level(c + side, r), level(c - side, r), level(c, r + 1)], `${c},${r}`).toEqual([height, height - 1, height - 1]);
  }));
});

it("keeps small decorative fires off outdoor maps", () => {
  for (const id of MAPPED_AREAS) {
    const m = areaMap(id);
    if (m.base !== "rock") expect(m.props.filter((p) => p.art === "sconce" || p.art === "flame"), id).toEqual([]);
  }
});

describe.each(MAPPED_AREAS)("the %s area map", (id) => {
  const m = areaMap(id);

  it("tops every stair with ground that goes on, not a tile whose one way off is back down", () => {
    useIsland(m.island);
    m.island.rows.forEach((line, row) =>
      [...line].forEach((ch, col) => {
        if (!isSlope(col, row)) return;
        const top = { col: col + ("<[{(".includes(ch) ? 1 : -1), row };
        expect(stepsFrom(top).some((n) => n.col !== col || n.row !== row), `${ch} at ${col},${row}`).toBe(true);
      }),
    );
  });

  it("is a whole rectangle of tiles, every exit and every height walkable from the entry", () => {
    expect(m.island.rows.every((l) => l.length === m.island.rows[0]!.length)).toBe(true);
    useIsland(m.island);
    const all = reach(m.entry, new Set(), m);
    for (const e of m.exits) expect(all.has(cellKey(e.at)), `${e.name} at ${e.at.col},${e.at.row}`).toBe(true);
    // Every patch at once, so one run shows all the ground a map cuts off.
    expect(unreached(m).map((u) => `${u.size} tiles at height ${u.height} by ${u.at.col},${u.at.row}`)).toEqual([]);
  });

  it("keeps trees, rocks and bushes off its stairs' landings", () => {
    useIsland(m.island);
    const near = (col: number, row: number) => [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => isSlope(col + dc, row + dr)));
    const on = m.props.filter((p) => ["tree", "rock", "bush"].includes(p.art) && near(Math.round(p.col), Math.round(p.row)));
    expect(on.map((p) => `${p.art} at ${p.col},${p.row}`)).toEqual([]);
  });

  // Cut off from one, the scene's carrier waits on it for good and says nothing.
  it("gives its wood carriers a way to the tile under every log pile", () => {
    useIsland(m.island);
    const shut = solidCells(m);
    for (const d of m.dwellers) shut.add(`${d.col},${d.row}`);
    const piles = m.props.filter((p) => p.art === "logPile").map((p) => ({ col: Math.round(p.col), row: Math.round(p.row) + 1 }));
    const cut = m.dwellers
      .filter((d) => d.act === "carry" && !d.to)
      .flatMap((d) => piles.filter((to) => !findPath({ col: d.col, row: d.row }, to, (c) => shut.has(`${c.col},${c.row}`) && !(c.col === to.col && c.row === to.row))).map((to) => `${d.col},${d.row} to ${to.col},${to.row}`));
    expect(cut).toEqual([]);
  });

  it("stands its pillars and statues on open ground, no tree, ledge or water at their foot", () => {
    const at = (c: number, r: number) => m.island.rows[Math.floor(r)]![Math.floor(c)]!;
    const off = m.props.filter((p) => p.art === "statue" || (p.art === "column" && p.frame !== 2)).filter((p) => {
      const own = at(p.col, p.row);
      const half = p.art === "statue" ? 0.8 : 0.45;
      return "T%~".includes(own) || [-half, half].some((x) => at(p.col + 0.5 + x, p.row + 1.2) !== own);
    });
    expect(off.map((p) => `${p.art} at ${p.col},${p.row}`)).toEqual([]);
  });

  it("keeps its rocks clear of higher ground, off the edge above or beside them", () => {
    if (m.base === "rock") return;
    useIsland(m.island);
    const on = m.props.filter((p) => p.art === "rock" && !clearOfHigher(p.col, p.row));
    expect(on.map((p) => `rock at ${p.col},${p.row}`)).toEqual([]);
  });

  it("walks every walker's beat on foot, round the cliffs and by the stairs", () => {
    useIsland(m.island);
    for (const d of m.dwellers) if (d.to && !SEA_KINDS.has(d.kind) && !FLYING.has(d.kind)) expect(reach(d).has(cellKey(d.to)), `${d.kind} at ${d.col},${d.row}`).toBe(true);
  });

});

it("shuts the Keep behind its gate off the Burg until the bull's key, and its Watch Lift until ridden down from the sky", () => {
  const gate = areaMap("burg").locks!.find((l) => l.name === "Keep Gate")!;
  expect(gate.key).toBe("minotaur");
  const lift = areaMap("burg").exits.find((e) => e.name === "Watch Lift")!;
  expect(lift.shut).toBe("watchLiftOpen");
  expect(areaMap("harbour").exits.some((e) => e.to === "steps")).toBe(false);
});

it("keeps Lanternport to its roads: no level ground clear over ten tiles a side", () => {
  const m = areaMap("harbour");
  useIsland(m.island);
  const [on, solid] = [walked(m.entry), solidCells(m)];
  const rows = m.island.rows;
  const side = rows.map((l) => [...l].map(() => 0));
  let widest = 0;
  for (let r = rows.length - 2; r >= 0; r--) {
    for (let c = rows[r]!.length - 2; c >= 0; c--) {
      if (!on.has(cellKey({ col: c, row: r })) || solid.has(`${c},${r}`)) continue;
      const level = [[1, 0], [0, 1], [1, 1]].every(([dc, dr]) => rows[r + dr!]![c + dc!] === rows[r]![c]);
      side[r]![c] = level ? 1 + Math.min(side[r + 1]![c]!, side[r]![c + 1]!, side[r + 1]![c + 1]!) : 1;
      widest = Math.max(widest, side[r]![c]!);
    }
  }
  expect(widest).toBeLessThanOrEqual(10);
});

it("shuts Lanternport's hill road and cliff path, nothing but the lookout behind them", () => {
  const m = areaMap("harbour");
  useIsland(m.island);
  const lock = (name: string) => m.locks!.find((l) => l.name === name)!;
  const steps = (from: Cell, to: Cell, shut: Cell[]) => {
    const no = new Set(shut.map((c) => `${c.col},${c.row}`));
    return findPath(from, to, (c) => no.has(`${c.col},${c.row}`))?.length ?? Infinity;
  };
  const [top, cliff] = [lock("The Hill Road"), lock("The Cliff Path")];
  const [hills, ember] = [top.from!, m.exits.find((e) => e.name === "Ember Gate")!.at];
  expect(steps(hills, ember, top.cells)).toBeGreaterThan(2 * steps(hills, ember, []));
  expect(steps(hills, ember, top.cells)).toBeLessThan(Infinity);
  const seen = reach(m.entry, new Set([...top.cells, ...cliff.cells].map(cellKey)));
  const cut = m.props.filter((p) => p.art === "goldStone" && ![-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => seen.has(cellKey({ col: p.col + dc, row: p.row + dr })))));
  expect(cut.map((p) => `${p.col},${p.row}`).sort()).toEqual(["73,77", "74,76", "75,75"]);
  const open = reach(m.entry);
  const lost = [...open].filter((k) => !seen.has(k)).length - top.cells.length - cliff.cells.length;
  expect(lost, "ground behind the cliff path's fences").toBeLessThan(90);
});

it("has one way up Greyfall past every shut way: the Pits, the Gallows Yard, the east stair, the bastion", () => {
  const m = areaMap("greyfall");
  useIsland(m.island);
  const at = (col: number, row: number) => cellKey({ col: col + 3, row: row + 3 });
  const shut = [...blockedCells(m), ...m.locks!.flatMap((l) => l.cells.map(cellKey))];
  const keep = at(79, 13);
  const all = reach(m.entry, new Set(shut));
  for (const to of [keep, ...m.fires.map(cellKey)]) expect(all.has(to), String(to)).toBe(true);
  for (const [name, cells] of [["the Pits", [at(46, 56)]], ["the east stair", [at(104, 47)]], ["the bastion", [at(78, 42), at(87, 42)]]] as const) {
    expect(reach(m.entry, new Set([...shut, ...cells])).has(keep), name).toBe(false);
  }
  // Rotfield is come to from above, by the chapel, until its gate is unbarred.
  expect(all.has(at(42, 36))).toBe(true);
  expect(reach(m.entry, new Set([...shut, at(46, 12)])).has(at(42, 36))).toBe(false);
});

it("carries a save's fires and gold stones from the old Lanternport onto the new", () => {
  const now = (col: number, row: number) => {
    for (const m of MOVED) if (m.from === "harbour" && (!m.box || (col >= m.box.x && col < m.box.x + m.box.w && row >= m.box.y && row < m.box.y + m.box.h))) [col, row] = [col + m.dc, row + m.dr];
    return `${col},${row}`;
  };
  const m = areaMap("harbour");
  expect(([[49, 56], [33, 18], [93, 74]] as const).map(([c, r]) => now(c, r))).toEqual(m.fires.map((f) => `${f.col},${f.row}`));
  const stones = new Set(m.props.filter((p) => p.art === "goldStone").map((p) => `${p.col},${p.row}`));
  const old = [[79, 24], [90, 41], [92, 41], [91, 38], [88, 41], [19, 40], [100, 65], [99, 44], [111, 76]] as const;
  expect(old.map(([c, r]) => now(c, r)).filter((k) => !stones.has(k))).toEqual([]);
});

describe("the Harbour's stairs", () => {
  const m = areaMap("harbour");
  const take = () => useIsland(m.island);

  it("climb every stair along its slope, never straight across or straight up", () => {
    take();
    for (let row = 0; row < m.island.rows.length; row++)
      for (let col = 0; col < m.island.rows[0]!.length; col++) {
        const ch = m.island.rows[row]![col]!;
        if (!isSlope(col, row)) continue;
        const top = { col, row };
        const open = col + ("<[{(".includes(ch) ? -1 : 1);
        expect(level(open, row), `${ch} at ${col},${row} open side`).toBe(level(col, row) - 1);
        expect(canStep(top, { col: open, row }) || canStep({ col: open, row }, top), `${ch} at ${col},${row} across`).toBe(false);
        expect(canStep(top, { col, row: row + 1 }) || canStep({ col, row: row + 1 }, top), `${ch} at ${col},${row} up its foot`).toBe(false);
        const low = { col: open, row: row + 1 };
        expect(canStep(top, low) && canStep(low, top), `${ch} at ${col},${row} along its slope`).toBe(true);
      }
  });

  it("turn any push that leans into a stair up or down its slope", () => {
    take();
    for (let row = 0; row < m.island.rows.length; row++)
      for (let col = 0; col < m.island.rows[0]!.length; col++) {
        const ch = m.island.rows[row]![col]!;
        if (!isSlope(col, row)) continue;
        const t = "<[{(".includes(ch) ? 1 : -1;
        const top = { col, row };
        const up: [number, number] = [t, -1];
        const down: [number, number] = [-t, 1];
        for (const from of [{ col: col - t, row }, { col: col - t, row: row + 1 }, { col, row: row + 1 }]) {
          expect(stairLean(from, 0, -1), `up from ${from.col},${from.row} to ${ch} at ${col},${row}`).toEqual(up);
          expect(stairLean(from, t, 0), `${t > 0 ? "right" : "left"} from ${from.col},${from.row} to ${ch} at ${col},${row}`).toEqual(up);
        }
        expect(stairLean(top, 0, 1), `down off ${ch} at ${col},${row}`).toEqual(down);
        expect(stairLean(top, -t, 0), `off the open side of ${ch} at ${col},${row}`).toEqual(down);
      }
  });

});

describe("the Emberwood", () => {
  const m = areaMap("emberwood");

  it("reaches every district and both ends of the Drawn Plank on foot with the plank still barred", () => {
    useIsland(m.island);
    const plank = m.locks!.find((l) => l.name === "The Drawn Plank")!;
    const seen = reach(m.entry, new Set(plank.cells.map(cellKey)));
    const byOne = (c: Cell) => [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => seen.has(cellKey({ col: c.col + dc, row: c.row + dr }))));
    for (const d of m.districts) expect(byOne(d.at), d.name).toBe(true);
    expect(seen.has(cellKey(plank.from!)), "the plank's lever side").toBe(true);
    for (const c of plank.cells) expect(byOne({ col: c.col, row: c.row + 1 }), "the plank's barred side").toBe(true);
  });

  it("heaps the Cinder Ford's bridge shut, the horn and both banks reached the long way round", () => {
    useIsland(m.island);
    const pile = m.locks!.find((l) => l.name === "The Rockpile")!;
    const plank = m.locks!.find((l) => l.name === "The Drawn Plank")!;
    const seen = reach(m.entry, new Set([...pile.cells, ...plank.cells].map(cellKey)));
    const byOne = (c: Cell) => [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => seen.has(cellKey({ col: c.col + dc, row: c.row + dr }))));
    expect(byOne(pile.lever!.at), "the horn").toBe(true);
    expect(byOne(m.fires.find((f) => f.row < pile.cells[0]!.row && Math.abs(f.col - pile.cells[0]!.col) < 10)!), "the ford's fire").toBe(true);
    expect(byOne(m.arenas![0]!.gate[0]!), "the hollow's fog up the Ash Road").toBe(true);
    // Come in by the Ember Gate, the Belfry never climbed, the same ground is open.
    expect(seen.has(cellKey(m.exits[0]!.arrive ?? m.exits[0]!.at)) || byOne(m.exits[0]!.at), "the Ember Gate").toBe(true);
  });

  it("has one way to the bull past every shut way, through Warren Hill, and Crag Foot to come back for once he falls", () => {
    useIsland(m.island);
    const at = (name: string) => m.districts.find((d) => d.name === name)!.at;
    const lock = (name: string) => m.locks!.find((l) => l.name === name)!;
    const shut = [...lock("The Rockpile").cells, ...lock("The Drawn Plank").cells, ...lock("The Crag Road").cells];
    const from = (more: Cell[]) => reach(m.entry, new Set([...shut, ...more].map(cellKey)));
    const byOne = (seen: Set<number>, c: Cell) => [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => seen.has(cellKey({ col: c.col + dc, row: c.row + dr }))));
    const fog = m.arenas![0]!.gate[0]!;
    expect(byOne(from([]), fog), "the bull's fog").toBe(true);
    expect(byOne(from([]), at("Crag Foot")), "Crag Foot while the bull lives").toBe(false);
    expect(lock("The Crag Road").guard).toBe("minotaur");
    const ford = Array.from({ length: 12 }, (_, i) => ({ col: 10 + i, row: 80 }));
    expect(byOne(from(ford), fog), "the bull with the Pine Ford shut").toBe(false);
  });

  it("keeps its three ways out by name", () => {
    expect(m.exits.map((e) => [e.name, e.to])).toEqual([["Ember Gate", "harbour"], ["The Postern", "burg"], ["Crag Stair", "crags"]]);
    expect(m.exits[0]!.opens).toBe("emberGateOpen");
  });
});

// The Ladder joins the wall to the square only once the boar falls, the Bell Stair only the roof to its loft: the
// rest of Highward is one walk, up through the Ramparts, over the wall and down the Gun Bridge, and west into the Keep.
// The Sally Port joins the Keep's lookout to the Gate Yard once unbarred from the Keep.
it("walks Highward from the Burg Gate to the Bull's Wall, the Chapel Ward and the Keep", () => {
  const m = areaMap("burg");
  useIsland(m.island);
  const shut = new Set([...solidCells(m)].map((k) => cellKey({ col: Number(k.split(",")[0]), row: Number(k.split(",")[1]) })));
  const seen = reach(m.exits.find((e) => e.name === "Burg Gate")!.at, shut);
  const byOne = (c: Cell) => [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => seen.has(cellKey({ col: c.col + dc, row: c.row + dr }))));
  expect(m.arenas!.find((a) => a.boss === "rampartBull")!.gate.some(byOne), "the Bull's Wall's fog").toBe(true);
  expect(m.arenas!.find((a) => a.boss === "stoneWarden")!.gate.some(byOne)).toBe(true);
  for (const name of ["The Old Lift", "Watch Lift", "The Postern"]) expect(byOne(m.exits.find((e) => e.name === name)!.at), name).toBe(true);
  const port = m.exits.filter((e) => e.name === "The Sally Port");
  expect(port.map((e) => [e.opens, e.shut])).toEqual([[undefined, "sallyPortOpen"], ["sallyPortOpen", undefined]]);
  for (const e of port) expect(byOne(e.at), `the Sally Port at ${e.at.col},${e.at.row}`).toBe(true);
});

it("lets nobody round the Keep Gate: shut, the Keep is cut off from the Burg; open, it is walked to", () => {
  const m = areaMap("burg");
  useIsland(m.island);
  const gate = m.locks!.find((l) => l.name === "Keep Gate")!;
  const courtyard = cellKey({ col: 32, row: 21 });
  const posts = blockedCells(m);
  expect(reach(m.entry, posts).has(courtyard), "open").toBe(true);
  expect(reach(m.entry, new Set([...posts, ...gate.cells.map(cellKey)])).has(courtyard), "shut").toBe(false);
});

describe.each(MAPPED_AREAS.flatMap((id) => (areaMap(id).arenas ?? []).map((a) => [id, a.boss] as const)))("the %s arena of %s", (id, boss) => {
  const m = areaMap(id);
  const arena = m.arenas!.find((a) => a.boss === boss)!;
  const shifted = (arena.shifts ?? []).flatMap((s) => [...(s.fall ?? []), ...(s.rise ?? [])]);

  it("shifts only open ground inside its map", () => {
    useIsland(m.island);
    const solid = solidCells(m);
    for (const c of shifted) {
      expect(c.row >= 0 && c.row < m.island.rows.length && c.col >= 0 && c.col < m.island.rows[0]!.length, `${c.col},${c.row}`).toBe(true);
      expect(isWalkable(c.col, c.row) && !solid.has(`${c.col},${c.row}`), `${c.col},${c.row} open`).toBe(true);
    }
  });

  it("keeps every shift off the props, which would draw over a pit, and off the boss's home and beat", () => {
    const decor = new Set(m.props.flatMap((p) => footprint(p)).map(cellKey));
    const boss = m.dwellers.find((d) => d.kind === arena.boss)!;
    const home = [boss, ...(boss.to ? [boss.to] : [])].map((c) => ({ col: Math.round(c.col), row: Math.round(c.row) }));
    for (const c of shifted) {
      expect(decor.has(cellKey(c)), `${c.col},${c.row} under a prop`).toBe(false);
      expect(home.some((h) => Math.max(Math.abs(h.col - c.col), Math.abs(h.row - c.row)) <= 1), `${c.col},${c.row} by the boss's home`).toBe(false);
    }
  });

  it("keeps the boss, its inside and every way out in reach once every shift has fired", () => {
    useIsland(m.island);
    const shut = new Set([...[...solidCells(m)].map((k) => cellKey({ col: Number(k.split(",")[0]), row: Number(k.split(",")[1]) })), ...shifted.map(cellKey)]);
    const seen = reach(m.entry, shut, m);
    const near = (c: Cell, k = 1) => Array.from({ length: 2 * k + 1 }, (_, i) => i - k).some((dr, _, d) => d.some((dc) => seen.has(cellKey({ col: c.col + dc, row: c.row + dr }))));
    const byOne = (c: Cell) => near(c);
    expect(seen.has(cellKey(arena.inside)), "inside").toBe(true);
    for (const e of m.exits) expect(byOne(e.at), e.name).toBe(true);
    const boss = m.dwellers.find((d) => d.kind === arena.boss)!;
    expect(byOne(boss), "the boss").toBe(true);
    // A swing within three tiles rings it.
    if (arena.bell) expect(near(arena.bell, 3), "the bell").toBe(true);
    // No shift strands ground that was reached before it: a hero standing there would be cut off.
    const before = reach(m.entry, new Set([...solidCells(m)].map((k) => cellKey({ col: Number(k.split(",")[0]), row: Number(k.split(",")[1]) }))), m);
    const stranded = [...before].filter((k) => !seen.has(k) && !shut.has(k));
    expect(stranded.map((k) => `${k % STRAT_COLS},${Math.floor(k / STRAT_COLS)}`), "ground cut off").toEqual([]);
  });
});

/**
 * What each land still carries of the faults the survey finds, as of December 2026: houses that stand badly, stairs
 * under higher ground, woods sunk in a table, and its longest straight and flat edges. A land left out is held to none
 * of the first three and to Lanternport's edges. Lower a number when a rework clears it; never raise one.
 */
const CEILING: Partial<Record<AreaId, Partial<{ houses: number; stairs: number; woods: number; run: number; flat: number }>>> = {
  crags: { run: 24, flat: 25 },
  greyfall: { run: 36, flat: 36 },
};

describe.each(MAPPED_AREAS)("the survey of %s", (id) => {
  const m = areaMap(id);
  const top = { houses: 0, stairs: 0, woods: 0, run: 16, flat: 19, ...CEILING[id] };

  it("seats its houses on their own ground, no cliff over the row behind, the door on open ground", () => {
    expect(illSeated(m).length, illSeated(m).map((c) => `${c.col},${c.row}`).join(" ")).toBeLessThanOrEqual(top.houses);
  });

  it("puts lower ground over its stairs and stands its woods on their own height", () => {
    expect(stairsUnderHigh(m).length, stairsUnderHigh(m).map((c) => `${c.col},${c.row}`).join(" ")).toBeLessThanOrEqual(top.stairs);
    expect(sunkWoods(m).length, sunkWoods(m).map((w) => `${w.size} by ${w.at.col},${w.at.row}`).join(" ")).toBeLessThanOrEqual(top.woods);
  });

  it("keeps its edges stepping, no straighter than it was", () => {
    const e = edges(m);
    expect(e.run.n, e.run.at).toBeLessThanOrEqual(top.run);
    expect(e.flat.n, e.flat.at).toBeLessThanOrEqual(top.flat);
  });
});
