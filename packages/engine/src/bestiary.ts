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
  torch: { name: "Torch Goblin", family: "goblin", about: "A moving light at the edge of Emberwood is often the first sign of a goblin camp." },
  spear: { name: "Spear Goblin", family: "goblin", about: "The long shafts carried by these goblins once did service in the Citadel's pits." },
  boarChief: { name: "Goblin Chief", family: "goblin", about: "The goblin who rode the Rampart Boar has as much authority on foot." },
  thief: { name: "Thief", family: "outlaw", about: "Lanternport's cutpurses have followed the money out of town." },
  skull: { name: "Skull", family: "dead", about: "The dead of Kingsrest still walk the ground set aside for their burial." },
  skullGuard: { name: "Skull Guard", family: "dead", about: "Some of the dead have held the same doorway for generations." },
  minotaurGuard: { name: "Bullman", family: "taken", about: "The horned once came down from the high pastures to serve in the Citadel." },
  graveTotem: { name: "Grave Totem", family: "dead", about: "The dead in the King's hall tend these carvings with great care." },
  taken: { name: "The Taken", family: "taken", about: "In the first days of the Grey, families came to the watch posts to fetch their own." },
  gnoll: { name: "Gnoll", family: "taken", about: "The name Grey's dogs dates from the Cold Year. Gnolls have followed hungry armies far longer." },
  imp: { name: "Imp", family: "taken", about: "The guard at Sunhold used to spend a good part of each summer clearing imps from the roofs." },
  spider: { name: "Spider", family: "beast", about: "A full-grown well spider is about the size of a harbour dog." },
  snake: { name: "Snake", family: "beast", about: "Fen snakes used to spend most of the year within a few feet of a hot spring." },
  bat: { name: "Giant Bat", family: "beast", about: "A grown bat can span the width of a well shaft with its wings." },
  bee: { name: "Bee", family: "beast", about: "The bees in Sunhold's hanging gardens grow as large as a closed fist." },
  bear: { name: "Bear", family: "beast", about: "Until the Cold Year the Mine Hills marked the lower limit of bear country." },
  panda: { name: "Bamboo-folk", family: "beast", about: "The bamboo groves on Brasscrag belong to the families who planted them." },
  pandaCub: { name: "Panda Cub", family: "beast", about: "The youngest of the bamboo-folk still answer their grandsire's call." },
  lizard: { name: "Lizard", family: "fen", about: "The old kings found the lizard-folk settled in Stillmere and left the fen to them." },
  shaman: { name: "Hex Shaman", family: "masks", about: "On the moor a man may meet the face of a king buried a thousand years ago." },
  golem: { name: "Golem", family: "stone", about: "The gnomes of Brasscrag cut steps in the rock for their porters. A golem takes them two at a time." },
  gargoyle: { name: "Gargoyle", family: "stone", about: "Highward's bell ringers once shared their loft with a pair of bats." },
  troll: { name: "Cinder Troll", family: "beast", about: "There is a warm spring under the floor of the Bull's Ring." },
  minotaur: { name: "Ember Bull", family: "beast", about: "The goblins of Ember Hollow feed their lord at the camp fire." },
  rampartBull: { name: "Rampart Boar", family: "goblin", about: "Highward's garrison once paid a smith to shoe a boar." },
  stoneWarden: { name: "Stone Warden", family: "stone", about: "The bell loft was once one of the warmest places in Highward." },
  barrowKing: { name: "Barrow King", family: "dead", about: "The face of the Barrow King was carved from bone." },
  weaver: { name: "The Weaver", family: "beast", about: "The oldest webs in Graveroad hang heavy with things lost in Lanternport." },
  shellBelow: { name: "The Shell Below", family: "beast", about: "The Pilgrims came to the warm water in the hope of waking its keeper." },
  oldBamboo: { name: "Old Bamboo", family: "beast", about: "The gnomes paid Old Bamboo in fresh cane for walking the lift wheel." },
  sunSentinel: { name: "Sun Sentinel", family: "sun", about: "When Sunhold shut its gates, the guard in the Sun Hall remained on duty." },
  warlord: { name: "The Grey Warlord", family: "taken", about: "In Lanternport they still speak of the Citadel's last lord and the Grey as one and the same." },
};

/** Each kind's page of writing, after The Witcher 3's: what it is and what Lanternport knows of it, then how it fights. */
export const LORE: Record<string, string[]> = {
  torch: [
    "The woodcutters can tell how long goblins have been in a clearing by the height of the scorch marks. On the first night they burn the brush. By the third they're reaching up into the dry boughs.",
    "A torch goblin swings so wide that the flame passes out of sight behind its back. It takes a moment to bring it round again.",
  ],
  spear: [
    "A man working underground knew when the shift was coming up. A row of points would show over the lip of the shaft, then a good while later the first pair of ears. The goblins brought their pit gear west with them.",
    "The point reaches well ahead of the goblin. After a thrust it takes both hands and a considerable effort to draw it back.",
  ],
  boarChief: [
    "A pit pig will put up with any number of goblins on its back. A full-grown war boar is choosier. Among the goblins on the wall, staying in the saddle settled the question of rank.",
    "Even after a fall the chief is steady on his feet. A light blow scarcely interrupts him.",
  ],
  rampartBull: [
    "The beast was bred for the wall and fed at the garrison's expense. When the Grey took it, the men who brought its feed could no longer go near it. There are still bones on the bastion where they used to tip out the meat.",
    "The iron shoes give fair warning of a charge. A collision with the parapet leaves the boar dazed. Even if the rider comes off, the boar keeps running.",
  ],
  thief: [
    "When ships still came in, the watch could pick up half a dozen thieves in a morning on the pier. These days a merchant can walk the length of it with a purse in plain sight. The trouble starts where the road narrows.",
    "A thief can cross the last few paces in the time it takes most travellers to notice they've got company.",
  ],
  skull: [
    "A shepherd on the moor can lose half a day taking a flock round the old kings' ground. The shorter way is safe enough for the sheep. The dead take an interest in whoever follows them.",
    "A traveller at a brisk walk can outpace one easily. In a crowd the first few often hide the rest.",
  ],
  graveTotem: [
    "The oldest cuts in the stone predate the Order of the Hearth. There are fresher marks along the base, where generations of hands have worked the fallen stones upright again.",
    "A single upright totem is enough to ward the King. His dead will leave a fight to raise a fallen one.",
  ],
  barrowKing: [
    "Kingsrest gave its eldest warden a king's likeness and buried him with the Horned Key. In the years since, people have grown so used to calling him King that the warden's own name has fallen out of use.",
    "His curse falls twice. The second burst follows whoever fled the first. All the while his dead are busy setting the stones of his ward upright again.",
  ],
  taken: [
    "For a time the watch let anyone in who knew the knock. A cooper from the east lane gave it every night for a week. His wife recognised the knock on the first night and saw his face by daylight on the last.",
    "The taken gather round a lamp as readily as a fire. A living body gives off quite enough warmth to draw them.",
  ],
  gnoll: [
    "They once trailed the baggage carts for scraps. Now they run along the edge of the Grey, passing freely among the taken. So far no one has seen a gnoll lose its colour.",
    "A gnoll prefers a few yards of clear ground between itself and anything still lively enough to give chase. It can throw from well beyond arm's reach.",
  ],
  imp: [
    "A single coin left in the sun is said to draw them. On the Throne Isle there was rather more gold than that. Since the guard withdrew, the imps have had the run of the place.",
    "They stay aloft even when they come close. A whole flight can gather overhead while the ground ahead looks clear.",
  ],
  spider: [
    "Web gatherers take a forked stick down the Old Well. Turn it slowly and a morning's work will wind a ball of silk fit to mend a dozen nets. A strand drawn too tight brings the spider down.",
    "A spider moves freely across its own web. Anything caught in it has little time to get clear before the spider arrives.",
  ],
  snake: [
    "In Stillmere a patch of reeds alive with snakes was once a good place to look for warm water. Since the springs cooled, the snakes have spread the length of the fen.",
    "The reeds close over a passing snake almost at once. Several can follow the same narrow run in quick succession.",
  ],
  bat: [
    "From the lip of the Old Well Tobin could hear wings beating far below. In a narrow shaft the echoes make a poor guide to how far down the roost lies.",
    "A bat dips just low enough to bite. By the time a traveller feels it, the bat is usually overhead again.",
  ],
  bee: [
    "From below, the gap between two gardens looks a good mile wide. To a bee the flowers on the far side are simply the next patch in bloom. The air over the drop is often as busy as the flower beds.",
    "A single bee is fragile. Others arrive along the same flight path, often only a wingbeat apart.",
  ],
  bear: [
    "The woodcutters used to leave their dinners on the log piles while they worked. The first bear to come down from the Northwood crag took a man at his pile. The Lane House put up a purse for its hide.",
    "A bear can hold a paw raised for a surprisingly long time. Once the swipe has carried its weight forward, it needs a moment to settle back on all fours.",
  ],
  skullGuard: [
    "The wardens of Kingsrest used to drive a stake beside any guard they found crouched in the dark. On the next visit they could tell at a glance whether he had moved. Most stakes rotted where they stood.",
    "A guard rises when someone comes close to his post. He seldom follows far before settling back behind his shield.",
  ],
  minotaurGuard: [
    "A bullman swore his oath to a house. A lord might die and his heir grow old while the same pair of horns showed above the gate. When the Grey came, the horns stayed where they were.",
    "A bullman takes his time over a blow. Even a hard knock in the middle of it seldom puts him off.",
  ],
  panda: [
    "The first bamboo-folk came by ship in the years of the gold trade. The gnomes bought their tallest canes for scaffolding. In those days a tinker could walk into a grove and pick out the lengths he wanted.",
    "Since the trouble on Tinker Peak the growers have kept strangers out. Once an intruder leaves the grove they quickly lose interest.",
  ],
  pandaCub: [
    "A cub will come running at the first sound of Old Bamboo stirring on the peak. For all the size of him, the little ones seem quite certain he needs looking after.",
    "One knock sends a cub running. The next time the ground shakes under the old fellow, the cubs come hurrying back.",
  ],
  oldBamboo: [
    "For years the basket came down Tinker Peak to the pace of the old fellow's feet. The Grey found him at the wheel. His grandchildren still come up the slope to sit with him at mealtimes.",
    "After throwing a length of bamboo he settles down to chew another. His wounds begin to close as he eats. Startled out of his meal, he leaves the rest unfinished.",
  ],
  lizard: [
    "In warm weather the fenfolk used to be abroad at all hours. A cold morning could put a whole settlement to sleep. That made the sight of them keeping watch on the chapel stair in the Cold Year all the stranger.",
    "They hold their ground at the head of the stair. Their blows come without the familiar warning of a blade drawn back.",
  ],
  shaman: [
    "The masks carve the old kings' likenesses in bone. They were keeping the Old Law long before the Order came to Kingsrest. A gravedigger who has gone too deep may see one watching from the next rise.",
    "The first sign of a hex is often a sudden heaviness in the legs. The distance to the mask seems much greater on the way back.",
  ],
  golem: [
    "Before the lift went up, golems carried gold down from the Works. One still paces below the ore yard. Another waits at the foot of the ridge stair. The morning after the cage fell, the miners found a third among the timbers and a fourth at the Workshop, its hands held out for the next load.",
    "A golem lifts both fists before it strikes. A blade cannot turn the blow. Step aside as the fists come down and strike while the knuckles are still in the dirt.",
  ],
  gargoyle: [
    "The second bat took to roosting on the far turret. From the street below it looked like a piece of the stonework, and for years after the bell fell silent it gave no one cause to think otherwise.",
    "When the Warden begins to crumble, its mate stirs. The two can spend long enough overhead for a man to lose sight of one entirely.",
  ],
  troll: [
    "In winter a sleeping troll sets so hard that lichen takes hold on its back. Most have slept through every summer since the Cold Year. The one in the Ring found a seat over the spring, right in the way of the boat.",
    "The troll takes a long time to rouse itself to a charge. Once under way it has considerable trouble stopping, even with the rocks in plain sight.",
  ],
  minotaur: [
    "He once kept watch for the Citadel. When the cold came he left his post and walked west until he found a bed of hot ash. The goblins have been building the fire up round him ever since.",
    "Ash clings deep in his hide. A rush scatters it in a burning trail, and for a few breaths afterwards the bull stands quite still, drawing air.",
  ],
  stoneWarden: [
    "A great bat used to sleep above the bell through the whole evening peal. When the loft went cold the bat hardened into stone. Anyone climbing up to see why the bell had stopped had to pass directly underneath it.",
    "The Warden drops from the roof with the full weight of the stone in it. For a moment afterwards the joints lie open as it pulls itself upright.",
  ],
  weaver: [
    "A coin dropped down the Old Well might reach water. A key, with its teeth and open bow, stood a fair chance of catching on a strand. The Weaver grew large in the warmth below, and her web grew with her.",
    "She feels a footfall anywhere on the web. For all her size she can cross it in a single leap. On landing she needs a moment to gather her legs beneath her.",
  ],
  shellBelow: [
    "The Pilgrims used to time their prayers by the rise and fall of the great shell. The oldest among them remember having to hurry through the last few words.",
    "Once awake it can spin across the shallows at a remarkable pace. A stone at the water's edge is sometimes enough to tip the whole great weight onto its back.",
  ],
  sunSentinel: [
    "The night Highward called for spears, the yellow guard carried the families of the Fallen Quarter across the Broken Span. By dawn the last child was over. The Sentinel took up its post at the Hall and the guard went back to barring the gates.",
    "Little gets past the shield. Heavy blows beat it down. Parry the bash or strike while the Sentinel recovers. Its back is the softer mark. Late in the fight it casts the shield aside.",
  ],
  warlord: [
    "The taken who leave the fields and forges climb towards the Grey Keep. At the foot of the throne they crowd together as folk do round a fire. The watch once cleared the hall twice a day so their lord could pass.",
    "Near the Warlord even standing still takes an effort. The closer he comes, the harder it is to catch a breath. Each flurry ends with the crown coming down, and a short stillness follows.",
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
        s.flies ? "Flies: only an arrow, a longsword or a spirit skill reaches it" : "",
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
