import { describe, expect, it } from "vitest";

import { footprint } from "../src/atlas.ts";
import { FINDS, GIFTS, ITEMS, areaMap, findPath, isWalkable, onOffer, useIsland } from "../src/index.ts";
import { NPCS, chosenDeed, hasNews, nextTalk, talkKey, visiting, whereabouts, type Npc, type WorldFlag } from "../src/npcs.ts";

const ferrow = NPCS.find((n) => n.id === "ferrow")!;
const heardAll = (ids: string[]): Set<string> => new Set(ids.map((id) => `ferrow.${id}`));
const npc = (id: string): Npc => NPCS.find((n) => n.id === id)!;
const flags = (...f: WorldFlag[]): Set<WorldFlag> => new Set(f);
const stations = (n: Npc) => [{ area: n.area, at: n.at, talks: n.talks }, ...(n.later ?? [])];

describe("talking", () => {
  it("plays the conversations in order, then repeats the last", () => {
    expect(nextTalk(ferrow, new Set(), new Set()).id).toBe("first");
    expect(nextTalk(ferrow, heardAll(["first"]), new Set()).id).toBe("shore");
    expect(nextTalk(ferrow, heardAll(["first", "shore", "goal", "castle", "well"]), new Set()).id).toBe("roads");
    expect(nextTalk(ferrow, heardAll(["first", "shore", "goal", "castle", "well", "roads", "rest"]), new Set()).id).toBe("rest");
  });

  it("remarks on the world only once met, and only once", () => {
    const died = new Set<WorldFlag>(["died"]);
    expect(nextTalk(ferrow, new Set(), died).id).toBe("first");
    expect(nextTalk(ferrow, heardAll(["first"]), died).id).toBe("died");
    expect(nextTalk(ferrow, heardAll(["first", "died"]), died).id).toBe("shore");
  });

  it("lets Tare ask before hearing the answer, even if the Sentinel fell first", () => {
    const tare = npc("tare");
    const heard = new Set(["tare.first", "tare.cold"]);
    const won = flags("sentinelDead");
    expect(nextTalk(tare, heard, won).id).toBe("ask");
    heard.add("tare.ask");
    expect(nextTalk(tare, heard, flags()).id).toBe("pay");
    expect(nextTalk(tare, heard, won).id).toBe("gold");
    heard.add("tare.gold");
    expect(nextTalk(tare, heard, won).id).toBe("pay");
  });

  it("gives Moss one memory of the ward after the Broken Span is down", () => {
    const moss = npc("moss");
    const heard = new Set(["moss.coat", "moss.cog"]);
    const span = flags("bambooDead", "brokenSpanDown");
    expect(nextTalk(moss, heard, flags("bambooDead")).id).toBe("up");
    expect(nextTalk(moss, heard, span).id).toBe("span");
    heard.add("moss.span");
    expect(nextTalk(moss, heard, span).id).toBe("up");
  });

  it("lets Fenn answer Bede's hope, then Bede answer Fenn, once each", () => {
    const heard = new Set(["bede.first", "fenn.first"]);
    const crown = flags("crownTold");
    expect(nextTalk(npc("fenn"), heard, crown).id).toBe("plank");
    expect(nextTalk(npc("bede"), heard, crown).id).toBe("why");
    heard.add("bede.why");
    expect(nextTalk(npc("fenn"), heard, crown).id).toBe("rounds");
    expect(nextTalk(npc("bede"), heard, crown).id).toBe("where");
    heard.add("fenn.rounds");
    expect(nextTalk(npc("bede"), heard, crown).id).toBe("rounds");
    heard.add("bede.rounds");
    expect(nextTalk(npc("bede"), heard, crown).id).toBe("where");
    expect(nextTalk(npc("fenn"), heard, crown).id).toBe("plank");
  });

  it("has Tobin warn of the flyers down the well, and point to Wren's bows, until the hero listens", () => {
    const tobin = NPCS.find((n) => n.id === "tobin")!;
    const heard = new Set(["tobin.first", "tobin.rule"]);
    const wings = nextTalk(tobin, heard, new Set());
    expect(wings.id).toBe("wings");
    expect(wings.lines.join(" ")).toMatch(/Wren/);
    expect(nextTalk(tobin, new Set([...heard, "tobin.wings"]), new Set()).id).toBe("wings");
  });
});

describe("words that fit the place", () => {
  it("greets as their post has it, else as they always do", () => {
    const wren = npc("wren");
    expect(whereabouts(wren, flags())).toMatchObject({ greet: wren.greet, part: wren.part });
    expect(whereabouts(wren, flags("trollKey"))).toMatchObject({ greet: "Oh! Get down, they'll see you!", part: wren.part });
    // A post's own words are its alone: none are carried on to the next.
    expect(whereabouts(npc("tally"), flags("ledgerBurned"))?.greet).toBe(npc("tally").greet);
  });

  it("opens no first talk on the words just called out", () => {
    const start = (s: string): string => (s.toLowerCase().match(/[a-z']+/g) ?? []).slice(0, 3).join(" ");
    for (const n of NPCS)
      for (const s of [n, ...(n.later ?? [])]) {
        const greet = s.greet ?? n.greet;
        if (greet && s.talks?.length) expect(start(s.talks.find((t) => !t.when)!.lines[0]!), `${n.id}: ${greet}`).not.toBe(start(greet));
      }
  });

  it("says a line in place of a talk all heard, but for those who tell the way on", () => {
    const corwin = npc("corwin");
    const all = new Set(["corwin.first", "corwin.drill"]);
    expect(nextTalk(corwin, new Set(["corwin.first"]), flags()).lines.length).toBe(2);
    expect(nextTalk(corwin, all, flags())).toMatchObject({ id: "drill", lines: ["Point forward. Feet back."] });
    const whole = NPCS.flatMap((n) => stations(n).flatMap((s) => {
      const last = (s.talks ?? []).filter((t) => !t.when).at(-1);
      return last && !last.deeds && !last.again && last.lines.length > 1 ? [talkKey(n, last)] : [];
    }));
    expect(whole).toEqual(["edda.wood", "edda.ember", "edda.bound", "edda.ash", "edda.warm", "bede.where"]);
  });

  it("calls over only one already met, for what is new, till it is heard", () => {
    const hale = npc("hale");
    const rung = flags("wardenDead");
    expect(hasNews(hale, new Set(), rung)).toBe(false);
    expect(hasNews(hale, new Set(["hale.first"]), flags())).toBe(false);
    expect(hasNews(hale, new Set(["hale.first"]), rung)).toBe(true);
    expect(hasNews(hale, new Set(["hale.first", "hale.bell"]), rung)).toBe(false);
    // Moved on, the first talk at the new post is news.
    const wren = npc("wren");
    expect(hasNews(wren, new Set(["wren.first"]), flags("trollKey"))).toBe(true);
    // A nod at the Ingle is not having met, nor is a visit there news.
    expect(hasNews(wren, new Set(["wren.hearth"]), flags())).toBe(false);
    expect(hasNews(wren, new Set(["wren.first"]), flags(), visiting(wren, flags())!.talks)).toBe(false);
  });
});

describe("the merchants", () => {
  it("sell or give every good but the gifts and the finds, each sold by one merchant only, and none on the Ramparts", () => {
    const sold = NPCS.flatMap((n) => (n.shop?.stock ?? []).map((s) => s.item));
    const given = NPCS.flatMap((n) => stations(n).flatMap((s) => (s.talks ?? []).flatMap((t) => [t.gives, t.throws].filter((i) => i !== undefined))));
    expect(new Set(sold).size).toBe(sold.length);
    expect([...new Set([...sold, ...given, ...GIFTS, ...FINDS.map((f) => f.item)])].sort()).toEqual(Object.keys(ITEMS).sort());
  });
});

describe("where the folk stand", () => {
  const spots = NPCS.flatMap((n) => stations(n).flatMap((s) => (s.area && s.at ? [{ id: n.id, area: s.area, at: s.at }] : [])));
  it.each([...new Set(spots.map((s) => s.area))])("each on open ground the hero can walk to, in %s", (area) => {
    const map = areaMap(area);
    useIsland(map.island);
    const taken = new Set(map.props.flatMap((p) => footprint(p)).map((c) => `${c.col},${c.row}`));
    for (const { id, at } of spots.filter((s) => s.area === area)) {
      expect(isWalkable(at.col, at.row), id).toBe(true);
      expect(taken.has(`${at.col},${at.row}`), id).toBe(false);
      expect(findPath(map.entry, at), id).not.toBeNull();
    }
  });
});

describe("the questline", () => {
  it("keeps everyone home until something happens", () => {
    for (const n of NPCS) expect(whereabouts(n, new Set())?.area, n.id).toBe(n.area);
  });

  it("moves folk on as the world changes, the last station that applies winning", () => {
    expect(whereabouts(npc("tobin"), flags("wellDescended"))?.area).toBe("harbour");
    expect(whereabouts(npc("tobin"), flags("tobinDown"))?.area).toBe("undercroft");
    expect(whereabouts(npc("tobin"), flags("tobinDown", "tobinDeeper"))?.area).toBe("deeps");
    expect(whereabouts(npc("penny"), flags("pennyFollows", "greyfallReached", "warlordDead"))?.talks[0]?.id).toBe("free");
  });

  it("has Ferrow ask for help with a cold fire only, and keeps him by it once lit", () => {
    const asked = nextTalk(ferrow, new Set(), flags());
    const lit = nextTalk(ferrow, new Set(), flags("embersGiven"));
    expect([asked.id, asked.lights]).toEqual(["first", true]);
    expect([lit.id, lit.lights]).toEqual(["first", undefined]);
    const fire = areaMap("harbour").fires[0]!;
    const at = whereabouts(ferrow, flags("embersGiven"))!.at;
    expect(Math.max(Math.abs(at.col - fire.col), Math.abs(at.row - fire.row))).toBe(3);
  });

  it("asks for every flag a station names", () => {
    expect(whereabouts(npc("watchman"), flags("hornedKey"))?.area).toBe("harbour");
    expect(whereabouts(npc("watchman"), flags("watchmanOut"))?.area).toBe("barrowmoor");
    expect(whereabouts(npc("watchman"), flags("watchmanOut", "hornedKey"))?.dead).toBe(true);
  });

  it("lets Ansel live only if the warlord falls before he goes ahead", () => {
    const ansel = npc("ansel");
    expect(whereabouts(ansel, flags("anselRoused", "warlordDead"))).toMatchObject({ area: "burg", dead: false });
    expect(whereabouts(ansel, flags("anselRoused", "anselAhead"))).toMatchObject({ area: "greyfall", dead: true, talks: [] });
    expect(whereabouts(ansel, flags("anselRoused", "anselAhead", "warlordDead"))?.dead).toBe(true);
    expect(whereabouts(ansel, flags("warlordDead"))?.talks.map((t) => t.id)).toContain("roused");
  });

  it("pays Ansel's Edge either way: from Ansel alive, or from Brenna once he has gone ahead", () => {
    const brenna = npc("brenna").shop!.stock;
    expect(whereabouts(npc("ansel"), flags("anselRoused", "warlordDead"))?.talks.find((t) => t.gives)?.gives).toBe("Ansel's Edge");
    expect(onOffer(brenna, new Set(), new Set(), flags()).map((s) => s.item)).not.toContain("Ansel's Edge");
    expect(onOffer(brenna, new Set(), new Set(), flags("anselAhead")).map((s) => s.item)).toContain("Ansel's Edge");
  });

  it("counts Corwin forty only if the Watchman was heard out, and lays the Watchman beside him", () => {
    const corwin = npc("corwin");
    expect(whereabouts(corwin, flags("hornedKey"))?.talks.map((t) => t.id)).toContain("last");
    const forty = whereabouts(corwin, flags("hornedKey", "watchmanOut"))!;
    expect(forty.talks.find((t) => t.id === "forty")?.gives).toBe("The Forty's Banner");
    expect(forty.talks.map((t) => t.id)).not.toContain("last");
    expect(whereabouts(npc("watchman"), flags("watchmanOut", "hornedKey"))).toMatchObject({ area: "barrowmoor", dead: true });
  });

  it("brings Penny to the Greyfall only if she was talked to, and her bread home either way", () => {
    const penny = npc("penny");
    expect(whereabouts(penny, flags("greyfallReached"))?.area).toBe("harbour");
    expect(whereabouts(penny, flags("pennyFollows", "greyfallReached"))?.area).toBe("greyfall");
    for (const f of [flags("greyfallReached", "warlordDead"), flags("pennyFollows", "greyfallReached", "warlordDead")])
      expect(whereabouts(penny, f)?.talks.some((t) => t.gives === "Mum's Bread")).toBe(true);
    expect(whereabouts(penny, flags("greyfallReached", "warlordDead"))?.area).toBe("harbour");
  });

  it("turns the Clear Water on the Shell Below: Ysolde home with the candle, or kneeling with the water and the candle sold", () => {
    const kneeling = whereabouts(npc("ysolde"), flags("monkFreed", "ysoldeDeeper"))!;
    expect(kneeling.area).toBe("hollow");
    expect(kneeling.talks.find((t) => t.gives)?.gives).toBe("Hollow Water");
    const home = whereabouts(npc("ysolde"), flags("monkFreed", "ysoldeDeeper", "shellDead"))!;
    expect(home).toMatchObject({ area: "harbour", dead: false });
    expect(home.talks.find((t) => t.gives)?.gives).toBe("Sister's Candle");
    const jory = npc("jory").shop!.stock;
    expect(onOffer(jory, new Set(), new Set(), flags("ysoldeDeeper")).map((s) => s.item)).toContain("Sister's Candle");
  });

  it("frees the drowned sister on her second talk, and she waits in the chapel after", () => {
    const sister = npc("sister");
    expect(nextTalk(sister, new Set(["sister.first"]), flags()).sets).toBe("monkFreed");
    expect(whereabouts(sister, flags("monkFreed"))?.talks.map((t) => t.id)).toEqual(["waiting"]);
  });

  it("fills the Ingle as the folk's own roads end: Edda first, the bell's two, then Fenn once he has told", () => {
    const there = (...f: WorldFlag[]) => NPCS.filter((n) => whereabouts(n, flags(...f))?.area === "ingle").map((n) => n.id);
    expect(there()).toEqual(["edda"]);
    expect(there("wardenDead").sort()).toEqual(["brenna", "edda", "hollis"]);
    expect(there("wardenDead", "crownTold", "fennIn").sort()).toEqual(["brenna", "edda", "fenn", "hollis", "mags"]);
    // Every road ended well: all but Ferrow, who has his own fire, and the Watchman, who lies in Barrow Field.
    const ended = ["wardenDead", "crownTold", "trollKey", "hornedKey", "weaverDead", "bambooDead", "sentinelDead", "shellDead", "warlordDead", "emberGateOpen", "watchmanOut", "fennIn", "monkFreed", "ysoldeDeeper", "tobinDown", "tobinDeeper", "tobinHome", "pennyFollows", "ledgerSaved", "anselRoused", "anselHeld",
      "corwinIn", "wrenIn", "dunnIn", "tobinIn", "ysoldeIn", "sisterIn", "pennyIn", "tallyIn", "quillIn", "anselIn", "haleIn", "mossIn", "tareIn"] as const;
    expect(NPCS.map((n) => n.id).filter((id) => !there(...ended).includes(id))).toEqual(["ferrow", "watchman"]);
    // Two tiles between any pair at the least, so no name is written over another's.
    const at = NPCS.map((n) => whereabouts(n, flags(...ended))!).filter((w) => w?.area === "ingle").map((w) => w.at);
    at.forEach((a, i) => at.slice(i + 1).forEach((b) => expect(Math.hypot(a.col - b.col, a.row - b.row), `${a.col},${a.row} and ${b.col},${b.row}`).toBeGreaterThanOrEqual(2)));
  });

  it("has a few at the Ingle from the first, and still at home, till they come to stay", () => {
    const seen = NPCS.filter((n) => visiting(n, flags()));
    expect(seen.map((n) => n.id).sort()).toEqual(["brenna", "corwin", "mags", "tobin", "wren", "ysolde"]);
    expect(seen.filter((n) => whereabouts(n, flags())?.area !== n.area)).toEqual([]);
    const wren = NPCS.find((n) => n.id === "wren");
    expect(visiting(NPCS.find((n) => n.id === "brenna")!, flags("wardenDead"))).toBeNull();
    // A visit says its own line, and leaves what is said at home unheard.
    const seat = visiting(wren!, flags())!;
    expect(nextTalk(wren!, new Set(), flags(), seat.talks).id).toBe("hearth");
    expect(nextTalk(wren!, new Set(["wren.hearth"]), flags()).id).toBe("first");
  });

  it("moves no one to the Ingle with a gift of theirs still to give", () => {
    for (const n of NPCS) {
      const posts = [n.talks, ...(n.later ?? []).map((s) => s.talks ?? [])];
      for (const { when } of (n.later ?? []).filter((s) => s.area === "ingle" && s.when[0]!.endsWith("In"))) {
        const left = posts.filter((p) => p.some((t) => t.sets === when[0]));
        expect(left.length, n.id).toBeGreaterThan(0);
        // The talk that sends them off is the one that gives, or comes after it.
        for (const p of left) expect(p.findIndex((t) => t.sets === when[0]), n.id).toBeGreaterThanOrEqual(p.findIndex((t) => t.gives));
      }
    }
  });

  it("keeps the merchants to selling: one talk, never moved but to the Ingle, and Mags's lantern on sale once the Warlord falls", () => {
    for (const n of NPCS.filter((n) => n.shop)) {
      expect(n.talks.length, n.id).toBe(1);
      expect(n.later!.map((s) => [s.area, s.talks!.length]), n.id).toEqual([["ingle", 1]]);
    }
    const mags = npc("mags").shop!.stock;
    expect(onOffer(mags, new Set(), new Set(), flags()).map((s) => s.item)).not.toContain("Salt-Glass Lantern");
    expect(onOffer(mags, new Set(), new Set(), flags("warlordDead")).map((s) => s.item)).toContain("Salt-Glass Lantern");
  });

  it("sends Dunn back to the Palisade once the Ember Gate is opened from the wood", () => {
    expect(whereabouts(npc("dunn"), flags())?.area).toBe("harbour");
    expect(whereabouts(npc("dunn"), flags("emberGateOpen"))?.area).toBe("emberwood");
  });

  it("has Dunn lift the Ember Gate's bar himself once the boar is down", () => {
    const boar = npc("dunn").talks.find((t) => t.id === "boar")!;
    expect([boar.when, boar.sets]).toEqual(["boarDead", "emberGateOpen"]);
  });

  it("talks where they stand, a remark waiting on the first talk there", () => {
    const tobin = npc("tobin");
    const down = flags("wellDescended", "tobinDown");
    expect(nextTalk(tobin, new Set(["tobin.first"]), flags("wellDescended")).id).toBe("below");
    expect(nextTalk(tobin, new Set(["tobin.first", "tobin.below"]), down).id).toBe("nook");
    expect(nextTalk(tobin, new Set(["tobin.nook"]), down).id).toBe("deeper");
    const corwin = npc("corwin");
    const won = flags("hornedKey", "warlordDead");
    expect(nextTalk(corwin, new Set(["corwin.first"]), won).id).toBe("barrows");
    expect(nextTalk(corwin, new Set(["corwin.barrows"]), won).id).toBe("done");
  });

  it("sets each quest flag from a talk that can be reached", () => {
    const set = new Map(NPCS.flatMap((n) => stations(n).flatMap((s) => (s.talks ?? []).flatMap((t) => [t.sets, ...(t.deeds ?? []).map((d) => d.sets)].filter((f) => f !== undefined).map((f) => [f, talkKey(n, t)] as const)))));
    expect(Object.fromEntries(set)).toEqual({
      tobinDown: "tobin.below",
      tobinDeeper: "tobin.deeper",
      ysoldeDeeper: "ysolde.lake",
      sistersStair: "ysolde.stair",
      emberGateOpen: "dunn.boar",
      anselRoused: "ansel.roused",
      anselAhead: "ansel.ahead",
      watchmanOut: "watchman.open",
      monkFreed: "sister.warm",
      pennyFollows: "penny.crows",
      wageOwed: "tally.wage",
      ledgerSaved: "quill.ledger",
      ledgerBurned: "quill.ledger",
      anselHeld: "ansel.ahead",
      tobinStays: "tobin.stay",
      tobinHome: "tobin.stay",
      crownTold: "bede.first",
      fennIn: "fenn.rounds",
      corwinIn: "corwin.forty",
      wrenIn: "wren.torches",
      dunnIn: "dunn.trees",
      tobinIn: "tobin.home",
      ysoldeIn: "ysolde.ash",
      sisterIn: "sister.waiting",
      pennyIn: "penny.home",
      tallyIn: "tally.paid",
      quillIn: "quill.bell",
      anselIn: "ansel.wall",
      haleIn: "hale.relief",
      mossIn: "moss.up",
      tareIn: "tare.gold",
    });
  });
});

describe("a deed at a talk's end", () => {
  const talks = NPCS.flatMap((n) => stations(n).flatMap((s) => (s.talks ?? []).map((t) => ({ n, t }))));
  const choices = talks.filter(({ t }) => t.deeds);

  it("offers two or three acts, each its own flag, and sets nothing on its own", () => {
    expect(choices.map(({ n, t }) => talkKey(n, t)).sort()).toEqual(["ansel.ahead", "quill.ledger", "tobin.stay"]);
    for (const { t } of choices) {
      expect(t.deeds!.length).toBeGreaterThanOrEqual(2);
      expect(t.deeds!.length).toBeLessThanOrEqual(3);
      expect(t.sets).toBeUndefined();
      expect(new Set(t.deeds!.map((d) => d.sets)).size).toBe(t.deeds!.length);
      for (const d of t.deeds!) expect(d.lines.length).toBeGreaterThan(0);
    }
  });

  it("names an act, never words the hero says", () => {
    for (const { t } of choices) for (const d of t.deeds!) expect(d.label).not.toMatch(/["'?]|^(Say|Tell|Ask)/);
  });

  it("is read back off the flags once done", () => {
    const ahead = npc("ansel").later![0]!.talks!.find((t) => t.id === "ahead")!;
    expect(chosenDeed(ahead, flags("anselRoused"))).toBeUndefined();
    expect(chosenDeed(ahead, flags("anselRoused", "anselHeld"))?.id).toBe("road");
  });

  it("moves each one on its own way", () => {
    expect(whereabouts(npc("ansel"), flags("anselRoused", "anselHeld"))?.area).toBe("burg");
    expect(whereabouts(npc("ansel"), flags("anselRoused", "anselAhead"))).toMatchObject({ area: "greyfall", dead: true });
    expect(whereabouts(npc("ansel"), flags("anselRoused", "anselHeld", "warlordDead"))?.talks.map((t) => t.id)).toEqual(["without", "wall"]);
    expect(whereabouts(npc("quill"), flags("ledgerBurned"))?.talks[0]!.id).toBe("warm");
    expect(whereabouts(npc("quill"), flags("ledgerSaved", "warlordDead"))?.talks[0]!.id).toBe("thawed");
    expect(whereabouts(npc("quill"), flags("ledgerBurned", "warlordDead"))?.talks[0]!.id).toBe("thaw");
    expect(whereabouts(npc("tally"), flags("ledgerBurned"))?.talks[0]!.id).toBe("smoke");
    expect(whereabouts(npc("tally"), flags("ledgerBurned", "warlordDead"))).toBeNull();
    expect(whereabouts(npc("tally"), flags("ledgerSaved", "warlordDead"))?.talks[0]!.id).toBe("ledger");
    expect(whereabouts(npc("tobin"), flags("tobinDown", "tobinDeeper", "tobinHome"))?.area).toBe("harbour");
    expect(whereabouts(npc("tobin"), flags("tobinDown", "tobinDeeper", "tobinStays"))?.area).toBe("deeps");
  });
});
