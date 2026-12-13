// The folk who talk, after Dark Souls: the wanderer never speaks; each talk plays the next conversation in a few short
// pages, the last one repeats, and something done out in the world turns up as a new thing to say. Every line keeps to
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
  // Sounded from Warren Hill: the goblins roll the boulders off the Cinder Ford's bridge.
  | "rockpileDown"
  | "hoistOpen"
  | "bambooDead"
  | "shellDead"
  | "weaverDead"
  // Bede has named the crown's pieces: the wanderer's purpose, and Ferrow's word on the Grey Gate after it.
  | "crownTold"
  // Set by a talk, not by the world.
  | "tobinDown"
  | "tobinDeeper"
  | "ysoldeDeeper"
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
  /** Heard to the end, this happens: how a questline moves on. */
  sets?: WorldFlag;
  /** Heard to the end the first time, the wanderer is given this. */
  gives?: ItemName;
  /** Heard to the end the first time, this is thrown down near the wanderer, to be picked up. */
  throws?: ItemName;
  /** Heard to the end the first time, they walk the wanderer to the area's cold bonfire and have them light it. */
  lights?: boolean;
  /** One page each. */
  lines: readonly string[];
  /** Ends on a choice, after The Witcher's: the wanderer never speaks, but does one of these. Picked, the talk is heard,
   *  the deed's flag happens, and they answer it. Without deeds, `sets` happens on its own. */
  deeds?: readonly Deed[];
}

/** One thing the wanderer can do at a talk's end: `label` names the act, never words said. */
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
}

export interface Whereabouts {
  area: AreaId;
  at: Cell;
  flip: boolean;
  dead: boolean;
  talks: readonly Talk[];
}

/** Milliseconds: between letters, and the breath after a full stop and after a comma. */
export interface Voice {
  letter: number;
  stop: number;
  comma: number;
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
  /** Called out as the wanderer comes near. */
  greet: string;
  /** Called out instead once their hold's standing is Known, Trusted, Honoured. */
  greets?: readonly [string, string, string];
  /** Called after a wanderer who walks off mid-talk. */
  part: string;
  /** How their talk types out, there being no voice to hear: left out, an even, unremarkable pace. */
  voice?: Voice;
  talks: readonly Talk[];
  /** Where the questline takes them; until any applies they stand at home, above. */
  later?: readonly Station[];
}

/** Within this many tiles a dweller greets the wanderer and can be talked to. */
export const TALK_RANGE = 1;

// Said at more than one station, so heard once wherever it was heard.
const corwinDig: readonly Talk[] = [
  {
    id: "barrows",
    lines: ["You. The Barrow King is dead, and the barrows are only barrows now.", "My forty went in after his key and never came out, so I'm digging them out myself, one at a time. As is proper."],
  },
  { id: "count", lines: ["Twenty-two. Dace still had his pipe on him.", "Holm had nothing. ...Holm always had nothing. Good lad, Holm."] },
];
const corwinDone: Talk = {
  id: "done",
  when: "warlordDead",
  lines: ["So the Warlord's down. My hands stopped aching this morning, and I knew before anyone told me.", "The cold's let go a little. Tell them at the Keep to leave the gate bare for me. I've forty names to carve, and slow hands.", "Forty, and one Tidewashed. I'll leave you a space at the bottom, name or no name."],
};
const wrenPenny: Talk = {
  id: "penny",
  when: "greyfallReached",
  lines: [
    "Penny's gone from behind the butts. She used to sit there and count crows.",
    "If you happen upon her, tell her I've kept her barrel for her, and nobody's touched her counting stones.",
  ],
};

export const NPCS: readonly Npc[] = [
  {
    id: "ferrow",
    name: "Old Ferrow",
    area: "harbour",
    at: { col: 65, row: 62 },
    kind: "pawn",
    greet: "Come in off the sand.",
    part: "Mind the dark, then.",
    voice: { letter: 42, stop: 560, comma: 240 },
    talks: [
      {
        id: "first",
        lines: [
          "Ahh... Another one the tide spat out. Tidewashed, they call your sort.",
          "I am Ferrow, of Lanternport. I keep its fire, and it's gone cold on me again while I dozed. Put your hand to it, would you?",
          "Light it, and I'll spare you a few embers off it. Burn one when you're bleeding. It closes you up.",
        ],
        lights: true,
      },
      {
        id: "shore",
        lines: [
          "The last one stepped off that boat where you're standing, warmed his hands at my fire, and went east in the morning.",
          "He never came back, and nor did the one before him. They always go east. Hah...",
          "Somebody lit the lanterns before you came up out of the cave. Somebody always does, and I've never once caught them at it.",
        ],
      },
      {
        id: "bull",
        when: "bullWon",
        lines: [
          "Ahh, so the tide's brought you back to me. It was the troll in the Ring, I'd wager.",
          "There's no shame in it. He's sat in that ring a long while and he'll sit a while longer. That boat only comes the one way.",
          "Let him keep whatever he's sitting on. Hm.",
        ],
      },
      {
        id: "goal",
        when: "crownTold",
        lines: [
          "So old Bede's come down off his bell and put you to his crown. Hm. You'll be wanting the Grey Gate, then, east past the moor.",
          "Two locks it has, and two keys. Kingsrest buried one under its barrows with its king, and he's not known for giving things back.",
          "The other key we threw down our own Old Well, so nobody would fetch it. It caught in the Weaver's web, they say, further down than anyone knew the well went.",
        ],
      },
      {
        id: "castle",
        lines: [
          "The Keep? It's been shut since the Burg went grey. Its steward barred it behind him and fled for the wood with the Ember Key on his belt.",
          "A bull had him for supper, or so they say, and still has the key, I'd wager. Bulls were never much for locks.",
        ],
      },
      {
        id: "well",
        lines: ["The Old Well only goes one way, Tidewashed. Down.", "And don't drink what's at the bottom. Water that cold has the Grey in it. Mark me."],
      },
      {
        id: "roads",
        lines: ["Every road out of here comes back to this fire, the gates and the well and the lift alike.", "I've kept this fire longer than you've been alive. Some nights I'd like a road that went somewhere else."],
      },
      { id: "rest", lines: ["Rest, if you must. Take the stool, it's the dry one."] },
      {
        id: "died",
        when: "died",
        lines: ["Back so soon? Sit down before you fall down.", "Whatever put you down, this fire had you back by morning. It's done it before, and I've stopped asking how. Hah..."],
      },
      {
        id: "key",
        when: "trollKey",
        lines: ["Ahh, that key's warm. Bull's blood, or the fire inside the brute.", "Either way, keep it well clear of my kindling."],
      },
      {
        id: "warlord",
        when: "warlordDead",
        lines: ["So the Warlord's dead, they're saying. Hm.", "The wind off the moor came in warmer this morning. Not warm, mind you, only less cold. I'll keep the fire going all the same, from habit."],
      },
      {
        id: "ansel",
        when: "anselRoused",
        lines: ["Ansel's come down off his wall. I can see the gap on the ramparts from here, the first in years.", "They come back from the east or they don't, and the wall will keep either way."],
      },
      { id: "east", when: "greyfallReached", lines: ["You went east, and you came back on your own two feet.", "That's one more than the last one managed, and the one before him. Hah..."] },
      {
        id: "gone",
        when: "anselAhead",
        lines: ["Ansel's not come back down the moor road. Nor will he, I'd wager.", "They go east. ...They always go east."],
      },
    ],
  },
  {
    id: "brenna",
    name: "Brenna the Smith",
    short: "Brenna",
    area: "burg",
    at: { col: 339, row: 53 },
    kind: "pawn",
    act: "hammer",
    // Each edge a little later, as Andre's titanite and Elden Ring's bell bearings: the better one once a boss falls.
    shop: {
      stock: [{ item: "Brenna's Edge" }, { item: "Keener Edge", after: "stoneWarden" }, { item: "Grey-Iron Edge", after: "minotaur" }, { item: "Banded Shield" }, { item: "Watch Hanger" }, { item: "Quilted Jack" }, { item: "Rampart Bill", after: "rampartBull" }, { item: "Bearded Axe", after: "stoneWarden" }, { item: "Keeper's Mail", after: "stoneWarden" }, { item: "Ansel's Edge", flag: "anselAhead" }, { item: "Digger's Torch", flag: "warlordDead" }, { item: "Pitch Oil" }],
      poor: "Gold first, love. Then sparks.",
      sold: "That's done. I don't make the same thing twice, I'm a smith, not a mill.",
      hold: "lanternport",
    },
    greet: "Mind the sparks, love.",
    greets: ["Back, are y'? Mind the sparks, love.", "The Ward talks well of you, love. Mind the sparks.", "There's my best customer. The good iron for you, love, and the good price."],
    part: "Come back with gold, y' hear?",
    voice: { letter: 26, stop: 300, comma: 130 },
    talks: [
      {
        id: "first",
        lines: [
          "A newcomer, is it? Don't stand so close. Sparks don't care whose eyes they find.",
          "I'm Brenna, smith to the Ward. I've a rack of blades nobody came back for.",
          "Off into all that grey, are y'? Then you'll want a proper edge. Bring me gold, and I'll do the smithing.",
        ],
      },
    ],
  },
  {
    id: "corwin",
    name: "Sergeant Corwin",
    short: "Corwin",
    area: "burg",
    at: { col: 21, row: 107 },
    kind: "lancer",
    greet: "Halt. Who's your sergeant?",
    part: "Dismissed.",
    voice: { letter: 30, stop: 480, comma: 140 },
    talks: [
      {
        id: "first",
        lines: [
          "You're not one of mine. No, mine are all gone, and I'd know their walk anywhere.",
          "I am Corwin, Sergeant of the Keep. I took forty spears onto the moor once. Forty.",
          "Now I drill boys with broom handles and call it a garrison. Going out past the Moor Gate? Then I'll walk with you, as far as the barrows. I owe the forty that much.",
        ],
      },
      { id: "drill", lines: ["Point forward. Feet back.", "If they're charging you, you've already done it wrong. Remember that, and you might live."] },
      {
        id: "died",
        when: "died",
        lines: ["You fell. Your shield arm's hanging. Bind it.", "Next time I'll be at your side. I've names enough to carve as it is."],
      },
      {
        id: "warlord",
        when: "warlordDead",
        lines: ["The Warlord's down. Forty spears, and not one of them here to see it.", "I'll carve their names into the Keep gate, every one. Leave me to it, soldier."],
      },
      {
        id: "post",
        when: "watchmanOut",
        lines: ["The watchman on the Moor Gate's left his post. Good.", "He'll tell you he barred it on my orders. I never gave him any. He was frightened, and called it orders."],
      },
      { id: "ansel", when: "anselRoused", lines: ["Ansel's got his sword out. Took him long enough.", "I lost forty men and stopped sending anyone out there. Glad of him, all the same."] },
    ],
    later: [
      {
        when: ["hornedKey"],
        area: "barrowmoor",
        at: { col: 29, row: 22 },
        talks: [...corwinDig, { id: "last", lines: ["Thirty-nine, and I've turned every barrow on the field for the fortieth.", "Maybe the fortieth was me. By rights I ought to be down there with them."] }, corwinDone],
      },
      {
        when: ["hornedKey", "watchmanOut"],
        area: "barrowmoor",
        at: { col: 29, row: 22 },
        talks: [
          ...corwinDig,
          {
            id: "forty",
            gives: "The Forty's Banner",
            lines: [
              "Forty. I found him this morning, lying among the others as if he'd never left them.",
              "He ran, the night the King came up. I let him go. I'd have run too, had I been quicker.",
              "This was rolled up beneath him. The Forty's banner. Take it.",
              "It never did come home with us. Carry it further than we got.",
            ],
          },
          corwinDone,
        ],
      },
    ],
  },
  {
    id: "wren",
    name: "Wren",
    area: "harbour",
    at: { col: 27, row: 57 },
    kind: "archer",
    greet: "Oh! Not in front of the targets!",
    part: "Keep your head down!",
    voice: { letter: 22, stop: 260, comma: 120 },
    talks: [
      {
        id: "first",
        lines: [
          "You walk loud, you know. Oh, that's fine. An archer likes a loud friend up front.",
          "I'm Wren, of the butts. I keep the targets, and the bows.",
          "Take me along, and you'll have someone behind you who doesn't miss. Bring a spare quiver, if you've one, won't you?",
        ],
      },
      {
        id: "goblins",
        lines: ["The goblins camp behind the Northwood, and they always go about in threes.", "Shoot the one with the torch first. Spears are slow, and a torch will have your hair off."],
      },
      { id: "back", lines: ["Keep five paces back from whatever you're shooting, always.", "I learned that off a bear. I've the stitches still."] },
      { id: "wings", when: "died", lines: ["Tobin sent you for a bow, didn't he? Wings, was it?", "Bats hang where a sword can't get at them. Take me, and I'll bring them down for you."] },
      wrenPenny,
    ],
    later: [
      {
        when: ["trollKey"],
        area: "emberwood",
        at: { col: 29, row: 82 },
        talks: [
          {
            id: "bluff",
            lines: [
              "Ha! Oh, it's you. The bull's dead! The goblins don't know which way to run.",
              "And the dogs come down off Smoke Bluff one at a time to see what's changed. Best shooting I've had in years.",
              "Lanternport can mend its own targets for a while.",
            ],
          },
          { id: "torches", lines: ["Torches first. Always torches first. Didn't I tell you?"] },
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
    at: { col: 30, row: 44 },
    kind: "lancer",
    greet: "Stand where I can see you.",
    part: "As you were.",
    voice: { letter: 32, stop: 460, comma: 180 },
    talks: [
      {
        id: "first",
        lines: [
          "Halt. You're no goblin. More's the pity. I'd know what to do with a goblin.",
          "I am Dunn, of the Gate Watch. The rota's got six names on it, and five are crossed through.",
          "The Ember Gate stays barred. Orders.",
        ],
      },
      {
        id: "orders",
        lines: ["Whose orders? Mine. I barred it that night, with the goblins at the fence.", "There was knocking on it after, a long while, and I stood on this side and didn't open."],
      },
      { id: "barred", lines: ["Barred. Orders. Don't ask me again."] },
    ],
    later: [
      {
        when: ["emberGateOpen"],
        area: "emberwood",
        at: { col: 44, row: 106 },
        talks: [
          {
            id: "watch",
            lines: ["The gate's open, and I'm stood on the wrong side of it. Hah. Orders.", "The woodcutters are back at their trunks, and I watch the trees for them. The goblins still come in threes, same as ever."],
          },
          {
            id: "steward",
            lines: [
              "I found a note pinned up in the woodcutters' old camp. \"They barred it with us still outside.\"",
              "Fine, careful letters, the kind they teach up at the Keep. That was the steward knocking at my gate that night, with the Keep's key on his belt.",
              "Had I opened, that key would be hanging in the Keep now, not lying somewhere up the Ash Road.",
              "I keep the note in my glove. I've not worked out what for.",
            ],
          },
          { id: "trees", lines: ["Watch the trees. The goblins sleep up in them, with their spears beside them."] },
          {
            id: "bull",
            when: "trollKey",
            lines: [
              "The key was on the bull? The goblins' bull?",
              "So the steward got past my gate, and the goblins, and the heat. And their beast had him at the end of it.",
              "And I barred the gate on him. Hm. A fine watchman I make.",
            ],
          },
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
    voice: { letter: 40, stop: 540, comma: 230 },
    talks: [
      {
        id: "first",
        lines: [
          "Softly. You'll wake the bears, and they wake hungry.",
          "I am Fenn. I kept the Order's hours twenty years, and I keep the pines' now. The pines ask less of me.",
          "The goblins burn everything but here. They will not come under these trees. I have never asked why.",
        ],
      },
      {
        id: "plank",
        lines: ["The goblins drew their plank up off the tree walk. Stand on the bluff all you like, it will not come down.", "It comes down from their side, or not at all."],
      },
      { id: "bridge", lines: ["There is a fire at the ford, the last warm thing before the bull. Go softly, Tidewashed."] },
      { id: "thicket", lines: ["The bears keep something in the thicket behind them. Gold, by the shine.", "Bears have no use for it, and they guard it all the same. Strange, is it not?"] },
      {
        id: "hearth",
        lines: [
          "Put your hand to the ground, past the pines. Warm, is it not?",
          "The Order would say the Hearth rises near the top here. The whole wood crowds in on it, bears and all.",
        ],
      },
      { id: "pray", lines: ["I pray for the pines, one tree a night. I have got as far as the ford.", "Go softly. May the Hearth keep you."] },
      {
        id: "cooling",
        when: "trollKey",
        lines: ["The bull is dead? Then the goblins will spill out of the hollow, seeking a new lord.", "Or a new fire. I have swept the needles back from the trunks, all the same."],
      },
    ],
  },
  {
    id: "tobin",
    name: "Tobin",
    area: "harbour",
    at: { col: 44, row: 53 },
    kind: "pawn",
    greet: "Mind the well's lip.",
    part: "...Right. Off you go.",
    voice: { letter: 30, stop: 420, comma: 220 },
    talks: [
      {
        id: "first",
        lines: [
          "Oh, d-don't lean on that rope. It's older than me.",
          "My brother went down the Old Well after a coin he'd d-dropped, and he never came up.",
          "It must have been a f-fine coin. He never went to that much trouble for anything else.",
        ],
      },
      { id: "rule", lines: ["No climbing back up. That's the rule of the well.", "My mother t-told me it, and hers told her."] },
      {
        id: "wings",
        lines: [
          "Something else lives down there, something with wings. You hear them b-beating before you see them.",
          "A sword's no use on a thing that won't come down to meet it.",
          "Wren at the butts doesn't miss. Take her along, if you go. Please.",
        ],
      },
      {
        id: "chewed",
        when: "died",
        lines: ["Oh, you look ch-chewed on.", "If it had wings, your steel won't reach it. Wren's bows will."],
      },
      {
        id: "below",
        when: "wellDescended",
        sets: "tobinDown",
        lines: ["You came back? From d-down there?", "Did you see him down there? A thin fellow with quick hands, always smiling.", "No, course you didn't. Forget I asked."],
      },
    ],
    later: [
      {
        when: ["tobinDown"],
        area: "undercroft",
        at: { col: 11, row: 9 },
        talks: [
          {
            id: "nook",
            lines: [
              "Oh, it's you. I came d-down the rope after all. There's no rule against going down, is there?",
              "Smugglers keep this corner, and one of them is wearing my brother's coat.",
              "He says he swapped for it, deeper in. Ha. My brother never swapped a thing in his life.",
            ],
          },
          {
            id: "deeper",
            sets: "tobinDeeper",
            lines: ["I'm going on, through the cisterns.", "Don't wait for me. I've b-bread in my pocket for three days."],
          },
        ],
      },
      {
        when: ["tobinDeeper"],
        area: "deeps",
        at: { col: 7, row: 69 },
        talks: [
          {
            id: "camp",
            lines: [
              "I found him. He runs this camp, thin as ever, and smiling like he'd been expecting me.",
              "He says the coin was never dropped. He threw it, to see who'd come after.",
              "And I came after it, d-didn't I?",
            ],
          },
          {
            id: "stay",
            gives: "The Thrown Coin",
            lines: [
              "He steals more than he counts. I could stay and do the counting.",
              "Here. The coin. I found it at the bottom, the day I came down. He never once looked for it.",
              "Or I could go back up and tell them I found him. Nobody climbs back up. That's the rule. But you d-did, didn't you?",
            ],
            deeds: [
              { id: "count", label: "Leave him to his counting", sets: "tobinStays", lines: ["Right. I'll count. Quick hands run in the family, turns out. Mind the rope on your way up."] },
              {
                id: "up",
                label: "Walk him back up",
                sets: "tobinHome",
                lines: ["Up we go. Past the rule. Don't let go of my sleeve.", "He'll not look for me either. I'll tell them that, up top."],
              },
            ],
          },
        ],
      },
      // Walked back up past the well's rule: home at its rope in Lanternport.
      {
        when: ["tobinHome"],
        area: "harbour",
        at: { col: 44, row: 53 },
        talks: [
          {
            id: "home",
            lines: ["Oh, it's you. Back at the rope, see. I lean on it myself now.", "They asked if he's coming up. I said he's counting. Nobody asked what."],
          },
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
      poor: "Ha! Come back heavier, friend. No hard feelings.",
      sold: "Gone. Things go, down here. Funny, that.",
    },
    greet: "Ha! Walk soft, friend.",
    part: "Mind your purse, friend. Ha ha!",
    voice: { letter: 22, stop: 260, comma: 100 },
    talks: [
      {
        id: "first",
        lines: [
          "Well, well! Tobin's friend? Put that away. Anyone who comes this deep is a friend of mine.",
          "Name's Jory. Jory the Smiling, if you like. And friends buy things, don't they? Ha ha!",
          "Don't mind the lads. They only take what isn't watched. Honest work, really.",
        ],
      },
    ],
  },
  {
    id: "ysolde",
    name: "Mother Ysolde",
    short: "Ysolde",
    area: "harbour",
    at: { col: 43, row: 24 },
    kind: "monk",
    greet: "Peace on thee, child.",
    part: "May the Hearth keep thee.",
    voice: { letter: 46, stop: 600, comma: 260 },
    talks: [
      {
        id: "first",
        lines: [
          "I am Ysolde, a Keeper of the Order, and mother to it here.",
          "My sisters went down to the Drowned Chapel. The warmth lay below us, they said, and they would kneel by it.",
          "I tend the fire up here, and tend to them in my prayers. Not one of them hath come back up.",
        ],
      },
      {
        id: "stair",
        sets: "sistersStair",
        lines: [
          "Beside the chapel there is a stair. The sisters climbed it to the Ward to pray, afore the Grey.",
          "I have no knees for it now. The bar lifteth from this side.",
          "Go up, if thou hast the stomach for what walks the cloister. May the Hearth keep thee.",
        ],
      },
      { id: "candle", lines: ["I light a candle each night.", "The hour comes round, and my hands are already there. 'Tis all that is left of prayer."] },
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
              "Thou'st found one of us, and living. She walketh with thee now, so I came down to see where she had been.",
              "I told her her name. She thanked me.",
              "She will have lost it again by the next fire. Tell it to her, some nights, as thou sittest.",
              "Tonight I shall light one candle fewer.",
            ],
          },
          {
            id: "lake",
            sets: "ysoldeDeeper",
            lines: [
              "She speaketh in her sleep, of water under all of this, warm as a banked hearth, and gold shining in the rock.",
              "The others went on down to it, and I must go after them.",
              "Follow me not. Or do, as thou wilt. I am too old to forbid things.",
            ],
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
              "Look, child. The water is warm down here. Warm, at last.",
              "I see them at the bottom, child, all my sisters on their knees, praying still.",
              "...No. Pull me not back. I have only just found them.",
            ],
          },
          {
            id: "kneel",
            gives: "Hollow Water",
            lines: [
              "I have stopped lighting candles.",
              "There is warmth enough down here. More than enough.",
              "Here, child, drink. 'Tis warm as a hearthstone, and the old man by the fire above hath never been down to taste it.",
            ],
          },
        ],
      },
      {
        when: ["ysoldeDeeper", "shellDead"],
        area: "harbour",
        at: { col: 43, row: 24 },
        talks: [
          {
            id: "ash",
            gives: "Sister's Candle",
            lines: [
              "The thing they knelt to is dead, child, and nothing woke. It was a beast, and my sisters are only bones now.",
              "I can leave bones, child. I could not leave them kneeling.",
              "Take this. I have stopped lighting it. Light it for the ones thou losest. May the Hearth keep thee.",
            ],
          },
        ],
      },
    ],
  },
  {
    // A sister of the Order, kept below by what she prayed to: freed, she walks with the wanderer as the Monk, and waits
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
    voice: { letter: 46, stop: 640, comma: 280 },
    talks: [
      {
        id: "first",
        lines: [
          "Ahh, who's there? Is it night up above? It's always night down here.",
          "We sisters came down to kneel where the stones were warm. Then the cold came in under the door and nibbled at us, and now I can't remember the others' faces.",
        ],
      },
      {
        id: "warm",
        sets: "monkFreed",
        lines: [
          "Please, hold out your hand and let me touch it. Ahh. Your sleeve smells of woodsmoke. Someone up there still keeps a fire.",
          "Then I am not entirely alone, just yet.",
          "I'll walk with you, if you'll have me. I've forgotten the way up, but you came down it, so you must know.",
        ],
      },
    ],
    later: [
      {
        when: ["monkFreed"],
        area: "undercroft",
        at: { col: 51, row: 55 },
        talks: [{ id: "waiting", lines: ["Ahh, you came back down. I kept to the warm stones, the few there are.", "Hold out your hand again, and I'll walk with you."] }],
      },
    ],
  },
  {
    id: "watchman",
    name: "The Moor Watchman",
    area: "harbour",
    at: { col: 109, row: 49 },
    kind: "archer",
    flip: true,
    greet: "Back from the gate, you.",
    part: "Back to the wall, then.",
    voice: { letter: 30, stop: 420, comma: 170 },
    talks: [
      {
        id: "first",
        lines: [
          "Gate stays barred from this side. Orders.",
          "Whatever's on the moor stays on the moor. That's the whole of my duty, and I'm good at it.",
          "Want it open? Not from this side, you don't.",
        ],
      },
      { id: "barrows", lines: ["There are lights out on the barrows, some nights, moving about.", "I don't look. Looking is how it starts."] },
      {
        id: "open",
        when: "moorGateOpen",
        sets: "watchmanOut",
        lines: ["You came through the barrows, on foot, and lifted my bar from the far side.", "Well. I'll stop barring it, then. You've made my post pointless.", "I'll leave the bar where you dropped it."],
      },
    ],
    later: [
      {
        when: ["watchmanOut"],
        area: "barrowmoor",
        at: { col: 38, row: 57 },
        flip: true,
        talks: [
          {
            id: "lights",
            lines: ["You again. Thought I'd see the lights for myself, since the gate's open anyway.", "They're lanterns, and nobody's holding them, and they swing all the same."],
          },
          { id: "look", lines: ["I'll just look a little longer.", "Looking is how it starts. I know. I said that."] },
          {
            id: "spear",
            lines: ["Sergeant Corwin. Is he still drilling boys at the Keep?", "If he asks after me, say you found me counting lanterns. He always wanted a count."],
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
    at: { col: 24, row: 62 },
    kind: "pawn",
    greet: "Shh!",
    part: "Don't tell them I'm here!",
    voice: { letter: 20, stop: 220, comma: 100 },
    talks: [
      {
        id: "first",
        lines: [
          "Down here, behind the nets. The grey men don't look behind nets.",
          "They took my mum, and the whole east lane with her, off to Greyfall where the cold comes from.",
          "They keep them in a yard, with ropes. I squeezed out under the gate. I'm small. It's useful.",
        ],
      },
      {
        id: "crows",
        sets: "pennyFollows",
        lines: [
          "I count the crows. When there's more of them, they're bringing more people.",
          "Wren says you walk loud. You do.",
          "I could follow you anywhere, you know. Nobody'd ever hear me.",
        ],
      },
    ],
    // Followed the wanderer only if talked to; never met, she stays hidden and her mother walks home to her.
    later: [
      {
        when: ["pennyFollows", "greyfallReached"],
        area: "greyfall",
        at: { col: 73, row: 67 },
        talks: [
          {
            id: "penned",
            lines: [
              "Shh! I followed you through the gate. You walk loud, so it's easy.",
              "They caught me straight off. But they put me in the yard. Same yard as mum!",
              "So I sit with her. She's got a rope on her, and I haven't.",
            ],
          },
          { id: "fewer", lines: ["Fewer crows here today.", "You're killing them, aren't you? The grey ones, I mean."] },
        ],
      },
      {
        when: ["warlordDead"],
        area: "harbour",
        at: { col: 68, row: 71 },
        talks: [
          { id: "mum", lines: ["Mum came home! On her own feet!", "She says the grey ones just stopped. Stood like posts. She walked out between them. She says it twice."] },
          { id: "bread", gives: "Mum's Bread", lines: ["Mum made bread. It's mostly ash.", "Here. ...She says it's for you."] },
        ],
      },
      {
        when: ["pennyFollows", "warlordDead"],
        area: "greyfall",
        at: { col: 73, row: 67 },
        talks: [
          {
            id: "free",
            lines: ["They stopped! All the grey ones, they just stopped!", "Mum says thank you. She says it twice. She's like that."],
          },
          { id: "home", gives: "Mum's Bread", lines: ["We're walking home. Mum says slowly.", "She's had enough of being hurried by ropes."] },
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
    voice: { letter: 26, stop: 500, comma: 130 },
    talks: [
      {
        id: "first",
        lines: [
          "Back off the stair. Not for you, not for nobody.",
          "Tally, me. I dug here. Forty seasons, coal and fire for pay.",
          "The last season, the Citadel never paid us. I came back up for it. Tally always comes back.",
        ],
      },
      {
        id: "wage",
        sets: "wageOwed",
        lines: [
          "Three hundred and twelve loads I hauled up that last season, a scuttle of coal owed for each, and fire for the long shifts.",
          "It's all written down. The paymaster wrote everything in his books, up in the Counting House.",
          "Get me that page and I'll know I'm not mad. Then I'll go home. Tally promises.",
        ],
      },
      {
        id: "lip",
        lines: [
          "Up top they say the goblins dug that hole. Goblins and me, every shovel of it. Go ask who paid.",
          "Not one step down. Count's not done.",
        ],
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
            lines: ["Smoke off the Counting House. Paper smoke. Tally knows paper smoke.", "Not one step down. Count's not done. Count's never done, now."],
          },
        ],
      },
      { when: ["warlordDead"] },
      {
        when: ["ledgerSaved"],
        area: "greyfall",
        at: { col: 39, row: 52 },
        talks: [
          {
            id: "ledger",
            gives: "Digger's Torch",
            lines: [
              "That's my mark. Three hundred and twelve. Hah! Hah! Tally's not mad.",
              "And look how deep. They wrote it down. They wrote down how deep.",
              "Here, take the torch. I'm paid. I don't need to see down there any more.",
            ],
          },
          { id: "paid", lines: ["Paid. Late. Paid."] },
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
    greet: "Close the door. The draught.",
    part: "The door, please.",
    voice: { letter: 30, stop: 400, comma: 160 },
    talks: [
      {
        id: "first",
        lines: [
          "Shut. Thank you. Every draught costs me a page.",
          "Well, this is unexpected. I don't often have visitors. I am Quill, Paymaster to the Citadel.",
          "I kept the accounts, and now the accounts keep me. Coal and fire, the goblins were paid in. I pay myself the same way.",
        ],
      },
      {
        id: "stove",
        lines: [
          "I have forty years of ledgers and one small stove, and the arithmetic of that is not in my favour.",
          "I started burning with the oldest year, in the order they were filed.",
        ],
      },
      {
        id: "cold",
        lines: [
          "The taken come to my window some nights, drawn to the stove's light.",
          "They don't knock. They used to queue for their pay just like that, and never once out of turn.",
        ],
      },
      {
        id: "ledger",
        when: "wageOwed",
        lines: [
          "A goblin wants his page, after all this? Then he wants the last season, and that one I kept back.",
          "It is the season of the Deep Cut. I could not bring myself to burn that one. Nor to read it.",
          "There. It's in your hands now. He was owed, and it would keep my stove three nights. I'll not choose for you.",
        ],
        deeds: [
          { id: "carry", label: "Carry it to Tally", sets: "ledgerSaved", lines: ["Then go. He was owed. They were all owed."] },
          {
            id: "stove",
            label: "Feed it to the stove",
            sets: "ledgerBurned",
            lines: ["...Oh. Oh, that's warm.", "Three nights, I said. I'm a paymaster. I'm rarely wrong about sums. Close the door behind you."],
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
            lines: ["Three nights warm. I'd forgotten what my fingers were for.", "The goblin stood at my window last night, in the smoke. He didn't knock either."],
          },
        ],
      },
      {
        when: ["warlordDead"],
        area: "greyfall",
        at: { col: 65, row: 18 },
        talks: [
          {
            id: "thaw",
            lines: [
              "Oh, you're back. The stove's gone out, and my ink hasn't frozen in the pot. First time in years.",
              "The last ledger went in on the coldest night. I'm sorry for that one.",
              "All that's left of the Cut's accounts is what the goblins remember, and the hole itself. Hmph. Some paymaster I was.",
            ],
          },
          {
            id: "bell",
            gives: "Stilled Bell",
            lines: [
              "One of the Stilled left this on my sill, the night before the thaw. A bell, for ringing the warm ones quiet.",
              "I have no use for quiet now. My ink is thawing. Take it, and close the door behind you.",
            ],
          },
        ],
      },
      // The thaw once the Cut's ledger went to Tally rather than the stove.
      {
        when: ["warlordDead", "ledgerSaved"],
        area: "greyfall",
        at: { col: 65, row: 18 },
        talks: [
          {
            id: "thawed",
            lines: [
              "Oh, you're back. The stove's gone out, and my ink hasn't frozen in the pot. First time in years.",
              "The Cut's ledger went out of my door in your hands. I hear the goblin laughed. I'd not have called it a funny book.",
              "All that's left of the Cut's accounts is what the goblins remember, and one page. Hmph. Some paymaster I was.",
            ],
          },
          {
            id: "bell",
            gives: "Stilled Bell",
            lines: [
              "One of the Stilled left this on my sill, the night before the thaw. A bell, for ringing the warm ones quiet.",
              "I have no use for quiet now. My ink is thawing. Take it, and close the door behind you.",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "ansel",
    name: "Ansel of the Wall",
    short: "Ansel",
    area: "burg",
    at: { col: 43, row: 89 },
    kind: "warrior",
    greet: "Look up.",
    part: "Go on. I'll keep watch. It's all I'm good for.",
    voice: { letter: 36, stop: 500, comma: 200 },
    talks: [
      {
        id: "first",
        lines: [
          "See that glint, past the clouds?",
          "That's Sunhold. Gold walls and gold roofs, up where the Grey can't reach, and not a soul in it has ever bled for any of it.",
          "I'm Ansel. Ansel of the Wall, they call me now. I was Ansel of somewhere else, before. The name's on a sword under my bed.",
        ],
      },
      { id: "gates", lines: ["When the Grey came, Sunhold shut its gates, and it never sent down one spear, or so much as a prayer."] },
      {
        id: "lift",
        lines: ["The Watch Lift only comes down. Sunhold built it so, and Sunhold decides who goes up.", "So far they've decided on nobody, and I've watched it nine winters."],
      },
      {
        id: "blue",
        lines: ["I wore that blue once. Had a band, a banner. The fire knew my name.", "Then one morning I didn't go out, and the next morning I didn't either. The banner's under the bed with the sword."],
      },
      { id: "watch", lines: ["Still here, still watching the sky city. Someone ought to.", "Go on. I'll keep watch. It's all I'm good for."] },
      {
        id: "lifted",
        when: "watchLiftOpen",
        lines: ["So you went up. Were they kind?", "I'll guess not. I've been guessing at them for years."],
      },
      {
        id: "roused",
        when: "trollKey",
        sets: "anselRoused",
        lines: [
          "You killed the bull, with that? The Ember Key's on your belt, so you must have.",
          "My sword's still under my bed, if the rust hasn't had it.",
          "Maybe I've sat long enough. I'll find out tonight if the scabbard still fits.",
        ],
      },
    ],
    later: [
      {
        when: ["anselRoused"],
        area: "greyfall",
        at: { col: 14, row: 54 },
        talks: [
          {
            id: "out",
            lines: [
              "Here I am. I said I'd come out, didn't I?",
              "I'd forgotten the smell of the Grey. Cold ash and old iron.",
              "Talk to me again and I'll go on up. So don't. Not unless you mean it.",
            ],
          },
          {
            id: "ahead",
            lines: [
              "The Warlord's Hall is up past the High City. I'll go first, this time.",
              "I ran from the last one. Let me have this one. You've had every other fight on the road here.",
            ],
            deeds: [
              { id: "aside", label: "Step aside", sets: "anselAhead", lines: ["Thank you. Give me a head start. A short one."] },
              {
                id: "road",
                label: "Stand in his road",
                sets: "anselHeld",
                lines: ["You'd stop me? You, of all of them?", "...Fine. I'll go back to my wall and watch the road for you instead. Don't make me sorry for it."],
              },
            ],
          },
        ],
      },
      // Turned back on the Ashen Approach: home on the Keep's wall before the Warlord falls.
      {
        when: ["anselRoused", "anselHeld"],
        area: "burg",
        at: { col: 43, row: 89 },
        talks: [
          {
            id: "held",
            lines: ["Back on the wall, as you wanted. Still watching the sky city. Someone ought to.", "Go on up to his hall. I'll be here when you come down. That much I can do."],
          },
        ],
      },
      {
        when: ["anselRoused", "warlordDead"],
        area: "burg",
        at: { col: 43, row: 89 },
        talks: [
          {
            id: "without",
            lines: ["You went up without me. Good.", "I'd only have been in the way. Brave, maybe, for an hour. What a bloody joke."],
          },
          {
            id: "wall",
            gives: "Ansel's Edge",
            lines: [
              "Back on the wall, you see. It's a good wall, and it's never once asked me to be brave.",
              "Brenna was holding an edge I paid for. Here, it's yours. You can make better use of it.",
              "If she asks, tell her I sent you. She'll want it in writing. Hah...",
            ],
          },
        ],
      },
      { when: ["anselAhead"], area: "greyfall", at: { col: 95, row: 27 }, dead: true },
    ],
  },
  {
    // After Dark Souls' Undead Merchant: tucked in a nook under the wall, trading through the end of the world.
    id: "mags",
    name: "Mags the Peddler",
    short: "Mags",
    area: "burg",
    at: { col: 101, row: 128 },
    kind: "pawn",
    act: "gold",
    color: "yellow",
    // Everything that is not a blade; the deeper fire only once the bull that lay on it is gone, the ship's lantern once the Warlord is.
    shop: {
      stock: [{ item: "Ember Shard" }, { item: "Smoked Haunch" }, { item: "Pine Resin" }, { item: "Prospector's Purse" }, { item: "Kindled Shard", after: "minotaur" }, { item: "Salt-Glass Lantern", flag: "warlordDead" }, { item: "Hunter's Oil" }],
      poor: "Hehe. Thy purse is light, dearie. Come back richer.",
      sold: "That was the only one, dearie. Kee hee.",
      hold: "lanternport",
    },
    greet: "Hehe. A live one.",
    greets: ["Hehe. Thou again, dearie.", "Kee hee. The Burg speaks well of thee, dearie.", "Hehe. For thee, dearie, the good shelf, and a kinder price."],
    part: "Come back with coin, dearie. As is thy wont, no?",
    voice: { letter: 28, stop: 360, comma: 150 },
    talks: [
      {
        id: "first",
        lines: [
          "Don't mind old Mags, dearie. I'm but a humble peddler.",
          "The Grey took the Burg. Not my trade, though. Nor am I so charitable as to give my wares away. Hehe.",
          "Little things for the road: a shard, a haunch, a pot of resin, one of each. Kill whatever sits in Emberwood, and I'll find thee a warmer shard. Hehe.",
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
    at: { col: 115, row: 121 },
    kind: "lancer",
    greet: "Living? Then sit a while.",
    part: "Mind the bridges.",
    voice: { letter: 32, stop: 420, comma: 180 },
    talks: [
      {
        id: "first",
        lines: [
          "Thank the fire. I am Hale, of the Watch. The barracks key's mine now. Nobody's left to hand it to.",
          "I held this square with six men. Then the bell stopped, and one by one the colour went out of them.",
        ],
      },
      { id: "creek", lines: ["You came over the creek? Then you've met the bridges' keepers."] },
      { id: "ladder", lines: ["There was a ladder down to here from the Ramparts, by the fire.", "Someone pulled it up from above, and I'd like a word with whoever it was."] },
      {
        id: "keep",
        when: "trollKey",
        lines: ["Is that the Ember Key on your belt?", "Corwin's lancers are behind the Keep Gate, if any are left. Mind the bridges."],
      },
      { id: "rest", lines: ["Sit. The fire's the one thing in the Burg that's still ours.", "I am well pleased to see you safe."] },
    ],
  },
  {
    // After Frampt: names the purpose once the Ember Bull is dead, which is the only way through the Keep Gate.
    id: "bede",
    name: "Bede the Sexton",
    short: "Bede",
    area: "burg",
    at: { col: 29, row: 108 },
    kind: "monk",
    color: "purple",
    flip: true,
    greet: "Ahh. Thou'rt come.",
    part: "Ring true, child.",
    voice: { letter: 40, stop: 540, comma: 220 },
    talks: [
      {
        id: "first",
        sets: "crownTold",
        lines: [
          "Ahh... So 'twas thee that rang it. I heard it down here, and thought, the one who rang it will come through that gate, or no one will.",
          "I am Bede, sexton of the bell above us. That warm thing in thy sack, child, is no coal. When the last king died his lords broke his crown, a piece to every hold. Thou carriest Highward's.",
          "There are four more, and every one is held by something that will not give it up. Lords, folk call them, man or beast. Thou must take each piece from the hand that holds it.",
        ],
      },
      {
        id: "why",
        lines: [
          "Why? Because the cold round the Grey Keep turns back all else, and only a whole crown is warm enough to climb into it.",
          "And why thee? The Grey hath no hold on what the tide gives back. Thou'rt warm, child, and warm thou'lt stay.",
          "Make the crown whole and carry it to the Hearth, and it may be lit again. That is the Keepers' hope, and it is all the hope I have.",
        ],
      },
      {
        id: "where",
        lines: [
          "Kingsrest buried theirs with the eldest of its wardens. Lanternport threw theirs down the Old Well, and will not say so.",
          "The Citadel's went west to the gnomes as wages, and Stiltwater sold theirs up to the sky and called it a fair weight.",
          "Every piece, child. Leave the Warlord till thou hast them all.",
        ],
      },
      { id: "barrow", when: "hornedKey", lines: ["Kingsrest's piece. I can feel it from here, child, like a hearth through a wall.", "The eldest warden kept it longer than any king would have. Let him lie now."] },
      { id: "web", when: "weaverDead", lines: ["Lanternport's piece, up out of the dark.", "Say nothing of it at Ferrow's fire. He knoweth, I'd think, and would rather not."] },
      { id: "wheel", when: "bambooDead", lines: ["The Citadel's piece, out of the gnomes' wheel.", "They will wind their lift by hand now. They were paid for it once already."] },
      { id: "sky", when: "sentinelDead", lines: ["Stiltwater's piece, back down from the sky. Sunhold sinketh a little for it.", "A fair weight, they called it. Let them weigh it now."] },
    ],
  },
  {
    // The Landing's castaway, a knight of Lanternport washed in before the wanderer on a broken leg: drawn as a lancer,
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
    voice: { letter: 34, stop: 480, comma: 200 },
    talks: [
      {
        id: "first",
        throws: "Hollis's Gaff",
        lines: [
          "...Oh. Another one off the tide. You've your colour yet, and someone home behind your eyes. Good.",
          "I am Hollis, of Lanternport's watch. A month ago I had a horse and two good legs. How I came into the water I don't ask, and I'll not ask it of you.",
          "Here, take my gaff. Only a loan, mind. The sea takes back what it lends.",
        ],
      },
      {
        id: "bell",
        lines: [
          "There's a saying on the watch I never had cause to use. What the tide gives back, it gives back for something.",
          "Up in Highward there's a bell the Keepers rang every evening of my life. One evening it stopped. Ring it, they said, and you'll know what you're for.",
          "Well. Now you know as much as I do.",
        ],
      },
      {
        id: "sack",
        lines: [
          "Still here? Turn that sack out at a fire tonight, and know what's in it before you need it.",
          "A crust at the right hour has kept better men than me on their feet.",
        ],
      },
      {
        id: "map",
        lines: [
          "Rest by a fire, and it knows you after, the way a dog knows the hand that fed it.",
          "Sit by any fire you've lit and you can go to any other. How, I couldn't tell you. The Order will have a word for it.",
        ],
      },
      {
        id: "way",
        lines: ["Somewhere along your way, the sea will take my gaff back. Don't mourn it."],
      },
      { id: "still", lines: ["You again? I've told you all I know, and a good deal of what I only guess.", "Go on. The tide's turning. Heh."] },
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
      poor: "Gold first. Fuses after.",
      sold: "One of each. Gnome work takes a winter.",
      hold: "tinker",
    },
    greet: "Mind the fuses.",
    greets: ["You again. Mind the fuses.", "The town says you're useful. Rare. Mind the fuses.", "Tinker Town owes you. Gnome price, then. Don't spread it."],
    part: "Tick, tick. Off you go.",
    voice: { letter: 22, stop: 320, comma: 110 },
    talks: [
      {
        id: "first",
        lines: [
          "No, that one. And that one. Stand on the rock, there's nothing on the rock.",
          "Nim, tinker. Powder, springs, brass. Gnome work. Finest in Aurum, and the only.",
          "Gnome work costs gold, at the old rate. The gnome-kings set it themselves, before they went up the lift with all of it.",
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
    voice: { letter: 34, stop: 520, comma: 200 },
    talks: [
      {
        id: "first",
        lines: [
          "...No. You're too tall.",
          "Moss. My Wick kept the lift, up on the wheel step, and Old Bamboo walked the wheel for him. One morning the wheel stopped, and neither came down.",
          "Have you seen him up there? A small fellow, with brass buttons all down his coat.",
        ],
      },
      {
        id: "hoist",
        lines: [
          "The Hoist was how we came home of an evening, in a basket straight down the face of the rock.",
          "It's been barred from the top since the gnolls came over the bridge. If you happen up there, lift the bar for me.",
          "Then I'll know the way down is open, if Wick should want it. Please.",
        ],
      },
      {
        id: "wait",
        lines: [
          "I sit here at the Hoist's foot, because it's where he'd come down.",
          "Wick is a careful gnome. He checks every rope twice, and he'd not leave me sitting here without a word. He'd leave a note on the basket, at the least.",
        ],
      },
      {
        id: "hoisted",
        when: "hoistOpen",
        lines: ["You lifted the bar. I heard it go, all the way down here.", "I stood up for the basket. It was only you in it."],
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
              "Wick's coat was on the wheel, brass buttons and all, and no Wick in it. He'd never have let Old Bamboo walk alone.",
              "I watched him keep the lift twenty winters. I know which rope squeals. I'll keep it till he comes back for his coat.",
            ],
          },
          {
            id: "cog",
            gives: "Wheel Cog",
            lines: [
              "This was in his coat pocket, a cog off the wheel. Old Bamboo's feet wore it bright.",
              "Wick always kept a spare. Take it. The lift turns on the new one now.",
            ],
          },
          { id: "up", lines: ["Step in, if you're going up.", "The kings won't thank you. They never thanked him."] },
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
    voice: { letter: 36, stop: 460, comma: 200 },
    talks: [
      {
        id: "first",
        lines: [
          "Hm. Off the bridge, are you? That scale's older than the boardwalks.",
          "I'm Tare. I weigh the salt that goes up to Sunhold, and the gold that comes down for it.",
          "Every sack weighs right, and every coin. It weighs right.",
        ],
      },
      {
        id: "cold",
        lines: [
          "Pick one up. Go on. Feel that?",
          "Sunhold's gold, cold as a fish. Thirty years I've held their coin, and every year it comes down cooler.",
          "It weighs right. I've weighed it twice. It isn't right.",
        ],
      },
      {
        id: "ask",
        lines: [
          "You've the look of someone who goes places. If you ever get up to the sky city, find their gold where it lies.",
          "Not to take it. Put a hand on it, and come and tell me if it's warm up there.",
          "I'd like to know, and I'll not find out. I don't go higher than my stilts.",
        ],
      },
      {
        id: "gold",
        when: "sentinelDead",
        lines: [
          "You've been up. Your hands are cold to the wrist.",
          "Cold up there too, then. Heaped to the roof, and cold. Hm.",
          "Then it isn't the coin that's gone cold. Weigh twice, then.",
        ],
      },
      {
        id: "pay",
        lines: ["Lanternport says we went over to the sky. We went over to whoever pays.", "The yellow coats keep the wreckers off the sea road, and we eat. It weighs right."],
      },
    ],
  },
];

export const talkKey = (npc: Npc, talk: Talk): string => `${npc.id}.${talk.id}`;

/**
 * What a dweller says when talked to: a remark on something new in the world once it has met the wanderer, else the
 * next unheard conversation, else the last one again.
 */
export function nextTalk(npc: Npc, heard: ReadonlySet<string>, flags: ReadonlySet<WorldFlag>): Talk {
  const talks = whereabouts(npc, flags)?.talks ?? npc.talks;
  const plain = talks.filter((t) => !t.when);
  const unheard = (t: Talk): boolean => !heard.has(talkKey(npc, t));
  if (!unheard(plain[0]!)) {
    const news = talks.find((t) => t.when && flags.has(t.when) && unheard(t));
    if (news) return news;
  }
  return plain.find(unheard) ?? plain.at(-1)!;
}

/** The deed already done at the end of `talk`, read off the flags; none while it waits on a choice. */
export function chosenDeed(talk: Talk, flags: ReadonlySet<WorldFlag>): Deed | undefined {
  return talk.deeds?.find((d) => flags.has(d.sets));
}

/** Where a dweller stands given what has happened, or null once they have moved on. */
export function whereabouts(npc: Npc, flags: ReadonlySet<WorldFlag>): Whereabouts | null {
  const s = [...(npc.later ?? [])].reverse().find((s) => s.when.every((f) => flags.has(f)));
  if (!s) return { area: npc.area, at: npc.at, flip: !!npc.flip, dead: false, talks: npc.talks };
  return s.area && s.at ? { area: s.area, at: s.at, flip: !!s.flip, dead: !!s.dead, talks: s.talks ?? [] } : null;
}
