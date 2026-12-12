// The quest log: the road to the Grey Warlord, task by task, read off what the world remembers. Each line says where
// to go in the land's own place names; docs/world/questline.md "The quest log" keeps the same list.

import { areaMap, MAPPED_AREAS, type AreaExit } from "./areas.ts";
import { AREAS, type AreaId, type Land } from "./atlas.ts";
import { NOTICES, type Notice } from "./notices.ts";
import type { WorldFlag } from "./npcs.ts";

/** A world flag, a boss's kind once slain, or a talk heard to its end as `npc.talk` (`tobin.stay`). */
export type Fact = WorldFlag | string;

/** One act a quest asks, ticked off once any of its facts holds. Said as an aim, never the foe or the place ahead of
 *  it; `icon` marks a fight or a key, else the road. `to` is where the compass heads while it is the one on, if not the
 *  quest's own area. */
export interface Task {
  text: string;
  done: readonly Fact[];
  icon?: "attack" | "key";
  to?: AreaId;
}

export interface Quest {
  id: string;
  title: string;
  /** The land it is done in, whose banner it carries. */
  land: Land;
  /** The area to head for. */
  to: AreaId;
  /** How it starts, in a sentence or three. */
  text: string;
  /** Told after it, after The Witcher 3's journal: each paragraph once all its facts hold, the outcomes last. */
  more?: readonly { after: readonly Fact[]; text: string }[];
  /** Shown once every one of these holds. */
  after?: readonly Fact[];
  /** Done once any one of these holds, or once every task is. */
  done?: readonly Fact[];
  /** What it takes, in order. */
  tasks: readonly Task[];
  /** Off the road to the Grey Warlord: a side road, listed after the road. */
  side?: boolean;
}

/** A contract once taken, told as a side road in the same log as the folk's, after The Witcher 3's journal: its
 *  note, then each clue as it is read, then what the note said once paid. Its facts are `noticeFacts`'. */
function contractQuest(n: Notice): Quest[] {
  const c = n.contract;
  if (!c) return [];
  return [
    {
      id: n.id,
      to: n.area,
      land: AREAS.find((a) => a.id === n.area)!.land,
      tasks: [
        { text: "Read the signs it left", done: [`${n.id}.trail`] },
        { text: `Hunt down ${c.quarry}`, icon: "attack", done: [`${n.id}.fallen`] },
        { text: "Claim your pay at the Lane House", done: [`${n.id}.paid`] },
      ],
      title: n.title,
      text: n.text,
      more: [...c.clues.map((clue, i) => ({ after: [`${n.id}.clue${i + 1}`], text: clue.text })), { after: [`${n.id}.paid`], text: c.after }],
      after: [`${n.id}.taken`],
      done: [`${n.id}.paid`],
      side: true,
    },
  ];
}

export const QUESTS: readonly Quest[] = [
  {
    id: "ashore",
    to: "harbour",
    land: "Tidewake",
    tasks: [
      { text: "Hear out the castaway on the shore", done: ["hollis.first"], to: "landing" },
      { text: "Leave the shore behind", icon: "attack", done: ["troll", "bullWon"], to: "ring" },
      { text: "Make it to Lanternport", done: ["lanternportReached"] },
      { text: "Warm your hands at Ferrow's fire", done: ["embersGiven"] },
    ],
    title: "Ashore",
    text: "The tide brought you up into the sea caves, half-drowned, and Hollis of Lanternport's watch lent you his gaff. How he came into the water himself, he would not say. Lanternport is the one hold that kept its fire, and the road to it runs past the Cinder Troll in the Bull's Ring, then on by boat.",
    more: [
      { after: ["troll"], text: "The Cinder Troll fell in the Ring, and the boat took you on to Lanternport's pier." },
      { after: ["bullWon"], text: "The Cinder Troll put you down in the Ring, and you woke beside Lanternport's fire all the same, with no boat under you." },
      { after: ["lanternportReached"], text: "Old Ferrow meets every boat at Lanternport's pier. The last one off it warmed his hands at Ferrow's fire and went east in the morning, and never came back. Nor did the one before him." },
      { after: ["embersGiven"], text: "The fire had gone cold while Ferrow dozed, and he had you light it. He spared you embers off it: burn one when you bleed, and it closes you up." },
      { after: ["ferrow.goal"], text: "Ferrow says the Grey Gate, east past the moor, has two locks and two keys. Kingsrest buried one with its king. Lanternport threw the other down its own Old Well." },
      { after: ["ferrow.died"], text: "Whatever puts you down, his fire has you back by morning. Ferrow has stopped asking how." },
    ],
    done: ["embersGiven"],
  },
  {
    id: "highward",
    to: "chapel",
    land: "Highward",
    tasks: [
      { text: "Pass in under Highward's walls", done: ["burgReached"], to: "burg" },
      { text: "Sit with the last of the Watch", done: ["hale.first"], to: "burg" },
      { text: "Win the top of the Ramparts", icon: "attack", done: ["rampartBull"], to: "burg" },
      { text: "Push on toward the silent bell", done: ["chapelReached"], to: "chapel" },
      { text: "Clear the way out of the Belfry", icon: "attack", done: ["stoneWarden"] },
    ],
    title: "Highward Climb",
    text: "Highward fell ward by ward from the outside in, and its walls still stand between Lanternport and Emberwood. From the Burg Gate the road climbs the Ramparts and the Chapel Ward to the Belfry, whose Postern lets down into Emberwood.",
    more: [
      { after: ["hale.first"], text: "Hale of the Watch held the Burg Square with six men. Then the bell stopped, and one by one the colour went out of them. He is the last of the Watch, and he still keeps its fire." },
      { after: ["stoneWarden"], text: "The Stone Warden kept the Belfry long after the bell stopped, and had gone to stone at its post. The Postern below it is open now." },
    ],
    after: ["ashore"],
    done: ["stoneWarden"],
  },
  {
    id: "emberKey",
    to: "emberwood",
    land: "Emberwood",
    tasks: [
      { text: "Get down into the wood", done: ["emberwoodReached"], to: "emberwood" },
      { text: "Take the road the steward took", done: ["minotaurMet"] },
      { text: "Recover what the steward ran off with", icon: "key", done: ["minotaur"] },
      { text: "Open what the key was cut for", done: ["keepReached"], to: "keep" },
      { text: "Hear out the sexton by the Keep's fire", done: ["bede.first"], to: "keep" },
    ],
    title: "The Ember Key",
    text: "Highward's steward barred the Keep behind him and ran with its key for the Emberwood road. A bull had him for supper, Lanternport says, and has the key still, in the Ember Hollow at the end of the Ash Road.",
    more: [
      { after: ["minotaur"], text: "The Ember Bull is dead, and the Ember Key is yours. It opens Highward's Keep Gate, off the Burg's west alley, and nothing in the east." },
      { after: ["keepReached"], text: "The Ember Key turned in the Keep Gate. Behind it Sergeant Corwin drills boys with broom handles, and Ansel of the Wall sits on the terrace, watching the sky." },
      { after: ["ansel.roused"], text: "Ansel of the Wall saw the key on your belt and went to look under his bed for his sword." },
      { after: ["bede.first"], text: "Bede, who kept the bell, had waited by the Keep's fire for whoever rang it. The warm thing the Ember Bull lay on was no coal, he said, but Highward's piece of the old kings' crown." },
    ],
    after: ["ashore"],
  },
  {
    id: "crown",
    to: "keep",
    land: "Highward",
    tasks: [
      { text: "Take Kingsrest's piece from its keeper", icon: "attack", done: ["barrowKing"], to: "barrow" },
      { text: "Take Lanternport's piece back up out of the dark", icon: "attack", done: ["weaver"], to: "web" },
      { text: "Take the Citadel's piece from the gnomes' wheel", icon: "attack", done: ["oldBamboo"], to: "peak" },
      { text: "Take Stiltwater's piece down from the sky", icon: "attack", done: ["sunSentinel"], to: "sunhall" },
    ],
    title: "The Broken Crown",
    text: "When the last king died his lords broke his crown, a piece to every hold. Bede the sexton says each piece is held now by something that will not give it up, and folk call each of them a lord. Only a whole crown, he says, is warm enough to climb into the cold round the Grey Keep.",
    more: [
      { after: ["barrowKing"], text: "Kingsrest's piece lay in the King's Barrow beside the Horned Key, under the eldest of its wardens." },
      { after: ["weaver"], text: "Lanternport's piece went down the Old Well with the Silk Key, and the Weaver kept it with everything else that fell into her web. Lanternport does not talk about it." },
      { after: ["oldBamboo"], text: "The Citadel's piece was paid west to the gnomes, who set it in the Gnome Lift's wheel. The Grey came over the Sky Bridge after its warmth, and took the one who walked the wheel." },
      { after: ["sunSentinel"], text: "Stiltwater's piece went up to Sunhold for the salt, and lay in the Sun Hall's hoard behind the Sun Sentinel's shield." },
      { after: ["barrowKing", "weaver", "oldBamboo", "sunSentinel"], text: "The crown is whole in your sack, and warm as a banked fire. Whether it lights the Hearth, as Bede hopes, no one has said." },
    ],
    after: ["bede.first"],
  },
  {
    id: "hornedKey",
    to: "barrow",
    land: "Kingsrest",
    tasks: [
      { text: "Cross the water out of Lanternport", done: ["saltreachReached"], to: "saltreach" },
      { text: "Keep to the causeway through the fen", done: ["fenReached"], to: "fen" },
      { text: "Climb up onto the moor", done: ["barrowmoorReached"], to: "barrowmoor" },
      { text: "Bring the Horned Key up out of the barrow", icon: "key", done: ["barrowKing"] },
    ],
    title: "The Horned Key",
    text: "Kingsrest buried the Horned Key in the King's Barrow, and the Barrow King will not lie down on it. Forty spears of Highward's Keep went onto the moor after it once. The road runs over the Old Bridge to Stiltwater, along the Fen Causeway to Stillmere, and up the Barrow Path onto the moor.",
    more: [
      { after: ["watchman.barrows"], text: "The Moor Watchman sees lights moving on the barrows some nights. He does not look. Looking, he says, is how it starts." },
      { after: ["barrowKing"], text: "The Barrow King fell, and the Horned Key came up out of the King's Barrow with you. Over every barrow door the old kings had it carved: dig no deeper than a grave." },
    ],
    after: ["bede.first"],
    done: ["barrowKing"],
  },
  {
    id: "silkKey",
    to: "web",
    land: "Graveroad",
    tasks: [
      { text: "Go down after what Lanternport threw away", done: ["wellDescended"], to: "undercroft" },
      { text: "Descend deeper than the cisterns", done: ["deepsReached"], to: "deeps" },
      { text: "Cut the Silk Key loose", icon: "key", done: ["weaver"] },
    ],
    title: "The Silk Key",
    text: "Lanternport threw the Silk Key down its own Old Well, so that nobody would fetch it. It fell further than anyone knew the well went, and caught in the Weaver's web in Graveroad, they say. Nobody climbs back up the Old Well; that is its rule.",
    more: [
      { after: ["wellDescended"], text: "Under the well lie cisterns, smugglers, and a dig that Lanternport does not talk about. The way on runs down into Graveroad, the old kings' grave-roads." },
      { after: ["weaver"], text: "The Weaver is dead, and the Silk Key is yours. Below her web the way goes on down, and the stones there are warm to the touch." },
    ],
    after: ["bede.first"],
    done: ["weaver"],
  },
  {
    id: "warlord",
    to: "throne",
    land: "Greyfall",
    tasks: [
      { text: "Turn both keys at the Grey Gate", done: ["greyfallReached"], to: "greyfall" },
      { text: "Trail the taken to where they climb", done: ["throneReached"] },
      { text: "Put out what the taken climb toward", icon: "attack", done: ["warlord"] },
    ],
    title: "The Grey Warlord",
    text: "Kingsrest barred the road east at the Grey Gate, on the moor's east edge, to keep the taken in. It was made to take two keys, so that no one hold could open it alone: the Horned Key and the Silk Key, turned together.",
    more: [
      { after: ["greyfallReached"], text: "The two keys turned together, and the Grey Gate opened on Greyfall for the first time since it was barred. Not everyone in Aurum will thank you for it." },
      { after: ["greyfallReached"], text: "The Grey falls like ash over Greyfall, and the Grey Warlord sits in the Grey Keep at the top of the Citadel's crag. He was the Citadel's last lord, and he still wears its crown. The taken climb toward him as if he were a fire." },
      { after: ["ferrow.east"], text: "Ferrow says you came back from the east on your own two feet. That is one more than the last one managed." },
      { after: ["warlord"], text: "The Grey Warlord fell in the Grey Keep. All across Greyfall the taken stopped where they stood, like posts, and the wind off the moor came in less cold. The Grey has thinned. It has not gone." },
    ],
    after: ["crown"],
    done: ["warlord"],
  },
  {
    id: "fortieth",
    to: "barrowmoor",
    land: "Kingsrest",
    tasks: [
      { text: "Lift the Moor Gate's bar from the far side", done: ["moorGateOpen"] },
      { text: "Tell the gate's watchman it is open", done: ["watchmanOut"], to: "harbour" },
      { text: "See what became of the Forty", done: ["corwin.barrows"] },
      { text: "Stand by Corwin for the count", done: ["corwin.count"] },
      { text: "Wait out the last of the digging", done: ["corwin.last", "corwin.forty"] },
    ],
    title: "The Fortieth Spear",
    text: "Sergeant Corwin took forty spears onto the moor after the Horned Key, and not one came back to the Keep. He drills boys with broom handles now, and keeps the count. Lanternport's Moor Gate is barred from the town's side, and its bar lifts only from the moor.",
    more: [
      { after: ["watchman.open"], text: "You lifted the Moor Gate's bar from the far side. The Moor Watchman says you have made his post pointless, and thanks you. He thinks." },
      { after: ["corwin.post"], text: "Corwin says he never ordered the Moor Gate barred. Fear gave the order." },
      { after: ["watchman.lights"], text: "The Watchman has gone out to Gibbet Hill to look at the barrow lights for himself. He asked that Corwin not be told; Corwin would want a count." },
      { after: ["corwin.barrows"], text: "With the Barrow King dead, Corwin is digging his forty out of Barrow Field, one at a time, as is proper." },
      { after: ["corwin.last"], text: "Thirty-nine. Corwin has turned every barrow on the field, and the fortieth is not in any of them. Maybe, he says, the fortieth was him." },
      { after: ["corwin.forty"], text: "Forty. The last lay among the others as if he had never left them: the one who ran the night the King came up. The Forty's banner was rolled beneath him, and Corwin gave it to you to carry further than they got." },
    ],
    after: ["minotaur", "corwin.first"],
    done: ["corwin.last", "corwin.forty"],
    side: true,
  },
  {
    id: "wheel",
    to: "peak",
    land: "Brasscrag",
    tasks: [
      { text: "Ask after the stopped lift", done: ["moss.first"], to: "crags" },
      { text: "Unbar the Hoist from above", done: ["hoistOpen"] },
      { text: "Learn why the wheel stopped", icon: "attack", done: ["oldBamboo", "bambooDead"] },
      { text: "Carry word to the one who waits", done: ["moss.coat"] },
    ],
    title: "The Stopped Wheel",
    text: "The gnomes' lift on the Tinker Peak stopped the morning its wheel stopped turning, and Old Bamboo, who walked the wheel, never came down off it. Brasscrag climbs to it from the far side of the Ember Hollow.",
    more: [
      { after: ["moss.first"], text: "Moss waits at the Hoist's foot in Tinker Town for her Wick, who kept the lift: a small gnome, with brass buttons all down his coat. He did not come down either." },
      { after: ["moss.hoisted"], text: "You lifted the Hoist's bar on the Wheel Step. Moss heard it go, all the way down, and then saw only you come down it." },
      { after: ["moss.coat"], text: "Wick's coat was on the wheel, brass buttons and all, with no Wick in it. Moss keeps the lift in his place now, till he comes back for his coat." },
    ],
    after: ["minotaur"],
    done: ["moss.coat"],
    side: true,
  },
  {
    id: "sky",
    to: "sunhall",
    land: "Sunhold",
    tasks: [
      { text: "Ride the basket up", done: ["gildedReached"], to: "gilded" },
      { text: "Find out who keeps Sunhold's gold", icon: "attack", done: ["sunSentinel"] },
      { text: "Come home by the Watch Lift", done: ["watchLiftOpen"], to: "steps" },
    ],
    title: "The Sky City",
    text: "Sunhold shut its gates in the Cold Year and sent Aurum no aid. Now the lift on the Tinker Peak turns again, and its basket goes up to the sky city.",
    more: [
      { after: ["moss.up"], text: "\"The kings won't thank you,\" Moss says. \"They never thanked him.\"" },
      { after: ["ansel.first"], text: "Ansel of the Wall watches Sunhold from the Keep's terrace. Gold walls and gold roofs, he says, and not a soul in it ever bled for any of it." },
      { after: ["gildedReached"], text: "The Watch Lift served Highward's watch posts on Cloudstair, and it only runs down. From the sky it lets down onto Highward's Keep, a way home that does not go back by the Tinker Peak." },
      { after: ["ansel.lift"], text: "Ansel says Sunhold built it to run one way, so that Sunhold decides who goes up. So far it has decided on nobody." },
      { after: ["sunSentinel"], text: "The Sun Sentinel fell in the Sun Hall, among gold heaped high enough to hold the isles up. Who it kept the gold for, nobody came out to say." },
      { after: ["watchLiftOpen"], text: "You rode the Watch Lift down into the Keep. Behind you on Cloudstair lies a gold barge, wrecked short of the sky city." },
      { after: ["ansel.lifted"], text: "Ansel asked whether they were kind up there, then would not hear the answer." },
    ],
    after: ["bambooDead"],
    side: true,
  },
  {
    id: "chapel",
    to: "undercroft",
    land: "Underwell",
    tasks: [
      { text: "Search below the Old Well for the sisters", done: ["sister.first"] },
      { text: "Do as the last sister asks", done: ["monkFreed"] },
      { text: "Let Ysolde see the one you found", done: ["ysoldeDeeper"] },
      { text: "Follow Ysolde down to the warm water", done: ["ysolde.clear"], to: "hollow" },
      { text: "Stay with Ysolde till it is settled", done: ["ysolde.kneel", "ysolde.ash"], to: "hollow" },
    ],
    title: "The Drowned Chapel",
    text: "Mother Ysolde, a Keeper of the Order, lights a candle each night in Lanternport's Upper Town. Her sisters went down to the Drowned Chapel to kneel where the stones were warm, and not one of them has come back up. The chapel lies under the Old Well, in Underwell.",
    more: [
      { after: ["sister.first"], text: "One sister still kneels in the chapel. The cold came in under the door and nibbled at them, and she can no longer remember the others' faces." },
      { after: ["monkFreed"], text: "She touched your hand and smelled woodsmoke on your sleeve, and now she walks with you. She has forgotten the way up." },
      { after: ["ysolde.freed"], text: "Ysolde came down to see where she had been, and told her her name. She will have lost it again by the next fire." },
      { after: ["ysoldeDeeper"], text: "The sister speaks in her sleep of water under all of this, warm as a banked hearth, with gold shining in the rock. The others went on down to it, and Ysolde has gone after them." },
      { after: ["ysolde.clear"], text: "At the Pilgrims' Rest the water is warm at last. Ysolde sees her sisters at the bottom, all on their knees, praying still, and will not be pulled back." },
      { after: ["ysolde.kneel"], text: "Ysolde has stopped lighting candles; there is warmth enough down there. She kneels with her sisters now, and gave you a drink of the water, warm as a hearthstone." },
      { after: ["ysolde.ash"], text: "What the sisters knelt to is dead, and nothing woke. Ysolde has gone home to the Upper Town, and gave you the candle she no longer lights." },
    ],
    after: ["ashore", "ysolde.first"],
    done: ["ysolde.kneel", "ysolde.ash"],
    side: true,
  },
  {
    id: "brother",
    to: "deeps",
    land: "Graveroad",
    tasks: [
      { text: "Catch up with Tobin under the well", done: ["tobin.nook"], to: "undercroft" },
      { text: "Discover what kept the brother below", done: ["tobin.camp"] },
      { text: "Settle where Tobin goes from here", done: ["tobin.stay"] },
    ],
    title: "Tobin's Brother",
    text: "Tobin's brother went down the Old Well after a coin he had dropped, and never came up. It must have been a fine coin, Tobin says; his brother never went to that much trouble for anything else. Now Tobin has gone down after him.",
    more: [
      { after: ["tobin.nook"], text: "In the Smugglers' Nook one of the smugglers wears his brother's coat, swapped for, he says, deeper in. Tobin's brother never swapped a thing in his life." },
      { after: ["tobinDeeper"], text: "Tobin went on through the cisterns, and asked nobody to wait for him." },
      { after: ["tobin.camp"], text: "His brother runs the Robbers' Camp in Graveroad, thin as ever and smiling. The coin was never dropped, he says. He threw it down, to see who would come after." },
      { after: ["tobinStays"], text: "Tobin stayed below, to count what his brother steals. He gave you the coin: he found it at the bottom the day he came down, and his brother never once looked for it." },
      { after: ["tobinHome"], text: "Tobin came back up with you, past the rule of the well, and gave you the coin his brother never once looked for. What he told Lanternport, he has not said." },
    ],
    after: ["wellDescended", "tobinDown"],
    done: ["tobin.stay"],
    side: true,
  },
  {
    id: "ansel",
    to: "greyfall",
    land: "Greyfall",
    tasks: [
      { text: "Look for Ansel out in the Grey", done: ["ansel.out"] },
      { text: "Weigh what Ansel asks of you", done: ["anselAhead", "anselHeld"] },
      { text: "Scale the crag", done: ["throneReached"], to: "throne" },
    ],
    title: "Ansel of the Wall",
    text: "Ansel of the Wall watched the sky city from the Keep for years and never went out. When you came back with the Ember Key, he went looking for the sword under his bed.",
    more: [
      { after: ["ansel.out"], text: "He came out as far as the Ashen Approach, and said he had forgotten the smell of the Grey: cold ash and old iron." },
      { after: ["anselAhead"], text: "He asked to go first up to the Warlord's Hall, and you stood aside. He went on alone." },
      { after: ["anselHeld"], text: "He asked to go first up to the Warlord's Hall, and you stood in his road. He went back to his wall, to watch it for you." },
      { after: ["anselAhead", "throneReached"], text: "Ansel lies in the High City, short of the Warlord's Hall." },
      { after: ["ansel.wall"], text: "Back on the wall, he gave you the edge Brenna had kept for him." },
    ],
    after: ["anselRoused"],
    done: ["warlordDead"],
    side: true,
  },
  {
    id: "wren",
    to: "harbour",
    land: "Lanternport",
    tasks: [
      { text: "Heed Wren's word on the goblins", done: ["wren.goblins"] },
      { text: "Enlist Wren's bow", done: ["wrenJoined"] },
      { text: "Drop in on Wren in her new haunt", done: ["wren.bluff"], to: "emberwood" },
    ],
    title: "Wren of the Butts",
    text: "Wren keeps the targets and the bows at the butts in Lanternport's West Fields. She says she does not miss. Much.",
    more: [
      { after: ["wren.goblins"], text: "The goblins camp behind the Northwood and go about in threes, Wren says. Shoot the one with the torch first." },
      { after: ["wrenJoined"], text: "Wren walked five paces behind you, always. If you can smell a thing, she says, you are too close to it." },
      { after: ["wren.bluff"], text: "Now the Ember Bull is dead, Wren shoots at the foot of Smoke Bluff, where the dogs come down one at a time to see what has changed. She asked that Lanternport not be told; it would want her back being useful." },
      { after: ["wren.penny"], text: "Penny is gone from behind the butts, where she used to count crows. Wren has kept her barrel for her, and sits on it." },
    ],
    after: ["wren.first"],
    done: ["wren.bluff"],
    side: true,
  },
  {
    id: "coolingGold",
    to: "sunhall",
    land: "Stiltwater",
    tasks: [
      { text: "Rise to the sky city", done: ["gildedReached"], to: "gilded" },
      { text: "Lay a hand on the gold where it lies", icon: "attack", done: ["sentinelDead"] },
      { text: "Report to the salt-weigher", done: ["tare.gold"], to: "saltreach" },
    ],
    title: "The Cooling Gold",
    text: "Tare weighs the salt Stiltwater sends up to Sunhold, and the gold that comes down for it. Every coin weighs right, she says, and every year it comes down cooler. She would like to know if it is warm where it lies.",
    more: [
      { after: ["tare.pay"], text: "Lanternport says Stiltwater went over to the sky. Tare says it went over to whoever pays." },
      { after: ["sentinelDead"], text: "The gold in the Sun Hall lies heaped to the roof, and is cold to the touch." },
      { after: ["tare.gold"], text: "Tare weighed nothing this time. It is not the coin that has gone cold, she said. She did not say what has." },
    ],
    after: ["tare.ask"],
    done: ["tare.gold"],
    side: true,
  },
  {
    id: "emberGate",
    to: "emberwood",
    land: "Emberwood",
    tasks: [
      { text: "Draw the Ember Gate's bar from the wood", done: ["emberGateOpen"] },
      { text: "Call on Dunn at his new post", done: ["dunn.watch"] },
      { text: "Coax out what Dunn found in the old camp", done: ["dunn.steward"] },
      { text: "Break it to Dunn where the key ended up", done: ["dunn.bull"] },
    ],
    title: "The Ember Gate",
    text: "Dunn of the Gate Watch keeps Lanternport's side of the Ember Gate, and it stays barred, he says. Orders. Its bar lifts only from the wood.",
    more: [
      { after: ["dunn.orders"], text: "The orders were Dunn's own. He barred the gate the night the goblins came to the fence, and there was knocking on it after, a long while. He stood on his side and did not open." },
      { after: ["emberGateOpen"], text: "The Ember Gate stands open, and Dunn has gone through to stand on the wrong side of it. The woodcutters are back at their trunks." },
      { after: ["dunn.steward"], text: "Dunn of the Gate Watch found a note in the woodcutters' old camp, in the careful letters they teach at the Keep: \"They barred it with us still outside.\" The knocking at his gate that night was the steward's, and Dunn did not open." },
      { after: ["dunn.bull"], text: "The Ember Key was on the goblins' bull. The steward got past Dunn's gate, and the goblins, and the heat, and the beast had him at the end of it. Dunn says he makes a fine watchman." },
    ],
    after: ["dunn.first"],
    side: true,
  },
  {
    id: "ledger",
    to: "greyfall",
    land: "Greyfall",
    tasks: [
      { text: "Seek out the paymaster", done: ["quill.first"] },
      { text: "Press for the season never paid", done: ["quill.ledger"] },
      { text: "Close Tally's account", done: ["tally.ledger", "ledgerBurned"] },
    ],
    title: "The Last Ledger",
    text: "Tally dug the Citadel's shafts for forty seasons, paid in coal and fire, and the last season was never paid. He came back up for it, and wants the page that says so, from the paymaster's books in the Counting House.",
    more: [
      { after: ["ledgerSaved"], text: "Master Quill had kept back one season, the season of the Deep Cut, and put it in your hands. You carried it out of his door." },
      { after: ["ledgerBurned"], text: "Master Quill had kept back one season, the season of the Deep Cut, and put it in your hands. You fed it to his stove, and it kept him warm three nights. Tally saw the smoke." },
      { after: ["tally.ledger"], text: "Tally found his mark, three hundred and twelve loads, and laughed, and gave you his torch. They had written down how deep." },
    ],
    after: ["wageOwed"],
    done: ["tally.ledger", "ledgerBurned", "warlordDead"],
    side: true,
  },
  {
    id: "penny",
    to: "greyfall",
    land: "Greyfall",
    tasks: [
      { text: "Track down where Penny went", done: ["penny.penned"] },
      { text: "Loose the ropes on the yard", icon: "attack", done: ["warlordDead"], to: "throne" },
      { text: "Visit Penny once it is over", done: ["penny.free", "penny.mum"] },
    ],
    title: "The Gallows Yard",
    text: "Penny counts crows behind the butts in Lanternport's West Fields. The grey men took her mum and the whole east lane off to Greyfall, she says, and keep them in a yard with ropes. She squeezed out under its gate. She is small, and says it is useful.",
    more: [
      { after: ["penny.penned"], text: "Penny followed you through the gate, quiet as she promised, and the grey men penned her in the Gallows Yard. It is the same yard as her mum's, so that is alright. Mostly." },
      { after: ["warlordDead"], text: "The grey ones in the yard stopped where they stood, like posts, and Penny's mum walked out between them. Penny says it twice." },
    ],
    after: ["pennyFollows"],
    done: ["penny.free", "penny.mum"],
    side: true,
  },
  ...NOTICES.flatMap(contractQuest),
];

/** The quests shown for what has happened, each told as far as it has got: the road's open ones, then the side roads', then
 *  the done. A quest's own id counts as a fact once it is done. */
export function questLog(facts: ReadonlySet<Fact>): { quest: Quest; done: boolean; tasks: boolean[]; told: string[] }[] {
  const all = new Set(facts);
  // A place on the road counts as reached, and a boss as met, once a later task is done: there is no getting past it
  // otherwise, and saves from before places were kept have not reached them.
  const ticked = (t: Quest): boolean[] => {
    const held = t.tasks.map((s) => s.done.some((f) => all.has(f)));
    return held.map((h, i) => h || (t.tasks[i]!.done.every((f) => f.endsWith("Reached") || f.endsWith("Met")) && held.slice(i + 1).some(Boolean)));
  };
  const done = (t: Quest): boolean => !!t.done?.some((f) => all.has(f)) || ticked(t).every(Boolean);
  for (const t of QUESTS) if (done(t)) all.add(t.id);
  const shown = QUESTS.filter((t) => (t.after ?? []).every((f) => all.has(f))).map((quest) => ({ quest, done: done(quest), tasks: ticked(quest), told: [quest.text, ...(quest.more ?? []).filter((m) => m.after.every((f) => all.has(f))).map((m) => m.text)] }));
  return [...shown.filter((s) => !s.done && !s.quest.side), ...shown.filter((s) => !s.done && s.quest.side), ...shown.filter((s) => s.done)];
}

/** The task a quest is on: the first not done after the last done, so one passed by (a talk never heard) does not hold
 *  the road back. -1 once every task past it is done. */
export function taskOn(tasks: readonly boolean[]): number {
  return tasks.indexOf(false, tasks.lastIndexOf(true) + 1);
}

/** Where the compass heads for a quest: the area of the task it is on, else the quest's own. */
export function heading(entry: { quest: Quest; tasks: readonly boolean[] }): AreaId {
  return entry.quest.tasks[taskOn(entry.tasks)]?.to ?? entry.quest.to;
}

/** How many of a quest's tasks the HUD shows: those up to the one it is on, after The Witcher 3's journal. */
export function tasksShown(tasks: readonly boolean[]): number {
  return taskOn(tasks) + 1 || tasks.length;
}

/** The way out of `from` that starts the shortest road to `to`, by the ways open now: a shortcut once opened, a lock once
 *  its keys are carried. A guarded way counts as open, since the road runs through its keeper. Null when there or cut off. */
export function wayOn(from: AreaId, to: AreaId, facts: ReadonlySet<Fact>): AreaExit | null {
  if (from === to) return null;
  const open = (e: AreaExit): boolean => (!e.shut || facts.has(e.shut)) && (e.keys ?? []).every((k) => facts.has(k));
  const first = new Map<AreaId, AreaExit>();
  const queue: AreaId[] = [from];
  const seen = new Set<AreaId>([from]);
  while (queue.length) {
    const at = queue.shift()!;
    if (!MAPPED_AREAS.includes(at)) continue;
    for (const e of areaMap(at).exits) {
      if (seen.has(e.to) || !open(e)) continue;
      seen.add(e.to);
      first.set(e.to, first.get(at) ?? e);
      if (e.to === to) return first.get(to)!;
      queue.push(e.to);
    }
  }
  return null;
}
