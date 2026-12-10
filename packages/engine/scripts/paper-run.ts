// A run on paper, for tuning without playing: a Warrior walks the route, clears each area once (ground foes only, a
// blade cannot reach a flier), takes every gold stone, and puts each level XP buys into the attributes given in turn.
// No goods and no band, so the hero here is the weakest that has come this far.
//   pnpm paper                      levels into strength, vigour
//   pnpm paper vigour,endurance     or any other order
import { BOSS_KITS, FLYING, FOES, GOLD_STONE, NO_LEVELS, areaMap, kit, killXp, shown, weighed, xpLevel, type AreaId, type Levels } from "../src/index.ts";

/** The order the lands' weights climb in, each boss's arena after its land. */
const ROUTE: AreaId[] = ["landing", "ring", "harbour", "burg", "ramparts", "bullwall", "chapel", "belfry", "emberwood", "trollpit", "saltreach", "crags", "peak", "barrowmoor", "barrow", "undercroft", "deeps", "web", "fen", "keep", "steps", "hollow", "shellisle", "gilded", "sunhall", "greyfall", "throne"];
const build = (process.argv[2] ?? "strength,vigour").split(",") as (keyof Levels)[];

let xp = 0, gold = 0;
const lv = { ...NO_LEVELS };
const pc = (n: number, of: number) => `${Math.round((100 * n) / of)}%`.padStart(4);
console.log(`levels into ${build.join(", ")}\n`);
for (const area of ROUTE) {
  const level = xpLevel(xp).level;
  for (let i = Object.values(lv).reduce((a, b) => a + b, 0); i < level - 1; i++) lv[build[i % build.length]!]++;
  const k = kit(new Set(), lv, "warrior");
  const m = areaMap(area);
  const foes = m.dwellers.filter((d) => FOES[d.kind] && shown(d, new Set()) && !FLYING.has(d.kind) && d.kind !== "graveTotem").map((d) => ({ kind: d.kind, s: weighed(d.kind, FOES[d.kind]!, area) }));
  const fliers = m.dwellers.filter((d) => FLYING.has(d.kind) && shown(d, new Set())).length;
  const boss = foes.find((f) => BOSS_KITS[f.kind]);
  const rank = foes.filter((f) => !BOSS_KITS[f.kind]);
  let line = `${area.padEnd(10)} L${String(level).padStart(2)} hp${String(k.hp).padStart(4)} atk${String(k.attack).padStart(3)} gold${String(gold).padStart(6)} | `;
  if (boss) {
    const kitB = BOSS_KITS[boss.kind]!;
    const big = Math.max(boss.s.attack, ...Object.values(kitB.moves).map((mv) => mv.damage));
    line += `${boss.kind} hp ${boss.s.hp}, ${Math.ceil(boss.s.hp / k.attack)} hits to kill | biggest blow ${big} ${pc(big, k.hp)}, ${Math.ceil((k.hp + k.flasks * k.flask) / big)} to die with embers`;
  } else if (rank.length) {
    const hits = rank.map((f) => Math.ceil(f.s.hp / k.attack));
    const worst = Math.max(...rank.map((f) => f.s.attack));
    line += `${String(rank.length).padStart(2)} foes${fliers ? ` +${fliers} fliers` : ""}, ${(hits.reduce((a, b) => a + b, 0) / hits.length).toFixed(1)} hits to kill (most ${Math.max(...hits)}) | worst blow ${worst} ${pc(worst, k.hp)}`;
  } else line += "no foes";
  const gainXp = foes.reduce((a, f) => a + killXp(f.s), 0);
  const gainGold = Math.round(foes.reduce((a, f) => a + f.s.gold, 0) * k.greed) + m.props.filter((p) => p.art === "goldStone").length * GOLD_STONE;
  xp += gainXp;
  gold += gainGold;
  console.log(`${line} | +${gainXp} xp`);
}
console.log(`\nend: L${xpLevel(xp).level}, ${gold} gold`);
