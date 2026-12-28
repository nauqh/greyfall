import { describe, expect, it } from "vitest";

import { SECOND, secondNext, TAUGHT, knows, RECKONINGS, areaMap, reckoningDue, reckoningRow, reckoningStep, BLOW, bodily, AREA_WEIGHT, weighed, BOSS_KITS, bossAim, vary, FOES, GIFTS, HERO, LENT, ITEMS, LOOT, lootDrop, NPCS, LEVEL_UP, NO_LEVELS, SOFT_CAP, savedLevels, heroLevel, swingWait, HEAVY, heavyBlow, heavyCost, heavyWait, STRIKES, strikeFor, SPIRIT, SKILLS, skillFor, CHARGE, chargeLevel, titleOf, type Levels, kit, levelXp, xpLevel, xpAt, killXp, onOffer, NOTHING_WORN, toggleWorn, wearIfFree, WEIGHT, STAMINA, swingCost, PARRY, parries, SLIP, slips, COUNTER, PACE, breaksWindup, block, canAct, recover, spend, clearLine, clearShot, comboStep, drink, findPath, canReach, foeIntent, routeToward, smoothPath, struck, throughGuard, useIsland } from "../src/index.ts";

const goblin = FOES.torch!;
const home = { col: 10, row: 10 };

describe("a monster's intent", () => {
  it("idles at its post with no hero about", () => {
    expect(foeIntent(home, home, null, goblin)).toBe("idle");
    expect(foeIntent(home, home, { col: 30, row: 30 }, goblin)).toBe("idle");
  });

  it("strikes a hero beside it, diagonals included", () => {
    expect(foeIntent(home, home, { col: 11, row: 11 }, goblin)).toBe("attack");
  });

  it("chases a hero it has noticed", () => {
    expect(foeIntent(home, home, { col: 10 + goblin.aggro, row: 10 }, goblin)).toBe("chase");
    expect(foeIntent(home, home, { col: 10 + goblin.aggro + 1, row: 10 }, goblin)).toBe("idle");
  });

  it("gives up past its leash and walks home, even with the hero beside it", () => {
    const far = { col: 10 + goblin.leash + 1, row: 10 };
    expect(foeIntent(far, home, { col: far.col + 1, row: 10 }, goblin)).toBe("return");
  });

  it("does not chase a hero who has run beyond its leash", () => {
    const near = { col: 10 + goblin.leash - 1, row: 10 };
    expect(foeIntent(near, home, { col: 10 + goblin.leash + 2, row: 10 }, goblin)).toBe("return");
  });
});

describe("a blow", () => {
  it("takes its attack off and never goes below nothing", () => {
    expect(struck(30, HERO.attack)).toBe(18);
    expect(struck(5, HERO.attack)).toBe(0);
  });

  it("chains three swings, then starts over, and a pause breaks the chain", () => {
    let step = 0;
    const steps = [];
    for (let i = 0; i < 4; i++) steps.push((step = comboStep(step, 0)));
    expect(steps).toEqual([1, 2, 3, 1]);
    expect(comboStep(1, HERO.combo + 0.1)).toBe(1);
  });

  it("is mostly turned by a raised shield, but never wholly", () => {
    for (const foe of Object.values(FOES)) {
      expect(throughGuard(foe!.attack)).toBeLessThan(foe!.attack);
      expect(throughGuard(foe!.attack)).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("a thrower and a flyer", () => {
  it("throws from its range instead of walking up", () => {
    const gnoll = FOES.gnoll!;
    expect(foeIntent(home, home, { col: 10 + gnoll.range!, row: 10 }, gnoll)).toBe("attack");
    expect(foeIntent(home, home, { col: 10 + gnoll.range! + 1, row: 10 }, gnoll)).toBe("chase");
  });

  it("needs a clear line: a house or a wood between hides the mark", () => {
    const house = (c: { col: number; row: number }) => c.col === 12 && c.row === 10;
    expect(clearShot({ col: 10, row: 10 }, { col: 14, row: 10 }, house)).toBe(false);
    expect(clearShot({ col: 10, row: 10 }, { col: 14, row: 12 }, house)).toBe(true);
    // Standing in the doorway is not hiding behind the wall.
    expect(clearShot({ col: 10, row: 10 }, { col: 12, row: 10 }, house)).toBe(true);
  });

  it("is out of a blade's reach on the wing, but not a bow's", () => {
    expect(canReach(1, FOES.bat!)).toBe(false);
    expect(canReach(5, FOES.bat!)).toBe(true);
    expect(canReach(1, FOES.torch!)).toBe(true);
    for (const foe of Object.values(FOES)) if (foe!.range) expect(foe!.aggro).toBeGreaterThanOrEqual(foe!.range);
  });
});

describe("stamina", () => {
  it("lets an action start on any stamina at all, and never goes below nothing", () => {
    expect(canAct(1)).toBe(true);
    expect(canAct(0)).toBe(false);
    expect(spend(5, STAMINA.roll)).toBe(0);
  });

  it("comes back only after a pause, slower behind a shield, never past full", () => {
    expect(recover(50, 1, STAMINA.delay / 2, false)).toBe(50);
    expect(recover(50, 1, STAMINA.delay, false)).toBe(50 + STAMINA.regen);
    expect(recover(50, 1, STAMINA.delay, true)).toBeCloseTo(50 + STAMINA.regen * STAMINA.guarded);
    expect(recover(99, 1, 5, false)).toBe(STAMINA.max);
    expect(recover(105, 1, 5, false, 120)).toBe(120);
  });

  it("pays for a blow on the shield, and breaks the guard when it cannot", () => {
    expect(block(100, 8)).toEqual({ stamina: 100 - 8 * STAMINA.block, broken: false });
    expect(block(5, 8)).toEqual({ stamina: 0, broken: true });
    expect(block(100, 8, 1.75)).toEqual({ stamina: 86, broken: false });
  });

  it("costs more for a slower blade, so no weapon wins on damage a bar", () => {
    const perPoint = (weapon?: string) => {
      const owned = new Set(weapon ? [weapon] : []);
      const worn = { charms: [], weapon };
      return kit(owned, NO_LEVELS, worn).attack / swingCost(worn, owned);
    };
    const plain = perPoint();
    for (const weapon of [undefined, "Watch Hanger", "Bearded Axe", "Rampart Bill"]) expect(Math.abs(perPoint(weapon) / plain - 1)).toBeLessThan(0.1);
    expect(swingCost()).toBe(STAMINA.swing);
  });

  it("is slipped only by a roll pressed as it lands", () => {
    expect(slips(0)).toBe(true);
    expect(slips(SLIP.window)).toBe(true);
    expect(slips(SLIP.window + 0.01)).toBe(false);
    expect(slips(-0.01)).toBe(false);
  });

  it("pays a parry better than a slip, and a guard counter better than a strong attack", () => {
    expect(SLIP.blow).toBeGreaterThan(1);
    expect(SLIP.blow).toBeLessThan(PARRY.riposte);
    expect(COUNTER.hit).toBeLessThan(HEAVY.hit);
    expect(COUNTER.stagger).toBeGreaterThan(HEAVY.stagger);
  });

  it("flashes early enough that a press on seeing it is in time, and gives every boss blows to catch", () => {
    for (const reaction of [0.2, 0.25, 0.35]) expect(parries(BLOW.tell - reaction) && slips(BLOW.tell - reaction)).toBe(true);
    // Set before a slip's window opens, so a roll is never paid for a blow that then turns after it.
    expect(BLOW.lock).toBeGreaterThan(SLIP.window);
    for (const [kind, kit] of Object.entries(BOSS_KITS)) expect(Object.values(kit!.moves).some(bodily), kind).toBe(true);
    expect(bodily(BOSS_KITS.troll!.moves.slam!)).toBe(true);
    expect(bodily(BOSS_KITS.barrowKing!.moves.hex!)).toBe(false);
    expect(bodily(BOSS_KITS.minotaur!.moves.kick!)).toBe(false);
  });
  it("catches a blow only inside the parry's window", () => {
    expect(parries(0)).toBe(true);
    expect(parries(PARRY.window)).toBe(true);
    expect(parries(PARRY.window + 0.01)).toBe(false);
    expect(parries(-0.01)).toBe(false);
    expect(parries(0.1, FOES.spear!.parry)).toBe(true);
    expect(parries(0.2, FOES.spear!.parry)).toBe(false);
    expect(parries(0, FOES.imp!.parry)).toBe(false);
  });

  it("spares a struck hero long enough to dash clear, but not into the same foe's next blow", () => {
    expect(HERO.mercy).toBeGreaterThan(HERO.flinch + 0.2);
    for (const foe of Object.values(FOES)) expect(HERO.mercy).toBeLessThan(foe!.every);
  });

  it("lets a plain hit break a wind-up only before it commits", () => {
    const w = FOES.torch!.windup;
    expect(breaksWindup(0, w)).toBe(true);
    expect(breaksWindup(w * PACE.commit - 0.01, w)).toBe(true);
    expect(breaksWindup(w * PACE.commit, w)).toBe(false);
    expect(breaksWindup(w, w, true)).toBe(true);
  });
});

describe("the merchants' goods", () => {
  it("leave the hero as `ATLAS.md` has him with nothing bought", () => {
    const k = kit(new Set());
    expect(k).toMatchObject({ hp: HERO.hp, attack: HERO.attack, flasks: HERO.flasks, flask: HERO.flask, block: STAMINA.block, stamina: STAMINA.max, roll: STAMINA.roll });
    expect([k.greed, k.find, k.swing].map((n) => n.toFixed(2))).toEqual(["1.15", "1.15", "0.97"]);
  });

  it("add up: the edges on each other, both shards an ember each, an old save's Ember Shard by its name", () => {
    const all = kit(new Set(Object.keys(ITEMS).filter((k) => ![...GIFTS, ...LENT].includes(k as keyof typeof ITEMS))), NO_LEVELS, { charms: ["The Thrown Coin", "Stilled Bell", "Wheel Cog"] });
    expect(all).toMatchObject({ hp: 210, attack: 26, flasks: HERO.flasks + 4, flask: 85, stamina: STAMINA.max + 20 });
    expect(all.block).toBeCloseTo(0.6);
    expect(all.greed).toBeCloseTo(1.9);
    expect(kit(new Set(["Ember Shard"])).flasks).toBe(HERO.flasks + 1);
  });

  it("count a charm, weapon or coat only while worn, three charms at most", () => {
    const owned = new Set(["Drowned Locket", "Notched Whetstone", "Tinder Tin", "Gull-Picked Purse", "Rampart Bill", "Keeper's Mail"]);
    expect(kit(owned)).toEqual(kit(new Set()));
    let worn = NOTHING_WORN;
    for (const item of owned) worn = wearIfFree(worn, item);
    expect(worn).toEqual({ charms: ["Drowned Locket", "Notched Whetstone", "Tinder Tin"], weapon: "Rampart Bill", armour: "Keeper's Mail" });
    expect(toggleWorn(worn, "Gull-Picked Purse")).toBe(worn);
    expect(toggleWorn(worn, "Tinder Tin").charms).toEqual(["Drowned Locket", "Notched Whetstone"]);
    expect(toggleWorn(worn, "Watch Hanger").weapon).toBe("Watch Hanger");
    const k = kit(owned, NO_LEVELS, worn);
    expect(k).toMatchObject({ hp: HERO.hp + 20 + 40, flasks: HERO.flasks + 1, reach: 2, weight: 0.3 });
    // The bill's 7, and strength's two and vigour's five at their shares, two a level.
    expect(k.attack).toBe(7 + Math.round((2 + 5 * 0.25) * LEVEL_UP.attack) + 2);
    expect(k.swing).toBeCloseTo(kit(new Set()).swing * 1.2);
  });

  it("reward a later weapon over the sword come ashore with, bare or with every edge", () => {
    const edges = ["Brenna's Edge", "Keener Edge", "Grey-Iron Edge", "Gnome Powder", "Ansel's Edge"];
    const rate = (weapon: string | undefined, levels: Partial<Levels>, goods: string[]) => {
      const k = kit(new Set(weapon ? [...goods, weapon] : goods), { ...NO_LEVELS, ...levels }, { charms: [], weapon });
      return k.attack / k.swing;
    };
    for (const goods of [[], edges]) {
      const strong = (weapon?: string) => rate(weapon, { strength: 10 }, goods);
      expect(strong("Bearded Axe")).toBeGreaterThan(strong() * 1.05);
      expect(strong("Horned Maul")).toBeGreaterThan(strong("Bearded Axe") * 1.05);
      const quick = rate("Watch Hanger", { agility: 10 }, goods);
      expect(quick).toBeGreaterThan(rate(undefined, { agility: 10 }, goods) * 1.05);
      expect(quick).toBeLessThan(strong("Horned Maul"));
    }
  });

  it("slow a heavy coat's breath", () => {
    expect(recover(0, 1, 1, false, 100, 0.3)).toBeCloseTo(STAMINA.regen * (1 - 0.3 * WEIGHT.regen));
  });

  it("show each edge once the one before is owned and its boss has fallen", () => {
    const stock = [{ item: "Brenna's Edge" }, { item: "Keener Edge", after: "stoneWarden" }, { item: "Grey-Iron Edge", after: "troll" }] as const;
    const shown = (bought: string[], slain: string[]) => onOffer(stock, new Set(bought), new Set(slain), new Set()).map((s) => s.item);
    expect(shown([], ["stoneWarden", "troll"])).toEqual(["Brenna's Edge"]);
    expect(shown(["Brenna's Edge"], [])).toEqual(["Brenna's Edge"]);
    expect(shown(["Brenna's Edge"], ["stoneWarden"])).toEqual(["Brenna's Edge", "Keener Edge"]);
    expect(shown(["Brenna's Edge", "Keener Edge"], ["stoneWarden", "troll"])).toEqual(["Brenna's Edge", "Keener Edge", "Grey-Iron Edge"]);
  });
});

describe("a flask", () => {
  it("heals its share, never past whole, and is used up", () => {
    expect(drink(30, HERO.hp, 3)).toEqual({ hp: 30 + HERO.flask, flasks: 2 });
    expect(drink(HERO.hp - 5, HERO.hp, 1)).toEqual({ hp: HERO.hp, flasks: 0 });
    expect(drink(30, HERO.hp, 3, 55)).toEqual({ hp: 85, flasks: 2 });
  });

  it("is not drunk with none left or nothing to heal", () => {
    expect(drink(30, HERO.hp, 0)).toEqual({ hp: 30, flasks: 0 });
    expect(drink(HERO.hp, HERO.hp, 3)).toEqual({ hp: HERO.hp, flasks: 3 });
  });
});

describe("the hero's walking", () => {
  // Open ground with a wall down the middle and a gap at the bottom; woods (T) block.
  const island = (rows: string[]) => ({ rows, start: { a: { castle: { col: 1, row: 1 }, barracks: { col: 1, row: 1 } }, b: { castle: { col: 1, row: 1 }, barracks: { col: 1, row: 1 } } }, mines: [], lair: { col: 1, row: 1 } });
  const ground = ["~~~~~~~~~~", "~...T....~", "~...T....~", "~...T....~", "~........~", "~~~~~~~~~~"];

  it("pulls a path across open ground straight to its end", () => {
    useIsland(island(ground));
    const from = { col: 1, row: 1 };
    const to = { col: 3, row: 3 };
    expect(smoothPath(from, findPath(from, to)!)).toEqual([to]);
  });

  it("keeps the corner a wall forces, and never cuts through it", () => {
    useIsland(island(ground));
    const from = { col: 2, row: 1 };
    const to = { col: 6, row: 1 };
    const legs = smoothPath(from, findPath(from, to)!);
    expect(legs.length).toBeGreaterThan(1);
    let at = from;
    for (const leg of legs) (expect(clearLine(at, leg)).toBe(true), (at = leg));
    expect(at).toEqual(to);
  });

  it("walks a click on the woods to the nearest ground beside them", () => {
    useIsland(island(ground));
    const way = routeToward({ col: 1, row: 2 }, { col: 4, row: 2 });
    expect(way.at(-1)).toEqual({ col: 3, row: 2 });
  });

  it("walks a click on the sea to the nearest shore", () => {
    useIsland(island(ground));
    const way = routeToward({ col: 2, row: 2 }, { col: 2, row: 0 });
    expect(way.at(-1)).toEqual({ col: 2, row: 1 });
  });
});

describe("a land's weight", () => {
  it("makes the rank and file harder the further they stand from the shore, and leaves a boss's kind alone", () => {
    expect(weighed("spear", FOES.spear!, "landing")).toBe(FOES.spear);
    const far = weighed("gnoll", FOES.gnoll!, "greyfall");
    expect([far.hp, far.attack, far.gold]).toEqual([163, 22, 29]);
    expect(weighed("troll", FOES.troll!, "greyfall")).toBe(FOES.troll);
    const road = ["landing", "burg", "emberwood", "barrowmoor", "deeps", "greyfall"] as const;
    expect(road.map((a) => AREA_WEIGHT[a]!)).toEqual(road.map((a) => AREA_WEIGHT[a]!).sort((x, y) => x - y));
  });
});

describe("levelling at a bonfire", () => {
  const lv = (l: Partial<Levels>): Levels => ({ ...NO_LEVELS, ...l });

  it("adds each level's share to the kit, and every level costs more than the last", () => {
    const k = kit(new Set(), lv({ vigour: 2, strength: 1, endurance: 3, warmth: 2, luck: 4 }));
    expect([k.hp, k.attack, k.stamina, k.flask]).toEqual([HERO.hp + 2 * LEVEL_UP.hp, HERO.attack + LEVEL_UP.attack, STAMINA.max + 3 * LEVEL_UP.stamina, HERO.flask + 2 * LEVEL_UP.flask]);
    expect(k.greed).toBeCloseTo(1.35);
    expect(k.find).toBeCloseTo(1.35);
    const costs = [1, 2, 3, 6, 11].map(levelXp);
    expect(costs[0]).toBe(150);
    expect(costs.every((c, i) => i === 0 || c > costs[i - 1]!)).toBe(true);
    expect(heroLevel(lv({ vigour: 3, luck: 2 }))).toBe(6);
  });

  it("reaches a level by XP, each one dearer, and starts an old save at the level it bought", () => {
    expect(xpLevel(0)).toEqual({ level: 1, into: 0, need: 150 });
    expect(xpLevel(149).level).toBe(1);
    expect(xpLevel(150)).toEqual({ level: 2, into: 0, need: levelXp(2) });
    // What a death leaves behind: the way into the next level, never one reached.
    for (const xp of [0, 149, 150, 400, 5000]) expect(xpLevel(xp - xpLevel(xp).into)).toMatchObject({ level: xpLevel(xp).level, into: 0 });
    for (const level of [1, 2, 5, 12]) expect(xpLevel(xpAt(level))).toEqual({ level, into: 0, need: levelXp(level) });
    expect(killXp(FOES.torch!)).toBe(FOES.torch!.gold * 2);
  });

  it("starts at level one, and grows attack only with what the weapon scales with", () => {
    expect(heroLevel(NO_LEVELS)).toBe(1);
    expect(kit(new Set(), lv({ strength: 4 })).attack).toBe(HERO.attack + 8);
    expect(kit(new Set(), lv({ warmth: 5 })).attack).toBe(HERO.attack);
  });

  it("gives back the points a save spent on an attribute since taken out", () => {
    expect(heroLevel(savedLevels({ vigour: 2, intelligence: 5 }))).toBe(3);
  });

  it("quickens the swing and the roll with agility, never past the floor", () => {
    const quick = kit(new Set(), lv({ agility: 10 }));
    expect(quick.swing).toBeCloseTo(0.82);
    expect(quick.roll).toBe(17);
    expect(swingWait(3, quick.swing)).toBeCloseTo(HERO.every * 0.82);
    const quickest = kit(new Set(), lv({ agility: 99 }));
    expect([quickest.swing, quickest.roll]).toEqual([0.7, 12]);
  });

  it("swings heavy at twice the blow, dearer in stamina, slower", () => {
    expect(heavyBlow(12)).toBe(24);
    expect(heavyCost(18)).toBeGreaterThan(18);
    expect(heavyWait()).toBeGreaterThan(swingWait(3));
    expect(heavyWait(0.8)).toBeCloseTo(heavyWait() * 0.8);
  });

  it("gives half as much past the soft cap", () => {
    // A Warrior's 5 Vigour and 21 bought: 26, the six past the cap worth three.
    expect(kit(new Set(), lv({ vigour: 21 })).hp).toBe(50 + (SOFT_CAP + 3) * LEVEL_UP.hp);
  });

  it("reads an old save's three levels as Vigour, Strength and Endurance", () => {
    expect(savedLevels({ hp: 2, attack: 1, stamina: 3 })).toEqual(lv({ vigour: 2, strength: 1, endurance: 3 }));
    expect(savedLevels({ luck: 2, junk: 9 })).toEqual(lv({ luck: 2 }));
  });
});

describe("a boss's moves", () => {
  const open = () => true;
  const boar = BOSS_KITS.rampartBull!;
  const calm = { snared: false, adds: 0, fallen: 0 };
  it("charges one lane, a little past the mark, and wheels round after", () => {
    useIsland({ rows: Array.from({ length: 12 }, () => ".".repeat(24)), start: { a: { castle: { col: 1, row: 1 }, barracks: { col: 1, row: 1 } }, b: { castle: { col: 1, row: 1 }, barracks: { col: 1, row: 1 } } }, mines: [], lair: { col: 1, row: 1 } });
    const line = bossAim(boar.moves.charge!, { col: 0, row: 5 }, { col: 8, row: 5 }, open);
    expect(line).toHaveLength(11);
    expect(line.at(-1)).toEqual({ col: 11, row: 5 });
    expect(new Set(line.map((c) => c.row))).toEqual(new Set([5]));
    expect(boar.moves.charge!.then).toBe("wheel");
    expect(boar.moves.wheel!.then).toBe("cannons");
    expect(boar.pick(6, "cannons", true, calm)).toBe("bolt");
  });
  it("stops the minotaur's rush at a rock, short of its reach", () => {
    useIsland({ rows: ["............", ".....%......", "............"], start: { a: { castle: { col: 1, row: 1 }, barracks: { col: 1, row: 1 } }, b: { castle: { col: 1, row: 1 }, barracks: { col: 1, row: 1 } } }, mines: [], lair: { col: 1, row: 1 } });
    const rush = BOSS_KITS.minotaur!.moves.rush!;
    expect(bossAim(rush, { col: 0, row: 1 }, { col: 11, row: 1 }, () => true)).toHaveLength(4);
    expect(bossAim(rush, { col: 6, row: 1 }, { col: 9, row: 1 }, () => true).at(-1)).toEqual({ col: 10, row: 1 });
    expect(BOSS_KITS.minotaur!.pick(5, "rush", false, calm)).toBe(null);
    expect(BOSS_KITS.minotaur!.pick(5, "rush", true, calm)).toBe("again");
  });
  it("picks only moves each boss has, at any range and after any move, raging or not", () => {
    for (const [kind, kit] of Object.entries(BOSS_KITS)) {
      for (const last of [null, ...Object.keys(kit!.moves)])
        for (let d = 0; d <= 14; d++)
          for (const raging of [false, true])
            for (const sees of [calm, { snared: true, adds: 2, fallen: 1 }]) {
              const move = kit!.pick(d, last, raging, sees);
              if (move !== null) expect(kit!.moves[move], `${kind} picks ${move}`).toBeDefined();
            }
      expect(FOES[kind], kind).toBeDefined();
      if (kit!.rage?.opener) expect(kit!.moves[kit!.rage.opener], `${kind} opens with ${kit!.rage.opener}`).toBeDefined();
      for (const m of Object.values(kit!.moves)) if (m.summon) expect(FOES[m.summon.kind], m.summon.kind).toBeDefined();
    }
  });
  it("gives every boss but the troll a second phase", () => {
    expect(Object.entries(BOSS_KITS).filter(([, k]) => !k!.rage?.opener).map(([k]) => k)).toEqual(["troll"]);
  });
  it("pounces on a mark the web holds, and stands a broken totem up only while one of the dead stands", () => {
    expect(BOSS_KITS.weaver!.pick(5, "web", false, { ...calm, snared: true })).toBe("pounce");
    expect(BOSS_KITS.barrowKing!.pick(5, "hex", false, { snared: false, adds: 1, fallen: 1 })).toBe("rouse");
    expect(BOSS_KITS.barrowKing!.pick(5, "hex", false, { snared: false, adds: 0, fallen: 1 })).not.toBe("rouse");
    expect(BOSS_KITS.oldBamboo!.pick(5, "toss", false, calm)).toBe("eat");
  });
  it("strings blows to moves of its own kit, two to four long, each string ending", () => {
    for (const [kind, kit] of Object.entries(BOSS_KITS)) {
      let strings = 0;
      for (const [name, m] of Object.entries(kit!.moves)) {
        if (m.then) expect(kit!.moves[m.then], `${kind} ${name} then ${m.then}`).toBeDefined();
        if (Object.values(kit!.moves).some((o) => o.then === name)) continue;
        const seen = new Set([name]);
        for (let at = m; at.then; at = kit!.moves[at.then]!) {
          expect(seen.has(at.then), `${kind} ${name} loops`).toBe(false);
          seen.add(at.then);
        }
        if (seen.size > 1) (strings++, expect(seen.size, `${kind} ${name}`).toBeLessThanOrEqual(4));
      }
      expect(strings, kind).toBeGreaterThan(0);
    }
  });
  it("holds a late blow in every boss's strings, and winds up quick only as a string's next blow", () => {
    for (const [kind, kit] of Object.entries(BOSS_KITS)) {
      const moves = Object.values(kit!.moves);
      expect(moves.some((m) => m.then && kit!.moves[m.then]!.windup > m.windup), kind).toBe(true);
      for (const [name, m] of Object.entries(kit!.moves))
        if (m.windup < 0.45) expect(moves.some((o) => o.then === name), `${kind} ${name}`).toBe(true);
    }
  });
  it("turns each boss at its own line, and each its own way", () => {
    const lines = Object.fromEntries(Object.entries(BOSS_KITS).map(([k, kit]) => [k, kit!.rage?.at]));
    expect(lines).toEqual({ troll: undefined, minotaur: 0.5, rampartBull: 0.6, stoneWarden: 0.5, barrowKing: 0.66, weaver: 0.4, shellBelow: 0.6, warlord: 0.7, oldBamboo: 0.5, sunSentinel: 0.35 });
    const raged = Object.values(BOSS_KITS).filter((k) => k!.rage);
    expect(raged.filter((k) => k!.moves[k!.rage!.opener!]!.summon).length).toBeLessThanOrEqual(raged.length / 2);
    for (const [kind, kit] of Object.entries(BOSS_KITS)) {
      if (!kit!.rage) continue;
      const picks = (raging: boolean) => Array.from({ length: 15 }, (_, d) => [null, ...Object.keys(kit!.moves)].map((l) => kit!.pick(d, l, raging, calm))).flat().join();
      expect(picks(true), kind).not.toBe(picks(false));
    }
  });
  it("is hard to hurt but in its opening, all but the troll, and each opening its own", () => {
    const gate = (k: (typeof BOSS_KITS)[string]) => (k!.wards ? "wards" : k!.shield ? "shield" : k!.dazedOnly ? "dazed" : k!.stone !== undefined ? "stone" : "none");
    expect(gate(BOSS_KITS.troll)).toBe("none");
    for (const k of ["minotaur", "rampartBull", "weaver", "warlord", "oldBamboo"]) expect(gate(BOSS_KITS[k]), k).not.toBe("none");
    expect(BOSS_KITS.oldBamboo!.moves.eat!.recover).toBeGreaterThan(BOSS_KITS.oldBamboo!.recover * 4);
    expect(BOSS_KITS.weaver!.moves.pounce!.recover).toBeGreaterThan(BOSS_KITS.weaver!.recover * 3);
    expect(BOSS_KITS.warlord!.moves.crown!.recover).toBeGreaterThan(BOSS_KITS.warlord!.recover * 3);
    const walls = Object.entries(BOSS_KITS).filter(([k, kit]) => k !== "shellBelow" && Object.values(kit!.moves).some((m) => m.stun)).map(([k]) => k);
    expect(walls).toEqual(["troll", "rampartBull"]);
  });
  it("tolls a ring round the warden, safe up close", () => {
    const ring = bossAim(BOSS_KITS.stoneWarden!.moves.toll!, { col: 5, row: 5 }, { col: 7, row: 5 }, open);
    expect(ring.every((c) => Math.max(Math.abs(c.col - 5), Math.abs(c.row - 5)) >= 2)).toBe(true);
    expect(ring).toHaveLength(49 - 9);
  });
  it("varies its picks, never twice running while another is left, and staggers but where a wall dazes it", () => {
    for (let i = 0; i < 50; i++) expect(vary("swipe", "swipe", "swipe", "tremor")).toBe("tremor");
    expect(vary("a", "a")).toBe("a");
    const seen = new Set(Array.from({ length: 200 }, () => BOSS_KITS.minotaur!.pick(1, null, false, calm)));
    expect(seen).toEqual(new Set(["swipe", "stomp", "tremor"]));
    const staggers = Object.entries(BOSS_KITS).filter(([, k]) => !k!.stagger).map(([k]) => k);
    expect(staggers).toEqual(["rampartBull", "shellBelow"]);
  });
  it("rolls a wave out round the boss to its radius, its own cell spared", () => {
    const wave = bossAim(BOSS_KITS.minotaur!.moves.tremor!, { col: 6, row: 6 }, { col: 8, row: 6 }, open);
    expect(wave).toHaveLength(13 * 13 - 1);
  });
  it("raises only while the king's raised dead are few, and leaves the cannons to the boar's chief", () => {
    expect(BOSS_KITS.barrowKing!.moves.raise!.summon).toEqual({ kind: "skull", n: 2, cap: 3 });
    expect(boar.pick(5, "cannons", false, calm)).toBe("volley");
    expect(boar.moves.volley!.then).toBe("charge");
    expect(boar.pick(5, "cannons", false, { ...calm, recent: ["cannons", "wheel", "charge", "volley"] })).toBe("charge");
    expect(boar.moves.bolt!.then).toBe("back");
  });
});

describe("K's other blows", () => {
  it("go by the moment: a bash behind the shield, a slash at a sprint, a rising cut off a roll", () => {
    expect(strikeFor(true, false, 9, false)).toBe("bash");
    expect(strikeFor(false, true, 9, false)).toBe("slash");
    expect(strikeFor(false, false, 0.1, false)).toBe("rise");
    expect(strikeFor(false, false, STRIKES.rise.after + 0.1, false)).toBeUndefined();
    expect(strikeFor(false, false, -0.1, false)).toBeUndefined();
  });

  it("leave a foe open to a riposte to a full swing, shield up or not", () => {
    expect(strikeFor(true, false, 9, true)).toBeUndefined();
  });

  it("never out-pay the combo by the point of stamina, and the bash is no way to win", () => {
    for (const m of Object.values(STRIKES)) expect(m.blow / m.stamina).toBeLessThanOrEqual(1);
    expect(STRIKES.bash.blow / STRIKES.bash.stamina).toBeLessThan(0.5);
  });
});

it("calls every weapon a sword, under the key a save knows it by", () => {
  expect(titleOf("Rampart Bill")).toBe("Rampart Longsword");
  expect(titleOf("Watch Hanger")).toBe("Watch Hanger");
});

it("keeps a flier out of a sword's reach, not a longer arm's", () => {
  expect(canReach(kit(new Set()).reach, FOES.bat!)).toBe(false);
  expect(canReach(2, FOES.bat!)).toBe(true);
});

describe("L's skills", () => {
  it("picks by what came before, for no spirit, and chains to an end", () => {
    expect(skillFor(1, false)).toBe("lunge");
    expect(skillFor(2, false)).toBe("whirl");
    expect(skillFor(2, true)).toBe("skybreaker");
    for (const swings of [0, 3]) expect(skillFor(swings, false)).toBeUndefined();
    // L on and on off an opening: a skybreaker, a lunge, a whirl, and then only the strong attack or a charge.
    const chain: (string | undefined)[] = ["skybreaker"];
    for (let last = chain[0]; last; chain.push(last)) if (!(last = skillFor(SKILLS[last as "lunge"].chain, false))) break;
    expect(chain).toEqual(["skybreaker", "lunge", "whirl"]);
    for (const k of ["lunge", "whirl", "skybreaker"] as const) expect(SKILLS[k].cost).toBe(0);
    for (const k of ["emberwave", "emberStep", "cinderStorm", "fallingStar", "lastEmber"] as const) expect(SKILLS[k].cost).toBeGreaterThan(0);
  });

  it("teaches each skill paid in spirit at one boss's fall, and the free ones from the start", () => {
    for (const k of Object.keys(SKILLS) as (keyof typeof SKILLS)[]) expect(knows(k, new Set()), k).toBe(SKILLS[k].cost === 0);
    const bosses = Object.values(TAUGHT);
    expect(new Set(bosses).size).toBe(bosses.length);
    for (const [skill, boss] of Object.entries(TAUGHT) as [keyof typeof TAUGHT, string][]) {
      expect(BOSS_KITS[boss], boss).toBeDefined();
      expect(Object.keys(TAUGHT).filter((k) => knows(k as keyof typeof TAUGHT, new Set([boss])))).toEqual([skill]);
    }
  });

  it("gives a common foe's other blow longer to be read, and never on the Landing", () => {
    for (const [kind, s] of Object.entries(SECOND)) {
      const f = FOES[kind]!;
      expect(s!.windup, kind).toBeGreaterThanOrEqual(f.windup);
      expect(s!.windup + (s!.again ?? 0), kind).toBeLessThan(f.every);
      if (s!.lunge) expect(s!.lunge, kind).toBeLessThanOrEqual(f.aggro);
      expect([secondNext(kind, "burg", () => 0), secondNext(kind, "burg", () => 0.5), secondNext(kind, "landing", () => 0)], kind).toEqual([true, false, false]);
    }
    expect(secondNext("bat", "burg", () => 0)).toBe(false);
  });

  it("charges by the hold, faster on the back of a finisher or another charge", () => {
    const [one, two] = CHARGE.at;
    expect([0, one - 0.01, one, two - 0.01, two].map((s) => chargeLevel(s, false))).toEqual([0, 0, 1, 1, 2]);
    expect(chargeLevel(two / CHARGE.quick + 0.01, true)).toBe(2);
    expect(CHARGE.most).toBeGreaterThan(two);
  });

  it("keeps each best at one thing", () => {
    const { lunge, whirl, skybreaker, emberwave, emberStep, cinderStorm, fallingStar, lastEmber } = SKILLS;
    expect(emberwave.length).toBeGreaterThan(lunge.tiles);
    expect(lastEmber.cost).toBe(SPIRIT.max);
    // Better than the ring spent on any other, or it is never worth the wait.
    for (const s of [emberwave, emberStep, fallingStar, { ...cinderStorm, blow: cinderStorm.burns * cinderStorm.blow }]) expect(lastEmber.blow).toBeGreaterThan((SPIRIT.max / s.cost) * s.blow);
    expect(lunge.tiles).toBeGreaterThan(Math.max(whirl.tiles, skybreaker.tiles));
    expect(skybreaker.stagger).toBeGreaterThan(Math.max(COUNTER.stagger, lunge.stagger, 2 * whirl.stagger));
    expect(Math.min(SPIRIT.parry, SPIRIT.slip)).toBeGreaterThan(2 * SPIRIT.hit);
  });
});

describe("a boss's reckoning", () => {
  it("has a name and a longer second row for every boss, due twice past its rage line", () => {
    expect(Object.keys(RECKONINGS).sort()).toEqual(Object.keys(BOSS_KITS).sort());
    for (const { keys } of Object.values(RECKONINGS)) expect(keys[1]).toBeGreaterThan(keys[0]);
    expect([0.5, 0.4, 0.1].map((hp) => reckoningDue(hp, 0.5, 0))).toEqual([false, true, true]);
    expect([reckoningDue(0.3, 0.5, 1), reckoningDue(0.1, 0.5, 1), reckoningDue(0.01, 0.5, 2)]).toEqual([false, true, false]);
  });

  it("asks only for keys the Landing teaches", () => {
    const taught = areaMap("landing").notes!.map((n) => n.text);
    const asked = new Set(Array.from({ length: 20 }, (_, i) => reckoningRow(9, () => i / 20)).flat());
    for (const k of asked) expect(taught.some((t) => t.startsWith(`${k}: `)), k).toBe(true);
  });

  it("starts the row again on a wrong key, which counts if it is the first", () => {
    const row = ["K", "O", "K", "L"];
    expect(["K", "O", "K", "L"].reduce((n, k) => reckoningStep(row, n, k), 0)).toBe(4);
    expect(reckoningStep(row, 2, "P")).toBe(0);
    expect(reckoningStep(row, 3, "K")).toBe(1);
    const stuck = reckoningRow(9, () => 0);
    expect(stuck).toHaveLength(9);
    expect(stuck.some((k, i) => k === stuck[i + 1] && k === stuck[i + 2])).toBe(false);
  });
});

describe("trade goods", () => {
  it("come off a monster that fights, each kind leaving one good at most", () => {
    const kinds = Object.values(LOOT).flatMap((l) => [...l.from]);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const k of kinds) expect(FOES[k], k).toBeDefined();
  });

  it("are bought by a merchant", () => {
    for (const [name, l] of Object.entries(LOOT)) expect(NPCS.find((n) => n.id === l.buyer)?.shop, name).toBeDefined();
  });

  it("drop on a roll under the chance, never off a monster with none", () => {
    expect(lootDrop("spider", 0)).toBe("Spider Silk");
    expect(lootDrop("spider", LOOT["Spider Silk"].chance)).toBeUndefined();
    expect(lootDrop("minotaur", 0)).toBeUndefined();
  });
});
