// The quest log: the road to the Grey Warlord, task by task, read off what the world remembers. Each line says where
// to go in the land's own place names; docs/world/questline.md "The quest log" keeps the same list.

import { areaMap, MAPPED_AREAS, type AreaExit } from "./areas.ts";
import { AREAS, type AreaId, type Land } from "./atlas.ts";
import { NOTICES, type Notice } from "./notices.ts";
import type { WorldFlag } from "./npcs.ts";

/** A world flag, a boss's kind once slain, or a talk heard to its end as `npc.talk` (`tobin.stay`). */
export type Fact = WorldFlag | string;

/** One act a quest asks, ticked off once any of its facts holds. Said as an aim, never the foe or the place ahead of
 *  it; `icon` marks a fight or a key, else the road. `to` is where the way mark heads while it is the one on, if not the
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
      { text: "Approach the castaway", done: ["hollis.first"], to: "landing" },
      { text: "Find a way off the shore", icon: "attack", done: ["troll", "bullWon"], to: "ring" },
      { text: "Reach Lanternport", done: ["lanternportReached"] },
      { text: "Tend the harbour fire", done: ["embersGiven"] },
    ],
    title: "Ashore",
    text: "The tide left you half-drowned in the sea caves. Someone else had washed ashore before you.",
    more: [
      { after: ["hollis.first"], text: "Hollis of Lanternport's watch had broken his leg. He lent you the gaff he found in the cave." },
      { after: ["hollis.bell"], text: "Hollis asked you to ring Highward's bell for the men still waiting for the next watch." },
      { after: ["troll"], text: "The Cinder Troll fell in the Ring. Beyond it lay a boat." },
      { after: ["bullWon"], text: "The Cinder Troll put you down in the Ring, and you woke beside Lanternport's fire all the same, with no boat under you." },
      { after: ["lanternportReached"], text: "The tide had brought you to Lanternport. Smoke no longer rose from the harbour fire." },
      { after: ["ferrow.shore"], text: "Ferrow remembered the last Tidewashed drying his boots by the fire. He went east in his stocking feet." },
      { after: ["embersGiven"], text: "Ferrow had dozed off beside the fire. Once it was burning again he gave you embers to close your wounds." },
      { after: ["ferrow.goal"], text: "Ferrow says the Grey Gate, east past the moor, has two locks and two keys. Kingsrest buried one with its king. Lanternport threw the other down its own Old Well." },
      { after: ["ferrow.died"], text: "You woke beside the fire. Ferrow said you had been cold to the touch before dawn." },
    ],
    done: ["embersGiven"],
  },
  {
    id: "highward",
    to: "burg",
    land: "Highward",
    tasks: [
      { text: "Enter Highward", done: ["burgReached"], to: "burg" },
      { text: "Check on the watch at the fire", done: ["hale.first"], to: "burg" },
      { text: "Get past the Ramparts", icon: "attack", done: ["rampartBull"], to: "burg" },
      { text: "Climb towards the bell", done: ["chapelReached"], to: "burg" },
      { text: "Find a way through the Belfry", icon: "attack", done: ["stoneWarden"] },
    ],
    title: "Highward Climb",
    text: "Highward's bell once marked the change of watch. No one in Lanternport had heard it for some time.",
    more: [
      { after: ["hale.first"], text: "Hale still had the barracks key. The other six men came for it each evening, but none could answer to his name." },
      { after: ["stoneWarden"], text: "With the Stone Warden down, the Postern below the Belfry stood open." },
    ],
    after: ["ashore"],
    done: ["stoneWarden"],
  },
  {
    id: "coast",
    to: "barrowmoor",
    land: "Stiltwater",
    tasks: [
      { text: "Cross the Old Bridge", done: ["saltreachReached"], to: "saltreach" },
      { text: "Follow the shore to the fen", done: ["fenReached"], to: "fen" },
      { text: "Climb to the moor", done: ["barrowmoorReached"] },
      { text: "Find a shorter way home", done: ["moorGateOpen"] },
    ],
    title: "The Coast Road",
    text: "West of Lanternport the Old Bridge led to the coast, and the coast led round to the moor. Ferrow called it harder going than Highward.",
    more: [{ after: ["moorGateOpen"], text: "The Moor Gate was barred on the moor side. Once you had come through it, the moor was a short walk from Ferrow's fire." }],
    after: ["ferrow.ways"],
  },
  {
    id: "well",
    to: "undercroft",
    land: "Underwell",
    tasks: [
      { text: "Go down the Old Well", done: ["wellDescended"] },
      { text: "Find another way up", done: ["saltDrainOpen"] },
    ],
    title: "The Old Well",
    text: "A rope went down the Old Well, and nothing came back up it. Ferrow called it the worst of the three ways out of town.",
    more: [{ after: ["saltDrainOpen"], text: "A drain ran out of the cisterns and came up in the sea caves, behind the boat." }],
    after: ["ferrow.ways"],
  },
  {
    id: "emberKey",
    to: "emberwood",
    land: "Emberwood",
    tasks: [
      { text: "Reach the edge of the wood", done: ["emberwoodReached"], to: "emberwood" },
      { text: "Pick up the steward's trail", done: ["minotaurMet"] },
      { text: "Recover the missing key", icon: "key", done: ["minotaur"] },
      { text: "Get inside the Keep", done: ["keepReached"], to: "burg" },
      { text: "Find the keeper of the bell", done: ["bede.first"], to: "burg" },
    ],
    title: "The Ember Key",
    text: "The Keep was locked. The last anyone saw of the steward, he was running for the wood with the key on his belt.",
    more: [
      { after: ["minotaur"], text: "You found the Ember Key on the bull. The steward had carried it all the way from Highward." },
      { after: ["keepReached"], text: "The key turned in the lock. From inside the Keep came the sound of Corwin drilling his recruits." },
      { after: ["ansel.roused"], text: "Ansel of the Wall saw the key on your belt and went to look under his bed for his sword." },
      { after: ["bede.first"], text: "Bede recognised Highward's piece of the old crown among your things." },
    ],
    after: ["ashore"],
  },
  {
    id: "crown",
    to: "burg",
    land: "Highward",
    tasks: [
      { text: "Find Kingsrest's share", icon: "attack", done: ["barrowKing"], to: "barrow" },
      { text: "Trace Lanternport's share", icon: "attack", done: ["weaver"], to: "web" },
      { text: "Search for the Citadel's share", icon: "attack", done: ["oldBamboo"], to: "peak" },
      { text: "Recover Stiltwater's share", icon: "attack", done: ["sunSentinel"], to: "sunhall" },
    ],
    title: "The Broken Crown",
    text: "Bede recognised the warm piece in your sack. It came from the last king's crown. Four other holds had taken a share, and Bede believed you'd need all five to enter the Grey Keep.",
    more: [
      { after: ["bede.why"], text: "Bede believed the whole crown might give enough heat to kindle the Hearth again." },
      { after: ["fenn.rounds"], text: "At Stillmere, Fenn saw the taken get up and walk each time he fed the fire. At last he let it go out." },
      { after: ["bede.rounds"], text: "Bede had been awake on the other side of the door that night. He too had been glad of the quiet." },
      { after: ["ferrow.lid"], text: "Ferrow helped cover the Old Well. That night the taken passed the houses by." },
      { after: ["barrowKing"], text: "Kingsrest's piece lay in the King's Barrow beside the Horned Key, under the eldest of its wardens." },
      { after: ["weaver"], text: "Lanternport's piece went down the Old Well with the Silk Key, and the Weaver kept it with everything else that fell into her web. Lanternport does not talk about it." },
      { after: ["oldBamboo"], text: "The Citadel's piece was paid west to the gnomes, who set it in the Gnome Lift's wheel. The Grey came over the Sky Bridge after its warmth, and took the one who walked the wheel." },
      { after: ["sunSentinel"], text: "Stiltwater's piece went up to Sunhold for the salt, and lay in the Sun Hall's hoard behind the Sun Sentinel's shield." },
      { after: ["barrowKing", "weaver", "oldBamboo", "sunSentinel"], text: "The five pieces fit together. You could feel the heat through the cloth of your sack." },
    ],
    after: ["bede.first"],
  },
  {
    id: "hornedKey",
    to: "barrow",
    land: "Kingsrest",
    tasks: [
      { text: "Find a crossing out of town", done: ["saltreachReached"], to: "saltreach" },
      { text: "Cross the fen", done: ["fenReached"], to: "fen" },
      { text: "Reach the high ground", done: ["barrowmoorReached"], to: "barrowmoor" },
      { text: "Search the barrows for the key", icon: "key", done: ["barrowKing"] },
    ],
    title: "The Horned Key",
    text: "Highward sent forty spears to Kingsrest for the Horned Key. Nobody at the Keep could say where the search had ended.",
    more: [
      { after: ["watchman.barrows"], text: "The watchman had seen lights moving over the barrows. He kept his eyes on the wall now." },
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
      { text: "Search the Old Well", done: ["wellDescended"], to: "undercroft" },
      { text: "Explore below the cisterns", done: ["deepsReached"], to: "deeps" },
      { text: "Recover the Silk Key", icon: "key", done: ["weaver"] },
    ],
    title: "The Silk Key",
    text: "Lanternport had thrown the Silk Key down the Old Well. From the lip of the shaft there was no telling how far it had fallen.",
    more: [
      { after: ["wellDescended"], text: "Beneath the well, the cisterns ran further than the streets above them." },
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
      { text: "Open the Grey Gate", done: ["greyfallReached"], to: "greyfall" },
      { text: "Follow the taken", done: ["throneReached"] },
      { text: "Face the Warlord", icon: "attack", done: ["warlord"] },
    ],
    title: "The Grey Warlord",
    text: "The road east ended at the Grey Gate. Its two locks were set there so that no hold could open it alone.",
    more: [
      { after: ["greyfallReached"], text: "Both keys turned. For the first time in years the Grey Gate stood open." },
      { after: ["greyfallReached"], text: "Grey fell like ash over the road. The taken were climbing the crag together." },
      { after: ["ferrow.east"], text: "Ferrow offered to dry your boots. He remembered the last traveller who went east." },
      { after: ["warlord"], text: "When the Warlord fell, the taken stopped where they stood. The roads were clear enough for the families to go looking for them." },
    ],
    after: ["crown"],
    done: ["warlord"],
  },
  {
    id: "fortieth",
    to: "barrowmoor",
    land: "Kingsrest",
    tasks: [
      { text: "Find a way to open the Moor Gate", done: ["moorGateOpen"] },
      { text: "Check on the watchman", done: ["watchmanOut"], to: "harbour" },
      { text: "Look for Corwin on the moor", done: ["corwin.barrows"] },
      { text: "Stay for the count", done: ["corwin.count"] },
      { text: "See how many Corwin found", done: ["corwin.last", "corwin.forty"] },
    ],
    title: "The Fortieth Spear",
    text: "Corwin could still pick out his men by the sound of their boots, he said. He had taken forty of them onto the moor. None had come back.",
    more: [
      { after: ["watchman.open"], text: "The watchman left the bar where you dropped it." },
      { after: ["corwin.post"], text: "Corwin said he had never given the order to bar the Moor Gate." },
      { after: ["watchman.lights"], text: "On Gibbet Hill the watchman was counting lanterns. He wanted Corwin to know." },
      { after: ["corwin.barrows"], text: "With the Barrow King dead, Corwin had begun digging his men out of Barrow Field." },
      { after: ["corwin.last"], text: "Corwin had found thirty-nine. Some nights he counted himself to make up the forty." },
      { after: ["corwin.forty"], text: "The man who ran had gone back to lie with the others. Corwin had seen him run and told nobody. He gave you the banner to carry on." },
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
      { text: "Ask about the idle lift", done: ["moss.first"], to: "crags" },
      { text: "Restore the Hoist", done: ["hoistOpen"] },
      { text: "Investigate the wheel", icon: "attack", done: ["oldBamboo", "bambooDead"] },
      { text: "Return to Moss", done: ["moss.coat"] },
    ],
    title: "The Stopped Wheel",
    text: "The lift on Tinker Peak had fallen silent. Down in Tinker Town, people were still waiting for the basket.",
    more: [
      { after: ["moss.first"], text: "Moss was waiting for her husband Wick, the lift-keeper. His coat had brass buttons all the way to the chin." },
      { after: ["moss.hoisted"], text: "Moss heard the bar lift from the foot of the Hoist. She stood up before she saw who was in the basket." },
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
      { text: "Take the lift", done: ["gildedReached"], to: "gilded" },
      { text: "Search the city for the gold", icon: "attack", done: ["sunSentinel"] },
      { text: "Find a way back to Highward", done: ["watchLiftOpen"], to: "steps" },
    ],
    title: "The Sky City",
    text: "Sunhold had shut its gates in the Cold Year. For the first time in years the basket on Tinker Peak was moving again.",
    more: [
      { after: ["moss.up"], text: "Moss had never heard the kings thank Wick in twenty winters." },
      { after: ["ansel.first"], text: "From the wall Ansel could pick out the gold on Sunhold's roofs." },
      { after: ["gildedReached"], text: "Above the clouds the market was open. Porters carried sacks of Stiltwater salt in from the landing." },
      { after: ["ansel.gates"], text: "For seven nights Highward called for spears. Ansel kept supper warm for the men he thought were coming." },
      { after: ["brokenSpanDown"], text: "The planks of the Broken Span reached the Sun Steps again. Across the gap in the Fallen Quarter, the two ends of the street stood at different heights." },
      { after: ["moss.span"], text: "Moss and Wick had watched from Brasscrag as the gnomes tried to land the ward. The watch end dropped six feet while the observatory stayed where it was." },
      { after: ["ansel.lift"], text: "Ansel had watched the lift for nine winters without seeing anyone ride it up." },
      { after: ["sunSentinel"], text: "The Sentinel fell among the warm bars in the Sun Hall. As you lifted Stiltwater's piece from the heap, the floor sank a little under your feet." },
      { after: ["watchLiftOpen"], text: "You rode the Watch Lift down into the Keep. Behind you on Cloudstair lies a gold barge, wrecked short of the sky city." },
      { after: ["ansel.lifted"], text: "Ansel asked whether anyone had come out to meet you." },
    ],
    after: ["bambooDead"],
    side: true,
  },
  {
    id: "chapel",
    to: "undercroft",
    land: "Underwell",
    tasks: [
      { text: "Look for the missing sisters", done: ["sister.first"] },
      { text: "Offer the sister company", done: ["monkFreed"] },
      { text: "Check on Ysolde", done: ["ysoldeDeeper"] },
      { text: "Follow Ysolde", done: ["ysolde.clear"], to: "hollow" },
      { text: "Stay with her a little longer", done: ["ysolde.kneel", "ysolde.ash"], to: "hollow" },
    ],
    title: "The Drowned Chapel",
    text: "Ysolde lit a candle each night for every sister who had gone down to the Drowned Chapel. She was still lighting them all.",
    more: [
      { after: ["sister.first"], text: "One sister could still pick out her place by the chapel door. Ysolde had put her there because she was always late." },
      { after: ["monkFreed"], text: "She touched your hand and smelled woodsmoke on your sleeve, and now she walks with you. She has forgotten the way up." },
      { after: ["ysolde.freed"], text: "Ysolde told the sister her name. The sister wanted to know when the door would be bolted." },
      { after: ["ysoldeDeeper"], text: "Following the sister's account of warm water and gold in the rock, Ysolde went down to look for the others." },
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
      { text: "Look for Tobin below the well", done: ["tobin.nook"], to: "undercroft" },
      { text: "Continue the search with Tobin", done: ["tobin.camp"] },
      { text: "Help Tobin decide", done: ["tobin.stay"] },
    ],
    title: "Tobin's Brother",
    text: "Tobin said his brother had gone down the Old Well after a dropped coin. Now Tobin had gone down too, in spite of the rule his mother taught him.",
    more: [
      { after: ["tobin.nook"], text: "A smuggler wore the missing man's coat. He claimed he had traded for it further in." },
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
      { text: "Look for Ansel in the Grey", done: ["ansel.out"] },
      { text: "Decide whether to let him pass", done: ["anselAhead", "anselHeld"] },
      { text: "Continue up the crag", done: ["throneReached"], to: "throne" },
    ],
    title: "Ansel of the Wall",
    text: "Ansel had spent years watching the road from the wall. When he saw the Ember Key on your belt, he went to oil his sword.",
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
      { text: "Ask Wren about the woods", done: ["wren.goblins"] },
      { text: "Invite Wren along", done: ["wrenJoined"] },
      { text: "Catch up with Wren", done: ["wren.bluff"], to: "emberwood" },
    ],
    title: "Wren of the Butts",
    text: "Wren looked after the bows at the Lanternport butts. She sounded keen to let somebody else mend the targets for a while.",
    more: [
      { after: ["wren.goblins"], text: "The goblins camp behind the Northwood and go about in threes, Wren says. Shoot the one with the torch first." },
      { after: ["wrenJoined"], text: "Wren came along with her bow. For once someone else would have to mend the targets." },
      { after: ["wren.bluff"], text: "Wren had taken up a place at Smoke Bluff. The dogs came down one at a time." },
      { after: ["wren.penny"], text: "Penny had gone missing. Wren had kept her barrel and left the counting stones untouched." },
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
      { text: "Reach Sunhold", done: ["gildedReached"], to: "gilded" },
      { text: "Examine the gold", icon: "attack", done: ["sentinelDead"] },
      { text: "Bring word back to Tare", done: ["tare.gold"], to: "saltreach" },
    ],
    title: "The Cooling Gold",
    text: "For thirty years Tare had weighed Sunhold's gold. Each year it came down colder. She wanted you to feel a coin before it left the city.",
    more: [
      { after: ["tare.pay"], text: "When wreckers took her son's boat, the militia brought him home. Tare counted that in the price of the salt." },
      { after: ["sentinelDead"], text: "The bars in the Sun Hall were warm. In the open pay chest beside them every coin you tried was cold." },
      { after: ["tare.gold"], text: "Tare could send the chest back to Sunhold. The militia's wages fell due on Friday." },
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
      { text: "Get the Ember Gate open", done: ["emberGateOpen"] },
      { text: "Look for Dunn", done: ["dunn.watch"] },
      { text: "Ask about the night the gate closed", done: ["dunn.steward"] },
      { text: "Bring Dunn news of the steward", done: ["dunn.bull"] },
    ],
    title: "The Ember Gate",
    text: "Dunn was the only man left on the rota at the Ember Gate. He said he had orders to keep it barred.",
    more: [
      { after: ["dunn.orders"], text: "The orders were Dunn's own. He barred the gate the night the goblins came to the fence, and there was knocking on it after, a long while. He stood on his side and did not open." },
      { after: ["emberGateOpen"], text: "The gate stood open. Dunn had crossed into the wood." },
      { after: ["dunn.steward"], text: "Dunn of the Gate Watch found a note in the woodcutters' old camp, in the careful letters they teach at the Keep: \"They barred it with us still outside.\" The knocking at his gate that night was the steward's, and Dunn did not open." },
      { after: ["dunn.bull"], text: "When Dunn heard where you found the key, he remembered standing with both hands on the bar." },
    ],
    after: ["dunn.first"],
    side: true,
  },
  {
    id: "ledger",
    to: "greyfall",
    land: "Greyfall",
    tasks: [
      { text: "Find the paymaster", done: ["quill.first"] },
      { text: "Ask about Tally's wages", done: ["quill.ledger"] },
      { text: "Settle the account", done: ["tally.ledger", "ledgerBurned"] },
    ],
    title: "The Last Ledger",
    text: "Tally reckoned the Citadel owed him three hundred and twelve scuttles of coal. He wanted to see what the paymaster had put against his name.",
    more: [
      { after: ["tally.lip"], text: "Tally was at the winding gear when the diggers rang to come up. The cage was light. He rang back for more ore." },
      { after: ["quill.cold"], text: "The men who came up wet slept in the lord's hall until he had the gold made into a crown." },
      { after: ["ledgerSaved"], text: "Quill signed the last ledger. You carried it out with the stitching intact, as the pit store required." },
      { after: ["ledgerBurned"], text: "Quill signed the last ledger. You fed it to his stove. In the heat he could bend his fingers again." },
      { after: ["tally.smoke"], text: "Tally had seen the smoke. He was counting his loads again from memory." },
      { after: ["quill.warm"], text: "The book lasted Quill three nights. Tally came to the pay window on the last of them." },
      { after: ["tally.ledger"], text: "Three hundred and twelve loads against Tally's thumbprint. He laughed when he saw the depth in the margin and gave you his torch." },
      { after: ["quill.thaw"], text: "A woman asked Quill whether her husband had worked the last shift. The list had gone into the stove with the rest of the book." },
      { after: ["quill.thawed"], text: "Quill wanted the names from the last shift. A woman had been coming to his window every day to ask after one of the men." },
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
      { text: "Look for Penny", done: ["penny.penned"] },
      { text: "Find a way to free the prisoners", icon: "attack", done: ["warlordDead"], to: "throne" },
      { text: "Check on Penny", done: ["penny.free", "penny.mum"] },
    ],
    title: "The Gallows Yard",
    text: "Penny had slipped out of the yard where the grey men kept her mother. Now her hiding place behind the nets was empty.",
    more: [
      { after: ["penny.penned"], text: "Penny had followed close enough to put her feet down when you did. When the taken caught her, they put her in the same yard as her mother." },
      { after: ["warlordDead"], text: "The taken stopped where they stood. One still had a knot half tied." },
      { after: ["penny.home"], text: "Penny and her mother were walking home. They meant to take their time." },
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

/** Where the way mark heads for a quest: the area of the task it is on, else the quest's own. */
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
