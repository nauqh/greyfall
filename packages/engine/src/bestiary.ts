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
  skullGuard: { name: "Skull Guard", family: "dead", about: "One of the dead still crouched behind his shield where he fell. He holds the spot, and nothing past it." },
  minotaurGuard: { name: "Bullman", family: "taken", about: "One of the horned, sworn to the Citadel's lords and taken at his post. The oath outlived him." },
  graveTotem: { name: "Grave Totem", family: "dead", about: "A totem set round the King's hall. While one stands, nothing reaches him." },
  taken: { name: "The Taken", family: "taken", about: "Soldiers the Grey took at their posts: no colour left, no one behind the eyes. They walk toward any warmth." },
  gnoll: { name: "Gnoll", family: "taken", about: "The Grey's dogs, folk call them. It keeps its distance and throws." },
  imp: { name: "Imp", family: "taken", about: "A small thing on the wing over Sunhold's Throne Isle, which the city gave up." },
  spider: { name: "Spider", family: "beast", about: "A spider the size of a dog, in the dark under the town. It webs the ways through." },
  snake: { name: "Snake", family: "beast", about: "A fen snake, quick and low. Its bite is small, and it bites often." },
  bat: { name: "Giant Bat", family: "beast", about: "A bat as wide as a man's arms. It keeps to the air." },
  bee: { name: "Bee", family: "beast", about: "A bee from Sunhold's gardens, the size of a fist. Where there is one, there are more." },
  bear: { name: "Bear", family: "beast", about: "A bear off the Northwood crag. They kept to the high ground, until one did not." },
  panda: { name: "Bamboo-folk", family: "beast", about: "A keeper of a Brasscrag grove. They want nothing from anyone, and fight for their bamboo." },
  pandaCub: { name: "Panda Cub", family: "beast", about: "One of Old Bamboo's cubs. It runs at the first blow." },
  lizard: { name: "Lizard", family: "fen", about: "One of the lizard-folk of Stillmere, who stake their ground at the top of the stair." },
  shaman: { name: "Hex Shaman", family: "masks", about: "A mask of the barrows, who keeps the Old Law. It hexes from afar." },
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

/** Each kind's page of writing, after The Witcher 3's: what it is and what Lanternport knows of it, then how it fights. */
export const LORE: Record<string, string[]> = {
  torch: [
    "Goblins came west the year the cold came, and they came carrying fire. A torch goblin is never without its brand: it lights it from the camp fire before it sleeps and keeps it lit through the night, and it burns whatever it cannot carry off. Emberwood's edge is black with what they have passed. Ask one why, and it will only show you the fire.",
    "It swings the brand wide and is slow to bring it back. Wait out the swing and strike before the arm comes round again; a parry catches the brand late in its fall. Pitch Oil bites deep into goblin hide.",
  ],
  spear: [
    "The spear goblin has the torch goblin's narrow shoulders and quick feet, and a spear twice its own length. Lanternport says the goblins dug the Citadel's shafts, and the long spear is a pit tool before it is a weapon. The pit pigs they ride came west with them.",
    "The jab is long and the spear slow to come back from it. Stay just past its reach, let it thrust, then step inside before it draws the shaft back. Two at once will take turns, one jabbing while the other closes; keep them in a line.",
  ],
  boarChief: [
    "Goblins know pit pigs, and whoever sits the boar is the one the rest obey. Thrown from the saddle, the chief does not run. It fights on afoot, with a rider's temper, and the goblins round it fight the harder for seeing it.",
    "It does not flinch at a plain blow, so a string of quick cuts only trades with it. A strong attack breaks its wind-up. Fell it before its goblins, and the rest lose heart.",
  ],
  rampartBull: [
    "Highward kept a war boar on its curtain wall, shod in iron and fed by the garrison. The Grey took it at its post. It forgot who fed it and never forgot the wall, and goblins running west came over the wall behind it. One rides it now. Folk still call it the Rampart Bull.",
    "Its hide shrugs off nearly every blow. Draw its charge down the wall and step aside at the last: a boar that runs into the parapet stands dazed, and only then does a blade bite. While it turns, the chief calls the goblins' cannons down on the stones.",
  ],
  thief: [
    "No ship has put in at Lanternport for three winters, and the money that used to come by sea now comes by road, in fewer and more frightened hands. Thieves wait where the road narrows. They work alone and they work fast, and they do not stay to finish a fight they are losing.",
    "Quick on its feet, with a short wind-up and a short knife. Watch the blade, not the hands; a parry catches it if you are early. It has little health to spend, so a few clean blows end it.",
  ],
  skull: [
    "Kingsrest buries its kings as deep as the Old Law allows, and its dead do not lie still. They walk the moor in the old kings' ground, and keep to it. The barrow-wardens do not call them restless. Why the dead there walk, the barrows do not say.",
    "Slow, and easy to parry, but they seldom come alone. Grave Oil bites into them. Cut them down quickly and keep moving; standing among three is how a wanderer joins them.",
  ],
  graveTotem: [
    "Totems ring the hall of the King's Barrow, carved in a manner older than the Order of the Hearth. While one stands, nothing reaches the King. The barrow-wardens set them, and the dead set them again if they are knocked down.",
    "It barely strikes back. Break every one, and the ward over the King breaks with them. Leave one of his dead standing, and it will walk to a fallen totem and stand it up again. Cut the dead down first.",
  ],
  barrowKing: [
    "Kingsrest calls him a king. He wears an old king's face carved in bone, and holds the King's Barrow as if it were still his. Kingsrest buried a key with him when it barred the Grey Gate, and he will not lie down on it. He keeps the Old Law, and to him the road east is a dig.",
    "No blade reaches him while a totem of his stands. His hexes burst under you and again where you went; keep moving. He raises the dead to stand his totems up again, so cut the dead down before you strike the stones.",
  ],
  taken: [
    "Soldiers the Grey took at their posts. The colour went first, then their names, then whatever made them men; what is left keeps the habit of the watch. Some still stand the post they were set to keep. They walk toward any warmth they find: a fire, a lamp, the living.",
    "They do not flinch and do not tire. A string of plain blows only trades with one; a strong attack breaks its wind-up. Salt Oil bites into the Grey's own. Folk who knew a taken by name would rather you did not tell them which.",
  ],
  gnoll: [
    "Folk call them the Grey's dogs. Gnolls had no country before the Cold Year; they followed herds and armies and ate what was left. Now they run at the edge of the Grey, where the taken are slow and the living are tired. The Grey does not take them. Nobody knows why.",
    "It keeps its distance and throws, and it does not flinch while it winds up. Close in fast, and it has little else; a gnoll beside you is a gnoll half beaten.",
  ],
  imp: [
    "Small hot things on the wing, wherever gold is left unguarded. Lanternport calls them vermin. Sunhold's guard burns them out of every corner of the Throne Isle, which the city gave up, and every year there are more of them.",
    "On the wing and out of a blade's reach: only an arrow brings one down. There is no blade in its blow, so a parry will not catch it; roll instead. Shoot the nearest and keep the rest in front of you.",
  ],
  spider: [
    "A spider the size of a dog, in the dark under the town. They web the ways through, and what walks into a web stays there. They came up from below the Old Well, where it is warmer than it ought to be.",
    "Quick, but light. A parry takes the fight out of one, and it has little health behind its bite. Never fight in a web: a held wanderer is an eaten one. Hunter's Oil bites into beasts.",
  ],
  snake: [
    "Fen snakes kept to the warm springs under Stillmere. The springs are cold now, and the snakes go where they like, low and quick through the reeds. Their bite is small. It is the number of them that kills.",
    "Small bites, and many: do not stand and trade with one. Its wind-up is short and its parry window narrow, so take it on the step between bites. It is the third and fourth snake that wear a wanderer down.",
  ],
  bat: [
    "A bat as wide as a man's arms. Giant bats roost in warm lofts and in caves, and come out wherever it is dark enough. They keep to the air and drop only to bite.",
    "It flies, and only an arrow reaches it. Shoot as it turns, not as it dives. Its bite is light and easily parried, but it does not stay low for long.",
  ],
  bee: [
    "A bee from Sunhold's gardens, the size of a fist. The gardens hang over the drop, and the bees go wherever the flowers are. One sting is nothing. There is never only one.",
    "On the wing, so only an arrow brings one down. Each has almost no health, and each has friends; back away until they string out, then shoot them one at a time.",
  ],
  bear: [
    "The bears kept to the Northwood crag's high ground, until the high ground went cold. One came down. The Lane House pays for it now, which tells you how the last few who met it fared.",
    "Its hide turns a plain swing; a strong attack lands whole. It does not flinch, and its blow is heavy and late. Roll away from the swipe, then step in with a strong attack while it recovers. Hunter's Oil bites deep.",
  ],
  skullGuard: [
    "Not every one of the dead got up to walk. Some never lay down: the last of a rank, the one at the crypt door, the man on the stair he was told to hold. The Grey or the cold or the Old Law, nobody agrees which, keeps them crouched there behind their shields. Keepers stake the ones they can reach.",
    "It waits behind its shield until you are close, and the shield turns a plain blow. A strong attack breaks the guard. It will not follow far from its post; step back out of reach to catch your breath. Grave Oil bites into it.",
  ],
  minotaurGuard: [
    "The horned were a herding people of the high pastures, who swore themselves to the Citadel's lords a long age ago and kept the walls for them. A bullman's oath is to a house, not a man. When the Citadel went grey its bullmen went grey with it, at their posts, and kept the oath. Highward's lords used to hire them.",
    "Slow, and every blow heavy and late. It does not flinch at a plain blow; roll the swing and strike while it recovers. Salt Oil bites into it, as into any of the Grey's own.",
  ],
  panda: [
    "The bamboo-folk came with the gold trade, when ships still put in, and stayed on Brasscrag's warm terraces. They grow bamboo for the gnomes' scaffolds and want nothing from anyone. Since the Grey took their grandsire they let no one in among the bamboo.",
    "Heavy, and its fur turns a plain blow. It will not come out of its grove after you; leave by the way you came and it lets you go.",
  ],
  pandaCub: [
    "The bamboo-folk came with the gold trade, when ships still put in, and stayed on Brasscrag's warm terraces. They grow bamboo for the gnomes' scaffolds and want nothing from anyone. They fight only for their bamboo, and for their own. The cubs fight for their grandsire.",
    "It runs at the first blow. Let it run; do not chase the ones that go. Every one that stays stands between you and the grandsire.",
  ],
  oldBamboo: [
    "The bamboo-folk's grandsire walked the wheel that winds the gnomes' lift, on the Tinker Peak, for bamboo. The Grey came over the Sky Bridge and found him at it. He sits on the peak now and eats from habit, and his cubs stand round him and will not leave.",
    "His fur turns most of a blow. After every throw he sits to eat, mending as he chews and open while he does: let him sit, then strike, and a blow startles him out of it. Past half he shakes the peak and calls the cubs back.",
  ],
  lizard: [
    "The fenfolk were in Stillmere before the old kings, and the kings left them to it. Their blood runs with the weather: warm, they are quick; cold, they sleep. They guard the Stilled's chapel stair now. Why, they will not say.",
    "There is no blade in its blow, so a parry will not catch it: roll instead. It does not flinch at a plain blow; a strong one breaks its wind-up.",
  ],
  shaman: [
    "The masks keep the Old Law, an order older than the Order of the Hearth. They wear the old kings' faces, carved in bone, and they hex anyone who digs. Folk on the moor give them the road.",
    "It hexes from afar, and a hex slows whatever it bursts on: close the distance. Up close it is a man in a mask, and a man in a mask falls like any other.",
  ],
  gargoyle: [
    "Two bats roosted in the warm loft of Highward's belfry. Both of them are stone now. The one on the far turret wakes only when the Stone Warden is half broken.",
    "Stone through, and it does not flinch. A blade barely bites except while it stands open after a move. Its dive lands where you stood; do not be there.",
  ],
  troll: [
    "Trolls sleep the cold months away as stone and wake when it warms. Most have not woken since the Cold Year. This one sits where warm water comes up through the floor of the Bull's Ring, and is awake. It is not guarding the boat; the boat is only in its way.",
    "Every blow on it lands, and it warns long before it strikes. The club is held high a long while before it falls: roll on the fall, not the lift. A charge cut short by the Ring's rocks leaves it dazed and open.",
  ],
  minotaur: [
    "He was one of the horned, whom the Citadel's lords kept as their guard, and he left his post when the cold came. He walked west to the warmest ground in Aurum and lay down in the hot ash until it took to his hide. The goblins call him lord, and feed him, and wall him in.",
    "His hide turns most of a blow, except while he stands blown after a rush. Every rush sets the ash alight along its line, so every rush you dodge leaves less floor. Dodge late and to the side, and strike while he breathes.",
  ],
  stoneWarden: [
    "The belfry's bat roosted in the warm loft over the bell. The bell roof is Highward's highest and coldest edge. The bat set as stone and kept the loft, and the bell under it has not rung since. Nobody in Lanternport says why it stopped.",
    "A blade barely bites it, except in the breath after one of its moves. It drops onto you as you near the bell; keep moving under the frame. Past half its mate wakes on the far turret.",
  ],
  weaver: [
    "A spider grown old and large on the warmth that comes up from below, nesting past the end of the kings' grave-roads. She keeps anything that falls into her web, and something fell from the Old Well. She is a beast, and does not talk.",
    "Her hide turns most of a blow, except where she lands from a leap. Keep out of her webs: she pounces on whatever they hold, quick and hard. Cut her brood down as they drop, and strike when she lands.",
  ],
  shellBelow: [
    "A turtle that came down for the warmth long ago and grew vast on it, asleep on an isle over the warmest water there is. The Pilgrims pray to it as a keeper, and want it woken. It is only a beast, and only warm.",
    "Asleep until struck, and the first blow lands whole. After that no blade gets through its shell unless it lies on its back: let a spin end against a stone or the lake's edge, and strike while it kicks.",
  ],
  sunSentinel: [
    "Sunhold shut its gates in the Cold Year and sent no aid. Its Sentinel keeps the Sun Hall, hung in the sky between the city's crown and the Throne Isle, and lets no one over the Gilded Span. Who it answers to now, nobody below can say.",
    "Its shield turns every blow from the side it faces: get behind it. Its thrust carries it past you, so turn and strike. Past a third it throws the shield down, and every blow lands, but it is quicker without it.",
  ],
  warlord: [
    "The Citadel's last lord, on his throne in the Grey Keep. Lanternport says the Grey rose in the east, and the east is his. He has forgotten his name, and kept his crown. The taken climb his crag from every side.",
    "Do not stand close: his crown drinks the stamina out of whoever does, and it does not come back. His mail turns a blow, except after the crown comes down at the end of each string. Count his blows, and strike on the last.",
  ],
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
  /** Its page of writing, a paragraph each: what is known of it, then how it fights. */
  lore: string[];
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
        s.poise && !BOSS_KITS[kind] ? "Does not flinch; a strong attack breaks its wind-up" : "",
        s.hide !== undefined ? "Its hide turns a plain swing; a strong attack lands whole" : "",
        oil ? `${oil} bites deeper into it` : "",
      ].filter(Boolean)
    : [];
  return { kind, name: b.name, family: FAMILIES[b.family], about: b.about, lore: LORE[kind] ?? [], kills, known, facts };
}

/** Every page felled so far, in the bestiary's own order. */
export function bestiary(kills: Readonly<Record<string, number>>): BestiaryPage[] {
  return Object.keys(BEASTS).flatMap((k) => bestiaryPage(k, kills[k] ?? 0) ?? []);
}

/** Whether `bane` bites deeper into a monster of `kind`. */
export function bites(bane: Bane | undefined, kind: string): boolean {
  return !!bane && BEASTS[kind]?.family === bane.family;
}
