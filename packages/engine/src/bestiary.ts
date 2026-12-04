// The bestiary, after The Witcher 3's: a page for every kind of monster felled, its numbers learned by felling more of
// them, and the oil that bites deeper into its family.

import { BOSS_KITS, FOES, ITEMS, type Bane, type FoeStats, type ItemName } from "./hero.ts";
import { NOTICES } from "./notices.ts";

/** The families an oil is made against, by what folk call them. */
export const FAMILIES = {
  goblin: "Goblins",
  beast: "Beasts",
  dead: "The dead",
  taken: "The Grey's",
  gnome: "Gnomes",
  stone: "Stone",
  masks: "The masks",
  outlaw: "Outlaws",
  fen: "Lizard-folk",
  sun: "Sunhold's",
} as const;
export type Family = keyof typeof FAMILIES;

/** Each kind's page: its name, its family, and one line of what it is. */
export const BEASTS: Record<string, { name: string; family: Family; about: string }> = {
  torch: { name: "Torch Goblin", family: "goblin", about: "A goblin with a brand from its fire. It lights what it passes, even what has burned already." },
  spear: { name: "Spear Goblin", family: "goblin", about: "A goblin with a long spear, quick to jab and slow to come back from it. Goblins dug the Citadel's shafts." },
  boarChief: { name: "Goblin Chief", family: "goblin", about: "The rider off the Rampart Boar, afoot. It fights on after its mount." },
  thief: { name: "Thief", family: "outlaw", about: "A cutpurse who waits on the roads for whoever comes alone. Quick on its feet, and quicker with the knife." },
  skull: { name: "Skull", family: "dead", about: "The dead of the barrows, up and walking. They keep to the old kings' ground." },
  graveTotem: { name: "Grave Totem", family: "dead", about: "A totem set round the King's hall. While one stands, nothing reaches him." },
  taken: { name: "The Taken", family: "taken", about: "Soldiers the Grey took at their posts: no colour left, no one behind the eyes. They walk toward any warmth." },
  gnoll: { name: "Gnoll", family: "taken", about: "The Grey's dogs, folk call them. It keeps its distance and throws." },
  imp: { name: "Imp", family: "taken", about: "A small thing on the wing over Sunhold's Throne Isle, which the city gave up." },
  spider: { name: "Spider", family: "beast", about: "A spider the size of a dog, in the dark under the town. It webs the ways through." },
  snake: { name: "Snake", family: "beast", about: "A fen snake, quick and low. Its bite is small, and it bites often." },
  bat: { name: "Giant Bat", family: "beast", about: "A bat as wide as a man's arms. It keeps to the air." },
  bee: { name: "Bee", family: "beast", about: "A bee from Sunhold's gardens, the size of a fist. Where there is one, there are more." },
  bear: { name: "Bear", family: "beast", about: "A bear off the Northwood crag. They kept to the high ground, until one did not." },
  pandaCub: { name: "Panda Cub", family: "beast", about: "One of Old Bamboo's cubs. It runs at the first blow." },
  lizard: { name: "Lizard", family: "fen", about: "One of the lizard-folk of Stillmere, who stake their ground at the top of the stair." },
  shaman: { name: "Hex Shaman", family: "masks", about: "A mask of the barrows, who keeps the Old Law. It hexes from afar." },
  slingshot: { name: "Slingshot Gnome", family: "gnome", about: "A gnome with a sling and a bag of stones, from the works under Sunhold. It shoots from the rocks." },
  gargoyle: { name: "Gargoyle", family: "stone", about: "A stone watcher on the belfry's far turret. It wakes when the Stone Warden is half broken." },
  troll: { name: "Cinder Troll", family: "beast", about: "The troll that keeps the Bull's Ring. A charge that meets the rocks leaves it dazed." },
  minotaur: { name: "Ember Bull", family: "beast", about: "The bull of the Ember Hollow. It lay on the goblins' fire, and kept the Ember Key." },
  rampartBull: { name: "Rampart Boar", family: "goblin", about: "A goblin chief on a war boar, the length of the Bull's Wall." },
  stoneWarden: { name: "Stone Warden", family: "stone", about: "The bell roof's warden, stone through. A blade barely bites it, but in the breath after one of its moves." },
  barrowKing: { name: "Barrow King", family: "dead", about: "The king on the crown of the King's Barrow, warded while his totems stand." },
  weaver: { name: "The Weaver", family: "beast", about: "The spider at the bottom of Graveroad. She kept the Silk Key." },
  shellBelow: { name: "The Shell Below", family: "beast", about: "A turtle grown vast in the warm water at the bottom of the world. No blade gets through its shell." },
  oldBamboo: { name: "Old Bamboo", family: "beast", about: "The great panda on the Tinker Peak. While a cub of his stands, he mends." },
  sunSentinel: { name: "Sun Sentinel", family: "sun", about: "Sunhold's guard in the Sun Hall. Its shield turns every blow from the side it faces." },
  warlord: { name: "The Grey Warlord", family: "taken", about: "The Citadel's last lord, on his throne in the Grey Keep. Folk call him the Grey itself." },
};

/** Felled this many times, a kind's numbers are learned; a keeper of a way, once. */
export const KNOWN = 3;

/** A kind's numbers: the pack's, or a contract beast's own. */
export function statsOf(kind: string): FoeStats | undefined {
  return FOES[kind] ?? NOTICES.find((n) => n.contract && n.kind === kind)?.contract!.beast.stats;
}

/** The oil that bites deeper into `family`, if one is sold. */
export function oilFor(family: Family): ItemName | undefined {
  return (Object.keys(ITEMS) as ItemName[]).find((i) => (ITEMS[i] as { bane?: Bane }).bane?.family === family);
}

export interface BestiaryPage {
  kind: string;
  name: string;
  family: string;
  about: string;
  kills: number;
  /** Felled enough to know its numbers. */
  known: boolean;
  /** What is learned of it, one line each; empty until known. */
  facts: string[];
}

/** The page for `kind` felled `kills` times, or null if it has none or was never felled. */
export function bestiaryPage(kind: string, kills: number): BestiaryPage | null {
  const b = BEASTS[kind];
  const s = statsOf(kind);
  if (!b || !s || kills < 1) return null;
  const known = kills >= (BOSS_KITS[kind] ? 1 : KNOWN);
  const oil = oilFor(b.family);
  const facts = known
    ? [
        `Health ${s.hp}, a blow of ${s.attack}`,
        `Winds up ${s.windup} s before it strikes`,
        s.parry ? `A parry catches its blow in the last ${s.parry} s` : s.parry === 0 ? "No blade: a parry cannot catch it" : "",
        s.range ? `Throws from ${s.range} tiles off` : "",
        s.flies ? "Flies: only an arrow reaches it" : "",
        s.poise && !BOSS_KITS[kind] ? "Does not flinch; a charged blow breaks its wind-up" : "",
        s.hide !== undefined ? "Its hide turns a plain swing; a charged blow lands whole" : "",
        oil ? `${oil} bites deeper into it` : "",
      ].filter(Boolean)
    : [];
  return { kind, name: b.name, family: FAMILIES[b.family], about: b.about, kills, known, facts };
}

/** Every page felled so far, in the bestiary's own order. */
export function bestiary(kills: Readonly<Record<string, number>>): BestiaryPage[] {
  return Object.keys(BEASTS).flatMap((k) => bestiaryPage(k, kills[k] ?? 0) ?? []);
}

/** Whether `bane` bites deeper into a monster of `kind`. */
export function bites(bane: Bane | undefined, kind: string): boolean {
  return !!bane && BEASTS[kind]?.family === bane.family;
}
