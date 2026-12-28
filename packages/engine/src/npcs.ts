// The folk who talk, after Dark Souls: the hero never speaks; each talk plays the next conversation in a few short
// pages, the last one repeats or a line is said in its place, and something done out in the world turns up as a new thing to say. Every line keeps to
// docs/world/reach.md "How we tell it" (its Voices too) and "Who knows what", and is copied into its land's questline.md.

import type { AreaId } from "./atlas.ts";
import type { ItemName, Stock } from "./hero.ts";
import type { Cell } from "./island.ts";
import type { Hold } from "./standing.ts";

/** What the world remembers that folk remark on, and that moves them on. */
export type WorldFlag =
  | "died"
  // Felled by the troll in the Ring and washed up at the Harbour fire: it waits there still.
  | "bullWon"
  // The Harbour's fire lit: Ferrow's embers carried from then on.
  | "embersGiven"
  // Wren taken along, once at least.
  | "wrenJoined"
  // The Sun Sentinel felled in the Sun Hall.
  | "sentinelDead"
  // Off the Landing and past the Ring: by the boat, or washed up at the Harbour fire.
  | "lanternportReached"
  | "wellDescended"
  | "monkFreed"
  | "moorGateOpen"
  | "saltDrainOpen"
  | "kingsStairOpen"
  | "sinkingStairOpen"
  | "floodStairOpen"
  | "watchLiftOpen"
  | "trollKey"
  | "hornedKey"
  | "greyfallReached"
  | "warlordDead"
  | "ladderDown"
  // Unbarred from the Keep's lookout: the stair down onto the Ramparts' Gate Yard.
  | "sallyPortOpen"
  | "oldLiftDown"
  | "emberGateOpen"
  // Told of by Ysolde, or walked down from the Ward: the stair beside the Harbour's chapel.
  | "sistersStair"
  // Unbarred from the Graves' crest: the stair off its south-west corner toward the fire square.
  | "coffinStairOpen"
  | "drawnPlankDown"
  // Unbarred from the miners' side: the road over the top from the Mine Hills to the Ember Gate.
  | "hillRoadOpen"
  // Greyfall's short ways back, each unbarred from its far side.
  | "rotBridgeOpen"
  | "oreStairOpen"
  | "fieldGateOpen"
  | "rowStairOpen"
  | "garrisonStairOpen"
  // Dropped from the Drowned Village: the plank from its quay to the Causeway Landing.
  | "oldQuayDown"
  | "chapelWalkDown"
  // Dropped from the Fallen Quarter: the planks up to the foot of the Sun Steps.
  | "brokenSpanDown"
  // Dropped from the watch on Cloudstair's east crossing: the planks up to Cloud Pier.
  | "tollSpanDown"
  // Sounded from Warren Hill: the goblins roll the boulders off the Cinder Ford's bridge.
  | "rockpileDown"
  | "hoistOpen"
  | "bambooDead"
  | "shellDead"
  | "weaverDead"
  // The Stone Warden felled and the bell rung: heard as far as the Landing.
  | "wardenDead"
  // The Rampart Boar felled: the goblins leave the Ember Gate's fence, and Dunn unbars it.
  | "boarDead"
  // Bede has named the crown's pieces: the hero's purpose, and Ferrow's word on the Grey Gate after it.
  | "crownTold"
  // Set by a talk, not by the world.
  | "tobinDown"
  | "tobinDeeper"
  | "ysoldeDeeper"
  // Fenn has told what he did at Stillmere, and goes to sit by a fire that stays lit.
  | "fennIn"
  // Their own road ended, each has told the last of it and comes to the Ingle.
  | "corwinIn"
  | "wrenIn"
  | "dunnIn"
  | "tobinIn"
  | "ysoldeIn"
  | "sisterIn"
  | "pennyIn"
  | "tallyIn"
  | "quillIn"
  | "anselIn"
  | "haleIn"
  | "mossIn"
  | "tareIn"
  | "anselRoused"
  | "anselAhead"
  // Chosen at the end of a talk (a deed): Ansel turned back to his wall, the Cut's ledger fed to Quill's stove, Tobin
  // walked back up to Lanternport or left with his brother.
  | "anselHeld"
  | "ledgerBurned"
  | "tobinHome"
  | "tobinStays"
  | "watchmanOut"
  | "pennyFollows"
  | "wageOwed"
  | "ledgerSaved";

export interface Talk {
  id: string;
  /** Said once, after the first talk, when this has happened. */
  when?: WorldFlag;
  /** A remark that answers an earlier talk must wait for its talk key. */
  afterTalk?: string;
  /** Heard to the end, this happens: how a questline moves on. */
  sets?: WorldFlag;
  /** Heard to the end the first time, the hero is given this. */
  gives?: ItemName;
  /** Heard to the end the first time, this is thrown down near the hero, to be picked up. */
  throws?: ItemName;
  /** Heard to the end the first time, they walk the hero to the area's cold bonfire and have them light it. */
  lights?: boolean;
  /** One page each. */
  lines: readonly string[];
  /** Said in its place when, all heard, it would be told over again. */
  again?: string;
  /** Ends on a choice, after The Witcher's: the hero never speaks, but does one of these. Picked, the talk is heard,
   *  the deed's flag happens, and they answer it. Without deeds, `sets` happens on its own. */
  deeds?: readonly Deed[];
}

/** One thing the hero can do at a talk's end: `label` names the act, never words said. */
export interface Deed {
  id: string;
  label: string;
  sets: WorldFlag;
  /** Their answer to it, a page each. */
  lines: readonly string[];
}

/** Where a dweller is once all of `when` has happened; of several, the last listed wins. */
export interface Station {
  when: readonly WorldFlag[];
  /** Left out: moved on for good. */
  area?: AreaId;
  at?: Cell;
  flip?: boolean;
  /** Lies here dead and says nothing. */
  dead?: boolean;
  talks?: readonly Talk[];
  /** Called out here in place of their own, where that no longer fits. */
  greet?: string;
  part?: string;
}

export interface Whereabouts {
  area: AreaId;
  at: Cell;
  flip: boolean;
  dead: boolean;
  talks: readonly Talk[];
  greet: string;
  part: string;
}

/** Milliseconds: between letters, and the breath after a full stop and after a comma. */
export interface Voice {
  letter: number;
  stop: number;
  comma: number;
  /** The hum each page opens on: which recorded voice, and how fast it plays, so how high. */
  hum?: readonly ["low" | "high", number];
}

export interface Npc {
  id: string;
  name: string;
  /** Over their head when the name carries a title; the full name shows once spoken to. */
  short?: string;
  area: AreaId;
  /** On the map as areaMap() gives it: a surface map is padded with sea, so not the builder's own grid. */
  at: Cell;
  /** A gnome is drawn as itself, in no colour. */
  kind: "pawn" | "lancer" | "archer" | "monk" | "warrior" | "gnome";
  act?: string;
  /** Blue, Highward's, unless they are from elsewhere. */
  color?: "blue" | "red" | "yellow" | "purple" | "black";
  flip?: boolean;
  /** A merchant's goods, and what they say turning a sale down: short of gold, or already sold. `hold`: whose standing
   *  sets their prices; none for one who sells the same to anyone. */
  shop?: { stock: readonly Stock[]; poor: string; sold: string; hold?: Hold };
  /** Called out as the hero comes near. */
  greet: string;
  /** Called out instead once their hold's standing is Known, Trusted, Honoured. */
  greets?: readonly [string, string, string];
  /** Called after a hero who walks off mid-talk. */
  part: string;
  /** Called from a few steps off once something new has happened that they have a word on. */
  news?: string;
  /** How their talk types out, there being no voice to hear: left out, an even, unremarkable pace. */
  voice?: Voice;
  talks: readonly Talk[];
  /** Said at the Ingle on a visit: for the few with a place by its fire from the first, till a station brings them to stay. */
  hearth?: Talk;
  /** Where the questline takes them; until any applies they stand at home, above. */
  later?: readonly Station[];
}

/** Within this many tiles a dweller greets the hero and can be talked to. */
export const TALK_RANGE = 1;

// Said at more than one station, so heard once wherever it was heard.
const corwinDig: readonly Talk[] = [
  {
    id: "barrows",
    lines: ["Now you've killed the Barrow King I can get a spade in the ground.", "My forty went in after his key. I'm bringing them out one at a time."],
  },
  { id: "count", lines: ["Twenty-two. Dace still had his pipe on him.", "I knew Holm by the patch on his knee. I watched him sew it on."] },
];
const corwinDone: Talk = {
  id: "done",
  when: "warlordDead",
  lines: ["So the Warlord's down. My hands stopped aching this morning, and I knew before anyone told me.", "The cold's let go a little. Tell them at the Keep to leave the gate bare for me. I've forty names to carve, and slow hands.", "Forty names. I'll leave a bit of room at the foot for you, Tidewashed."],
};
const wrenPenny: Talk = {
  id: "penny",
  when: "greyfallReached",
  lines: [
    "Penny's gone from behind the butts. She used to sit there and count crows.",
    "Tell her I've kept her barrel for her, will you? I haven't moved a single counting stone.",
  ],
};

// Said on the pier until the fire is lit, and beside it from then on.
const ferrowTalks: readonly Talk[] = [
  {
    id: "ways",
    when: "embersGiven",
    lines: [
      "There are three ways out of town. Highward's at the top of the hill, and that's the one I'd take. There's a watch up there yet, of a sort.",
      "The Old Bridge goes west to the coast, and the coast goes round to the moor. It's harder going, and nobody's come back over the bridge this month.",
      "Then there's the Old Well. That's the worst of the three. The rope goes down, and you'd have to find your own way up.",
    ],
  },
  {
    id: "shore",
    lines: [
      "The last Tidewashed we had sat here drying his boots. He put them too near the coals, and in the morning he couldn't get them on.",
      "So he went east in his stocking feet. I told him to wait a day. They always go east.",
    ],
  },
  {
    id: "bull",
    when: "bullWon",
    lines: [
      "Ahh, so you met the troll in the Ring.",
      "Well, he can't follow you here. That boat only comes the one way.",
    ],
  },
  {
    id: "goal",
    when: "crownTold",
    lines: [
      "Old Bede's sent you after the crown, has he? You'll want the Grey Gate. It's east, past the moor.",
      "There are two locks on it. Kingsrest put one key in the barrows with their king. We threw the other down the Old Well.",
      "They say it's caught in the Weaver's web. I've not been down to look, and I don't know anybody who has.",
    ],
  },
  {
    id: "castle",
    lines: [
      "The Keep's barred. The steward did it the night the Burg went grey, and then he ran for the wood with the Ember Key on his belt.",
      "A bull got him, from what I heard. If you want that key, I'd start with the bull.",
    ],
  },
  {
    id: "well",
    lines: [
      "Don't drink from the Old Well. I did all my life, and now it's so cold it makes my teeth ache.",
      "That's the Grey getting in. If you're thirsty, knock at a door. Somebody will have rainwater.",
    ],
  },
  {
    id: "roads",
    lines: [
      "You can get back here from most places, by the gates or the well or the lift. Sit down when you do. You'll want more embers.",
      "I've not been past the gate myself in two winters. There's a lad who helps with the fire, but he will put wet wood on it.",
    ],
  },
  {
    id: "rest",
    lines: [
      "Sit down if you like. The stool's dry.",
    ],
  },
  {
    id: "died",
    when: "died",
    lines: [
      "Easy, you're by the fire. You've been lying there since last night.",
      "I put a hand on you before dawn and you were stone cold. I went to find a blanket to cover you with, and when I came back you were breathing.",
    ],
  },
  {
    id: "key",
    when: "trollKey",
    lines: [
      "Ahh, that's the Ember Key you've got. I can feel it from here.",
      "Keep it away from the kindling, will you? I've had trouble enough with this fire.",
    ],
  },
  {
    id: "warlord",
    when: "warlordDead",
    lines: [
      "Hm. They're saying the Warlord's dead.",
      "It is warmer. I went out for wood this morning without my coat, and I was halfway back before I noticed.",
    ],
  },
  {
    id: "bell",
    when: "wardenDead",
    lines: [
      "That was Highward's bell, wasn't it? I've not heard it in three winters.",
      "Half the town came out in their stockings and stood in the square. Nobody could think what to do next.",
    ],
  },
  {
    id: "ansel",
    when: "anselRoused",
    lines: [
      "Ansel's left his wall. I looked up this morning and there was nobody there.",
      "I'd got used to waving at him. I hope he knows what he's about.",
    ],
  },
  {
    id: "lid",
    when: "weaverDead",
    afterTalk: "bede.web",
    lines: [
      "Aye, I helped put the lid on that well. Our piece of the crown was down there, still shining. You could see it between the boards.",
      "The taken went past our doors that night, and we were glad of it. Nobody asked about the folk living below. I didn't either.",
    ],
  },
  {
    id: "east",
    when: "greyfallReached",
    lines: [
      "You've been to Greyfall and back. I didn't think I'd see you again.",
      "Get those boots off and I'll dry them. I'll keep them well back from the coals this time.",
    ],
  },
  {
    id: "gone",
    when: "anselAhead",
    lines: [
      "I keep looking up the moor road for Ansel. He's been gone a good while now.",
      "He never came by to say he was off. They always go east.",
    ],
  },
];

// Said wherever they stand when the news comes: at their last post, or at the Ingle after it.
const dunnBull: Talk = { id: "bull", when: "trollKey", lines: ["The key was on the bull? The goblins' bull?", "He got all that way up the Ash Road on his own.", "I could've let him in. I had both hands on the bar."] };
const dunnWarlord: Talk = { id: "warlord", when: "warlordDead", lines: ["The Warlord's dead, they tell me. I've had no orders about it.", "I sawed the gate's bar up this morning. It made four good logs."] };
const mossSpan: Talk = { id: "span", when: "brokenSpanDown", lines: ["You put the planks down up there? Wick and I watched them try to bring that ward down onto the rock.", "He was to signal how far the watch end dropped. Six feet. I had the observatory end. Mine never moved an inch.", "We had such a row over it. Ate our dinner at opposite ends of the bench."] };
const anselSunhold: Talk = { id: "sunhold", when: "sentinelDead", lines: ["You've been inside Sunhold. I always pictured the floors gold as well.", "I used to plan what I'd do with my boots."] };
const tarePay: Talk = { id: "pay", lines: ["Lanternport still grumbles about us selling our piece of the crown to Sunhold. We got a fair weight for it.", "Last time the wreckers took an eel boat my lad was on it. Those yellow coats got him back. I count that in the bargain."], again: "Hm. It weighs right." };
const bedeBarrow: Talk = { id: "barrow", when: "hornedKey", lines: ["Kingsrest's piece. The eldest warden used to bring it out on feast days and let the children hold it.", "He made us wash our hands first. I had forgotten that."] };
const bedeWeb: Talk = { id: "web", when: "weaverDead", lines: ["So it came up from the Old Well after all. Lanternport's own piece.", "Speak softly of it at Ferrow's fire. I think he knoweth already."] };
const bedeWheel: Talk = { id: "wheel", when: "bambooDead", lines: ["There is the Citadel's piece. The gnomes had it in the wheel of their lift.", "They must wind it by hand now."] };
const bedeSky: Talk = { id: "sky", when: "sentinelDead", lines: ["Thou hast brought Stiltwater's piece down from Sunhold. The city hangeth a little lower now.", "I wonder what the salt-weigher would give thee for it today."] };
const magsHearth: Talk = { id: "ingle", lines: ["Kee hee, there thou art, dearie. I smelt supper from the top of the Burg.", "I've the same pack and the same prices. I'll not charge thee for the walk."], again: "Kee hee. Is there any of that supper left, dearie?" };

export const NPCS: readonly Npc[] = [
  {
    id: "ferrow",
    name: "Old Ferrow",
    area: "harbour",
    at: { col: 41, row: 94 },
    kind: "pawn",
    greet: "Come in off the sand.",
    part: "Mind the dark, then.",
    news: "Ahh, hold on a moment.",
    voice: { letter: 42, stop: 560, comma: 240, hum: ["low", 1.25] },
    talks: [
      {
        id: "first",
        lines: [
          "Ahh, another one off the beach. You're soaked through. Tidewashed, are you?",
          "I'm Ferrow. I've minded the fire here three winters, and last night I fell asleep and let it go out.",
          "Give me a hand lighting it, will you? My fingers are no good in the cold. You can have some embers off it. Press one on a cut and it stops the bleeding.",
        ],
        lights: true,
      },
      ...ferrowTalks,
    ],
    later: [
      {
        when: ["embersGiven"],
        area: "harbour",
        at: { col: 22, row: 89 },
        greet: "Come in by the fire.",
        talks: [
          {
            id: "first",
            lines: [
              "Ahh, so it was you who lit the fire. I thought the lad had done it.",
              "I'm Ferrow. I'm meant to be minding it. Three winters I've kept it in, and last night I fell asleep and let it go out.",
              "You'll have some embers off it already. Press one on a cut and it stops the bleeding. When you run out, come back and sit down a while.",
            ],
          },
          ...ferrowTalks,
        ],
      },
    ],
  },
  {
    // After the Fire Keeper and the Roundtable's Enia: always by the great fire, and says where the road goes next.
    id: "edda",
    name: "Edda of the Ingle",
    short: "Edda",
    area: "ingle",
    at: { col: 56, row: 15 },
    kind: "pawn",
    flip: true,
    greet: "Shut the cold out behind you.",
    part: "There's room when you want it.",
    news: "Come round this side a minute.",
    voice: { letter: 32, stop: 400, comma: 160, hum: ["high", 0.95] },
    talks: [
      { id: "first", lines: ["Come in out of the wind. I'm Edda. I keep the Ingle.", "Every other fire I know of has gone out one time or another. This one hasn't. My gran kept it, and hers.", "Sit down at any fire and you can find your way here. You'll go out by the one you came in by."] },
      { id: "climb", lines: ["Highward's bell hasn't rung in three winters. I still stop what I'm doing at dusk.", "The Burg Gate's at the top of the town, if you're climbing. There's a fire just inside."] },
      { id: "room", lines: ["I've swept out the empty houses. There's room for a good few more."] },
    ],
    later: [
      {
        when: ["wardenDead"],
        area: "ingle",
        at: { col: 56, row: 15 },
        flip: true,
        talks: [
          { id: "bell", lines: ["I heard the bell. I'd a cup in my hand and I let go of it.", "Brenna came down with her tools, and they've carried Hollis in. Go and say hello."] },
          { id: "wood", lines: ["The Keep's still shut. The steward ran off into Emberwood with the key.", "You'll want the Ember Gate, north side of the town. If Dunn won't open it, go round by the Burg."] },
        ],
      },
      {
        when: ["trollKey"],
        area: "ingle",
        at: { col: 56, row: 15 },
        flip: true,
        talks: [
          { id: "ember", lines: ["Is that the Ember Key? It's making my eyes water from here.", "The Keep Gate's up past the Burg. They had a sexton in there. He'll be old now."] },
        ],
      },
      {
        when: ["crownTold"],
        area: "ingle",
        at: { col: 56, row: 15 },
        flip: true,
        talks: [
          { id: "bound", lines: ["Ferrow's told me where you're bound. The Grey Gate, he says, and two locks on it.", "One key's out in the barrows and the other's down the Old Well. I couldn't tell you which is the shorter road."] },
        ],
      },
      {
        when: ["greyfallReached"],
        area: "ingle",
        at: { col: 56, row: 15 },
        flip: true,
        talks: [
          { id: "ash", lines: ["Leave your boots by the wall, would you? That's Greyfall ash.", "Eat something before you go back up. I've kept a place for you by the fire."] },
        ],
      },
      {
        when: ["warlordDead"],
        area: "ingle",
        at: { col: 56, row: 15 },
        flip: true,
        greet: "You'll not want your coat in here.",
        talks: [
          { id: "warm", lines: ["I've had to move my stool back. It's warm right down to the water now.", "Stay or go, as you like. I'll be here seeing to the fire."] },
        ],
      },
    ],
  },
  {
    id: "brenna",
    name: "Brenna the Smith",
    short: "Brenna",
    area: "burg",
    at: { col: 258, row: 55 },
    kind: "pawn",
    act: "hammer",
    // Each edge a little later, as Andre's titanite and Elden Ring's bell bearings: the better one once a boss falls.
    shop: {
      stock: [{ item: "Brenna's Edge" }, { item: "Keener Edge", after: "stoneWarden" }, { item: "Grey-Iron Edge", after: "minotaur" }, { item: "Banded Shield" }, { item: "Watch Hanger" }, { item: "Quilted Jack" }, { item: "Rampart Bill", after: "rampartBull" }, { item: "Bearded Axe", after: "stoneWarden" }, { item: "Keeper's Mail", after: "stoneWarden" }, { item: "Ansel's Edge", flag: "anselAhead" }, { item: "Digger's Torch", flag: "warlordDead" }, { item: "Pitch Oil" }],
      poor: "You're a bit short, love. Count it again.",
      sold: "You've had the only one I made, love.",
      hold: "lanternport",
    },
    greet: "Mind the sparks, love.",
    greets: ["Back already? Let's see what you've done to it.", "I've heard about you up in the Ward. Come in, love.", "I put some good iron aside for you. I'll let you have it cheap."],
    part: "Come back with gold, y' hear?",
    voice: { letter: 26, stop: 300, comma: 130, hum: ["high", 1.1] },
    hearth: { id: "hearth", lines: ["Pass me that bucket, would you, love? I'm Brenna. I've the forge up in the Chapel Ward.", "I come down of an evening to use Edda's anvil. Mine's next to a bell that won't ring, and I keep looking up at it."], again: "Pass me the other bucket, would you, love?" },
    talks: [
      {
        id: "first",
        lines: [
          "Other side of the anvil, love. I'm Brenna, smith to the Ward. Let's have a look at that edge.",
          "My brother's still got the first sword I ever made. Twenty years he's had it.",
          "Takes it out from under the kitchen door every time I go round. Thinks I don't know.",
        ],
        again: "I'm making him a proper wedge for that door. Iron.",
      },
    ],
    later: [
      {
        when: ["wardenDead"],
        area: "ingle",
        at: { col: 67, row: 16 },
        talks: [
          { id: "ingle", lines: ["I heard the bell go, love, and I couldn't hold the tongs still.", "So I packed the small anvil and came down. It's a good steady fire for iron, this.", "Same goods as before. Mind the sparks."], again: "Good steady fire, this. I've not burnt a thing yet." },
        ],
      },
    ],
  },
  {
    id: "corwin",
    name: "Sergeant Corwin",
    short: "Corwin",
    area: "burg",
    at: { col: 22, row: 33 },
    kind: "lancer",
    greet: "Halt. Who's your sergeant?",
    part: "Dismissed.",
    news: "You. A word.",
    voice: { letter: 30, stop: 480, comma: 140, hum: ["low", 1.4] },
    hearth: { id: "hearth", lines: ["Sergeant Corwin, of the Keep. I sit down here once my boys have gone to bed.", "They've broken eleven broom handles this week. I'd forty spears once that never broke one."], again: "That's twelve broom handles now." },
    talks: [
      {
        id: "first",
        lines: [
          "Sorry. Heard your step on the stones and thought you were one of mine.",
          "Sergeant Corwin, of the Keep. I took forty spears out onto the moor. Forty.",
          "I'm down to drilling boys with broom handles. If you're going through the Moor Gate, I'll see you as far as the barrows.",
        ],
      },
      { id: "drill", lines: ["Point forward. Feet back.", "Stay close enough that I can hear you. I lost sight of the back rank out there once."], again: "Point forward. Feet back." },
      {
        id: "died",
        when: "died",
        lines: ["Bind that arm. You haven't lifted it since you fell.", "Next time I'll come with you."],
      },
      {
        id: "warlord",
        when: "warlordDead",
        lines: ["The Warlord's down. Forty spears, and not one of them here to see it.", "I'll carve their names into the Keep gate, every one. Leave me to it, soldier."],
      },
      {
        id: "post",
        when: "watchmanOut",
        lines: ["The watchman's finally left the Moor Gate. Did he say who told him to bar it?", "He'll tell you I gave the order. First I heard of it was when he told me he'd barred it."],
      },
      { id: "ansel", when: "anselRoused", lines: ["Ansel's drawn his sword again. Good.", "I'd have sent men with him once. These days I haven't the stomach to send a boy across the yard."] },
    ],
    later: [
      {
        when: ["hornedKey"],
        area: "barrowmoor",
        at: { col: 29, row: 22 },
        greet: "Mind your feet. I've men laid out here.",
        talks: [...corwinDig, { id: "last", sets: "corwinIn", lines: ["Thirty-nine, and I've turned every barrow on the field for the fortieth.", "I keep getting to thirty-nine. Some nights I count myself just to get it over with."], again: "Thirty-nine. I'll go round the field once more." }, corwinDone],
      },
      {
        when: ["hornedKey", "watchmanOut"],
        area: "barrowmoor",
        at: { col: 29, row: 22 },
        greet: "Mind your feet. I've men laid out here.",
        talks: [
          ...corwinDig,
          {
            id: "forty",
            sets: "corwinIn",
            gives: "The Forty's Banner",
            lines: [
              "Forty. I found the last of them this morning. He'd gone back to lie with the others.",
              "He ran the night the King came up. I saw him go and kept my mouth shut.",
              "He had our banner rolled up under him. Here, take it.",
              "I'd like it to get a little further this time.",
            ],
            again: "Forty. I'll count them once more, for the pleasure of it.",
          },
          corwinDone,
        ],
      },
      {
        when: ["corwinIn"],
        area: "ingle",
        at: { col: 20, row: 17 },
        flip: true,
        greet: "At ease, soldier.",
        talks: [
          { id: "came", lines: ["Edda asked me how many for supper. I said forty before I'd thought.", "She put out the one bowl and never said a word about it."] },
          { id: "letters", lines: ["I'm practising the names on a bit of plank before I take a chisel to that gate.", "Dace is easy. I've spoilt two boards on Holm."], again: "That's three boards now. It's the H." },
          corwinDone,
        ],
      },
    ],
  },
  {
    id: "wren",
    name: "Wren",
    area: "harbour",
    at: { col: 27, row: 109 },
    kind: "archer",
    greet: "Oh! Not in front of the targets!",
    part: "Keep your head down!",
    news: "Oh! Come here, quick!",
    voice: { letter: 22, stop: 260, comma: 120, hum: ["high", 1.4] },
    hearth: { id: "hearth", lines: ["Oh, hello! I'm Wren. I've been up that path and back while you were looking at the fire.", "There's nothing here to shoot but pigeons, and Edda says I'm not to."], again: "There's a really fat pigeon by that pillar. I'm only looking." },
    talks: [
      {
        id: "first",
        lines: [
          "Oh, I heard you coming all the way from the other end of the butts.",
          "I'm Wren. I look after the bows here. And I sew up the targets when somebody manages to hit one.",
          "Take me with you, will you? I'll shoot from behind you. Have you got room for a spare quiver?",
        ],
      },
      {
        id: "goblins",
        lines: ["The goblins camp behind the Northwood, and they always go about in threes.", "Shoot the one with the torch first. I lost half my plait waiting for the spears to come up."],
      },
      { id: "back", lines: ["Keep five paces back from whatever you're shooting, always.", "I tried four paces once, with a bear. Want to see the stitches?"], again: "Five paces. I'm counting." },
      { id: "wings", when: "died", lines: ["Tobin sent you for a bow, didn't he? Wings, was it?", "See how the bats hang just out of reach? Take me along. I can get them from here."] },
      wrenPenny,
    ],
    later: [
      {
        when: ["trollKey"],
        area: "emberwood",
        at: { col: 29, row: 82 },
        greet: "Oh! Get down, they'll see you!",
        talks: [
          {
            id: "bluff",
            lines: [
              "Oh, you got the bull! You should've seen the goblins scatter.",
              "Now the dogs come down off Smoke Bluff one at a time. I can take my time lining up.",
              "Somebody else can sew up the targets for a change.",
            ],
          },
          { id: "torches", sets: "wrenIn", lines: ["Torches first. Always torches first. Didn't I tell you?"] },
          wrenPenny,
        ],
      },
      {
        when: ["wrenIn"],
        area: "ingle",
        at: { col: 55, row: 21 },
        greet: "Oh! I heard you coming!",
        part: "Keep your head down out there!",
        talks: [
          { id: "came", lines: ["Oh, there you are! I walked behind you as far as the trees and you never once turned round.", "There's a good long shot from here down to the water. I've paced it."] },
          { id: "string", lines: ["Edda gave me some of her thread for my bowstrings. It smells of onions.", "It holds, though. I've had it wet twice."], again: "It still smells of onions. I've stopped minding." },
          wrenPenny,
        ],
      },
    ],
  },
  {
    id: "dunn",
    name: "Dunn of the Gate Watch",
    short: "Dunn",
    area: "harbour",
    at: { col: 14, row: 75 },
    kind: "lancer",
    greet: "Stand where I can see you.",
    part: "As you were.",
    news: "Hm. Come here a moment.",
    voice: { letter: 32, stop: 460, comma: 180, hum: ["low", 1.32] },
    talks: [
      {
        id: "first",
        lines: [
          "Hold there. Let me get a good look at you.",
          "Dunn, Gate Watch. There should be six of us. See those names crossed out?",
          "The Ember Gate stays barred. Orders.",
        ],
      },
      {
        id: "orders",
        lines: ["Mine, if you want to know. The goblins were right up against the fence that night.", "Somebody knocked after I dropped the bar. I stood here with my hands on it till the knocking stopped."],
      },
      { id: "barred", lines: ["Barred. Orders. Don't ask me again."] },
      {
        id: "boar",
        when: "boarDead",
        sets: "emberGateOpen",
        lines: [
          "Hm. The goblins have gone from the fence. Somebody killed the boar on the Ramparts, and they left with their supper still on the fire.",
          "I've lifted the bar. No orders came. I just lifted it.",
        ],
      },
    ],
    later: [
      {
        when: ["emberGateOpen"],
        area: "emberwood",
        at: { col: 44, row: 106 },
        talks: [
          {
            id: "watch",
            lines: ["First time I've stood out here since I gave the orders to bar that gate.", "The woodcutters are back at work. I keep watch while they cut. Hard to hear anything over those axes."],
          },
          {
            id: "steward",
            lines: [
              "I found a note pinned up in the woodcutters' old camp. \"They barred it with us still outside.\"",
              "I know that hand. The steward used to write out our orders himself. It was him I heard knocking.",
              "He had the Keep's key on him. It must be somewhere up the Ash Road now.",
              "I keep the note tucked in my glove. The writing's wearing off.",
            ],
          },
          { id: "trees", sets: "dunnIn", lines: ["Watch the trees. The goblins sleep up in them, with their spears beside them."] },
          dunnBull,
          dunnWarlord,
        ],
      },
      {
        when: ["dunnIn"],
        area: "ingle",
        at: { col: 56, row: 12 },
        flip: true,
        talks: [
          { id: "came", lines: ["Hm. No gate on this place. I've walked right round it twice, looking.", "I sleep here by the way in. Anybody knocks, I'll be up before they've finished."] },
          { id: "nobody", lines: ["Nobody's knocked. I get up and look all the same."] },
          dunnBull,
          dunnWarlord,
        ],
      },
    ],
  },
  {
    id: "fenn",
    name: "Brother Fenn",
    short: "Fenn",
    area: "emberwood",
    at: { col: 23, row: 102 },
    kind: "monk",
    color: "purple",
    greet: "Peace. Walk on the needles, not the twigs.",
    part: "Go softly, Tidewashed.",
    news: "A word, if you would.",
    voice: { letter: 40, stop: 540, comma: 230, hum: ["low", 1.5] },
    talks: [
      {
        id: "first",
        lines: [
          "Softly, please. There are bears asleep quite near us.",
          "I am Brother Fenn. For twenty years I rose at this hour to pray with the Order. I still wake in time.",
          "You may rest here. I have seen the goblins burn right up to the first pine, but never come beneath it.",
        ],
      },
      {
        id: "plank",
        lines: ["The goblins have drawn up the plank on the tree walk.", "You will have to let it down from their side. There is no purchase from the bluff."],
      },
      { id: "bridge", lines: ["There is a fire at the ford, the last warm thing before the bull. Go softly, Tidewashed."] },
      { id: "thicket", lines: ["The bears keep something in the thicket behind them. Gold, by the shine.", "Do take care. The bears sleep at the crossing."] },
      {
        id: "hearth",
        lines: [
          "Put your hand to the ground, past the pines. Warm, is it not?",
          "We were taught that the Hearth lay close beneath these pines. In winter the bears lie here with their bellies flat against the earth.",
        ],
      },
      { id: "pray", lines: ["I pray for the pines, one tree a night. I have got as far as the ford.", "Go softly. May the Hearth keep you."], again: "One tree a night. I am in no hurry." },
      {
        id: "rounds",
        when: "crownTold",
        afterTalk: "bede.why",
        sets: "fennIn",
        lines: [
          "Bede still hopes to light the Hearth, does he? I used to sit the night watch with the sisters at Stillmere.",
          "Each time we built up the fire, the men outside got to their feet and began their rounds again. One walked on the stumps of his ankles.",
          "Towards morning I let the fire go out. I have never told Bede.",
        ],
      },
      {
        id: "cooling",
        when: "trollKey",
        lines: ["With the bull dead, I expect the goblins will come out of the hollow in search of another lord.", "I spent the morning clearing dry needles from the trees. They will bring their torches."],
      },
    ],
    later: [
      {
        when: ["fennIn"],
        area: "ingle",
        at: { col: 49, row: 10 },
        greet: "Peace. Nobody has stirred.",
        talks: [
          { id: "came", lines: ["I have shut up the hut and brought my blanket down. The bears may have the bed.", "I went up and told Bede what I did at Stillmere. He had been awake that night. He knew."] },
          { id: "vigil", lines: ["I sit the night watch here now. I listen for the men outside getting up. There has been nobody.", "Go softly. May the Hearth keep you."], again: "Nobody yet. Go softly." },
          { id: "warlord", when: "warlordDead", lines: ["The Warlord is dead. The men outside will be still at last, I think.", "I had meant to sleep tonight. I find I have lost the way of it."] },
        ],
      },
    ],
  },
  {
    id: "tobin",
    name: "Tobin",
    area: "harbour",
    at: { col: 20, row: 85 },
    kind: "pawn",
    greet: "Mind the well's lip.",
    part: "...Right. Off you go.",
    news: "Oh! W-wait a minute!",
    voice: { letter: 30, stop: 420, comma: 220, hum: ["low", 1.85] },
    hearth: { id: "hearth", lines: ["Oh! You m-made me jump. I'm Tobin.", "Mum says I can sit here till the lamps are lit. Then I've got to go back and see to my rope."], again: "It's not dark yet, is it? I've got till the l-lamps." },
    talks: [
      {
        id: "first",
        lines: [
          "Oh, mind the rope! I'm T-Tobin. I keep an eye on it.",
          "My brother dropped a coin down the Old Well. He went down after it and never came up.",
          "We used to knock on the well stones. Twice from me, once back from him. I still give him his two.",
        ],
      },
      { id: "rule", lines: ["No climbing back up. That's the rule of the well.", "Mum taught us that before she'd let us fetch water. Her mum taught her."] },
      {
        id: "wings",
        lines: [
          "Sometimes I hear wings b-beating down there. Lots of them.",
          "How would you reach them with a sword?",
          "Wren could get them. She's up at the butts. Please take her with you.",
        ],
        again: "Wren's up at the butts. She could reach those w-wings for you.",
      },
      {
        id: "chewed",
        when: "died",
        lines: ["Oh, you've been b-bitten. Was it the ones with wings?", "I should've sent you to Wren at the butts. She can reach them with a bow."],
      },
      {
        id: "below",
        when: "wellDescended",
        sets: "tobinDown",
        lines: ["You came back? From d-down there?", "Did you see my brother? He's thin, quick with his hands. He's always got a grin on him.", "I should've asked you to look."],
      },
    ],
    later: [
      {
        when: ["tobinDown"],
        area: "undercroft",
        at: { col: 11, row: 9 },
        greet: "Oh! Is that y-you?",
        talks: [
          {
            id: "nook",
            lines: [
              "Oh, you d-did come this way. I climbed down after you.",
              "Smugglers keep this corner, and one of them is wearing my brother's coat.",
              "Says he traded for it further in. My brother would sooner sell you your own coat.",
            ],
          },
          {
            id: "deeper",
            sets: "tobinDeeper",
            lines: ["I'm going on, through the cisterns.", "I've enough bread for three days if I leave the crusts till last."],
            again: "I'm going. I'm just d-doing my boots up.",
          },
        ],
      },
      {
        when: ["tobinDeeper"],
        area: "deeps",
        at: { col: 7, row: 69 },
        greet: "Oh! Over here, b-by the fire.",
        talks: [
          {
            id: "camp",
            lines: [
              "I found him. He runs this camp. He grinned at me and asked what took me so long.",
              "He says he threw that coin down the well to see who'd come after him.",
              "I thought he'd been down here all this time looking for it.",
            ],
          },
          {
            id: "stay",
            gives: "The Thrown Coin",
            lines: [
              "He hasn't the faintest idea what his lads bring in. I could keep count for him.",
              "Here, you have the coin. I found it the d-day I came down. He didn't even ask for it.",
              "Or I could go home and tell Mum where he is. You climbed back up and nothing happened to you, did it?",
            ],
            deeds: [
              { id: "count", label: "Leave him to his counting", sets: "tobinStays", lines: ["I'll stay and count for him. Mind the rope on your way up. It's older than me."] },
              {
                id: "up",
                label: "Walk him back up",
                sets: "tobinHome",
                lines: ["Keep hold of my sleeve, will you? All the way up.", "I wonder how long it'll take him to notice I've gone."],
              },
            ],
          },
        ],
      },
      // Walked back up past the well's rule: home at its rope in Lanternport.
      {
        when: ["tobinHome"],
        area: "harbour",
        at: { col: 20, row: 85 },
        talks: [
          {
            id: "home",
            sets: "tobinIn",
            lines: ["Oh, it's you. I can lean right over the well now. See?", "Mum asked if he'd grown. I'd been practising what to tell her all the way up and she asked me that."],
            again: "I've b-been leaning over all morning. It's only a well.",
          },
        ],
      },
      {
        when: ["tobinIn"],
        area: "ingle",
        at: { col: 53, row: 35 },
        greet: "Oh! Mind the pool's edge.",
        talks: [
          { id: "came", lines: ["Oh, it's you! Mum s-sent me over with a loaf for Edda and I stayed to supper.", "I knocked on the stones by the pool, just to try them. Twice.", "A frog got up and left."], again: "The frog's come back. I've not knocked again." },
        ],
      },
    ],
  },
  {
    // Tobin's brother, after Patches: smiles, robs, sells it back.
    id: "jory",
    name: "Jory",
    area: "deeps",
    at: { col: 8, row: 68 },
    kind: "pawn",
    act: "gold",
    shop: {
      stock: [{ item: "Smuggler's Coat" }, { item: "Sister's Candle", flag: "ysoldeDeeper" }, { item: "Grave Oil" }],
      poor: "Count it again, friend. I'll give you a moment.",
      sold: "I sold you the last one. Unless you're selling it back?",
    },
    greet: "Well, well. Come in, friend.",
    part: "Keep a hand on that purse till you're clear of camp.",
    voice: { letter: 22, stop: 260, comma: 100, hum: ["low", 1.65] },
    talks: [
      {
        id: "first",
        lines: [
          "Well, well. A friend of our Tobin's? Come and sit where I can see you.",
          "Jory, his big brother. He used to knock twice on the well stones every morning. My lads got to knocking back before I was up.",
          "Have a look through my stock, friend. If you see anything of yours, I'll knock a bit off.",
        ],
        again: "Still here, friend? So is your purse, by the look of it.",
      },
    ],
    later: [
      {
        when: ["weaverDead"],
        area: "ingle",
        at: { col: 66, row: 18 },
        part: "Keep a hand on that purse, friend. I would.",
        talks: [
          { id: "ingle", lines: ["Well, well. I heard nobody gets robbed in here, friend. I'm Jory. I had to come and see it.", "My lads are minding the camp. Have a look through my stock. I paid for some of it."], again: "Nobody's robbed me yet, friend. I keep checking." },
        ],
      },
    ],
  },
  {
    id: "ysolde",
    name: "Mother Ysolde",
    short: "Ysolde",
    area: "harbour",
    at: { col: 19, row: 56 },
    kind: "monk",
    greet: "Peace on thee, child.",
    part: "May the Hearth keep thee.",
    news: "Child. A moment, I pray thee.",
    voice: { letter: 46, stop: 600, comma: 260, hum: ["high", 1.05] },
    hearth: { id: "hearth", lines: ["I am Mother Ysolde, child. The Order's fire in the town is mine to keep.", "When I have banked it I come and sit by this one. Edda will not let me carry so much as a log."], again: "I asked again about the log, child. She said no." },
    talks: [
      {
        id: "first",
        lines: [
          "I am Mother Ysolde. I keep the Order's fire here, child.",
          "My sisters went down to the Drowned Chapel. They said the stones were warm enough to kneel on there.",
          "I light a candle for each of them at prayer. Not one hath come home.",
        ],
      },
      {
        id: "stair",
        sets: "sistersStair",
        lines: [
          "There is a stair beside the chapel. We used to climb it to the Ward for morning prayer.",
          "My knees will not bear it now. Thou canst lift the bar from this side.",
          "Take care in the cloister, child. Something walketh there.",
        ],
      },
      {
        id: "bell",
        when: "wardenDead",
        lines: [
          "I heard the bell, child. I was up off my knees before I remembered they are bad.",
          "I lit every candle I had, and set the door open. It used to bring folk in.",
        ],
      },
      { id: "candle", lines: ["One of my sisters always came late to prayer. I used to leave the bolt drawn back for her.", "When the hour comes I still fold my hands. Some nights I can get no further."], again: "May the Hearth keep thee, child. I must see to the candles." },
    ],
    later: [
      {
        when: ["monkFreed"],
        area: "undercroft",
        at: { col: 49, row: 55 },
        talks: [
          {
            id: "freed",
            lines: [
              "I heard that one of my sisters walketh with thee. I came down to see her for myself.",
              "I told her her name. She thanked me.",
              "Then she asked me if I knew what hour the door was bolted. She hath been late to prayer all her life.",
              "I shall leave the door unbolted tonight.",
            ],
          },
          {
            id: "lake",
            sets: "ysoldeDeeper",
            lines: [
              "She speaketh in her sleep. There is water beneath us, she saith, warm as a banked hearth. Gold shineth in the rock.",
              "The others went on down to it, and I must go after them.",
              "I would be glad of thy company, child. I had forgotten how far it was.",
            ],
            again: "Go on ahead, child. I take the steps one at a time.",
          },
        ],
      },
      {
        when: ["ysoldeDeeper"],
        area: "hollow",
        at: { col: 94, row: 49 },
        talks: [
          {
            id: "clear",
            lines: [
              "Put thy hand in the water, child. Feel how warm it is.",
              "There at the bottom. Dost thou see them? My sisters are kneeling just as they did at prayer.",
              "Let go of my arm, child. I have only just found them.",
            ],
          },
          {
            id: "kneel",
            gives: "Hollow Water",
            lines: [
              "I have stopped lighting candles.",
              "I can see their faces quite plainly from here.",
              "Taste it, child. 'Tis warm as a hearthstone. The old man at the fire above hath never tasted it.",
            ],
            again: "Softly, child. They are at prayer.",
          },
        ],
      },
      {
        when: ["ysoldeDeeper", "shellDead"],
        area: "harbour",
        at: { col: 19, row: 56 },
        talks: [
          {
            id: "ash",
            sets: "ysoldeIn",
            gives: "Sister's Candle",
            lines: [
              "I thought when the beast died my sisters would rise. I can see the bones of their hands now, folded one over the other.",
              "I can leave bones, child. I could not leave them kneeling.",
              "Take my candle. Light it for those thou losest. May the Hearth keep thee.",
            ],
            again: "I have swept the step and left the door unbolted.",
          },
        ],
      },
      {
        when: ["ysoldeIn"],
        area: "ingle",
        at: { col: 45, row: 9 },
        talks: [
          { id: "came", lines: ["I have come to stay, child. I counted the steps aloud on the way, as we did for the youngest.", "This fire asketh no candle of me. I sit by the wall and let my hands lie in my lap."] },
          { id: "prayer", lines: ["I still wake at the hour. Now I listen who else is awake, and then I sleep again.", "May the Hearth keep thee."], again: "Sit, child. I have nowhere to be until supper." },
        ],
      },
    ],
  },
  {
    // A sister of the Order, kept below by what she prayed to: freed, she walks with the hero as the Monk, and waits
    // where she was found when sent home.
    id: "sister",
    name: "A Drowned Sister",
    short: "Sister",
    area: "undercroft",
    at: { col: 51, row: 55 },
    kind: "monk",
    color: "purple",
    greet: "...Mother?",
    part: "Don't go far...",
    news: "Here I am. Over here.",
    voice: { letter: 46, stop: 640, comma: 280, hum: ["high", 1.28] },
    talks: [
      {
        id: "first",
        lines: [
          "Ahh, is it morning yet? I used to be able to tell by the light under the door.",
          "I know where we all knelt. My place was nearest the door. Mother said it saved me stepping over everybody when I came in late.",
        ],
      },
      {
        id: "warm",
        sets: "monkFreed",
        lines: [
          "Will you give me your hand? There's woodsmoke in your sleeve.",
          "Did you come through the chapel? Was the door still open?",
          "Could I walk with you? I can't find the stairs any more.",
        ],
        again: "I'm ready. I've nothing to carry.",
      },
    ],
    later: [
      {
        when: ["monkFreed"],
        area: "undercroft",
        at: { col: 51, row: 55 },
        greet: "I know that step.",
        talks: [{ id: "waiting", sets: "sisterIn", lines: ["Ahh, you're back. I found a warm stone to wait on.", "A little slower, please. Let me take your hand."], again: "I'm still here. The stone's still warm." }],
      },
      {
        when: ["sisterIn"],
        area: "ingle",
        at: { col: 49, row: 8 },
        greet: "Come round into the sun.",
        part: "I'll keep your place.",
        talks: [
          { id: "came", lines: ["Ahh, is it you? I came in by myself. Nobody had bolted anything.", "There's a place by the chapel wall that gets the sun first. I was late for it this morning, and it was still there."], again: "The sun's gone round the wall. I'll have it again tomorrow." },
        ],
      },
    ],
  },
  {
    id: "watchman",
    name: "The Moor Watchman",
    area: "harbour",
    at: { col: 85, row: 99 },
    kind: "archer",
    flip: true,
    greet: "Back from the gate, you.",
    part: "Back to the wall, then.",
    news: "You there. Come here a moment.",
    voice: { letter: 30, stop: 420, comma: 170, hum: ["low", 1.45] },
    talks: [
      {
        id: "first",
        lines: [
          "Gate stays barred from this side. Orders.",
          "I'm to keep whatever's out on the moor from coming through here.",
          "If you want that bar lifted you'll have to get round to the far side.",
        ],
      },
      { id: "barrows", lines: ["There are lights out on the barrows, some nights, moving about.", "I keep my eyes on the wall now. Once you start watching those lights you can lose a whole night."], again: "I'm looking at the wall. See?" },
      {
        id: "open",
        when: "moorGateOpen",
        sets: "watchmanOut",
        lines: ["You came round through the barrows? I can see their lights from here.", "I've counted thirty-nine. I keep getting thirty-nine.", "I'll leave the bar where you dropped it."],
      },
    ],
    later: [
      {
        when: ["watchmanOut"],
        area: "barrowmoor",
        at: { col: 38, row: 57 },
        flip: true,
        greet: "Wait. I'm counting.",
        part: "Back to the lanterns, then.",
        talks: [
          {
            id: "lights",
            lines: ["I thought I'd come out and see what those lights were. Just while the gate's open.", "They're lanterns. I got near enough to see the handles swinging. There's nobody holding them."],
          },
          { id: "look", lines: ["One of the lads used to walk with a limp. Got a spear in the foot at drill.", "See that light dipping every other step?"] },
          {
            id: "spear",
            lines: ["Sergeant Corwin. Is he still drilling boys at the Keep?", "Tell him I'm counting the lanterns. He always wanted a count."],
            again: "Thirty-seven, thirty-eight. Let me finish.",
          },
        ],
      },
      // Gone down to lie with the forty, where Corwin digs.
      { when: ["watchmanOut", "hornedKey"], area: "barrowmoor", at: { col: 31, row: 23 }, dead: true },
    ],
  },
  {
    id: "penny",
    name: "Penny",
    area: "harbour",
    at: { col: 24, row: 114 },
    kind: "pawn",
    greet: "Shh!",
    part: "Don't tell them I'm here!",
    news: "Psst! Over here!",
    voice: { letter: 20, stop: 220, comma: 100, hum: ["high", 1.75] },
    talks: [
      {
        id: "first",
        lines: [
          "I'm Penny. Get down behind the nets with me. The grey men never look here.",
          "The grey men took everybody in the east lane off to Greyfall. They took my mum too.",
          "They tie you up in a yard there. I got out under the gate. Mum couldn't fit.",
        ],
      },
      {
        id: "crows",
        sets: "pennyFollows",
        lines: [
          "I put a stone down for every crow. When there's lots of crows it means they've brought more people.",
          "Wren says she can hear you coming from the butts. I can hear you from further.",
          "I bet I could get right up behind you without you hearing me.",
        ],
        again: "Nineteen crows today. I've run out of good stones.",
      },
      {
        id: "bell",
        when: "wardenDead",
        lines: [
          "Did you hear the bell? All the crows went up at once and I lost count.",
          "I've had to start again from one.",
        ],
      },
    ],
    // Followed the hero only if talked to; never met, she stays hidden and her mother walks home to her.
    later: [
      {
        when: ["pennyFollows", "greyfallReached"],
        area: "greyfall",
        at: { col: 73, row: 67 },
        greet: "Psst! It's me!",
        part: "You'll come back, won't you?",
        talks: [
          {
            id: "penned",
            lines: [
              "Shh! I followed you through the gate. I just put my feet down when you did.",
              "They caught me straight away. Guess where they put me? Right in Mum's yard!",
              "They've still got a rope round her. I can sit beside her if I keep my feet tucked in.",
            ],
          },
          { id: "fewer", lines: ["Fewer crows here today.", "You're killing them, aren't you? The grey ones, I mean."], again: "I'm keeping my feet in. See?" },
        ],
      },
      {
        when: ["warlordDead"],
        area: "harbour",
        at: { col: 44, row: 103 },
        greet: "It's you! It's you!",
        part: "Wait till I tell Mum!",
        talks: [
          { id: "mum", lines: ["Mum came home! On her own feet!", "Mum says the grey men went all still and she walked right between them. She's told me twice already."] },
          { id: "bread", sets: "pennyIn", gives: "Mum's Bread", lines: ["Mum's made bread. I had the heel. That's the bit you get to eat while it's hot.", "This bit's yours. I did the scraping."], again: "Mum's got more in. You can smell it from here." },
        ],
      },
      {
        when: ["pennyFollows", "warlordDead"],
        area: "greyfall",
        at: { col: 73, row: 67 },
        greet: "It's you! It's you!",
        part: "We'll catch you up!",
        talks: [
          {
            id: "free",
            lines: ["They stopped! One was halfway through tying a knot and he just stopped!", "Mum says thank you. I said I'd told you but she made me come back."],
          },
          { id: "home", sets: "pennyIn", gives: "Mum's Bread", lines: ["Mum baked this in the ashes for the walk home. She says you're to have half.", "We're going slowly. Mum wants to stop whenever she likes now. Even if there's nothing to look at."], again: "We've stopped again. Mum's looking at a wall." },
        ],
      },
      {
        when: ["pennyIn"],
        area: "ingle",
        at: { col: 48, row: 28 },
        greet: "Boo!",
        part: "I'll follow you! You won't hear me!",
        talks: [
          { id: "came", lines: ["I came in right behind you! You never hear me, do you?", "There's one crow here. I count him every day. He's always one.", "Mum says I can stop till supper."], again: "Still one crow. I checked." },
        ],
      },
    ],
  },
  {
    id: "tally",
    name: "Tally",
    area: "greyfall",
    at: { col: 39, row: 52 },
    kind: "pawn",
    color: "black",
    greet: "Not one step down. Not one.",
    part: "Count's not done!",
    news: "Oi! You'll have to come to me!",
    voice: { letter: 26, stop: 500, comma: 130, hum: ["low", 1.38] },
    talks: [
      {
        id: "first",
        lines: [
          "Mind your feet. I'm staying on this step till I've had my pay.",
          "Tally, me. Dug here forty seasons. Got coal for the work and a fire to sit by.",
          "Last season the Citadel paid nothing. Had to come all the way back up here for it.",
        ],
      },
      {
        id: "wage",
        sets: "wageOwed",
        lines: [
          "Three hundred and twelve loads I hauled. That's three hundred and twelve scuttles of coal. Plus fire on the long shifts.",
          "Paymaster put a stroke by my mark for every load. His books are up in the Counting House.",
          "Get him to sign the book. Pit store checks the stitching, mind. Won't pay out on a loose page.",
        ],
      },
      {
        id: "lip",
        lines: [
          "I was at the winding gear when they rang to come up. Cage was light. We'd lost a week's coal for that once.",
          "I rang back for more ore. Could hear the water down the shaft by then.",
        ],
        again: "Three hundred and twelve loads. I'll wait.",
      },
    ],
    // Paid only if the ledger is carried to him before the Warlord falls; fed to Quill's stove, or left until after, it
    // is ash, and Brenna sells his torch.
    later: [
      {
        when: ["ledgerBurned"],
        area: "greyfall",
        at: { col: 39, row: 52 },
        talks: [
          {
            id: "smoke",
            lines: ["That's smoke off the Counting House. You can smell the paper in it.", "I'll start again. First load was the day the cage stuck. I remember that one."],
            again: "Forty-one. Forty-two. That was a wet one.",
          },
        ],
      },
      { when: ["warlordDead"] },
      {
        when: ["ledgerSaved"],
        area: "greyfall",
        at: { col: 39, row: 52 },
        greet: "Mind the stitching!",
        part: "Count's done!",
        talks: [
          {
            id: "ledger",
            gives: "Digger's Torch",
            lines: [
              "That's my mark! Three hundred and ten, eleven, twelve. I had it right!",
              "Ha! He put the depth in the margin. They told us he'd stopped counting at a grave.",
              "And there's his name, right across the bottom. Here, take my torch. I'll need both hands for the barrow.",
            ],
          },
          { id: "paid", sets: "tallyIn", lines: ["Three hundred and twelve. Going to have to borrow a bigger barrow."] },
        ],
      },
      {
        when: ["tallyIn"],
        area: "ingle",
        at: { col: 49, row: 19 },
        greet: "Coal's in. Get warm.",
        part: "Three hundred and twelve!",
        talks: [
          { id: "came", lines: ["Three hundred and twelve scuttles is a lot of coal for one man. Brought some down here.", "Four trips with the barrow. Fire didn't need it. She thanked me every time."] },
          { id: "step", lines: ["There's a step up to that fire. Been sitting on it. Not one step down."] },
        ],
      },
    ],
  },
  {
    id: "quill",
    name: "Master Quill",
    short: "Quill",
    area: "greyfall",
    at: { col: 65, row: 18 },
    kind: "pawn",
    color: "black",
    greet: "Quick, shut the door!",
    part: "The door, please.",
    news: "Oh, would you step in a moment?",
    voice: { letter: 30, stop: 400, comma: 160, hum: ["low", 1.72] },
    talks: [
      {
        id: "first",
        lines: [
          "Thank you. A draught like that takes a loose sheet straight up the chimney.",
          "Oh, forgive me. I am Quill, Paymaster to the Citadel. I used to receive callers at the window.",
          "I used to have a boy in here just to turn the pages. My hands were always black with coal.",
        ],
      },
      {
        id: "stove",
        lines: [
          "Forty years of ledgers ought to have seen me through a good many winters. I reckoned without the draught.",
          "I started with the oldest year. By the time I got to my first pay rise I could feel my toes again.",
        ],
      },
      {
        id: "cold",
        lines: [
          "Some of the men at my window still have the blankets we issued them the night they came up wet.",
          "They slept in the lord's hall till he had the gold made into a crown. Now they queue outside in the order I used to pay them.",
        ],
        again: "Forgive me. This page has almost gone out.",
      },
      {
        id: "ledger",
        when: "wageOwed",
        lines: [
          "Tally. Yes, I know his mark. He dipped his thumb in the ink and drew a little ear on each side.",
          "Here he is, in the last book. Three hundred and twelve. That takes us to the very morning the water came in.",
          "There. Signed. The pit store will honour it now. Or I can get three more nights out of that book if I burn it.",
        ],
        deeds: [
          { id: "carry", label: "Carry it to Tally", sets: "ledgerSaved", lines: ["Mind the stitching. They'll check it at the store."] },
          {
            id: "stove",
            label: "Feed it to the stove",
            sets: "ledgerBurned",
            lines: ["Oh, I can bend my fingers again.", "Three nights we'll get out of that, provided you shut the door on your way out."],
          },
        ],
      },
    ],
    later: [
      {
        when: ["ledgerBurned"],
        area: "greyfall",
        at: { col: 65, row: 18 },
        talks: [
          {
            id: "warm",
            lines: ["I got three nights out of it. Slept through most of the second.", "He came to the window last night. I had to ask him how many loads it was."],
            again: "It is colder tonight. I have nothing left that burns so well.",
          },
        ],
      },
      {
        when: ["warlordDead"],
        area: "greyfall",
        at: { col: 65, row: 18 },
        greet: "Leave the door open, would you?",
        part: "No, leave it open. Thank you.",
        talks: [
          {
            id: "thaw",
            lines: [
              "Oh, come and see this. The stove is out and I can still dip a pen in the ink.",
              "I burnt the last ledger on the coldest night. I wish now I'd kept it another day.",
              "A woman came to ask if her husband was on the last shift. I could see the column in my mind. I couldn't read a name.",
            ],
          },
          {
            id: "bell",
            sets: "quillIn",
            gives: "Stilled Bell",
            lines: [
              "One of the Stilled left this bell on my sill before the thaw. They ring it to quiet the warm ones.",
              "Take it, please. Every time I open the window it rings.",
            ],
            again: "I have the window open. Listen. Nothing rings.",
          },
        ],
      },
      // The thaw once the Cut's ledger went to Tally rather than the stove.
      {
        when: ["warlordDead", "ledgerSaved"],
        area: "greyfall",
        at: { col: 65, row: 18 },
        greet: "Leave the door open, would you?",
        part: "No, leave it open. Thank you.",
        talks: [
          {
            id: "thawed",
            lines: [
              "Oh, come and see this. The stove is out and I can still dip a pen in the ink.",
              "Have you still got the book, or has Tally got it? I should like to copy out the last column.",
              "It's the names of the men sent down on the last shift. There's a woman comes every day to ask me about one of them.",
            ],
          },
          {
            id: "bell",
            sets: "quillIn",
            gives: "Stilled Bell",
            lines: [
              "One of the Stilled left this bell on my sill before the thaw. They ring it to quiet the warm ones.",
              "Take it, please. Every time I open the window it rings.",
            ],
            again: "I have the window open. Listen. Nothing rings.",
          },
        ],
      },
      {
        when: ["quillIn"],
        area: "ingle",
        at: { col: 52, row: 12 },
        flip: true,
        greet: "Mind the logs. I've just counted them.",
        talks: [
          { id: "came", lines: ["Oh, do come in. There is no door, I know. I still reach behind me to shut it.", "Edda lets me keep her wood account. Eleven logs yesterday. I have it down in ink."] },
          { id: "names", lines: ["I am writing out the last shift, as much of it as I can call to mind.", "I have nineteen of them. One came to me this morning while I was counting logs."], again: "Twenty. I had the twentieth over breakfast." },
        ],
      },
    ],
  },
  {
    id: "ansel",
    name: "Ansel of the Wall",
    short: "Ansel",
    area: "burg",
    at: { col: 44, row: 13 },
    kind: "warrior",
    greet: "Look up.",
    part: "I'll stay here a little longer.",
    news: "Hold up. Come here a moment.",
    voice: { letter: 36, stop: 500, comma: 200, hum: ["low", 1.35] },
    talks: [
      {
        id: "first",
        lines: [
          "See that glint, past the clouds?",
          "That's Sunhold. They put gold on the roofs as well as the walls. You can see it from here on a clear day.",
          "I'm Ansel. They call me Ansel of the Wall now. My old name's still on the sword under my bed.",
        ],
      },
      { id: "gates", lines: ["We called up to Sunhold for spears seven nights running. I kept a pot on for them the first two."] },
      {
        id: "lift",
        lines: ["The Watch Lift only comes down. If you want to go up, someone in Sunhold has to let you.", "I've watched it nine winters. I've yet to see them let anybody up."],
      },
      {
        id: "blue",
        lines: ["I wore that blue once. Had a company of my own. I knew which of them would need fetching out of bed.", "I missed muster one morning. By the third morning they'd stopped calling for me. I put the banner away with the sword."],
      },
      { id: "watch", lines: ["You can just make out Ferrow down there if you know where to look.", "He gives me a wave most mornings. I don't think he can see me wave back."], again: "It's clear today. You can see every roof." },
      {
        id: "lifted",
        when: "watchLiftOpen",
        lines: ["You got up there after all. Did anyone come out to meet you?", "I've had nine years to think what I'd say to them. Can't remember a word of it now."],
      },
      anselSunhold,
      {
        id: "roused",
        when: "trollKey",
        sets: "anselRoused",
        lines: [
          "Is that the Ember Key? You got past the bull with that blade?",
          "I ought to see what sort of state mine's in.",
          "Last time I tried I couldn't draw it an inch. I'll take some oil up tonight.",
        ],
      },
    ],
    later: [
      {
        when: ["anselRoused"],
        area: "greyfall",
        at: { col: 14, row: 54 },
        greet: "Stay behind me.",
        part: "I'll go on in a moment.",
        talks: [
          {
            id: "out",
            lines: [
              "Took most of the night to get the blade free.",
              "I'd forgotten how the Grey smells. I can taste the iron already.",
              "Give me a moment. Come and find me when you're ready for me to go on.",
            ],
          },
          {
            id: "ahead",
            lines: [
              "The Warlord's Hall is up past the High City. Let me go in first.",
              "Last time I ran, the men behind me had to take my place. You've done enough of that.",
            ],
            deeds: [
              { id: "aside", label: "Step aside", sets: "anselAhead", lines: ["Thank you. Give me a little start, will you?"] },
              {
                id: "road",
                label: "Stand in his road",
                sets: "anselHeld",
                lines: ["You'd stand in my way? After all it took to get me here?", "All right. I'll go back to the wall. I'll watch for you on the moor road."],
              },
            ],
          },
        ],
      },
      // Turned back on the Ashen Approach: home on the Keep's wall before the Warlord falls.
      {
        when: ["anselRoused", "anselHeld"],
        area: "burg",
        at: { col: 44, row: 13 },
        talks: [
          {
            id: "held",
            lines: ["You can see most of the road from here if you lean out a bit.", "Go on up to his hall. I'll be here when you come down."],
            again: "Road's empty. I'm still looking.",
          },
          anselSunhold,
        ],
      },
      {
        when: ["anselRoused", "warlordDead"],
        area: "burg",
        at: { col: 44, row: 13 },
        talks: [
          {
            id: "without",
            lines: ["I heard you went up without me.", "I spent an hour getting my sword belt on that morning. Had to put a new hole in it."],
          },
          {
            id: "wall",
            sets: "anselIn",
            gives: "Ansel's Edge",
            lines: [
              "I can see Sunhold again today. I hadn't thought to look for a while.",
              "I paid Brenna for an edge a long time ago. Here, you have it.",
              "Tell her it's from Ansel. She'll remember how long I took to pay.",
            ],
            again: "Still there. Gold right up to the chimneys.",
          },
        ],
      },
      { when: ["anselAhead"], area: "greyfall", at: { col: 95, row: 27 }, dead: true },
      {
        when: ["anselIn"],
        area: "ingle",
        at: { col: 31, row: 13 },
        greet: "Look up. It's only trees.",
        talks: [
          { id: "came", lines: ["I came down off the wall for good. Took me all morning. I stopped at every landing to look back up at it.", "You can't see Sunhold from here for the trees. I tried from every side the first day."] },
          { id: "muster", lines: ["Somebody shouts for supper at dusk. I was on my feet with my belt half done before I knew it.", "I wasn't last, either."], again: "Supper's not till dusk. I've my belt on already." },
          anselSunhold,
        ],
      },
    ],
  },
  {
    // After Dark Souls' Undead Merchant: tucked in a nook under the wall, trading through the end of the world.
    id: "mags",
    name: "Mags the Peddler",
    short: "Mags",
    area: "burg",
    at: { col: 101, row: 53 },
    kind: "pawn",
    act: "gold",
    color: "yellow",
    // Everything that is not a blade; the deeper fire only once the bull that lay on it is gone, the ship's lantern once the Warlord is.
    shop: {
      stock: [{ item: "Ember Shard" }, { item: "Smoked Haunch" }, { item: "Pine Resin" }, { item: "Prospector's Purse" }, { item: "Kindled Shard", after: "minotaur" }, { item: "Salt-Glass Lantern", flag: "warlordDead" }, { item: "Hunter's Oil" }],
      poor: "Count again, dearie. Thou'rt a little short.",
      sold: "You had the last one off me, dearie.",
      hold: "lanternport",
    },
    greet: "Come see what I've got, dearie.",
    greets: ["Back for another look, dearie?", "I've heard good things of thee in the Burg, dearie.", "For thee I'll open the bottom drawer. A little off the price, too."],
    part: "Mind where you keep that purse, dearie.",
    voice: { letter: 28, stop: 360, comma: 150, hum: ["high", 1.2] },
    hearth: magsHearth,
    talks: [
      {
        id: "first",
        lines: [
          "Mags, dearie. I used to peddle door to door in the Burg.",
          "Since the Grey came I've had to do my trade up here. I still carry the lot on my back every morning.",
          "I've a shard, a haunch and a pot of resin. One of each. Kill that brute in Emberwood and I'll get thee a warmer shard.",
        ],
        again: "My back's bad today, dearie. Buy something heavy.",
      },
    ],
    later: [
      {
        when: ["crownTold"],
        area: "ingle",
        at: { col: 63, row: 19 },
        talks: [
          magsHearth,
        ],
      },
    ],
  },
  {
    // The square's last guard, after the Undead Burg's soldiers who held out: tired, and not taken yet.
    id: "hale",
    name: "Hale of the Watch",
    short: "Hale",
    area: "burg",
    at: { col: 115, row: 46 },
    kind: "lancer",
    greet: "Come and sit where I can see you.",
    part: "Mind the bridges.",
    news: "Over here. I've kept you a seat.",
    voice: { letter: 32, stop: 420, comma: 180, hum: ["low", 1.55] },
    talks: [
      {
        id: "first",
        lines: [
          "Hale, of the Watch. I hand the barracks key over at dusk, soon as the next man answers to his name.",
          "There were seven of us when the bell stopped. The other six still come for the key at dusk. Can't get a name out of any of them.",
        ],
      },
      { id: "creek", lines: ["You came over the creek? How many are still holding the bridges?"] },
      { id: "ladder", lines: ["There was a ladder down to here from the Ramparts, by the fire.", "Whoever hauled it up left me down here. You'll have to lower it from the top."] },
      {
        id: "keep",
        when: "trollKey",
        lines: ["Is that the Ember Key on your belt?", "That'll get you through the Keep Gate. Corwin's lancers ought to be inside, if any are left."],
      },
      {
        id: "bell",
        when: "wardenDead",
        lines: [
          "That was the bell. I took the key off my belt and stood at the barracks door, same as I used to.",
          "The other six walked by under it. Not one of them lifted his head.",
        ],
      },
      {
        id: "relief",
        sets: "haleIn",
        when: "warlordDead",
        lines: [
          "I went round to all six posts this morning. Told each man in turn he was relieved.",
          "There's a hook just inside the barracks door. I'd forgotten I could leave the key there.",
        ],
      },
      { id: "rest", lines: ["Sit a while. I'll mind the bridges.", "I heard your step on the bridge. Glad it was you."], again: "Sit a while. I've got the bridges." },
    ],
    later: [
      {
        when: ["haleIn"],
        area: "ingle",
        at: { col: 59, row: 10 },
        part: "I'll be here when you're relieved.",
        talks: [
          { id: "came", lines: ["I came away without the key. I keep putting my hand to my belt for it.", "There were seven of us at one table once. Edda's put me at the end of hers, where I can see who comes in."], again: "That's everybody in. I counted." },
        ],
      },
    ],
  },
  {
    // After Frampt: names the purpose once the Ember Bull is dead, which is the only way through the Keep Gate.
    id: "bede",
    name: "Bede the Sexton",
    short: "Bede",
    area: "burg",
    at: { col: 15, row: 24 },
    kind: "monk",
    color: "purple",
    flip: true,
    greet: "Ahh. Thou'rt come.",
    part: "Ring true, child.",
    news: "Child. Come close.",
    voice: { letter: 40, stop: 540, comma: 220, hum: ["low", 1.2] },
    talks: [
      {
        id: "first",
        sets: "crownTold",
        lines: [
          "Ahh, thou hast come down from the bell. When I heard it I took up the roll and called the first name.",
          "My own name, child. I am Bede, sexton of Highward. For a moment I quite forgot to answer.",
          "That warmth in thy sack I know well. Thou hast Highward's piece of the old kings' crown. Four lords hold the rest, and some of them are beasts.",
        ],
      },
      {
        id: "why",
        lines: [
          "I saw a man put his hand to the latch of the Grey Keep. He had to leave the skin of his palm on the iron.",
          "Take the other four pieces. Only the whole crown will keep thee warm enough to reach the Warlord.",
          "And after? I have prayed that such a heat might kindle the Hearth again. I would give much to know if it were so.",
        ],
      },
      {
        id: "where",
        lines: [
          "Kingsrest buried its piece with the eldest warden. Lanternport cast its own down the Old Well, though none there will own it.",
          "The Citadel paid the gnomes in the west with its piece. Stiltwater sold theirs to Sunhold for a fair weight, they say.",
          "Every piece, child. Leave the Warlord till thou hast them all.",
        ],
      },
      {
        id: "rounds",
        when: "crownTold",
        afterTalk: "fenn.rounds",
        lines: [
          "Brother Fenn thinketh I slept through that watch. My bed was against the door.",
          "He let the fire go out a little before dawn. When the feet outside fell still, I lay there and thanked the Hearth.",
        ],
      },
      bedeBarrow,
      bedeWeb,
      bedeWheel,
      bedeSky,
    ],
    later: [
      {
        when: ["crownTold", "warlordDead"],
        area: "ingle",
        at: { col: 51, row: 9 },
        talks: [
          { id: "came", lines: ["I read the roll to its end, child. There was none left to call but thee and me, so I came down.", "Each morning I put my hand to the ground by this fire. Today I left it there a good while."], again: "The ground is warm yet, child. I have only just taken my hand from it." },
          bedeBarrow,
          bedeWeb,
          bedeWheel,
          bedeSky,
        ],
      },
    ],
  },
  {
    // The Landing's castaway, a knight of Lanternport washed in before the hero on a broken leg: drawn as a lancer,
    // the fishers' gaff for his lance. The sack and the map are learned from him.
    id: "hollis",
    name: "Hollis the Castaway",
    short: "Hollis",
    area: "landing",
    at: { col: 43, row: 11 },
    kind: "lancer",
    // Silent until spoken to.
    greet: "",
    part: "",
    news: "Over here! I'd get up if I could.",
    voice: { letter: 34, stop: 480, comma: 200, hum: ["low", 1.52] },
    talks: [
      {
        id: "first",
        throws: "Hollis's Gaff",
        lines: [
          "...Oh. Another one off the tide. Come round this side, will you? I can't shift this leg.",
          "I'm Hollis, of Lanternport's watch. A month ago I could get on a horse at a run.",
          "Here, I'll lend you my gaff. I found it in the cave when I went looking for my sword.",
        ],
      },
      {
        id: "bell",
        lines: [
          "The bell up in Highward used to set the whole watch moving. You could hear the keys coming down the street.",
          "The first night it didn't ring I stood till dawn. So did the fellow due to take my place. Other end of the same bridge.",
          "Would you ring it if you get up there? Some of the lads are still waiting to be relieved.",
        ],
      },
      {
        id: "sack",
        lines: [
          "While you're here at the fire, empty that sack of yours.",
          "Put the food where you can reach it. I spent half the night lying on my supper.",
        ],
      },
      {
        id: "map",
        lines: [
          "Rest here before you go. You'll want this fire on your map.",
          "When you sit at a fire you've lit, you can go straight to any other one you've lit. Even this one.",
        ],
      },
      {
        id: "way",
        lines: ["If the sea takes that gaff back, leave it be. I've spent long enough hunting for one bit of iron."],
      },
      { id: "still", lines: ["There's a trick to that bell. Give it a good hard blow and stand well back.", "I'd like to hear it once from this side of the water."], again: "Good and hard, mind. And stand well back." },
    ],
    later: [
      {
        when: ["wardenDead"],
        area: "ingle",
        at: { col: 47, row: 18 },
        flip: true,
        greet: "Still got my gaff?",
        part: "I'd see you out, but for the leg.",
        talks: [
          { id: "rung", lines: ["That was you on the bell. I heard it from the beach.", "Two lads from the watch rowed out for me that same night. They'd heard it too. They carried me up here on a door."] },
          { id: "leg", lines: ["The leg's mending crooked. Edda says I'm to sit still, so I'm sitting.", "I slept right through last night. First time since I joined the watch."], again: "Still sitting. Day nine." },
          { id: "ship", when: "warlordDead", lines: ["There's a ship in at Lanternport, they say. The first in three winters.", "Two of the lads offered to carry me down on the door again. I said I'd wait for the leg."] },
        ],
      },
    ],
  },
  {
    id: "nim",
    name: "Nim the Tinker",
    short: "Nim",
    area: "crags",
    at: { col: 47, row: 63 },
    kind: "gnome",
    shop: {
      stock: [{ item: "Gnome Powder" }, { item: "Tinker's Buckler" }, { item: "Salt Oil" }],
      poor: "Let's see the gold first.",
      sold: "I only made one. Took me all winter.",
      hold: "tinker",
    },
    greet: "Mind the fuses.",
    greets: ["Back again? Feet on the rock, please.", "Town says you're useful. You can come a bit closer.", "Gnome prices for you. Tinker Town owes you that much."],
    part: "Mind where you step on the way out.",
    voice: { letter: 22, stop: 320, comma: 110, hum: ["high", 1.65] },
    talks: [
      {
        id: "first",
        lines: [
          "Stop there. See that little brass spring under your heel? Ease over onto the rock.",
          "Nim, tinker. I work in brass. Powder too, which is why I like folk to stand on the rock.",
          "I charge the old rate in gold. The gnome-kings set it before they took the lot up the lift.",
        ],
        again: "You moved that spring. I can tell.",
      },
    ],
    later: [
      {
        when: ["bambooDead"],
        area: "ingle",
        at: { col: 23, row: 21 },
        talks: [
          { id: "ingle", lines: ["Mind that crate. I was told to keep my powder away from the fire. I have only been doing it all my life.", "The old rate, in gold. The gnome-kings are not here to change it."], again: "Further from the fire, they said. I am nearly in the sea." },
        ],
      },
    ],
  },
  {
    id: "moss",
    name: "Moss, the Lift-Keeper's Wife",
    short: "Moss",
    area: "crags",
    at: { col: 61, row: 58 },
    kind: "gnome",
    greet: "Wick?",
    part: "If you see him...",
    news: "Hey! Down here!",
    voice: { letter: 34, stop: 520, comma: 200, hum: ["high", 1.55] },
    talks: [
      {
        id: "first",
        lines: [
          "Oh, pardon me. From down here I could only see your boots.",
          "I'm Moss. My Wick kept the lift up on the wheel step. Old Bamboo walked the wheel. One morning it stopped and neither came down.",
          "Did you see a little fellow in a coat with brass buttons? I sewed them all the way up to his chin.",
        ],
      },
      {
        id: "hoist",
        lines: [
          "We used to ride the Hoist home together. The basket came straight down the face of the rock.",
          "The gnolls barred it at the top when they came over the bridge. Would you lift the bar if you get up there?",
          "I'd like Wick to have a way home.",
        ],
      },
      {
        id: "wait",
        lines: [
          "I'll wait here. I can hear the basket start down from this spot.",
          "Wick used to send the basket down for his dinner. Winters I'd get in with the pot and we'd eat up top.",
        ],
        again: "I'll wait here. It's no bother.",
      },
      {
        id: "hoisted",
        when: "hoistOpen",
        lines: ["I heard you lift the bar. Funny how far that sound carries.", "I was on my feet before I saw who was in the basket."],
      },
    ],
    later: [
      {
        when: ["bambooDead"],
        area: "crags",
        at: { col: 74, row: 17 },
        talks: [
          {
            id: "coat",
            lines: [
              "I found Wick's coat on the wheel. Every button still done up. He'd never have left Old Bamboo to walk alone.",
              "I know which rope needs greasing by the sound of it. I'll keep the lift till Wick comes back for his coat.",
            ],
          },
          {
            id: "cog",
            gives: "Wheel Cog",
            lines: [
              "See where Old Bamboo wore this cog bright? Wick had it in his pocket, wrapped in his good handkerchief.",
              "Wick kept a spare and I've fitted it now. You can have this one.",
            ],
          },
          { id: "up", sets: "mossIn", lines: ["Step in, if you're going up.", "Twenty winters he kept that lift for the kings. I never heard one of them thank him."], again: "Step in, if you're going up." },
          mossSpan,
        ],
      },
      {
        when: ["mossIn"],
        area: "ingle",
        at: { col: 61, row: 28 },
        talks: [
          { id: "came", lines: ["I left Wick's coat on the wheel, with a note in the pocket to say where I am.", "He'll find it. He never put that coat on in his life without going through the pockets first."], again: "I went up to look. The note's still in the pocket." },
          mossSpan,
        ],
      },
    ],
  },
  {
    // Stiltwater's salt-weigher, in Sunhold's pay and so in its yellow: she feels the coin cool and does not know why.
    id: "tare",
    name: "Tare the Salt-Weigher",
    short: "Tare",
    area: "saltreach",
    at: { col: 71, row: 30 },
    kind: "pawn",
    color: "yellow",
    greet: "Mind the scale.",
    part: "Weigh twice, then.",
    news: "You. Come and hold out your hand.",
    voice: { letter: 36, stop: 460, comma: 200, hum: ["high", 1.25] },
    talks: [
      {
        id: "first",
        lines: [
          "Hm. Give the boardwalk a moment to settle. That scale picks up every footfall.",
          "Tare, salt-weigher. I weigh the sacks going up to Sunhold and the gold coming down.",
          "I can tell you what a sack weighs before it hits the pan. Gold's been giving me trouble lately.",
        ],
      },
      {
        id: "cold",
        lines: [
          "Hold out your hand. Let that coin sit a moment.",
          "Cold as a fish, eh? I've taken Sunhold coin for thirty years. Comes down a little colder each year.",
          "It weighs right. I've tried it against every weight I've got.",
        ],
      },
      {
        id: "ask",
        lines: [
          "You know what I'd like to find out about Sunhold?",
          "Whether the coin's warm when it goes into the pay chest. You'd have to put your hand in it up there in the Sun Hall.",
          "I've often wondered if it's the journey down that does it.",
        ],
      },
      {
        id: "gold",
        sets: "tareIn",
        when: "sentinelDead",
        afterTalk: "tare.ask",
        lines: [
          "You've been up to the Hall. Here, hold my cup a moment. You'll want the heat.",
          "Cold in the chest, was it? Hm. I'd have sworn it was the journey.",
          "I could send the chest back. Come Friday, though, I've got a whole fort to pay.",
        ],
      },
      {
        id: "warlord",
        when: "warlordDead",
        lines: [
          "They say that Warlord's dead. Salt's down by a third and it's only Tuesday.",
          "Folk have stopped ringing their doors with it. One of them asked me to buy some back.",
        ],
      },
      tarePay,
    ],
    later: [
      {
        when: ["tareIn"],
        area: "ingle",
        at: { col: 13, row: 26 },
        greet: "Feel this a moment.",
        talks: [
          { id: "came", lines: ["Hm. I left the scale with my lad and brought the one coin.", "I put it down by that fire overnight. It was still warm at noon.", "It weighs right. It always did."] },
          tarePay,
        ],
      },
    ],
  },
];

export const talkKey = (npc: Npc, talk: Talk): string => `${npc.id}.${talk.id}`;

/**
 * What a dweller says when talked to: a remark on something new in the world once it has met the hero, else the
 * next unheard conversation, else the last one again, or what is said in its place.
 */
export function nextTalk(npc: Npc, heard: ReadonlySet<string>, flags: ReadonlySet<WorldFlag>, talks = whereabouts(npc, flags)?.talks ?? npc.talks): Talk {
  const plain = talks.filter((t) => !t.when);
  const unheard = (t: Talk): boolean => !heard.has(talkKey(npc, t));
  if (!unheard(plain[0]!)) {
    const news = talks.find((t) => t.when && flags.has(t.when) && unheard(t) && (!t.afterTalk || heard.has(t.afterTalk)));
    if (news) return news;
  }
  const last = plain.at(-1)!;
  return plain.find(unheard) ?? (last.again ? { ...last, lines: [last.again] } : last);
}

/** Whether one already met has something new to tell: a remark on what has happened, or their first talk where they
 *  have moved to. Nodding to them on a visit to the Ingle is not having met. */
export function hasNews(npc: Npc, heard: ReadonlySet<string>, flags: ReadonlySet<WorldFlag>, talks = whereabouts(npc, flags)?.talks ?? npc.talks): boolean {
  const next = nextTalk(npc, heard, flags, talks);
  if (next === npc.hearth || heard.has(talkKey(npc, next))) return false;
  return (!!next.when || next === talks.find((t) => !t.when)) && [...heard].some((k) => k.startsWith(`${npc.id}.`) && k !== `${npc.id}.hearth`);
}

/** The deed already done at the end of `talk`, read off the flags; none while it waits on a choice. */
export function chosenDeed(talk: Talk, flags: ReadonlySet<WorldFlag>): Deed | undefined {
  return talk.deeds?.find((d) => flags.has(d.sets));
}

/** Where a dweller stands given what has happened, or null once they have moved on. */
export function whereabouts(npc: Npc, flags: ReadonlySet<WorldFlag>): Whereabouts | null {
  const s = [...(npc.later ?? [])].reverse().find((s) => s.when.every((f) => flags.has(f)));
  const { greet, part } = { ...npc, ...s };
  if (!s) return { area: npc.area, at: npc.at, flip: !!npc.flip, dead: false, talks: npc.talks, greet, part };
  return s.area && s.at ? { area: s.area, at: s.at, flip: !!s.flip, dead: !!s.dead, talks: s.talks ?? [], greet, part } : null;
}

/** Their place at the Ingle on a visit, any fire being a way in: none for the dead or gone, or once there to stay. */
export function visiting(npc: Npc, flags: ReadonlySet<WorldFlag>): Whereabouts | null {
  const w = whereabouts(npc, flags);
  const s = npc.later?.find((s) => s.area === "ingle");
  if (!npc.hearth || !s?.at || !w || w.dead || w.area === "ingle") return null;
  return { area: "ingle", at: s.at, flip: !!s.flip, dead: false, talks: [npc.hearth], greet: s.greet ?? npc.greet, part: s.part ?? npc.part };
}
