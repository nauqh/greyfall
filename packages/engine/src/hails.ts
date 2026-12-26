// What the unnamed folk call out as the wanderer comes by: one line, over their heads, never a talk. Only the living
// have any: the taken do not look up. Every line is copied into its land's questline.md, under the same rules as a talk.

import { districtOf, savedCell, type AreaMap } from "./areas.ts";
import { shown, type AreaId, type Dweller } from "./atlas.ts";
import { FOES } from "./hero.ts";
import type { WorldFlag } from "./npcs.ts";
import { holdOf, rankIn, type Standing } from "./standing.ts";

export interface Hail {
  line: string;
  /** Only in these districts; "" for the open country between them. */
  at?: string | readonly string[];
  /** Only by these, each a trade (a dweller's `act`), a kind, a colour or two of them, "blue lancer"; "tower" for a bow up on one. */
  by?: string | readonly string[];
  /** Only while every `when` flag has happened and no `unless` flag has. */
  when?: WorldFlag | readonly WorldFlag[];
  unless?: WorldFlag | readonly WorldFlag[];
  /** Only once their hold holds the wanderer this high, an index into `RANKS`. */
  rank?: number;
}

const say = (who: Omit<Hail, "line">, ...lines: string[]): Hail[] => lines.map((line) => ({ line, ...who }));

export const HAILS: Partial<Record<AreaId, readonly Hail[]>> = {
  harbour: [
    // The morning the fire is out, and the day it is lit.
    ...say({ by: "blue", unless: "embersGiven" }, "Ferrow's fire is out. I put my coat on twice this morning.", "I put my hand in the ashes over there and they were stone cold."),
    ...say({ by: "blue", when: "embersGiven", unless: "wardenDead" }, "There was a queue for the fire this morning. Ferrow had us in turns.", "The fire's lit again! I'd got as far as packing."),
    ...say(
      { by: "blue pawn", unless: "warlordDead" },
      "I still go down every morning and look for a ship.",
      "The east lane used to keep me up at night. I'd give a lot for the noise.",
      "My soup tastes of roof now we're all on rainwater.",
      "I salt the step every night. The cat's learned to jump it.",
    ),
    // The way on, while it is still to be found.
    ...say({ by: "blue", unless: "wardenDead" }, "You've walked sand all the way up the street.", "If it's Highward you want, the gate's at the top of the town.", "There's a good smith up in the Ward, if you can get to her."),
    ...say({ by: "blue", at: ["The Northwood", "Old Town"], unless: "emberGateOpen" }, "The Ember Gate? Dunn has it, and Dunn won't open it."),
    ...say({ by: ["blue lancer", "blue warrior"], unless: "moorGateOpen" }, "The Moor Gate's bar only lifts from the moor side."),
    ...say({ by: "blue", at: ["The Lower Town", "Lookout Hill", "The Upper Town"], unless: "weaverDead" }, "There's wings down the Old Well. Take a bow with you."),
    // What the captain has changed.
    ...say({ by: "blue pawn", when: "wardenDead", unless: "warlordDead" }, "My youngest had never heard a bell. He hid under the table.", "I was up to my elbows in the wash when that bell went."),
    ...say({ by: ["blue lancer", "blue warrior", "blue archer"], when: "wardenDead", unless: "warlordDead" }, "I heard that bell and turned out with one boot on."),
    ...say({ by: "blue", when: "emberGateOpen", unless: "warlordDead" }, "My brother was out through the Ember Gate with his axe before breakfast."),
    ...say({ by: "blue", when: "moorGateOpen", unless: "warlordDead" }, "With the Moor Gate open we'll have turf to burn again."),
    ...say({ by: "blue", when: "greyfallReached", unless: "warlordDead" }, "You got in to Greyfall? Did you see my sister? She'd be the one talking."),
    ...say(
      { by: "blue pawn", when: "warlordDead" },
      "My washing dried today. I stood and watched it.",
      "The east lane's walking home and I've every pan I own on the fire.",
      "I left the step unsalted last night, and nothing came but the cat.",
    ),
    ...say({ by: "blue", when: "warlordDead" }, "There's a ship in! I went down and put my hand on it.", "Has it been this warm all morning?"),
    ...say({ at: "Lantern Point", by: "blue", when: "warlordDead" }, "They've lit the lighthouse. I'd got used to that corner being dark."),
    ...say({ at: "Lantern Point", by: "hammer", when: "warlordDead" }, "This was my aunt's door. She can't come home to it in that state."),
    ...say({ by: "blue", rank: 1, when: "embersGiven" }, "You're the one who lit the fire. There's soup at ours if you want it."),
    ...say({ by: ["blue lancer", "blue warrior"], rank: 2 }, "Go on through. The sergeant says you're to go where you like."),
    ...say({ by: "blue pawn", rank: 3 }, "My lad's carved you out of driftwood. It's nearly all helmet."),
    // The watch.
    ...say({ by: ["blue lancer", "blue warrior"], unless: "warlordDead" }, "I've challenged two sheep today. One of them answered.", "I was told to stand here. I wasn't told till when.", "If somebody knocks after dusk, have them say their name first."),
    ...say({ by: "blue lancer" }, "This was my dad's spear, and I've not grown into it yet."),
    ...say({ by: ["blue lancer", "blue warrior"], when: "warlordDead" }, "I've not been told to stand down. I'm enjoying the view."),
    ...say({ by: "blue archer" }, "I'm down to six arrows, and I know each of them by its feathers."),
    ...say({ by: "drill" }, "The sergeant shouts \"again\" in his sleep. I'm in the next bunk.", "If you're after volunteers, I've a bad arm."),
    ...say({ by: "archer", at: "The Northwood" }, "He says to hit the middle. I've been hitting the fence."),
    ...say({ by: "archer", at: "West Fields" }, "She says I pull to the left. I say it's the target."),
    ...say({ by: "blue tower" }, "I can see your footprints all the way back to the beach.", "Would you pass my supper up? It's on the bottom step."),
    ...say({ by: "tower", at: "The Burg Gate", unless: "warlordDead" }, "That's the road to Highward. I only ever see people go up it."),
    ...say({ by: "tower", at: "The Graves", unless: "moorGateOpen" }, "Most of them down there lie quiet. Watch the ones that don't."),
    // The town's work.
    ...say({ by: "fell" }, "Stand back. I've not decided which way it's falling.", "That's goblins you can hear. They start before we do."),
    ...say({ by: "dig" }, "It's soft ore, this. You could sign your name in it."),
    ...say({ by: "dig", at: "Mine Hills" }, "We only work the old face now. The other one's nailed shut."),
    ...say({ by: "fetch" }, "It used to take six of us to bring this down off the hill."),
    ...say({ by: "carry" }, "I wait for a pile to fill, and then I walk. I'm good at the waiting."),
    ...say({ by: "hammer", at: ["Lantern Point", "The Lower Town"], unless: "warlordDead" }, "I'm putting in a window. Everybody else is boarding theirs up.", "Hold this a moment? No, the other end."),
    ...say({ by: "wood" }, "I want this at the square before Ferrow's lad brings the wet."),
    ...say({ by: "blue gold" }, "It's half the weight it was. My back's not complaining."),
    ...say({ by: "blue meat" }, "It's mutton. It's been mutton since the roads shut."),
    ...say({ by: "pickaxe", at: "", unless: "warlordDead" }, "It's come up thin again, but the sheep haven't noticed.", "I had to break the frost off this row with a hammer."),
    ...say({ by: "pickaxe", at: "", when: "warlordDead" }, "The ground's gone soft. I put the pick in and nearly followed it."),
    ...say({ by: "knife" }, "Look the other way if you're fond of sheep."),
    ...say({ by: "pickaxe", at: "Lantern Point" }, "I've dug this one twice. He keeps getting out."),
    ...say({ by: "pickaxe", at: "The Graves" }, "They've all stayed put this week. I've had time to tidy."),
    ...say({ by: "monk", unless: "wardenDead" }, "The bell is late, child. 'Tis three winters late."),
    ...say({ by: "monk", when: "wardenDead", unless: "warlordDead" }, "I was halfway up the stair, child, before I knew it was the bell."),
    ...say({ by: "monk", unless: "warlordDead" }, "I say the east lane's names at dusk, child. I have them by heart."),
    // Stiltwater's folk, come over the Old Bridge.
    ...say({ by: "yellow meat" }, "Smoked eel. It was swimming on Monday."),
    ...say({ by: "yellow meat", unless: "warlordDead" }, "Everyone here asks if I've seen a ship. I came by the road."),
    ...say({ by: "yellow meat", when: "warlordDead" }, "I'd sold out before noon. That's never happened."),
    ...say({ by: "yellow lancer" }, "Every load over the bridge gets weighed. I'll let you off.", "There's nothing wrong with this bridge, whatever Lanternport says."),
  ],

  burg: [
    // Behind the Keep Gate: Corwin's boys, and the household that never went home.
    ...say({ by: ["blue lancer", "drill"], unless: "warlordDead" }, "I'm fourteen. I said sixteen.", "Feet back, the sergeant says. He hasn't said how far."),
    ...say({ by: "blue lancer", unless: "warlordDead" }, "I broke my broom handle, so they had to give me a real spear."),
    ...say({ by: "blue lancer", at: "The Keep", unless: "warlordDead" }, "There's no one in the hall. I look in on the hour."),
    ...say({ by: "blue", at: "The Keep Gate", unless: "warlordDead" }, "Three winters without a knock at that gate, and then you."),
    ...say({ by: "tower", unless: "warlordDead" }, "I watched the Burg's windows go dark from here, a street at a time."),
    ...say({ by: "tower" }, "Is that you back? I had you down for a goblin."),
    ...say({ by: "blue pawn", unless: "warlordDead" }, "The steward took the key with him and left us the cat.", "You came up through the Burg? Is the baker's still there?"),
    ...say({ by: ["blue pawn", "blue lancer", "blue archer", "tower"], unless: "sallyPortOpen" }, "There's a bar to lift on the lookout, if you want the Ramparts."),
    ...say({ by: ["blue pawn", "blue lancer", "blue archer", "tower"], when: "wardenDead", unless: "warlordDead" }, "I thought I'd dreamt that bell till I saw everyone else was up."),
    ...say({ by: "blue lancer", rank: 2 }, "We've drawn you on the barracks wall. Sorry about the nose."),
    ...say({ by: "blue knife" }, "I'm to cut for twenty, and my hands keep cutting for two hundred."),
    ...say({ by: "blue meat", at: "The Kitchen Yard" }, "Dinner for the hall. I'll be bringing it down again in an hour."),
    ...say({ by: "blue wood" }, "I've mended every stall in here. All we want now is a horse."),
    ...say({ by: "blue fell" }, "I only take the crooked ones. They're all a bit crooked now."),
    ...say({ by: "blue hammer" }, "I've made four barrels of spearheads now, for a dozen boys."),
    ...say({ by: "blue carry", at: "The Keep Gate" }, "You can't see the bunks in there for spears."),
    ...say({ by: "blue carry", at: "The Bailey" }, "The steward's house gets its barley of a Tuesday, steward or no steward."),
    ...say({ by: "monk", at: "The Bailey" }, "The forty were blessed at this door, child. I have left it on the latch."),
    ...say({ by: "monk", at: "The Bell Stair", unless: "wardenDead" }, "The bell hath a new keeper, child. It is none of ours."),
    ...say({ by: "monk", at: "The Bell Stair", when: "wardenDead" }, "Thou must speak up, child. I was standing under it."),
    ...say({ by: ["blue pawn", "blue lancer", "blue archer", "tower"], when: "warlordDead" }, "The Keep Gate's standing open and I keep going back to look at it."),
    ...say({ by: "blue pawn", when: "warlordDead" }, "They've sent bread up from the town. Soft bread."),
    ...say({ by: "blue monk", when: "warlordDead" }, "I left my gloves somewhere this morning, child. I have not missed them."),
    ...say({ by: "blue lancer", when: "warlordDead" }, "My mum's coming up to see where I've been sleeping."),
    ...say({ at: "Market Row", when: "warlordDead" }, "They've all stopped where they stood. I have to carry this round them.", "My dad's apron was still on the hook in there."),
    // The Chapel Ward: the Keepers who stayed.
    ...say({ by: "purple" }, "There were sixty of us at prayer once, child. I miss the coughing.", "Lie down in any of the cells, child. None of us sleepeth much."),
    ...say({ by: "purple", when: "wardenDead", unless: "warlordDead" }, "The bell, child! I ran to it, and I am seventy."),
    ...say({ by: "purple", when: "warlordDead" }, "They have stopped in the cloister, child. We are leading them in."),
    ...say({ by: "pickaxe", at: "The Garth" }, "This one is for whoever cometh next. I like to keep ahead."),
    ...say({ by: "purple hammer", at: "The Cell Row" }, "The door is sound, child. I mend it so that there is a noise."),
    ...say({ by: "purple hammer", at: "The Forge Yard" }, "This was a bell once. We have more need of hinges."),
    ...say({ by: "purple fell" }, "Cut it low and it cometh back. This one is on its ninth time."),
    ...say({ by: "purple dig" }, "We stop at a grave's depth, child. The rest is not ours."),
    ...say({ by: "purple wood" }, "It asketh a great deal of wood for so small a fire."),
    ...say({ by: "purple fetch", unless: "wardenDead" }, "The smith wanteth more ore. She hath never yet wanted less."),
    ...say({ by: "purple fetch", when: "wardenDead" }, "The smith took the small anvil down with her and left us the big one."),
    ...say({ by: "purple gold" }, "I take this down by the lift, child. I had forgotten the sea."),
    ...say({ by: "purple monk", at: "The Chapel" }, "Warm thy hands, child. One of us is always awake for this one."),
    ...say({ by: "purple monk", at: "The Cell Row" }, "The stair to the town is open, child. I can smell bread."),
  ],

  ingle: [
    ...say({}, "I only came in to get warm, and that was last winter.", "Is it still blowing out there? I can't hear it from here."),
    ...say({ by: ["wood", "carry", "fell"] }, "I sat down by the fire, and the next thing I knew I was fetching wood."),
    ...say({ by: "fell" }, "Edda wants a log a day from each of us. I do two. I feel the cold."),
    ...say({ by: "lancer" }, "I saluted that statue this morning. I've had worse officers."),
    ...say({ by: "monk" }, "I say a word for both sides when thou fightest, child."),
    ...say({ by: "pawn", at: "The Proving Ground" }, "I've a loaf riding on you. Mind the big one."),
    ...say({ at: "The Sunk Garden" }, "Which king was that, out in the water? They never found the head."),
    ...say({ when: "wardenDead", unless: "warlordDead" }, "It's filling up in here. I'd a whole pillar to myself last week."),
    ...say({ when: "warlordDead" }, "They say there's a ship in. I might go and look, once I'm warm."),
  ],

  emberwood: [
    ...say({ by: "gnome" }, "Warm rock. Good rock. Goblins say it's theirs.", "Nobody's come down that stair for it yet. We stack it anyway.", "Goblins hate the hammering. So we sing as well.", "Mind your great feet. That's Tuesday's pile.", "Stair's that way. Up, up, and then more up."),
    ...say({ by: "blue" }, "I've had my sleeves up since the gate. I'd forgotten I had elbows."),
    ...say({ by: "blue", unless: "trollKey" }, "Keep off the Ash Road. That's the way they carry the meat."),
    ...say({ by: "fell" }, "There was a snail living on my axe when I came back for it."),
    ...say({ by: "blue hammer" }, "There was a goblin asleep in my hut. It had made the bed.", "The goblins came through this bit. I'm using longer nails."),
    ...say({ by: ["blue wood", "blue carry"] }, "We used to float it down. Now we carry it and complain.", "Every night the goblins move my wood a foot to the left."),
  ],

  crags: [
    ...say({ by: "gnome" }, "Four thousand and six. That's what Sunhold owes me.", "Sunhold's just up there. Throw something, if you like.", "Lean on that and we'll both find out what it does.", "Big one, aren't you? Mind your head."),
    ...say({ by: "gnome", at: ["Tinker Town", "The Works", "Foothills"], unless: "hoistOpen" }, "Hoist's barred at the top. You'll be walking."),
    ...say({ at: "Tinker Town" }, "The slingers shoot at anything on the steps. It's nothing personal."),
    ...say({ at: "Tinker Town", by: "hammer", unless: "bambooDead" }, "It's a cage for the lift. Lift's stopped. Lovely cage, though."),
    ...say({ at: "Tinker Town", when: "bambooDead" }, "We wind the lift by hand now. Ask me about my shoulders."),
    ...say({ at: "Crag Gate" }, "There's a toll. I've nowhere to put it. Up you go."),
    ...say({ at: "Foothills" }, "Bees, over west. Size of your fist."),
    ...say({ at: "The Works" }, "I'd stop if he would. He says the same about me."),
    ...say({ at: "The Works", by: "hammer" }, "Big ore in, little ore out. This was my gran's hammer."),
    ...say({ at: "The Batteries" }, "Come up where I can see you. The last one was grey.", "It's loaded. Stand that side of it."),
    ...say({ at: "The Terraces" }, "Town eats, I dig. I've yet to hear a song about it."),
    ...say({ at: "The East Ridge" }, "Wind took my hat to Greyfall. They can keep it."),
    ...say({ at: "The Bridgehead" }, "Bridge is ours again. I've swept it twice."),
    ...say({ when: "hoistOpen", unless: "bambooDead" }, "The Hoist's running. My knees send their thanks."),
    ...say({ when: "bambooDead", unless: "warlordDead" }, "So Old Bamboo's dead. He had my dinner every day for nine winters."),
    ...say({ when: "warlordDead" }, "The cold's let go, they say. I've heard no word about my pay."),
    ...say({ rank: 1 }, "Town says you're all right. Town's been wrong before."),
    ...say({ rank: 3 }, "We've named a gear after you. It sticks."),
  ],

  greyfall: [
    ...say({ by: "blue", unless: "warlordDead" }, "Is the fire still lit, at home?", "I'd left a pan on the fire, the night they came.", "Keep walking. It's the ones who stop they notice.", "He's in the keep at the top. We hear the doors go."),
    ...say({ by: "blue", when: "warlordDead" }, "Which way's home? I only came this road in the dark.", "He let go of my rope and just stood there."),
    ...say({ by: "purple", unless: "warlordDead" }, "Hush, child. It is nearly quiet."),
    ...say({ by: "purple", at: "Ruined Chapel", unless: "warlordDead" }, "We ring the bell for the warm ones. It helpeth them lie down."),
    ...say({ by: "purple", at: "The Warlord's Hall", unless: "warlordDead" }, "There is nobody in that chair, child, and still they bow to it."),
    ...say({ by: "purple", when: "warlordDead" }, "It is thawing, child. We prayed so hard.", "I was warm this morning, child. I have told nobody."),
  ],

  gilded: [
    ...say({ by: "gnome" }, "You're heavier than you look. The isle felt you land.", "You came up our lift? I'd better go and oil it."),
    ...say({ by: "gnome", at: "The Gold Market" }, "It's all for sale but the floor. We need the floor."),
    ...say({ by: "gnome", at: "Foundation Works" }, "Salt in the press, gold on the salt. Mind your sleeves."),
    ...say({ by: ["yellow lancer", "yellow warrior", "yellow archer", "tower"] }, "We're to keep the gate shut. You're on the wrong side of it already.", "I heard Highward calling for six days. I was told I hadn't.", "The kings are at home. I've never seen them go out."),
    ...say({ by: "yellow pawn" }, "Is that mud? We don't get mud up here.", "We had neighbours on that side, till the Fallen Quarter went."),
    ...say({ by: "yellow", at: "The Sun Steps", unless: "sentinelDead" }, "The Sentinel has the Sun Hall. I've never known it sit down."),
    ...say({ by: "yellow", at: "The Sun Steps" }, "Mind that step. It used to be level."),
    ...say({ by: "tower", at: "Cloud Landing" }, "I'd stopped watching that bridge. I'd brought a book."),
    ...say({ by: ["drill", "yellow warrior"] }, "We drill every morning to hold a gate that's never been pushed."),
    ...say({ by: "yellow gold" }, "This is that warm to carry, I've not worn gloves in years."),
    ...say({ by: ["fetch", "yellow carry"] }, "This all goes under the floor. I'd not jump about, if I were you."),
    ...say({ by: "knife" }, "The sheep don't like it up here. They can tell."),
    ...say({ by: "yellow wood" }, "The kings won't have their grove cut, so every log comes up the lift."),
    ...say({ by: "monk" }, "We are nearer the sun than any, child, and still we need the fire."),
    ...say({ by: "monk", at: "The Sun Chapel" }, "Nobody cometh up to pray, child. They come up to look at the view."),
    ...say({ by: "monk", at: "The Bee Gardens" }, "Walk slowly, child. They know when thou'rt late for something.", "There is a bee in my sleeve, child. We have agreed to ignore each other."),
    ...say({ by: "yellow", when: "sentinelDead" }, "I felt the street drop last night. A hand's width, no more."),
    ...say({ by: ["yellow pawn", "yellow lancer", "yellow warrior", "yellow archer", "tower"], when: "warlordDead" }, "They're talking of opening the gate. Nobody can find the key."),
  ],

  steps: [
    ...say({ by: "blue" }, "Are you the relief? No. You'd have brought bread.", "I was only meant to do the one season.", "I used to be able to see over that cloud."),
    ...say({ by: "hammer", unless: "watchLiftOpen" }, "We chained that lift ourselves. I go over every link at dawn."),
    ...say({ by: "blue", at: "Watch Isle", when: "watchLiftOpen" }, "The chain's off. Half of us want to go down. We're drawing straws."),
    ...say({ at: "The Bell Isle" }, "I rang for the change of watch every dusk. I've worn through two ropes."),
    ...say({ by: "tower" }, "The toll's two gold. The last barge still owes me.", "You walked up? There used to be barges."),
    ...say({ at: "The Hermit's Rock" }, "I came up here for the quiet, child. It hath worked too well."),
    ...say({ at: "Windward Rest" }, "I air the sheets on all nine beds, in case they come back up."),
    ...say({ by: "monk", unless: "warlordDead" }, "Is it spring yet, below?"),
    ...say({ when: "warlordDead" }, "I can smell grass. It must be warmer down there."),
  ],

  undercroft: say({ by: "monk" }, "The water is rising, child. I pray a step higher each day.", "We can hear the town above us, child. They drop a great many pans.", "My sisters went on down. I said I would follow when I had finished."),

  hollow: [
    ...say({ by: "monk", unless: "shellDead" }, "Softly, child. It sleepeth.", "I got up once, to stretch. I felt I had been rude."),
    ...say({ by: "monk" }, "My knees have stopped hurting, child. I try not to think of it."),
    ...say({ by: "monk", when: "shellDead" }, "It is dead, child, and the water is still warm. I do not understand.", "My sisters are still kneeling, child. I have not liked to tell them."),
  ],

  barrowmoor: [
    // The Moor Watch, outside its own gate, and the turf-cutters after it is opened.
    ...say({ by: "tower" }, "You came in from out there? I've no one to report that to."),
    ...say({ by: "tower", unless: "warlordDead" }, "There's lanterns on the Mourners' Way again. I've stopped pointing them out."),
    ...say({ by: "blue lancer" }, "They walk past here at dusk. I say good evening. It seems rude not to."),
    ...say({ by: "blue", unless: "hornedKey" }, "Follow the lanterns and you'll come to the old king. I wouldn't."),
    ...say({ by: ["blue lancer", "blue pawn"], at: ["The Moor Gate", "The Wayshrine"] }, "There's one good pair of boots between us. It's my day tomorrow."),
    ...say({ by: "blue", at: "The Dead Mere" }, "There were lizards in our hut. We're telling people the smell's peat."),
    ...say({ by: "blue hammer", unless: "moorGateOpen" }, "That's the bar mended. It's the fourth bar."),
    ...say({ by: "blue hammer", when: "moorGateOpen" }, "You shifted my bar, didn't you? I'd only just done that one."),
    ...say({ by: "blue meat" }, "It's cold already, but they like to see it coming."),
    ...say({ by: "blue wood" }, "Firewood's easy come by out here, with every tree dead."),
    ...say({ by: "blue pickaxe" }, "It cuts lovely, after three winters' rest.", "I used to eat my dinner up that tower, before the water had it."),
    // The men in Sunhold's pay.
    ...say({ by: ["yellow dig", "yellow pickaxe"] }, "It's warm down there. You want to lie down in it.", "A grave's depth, the law says. We passed that before dinner."),
    ...say({ by: "yellow", unless: "hornedKey" }, "One of those masks put a hex on me Monday, and the pay's the same."),
    ...say({ by: "yellow lancer" }, "I'm paid to watch for the dead. They walk straight past us."),
    ...say({ by: "yellow fetch" }, "I've stopped asking whose this was."),
    ...say({ by: "yellow", when: "hornedKey", unless: "warlordDead" }, "The old king's dead and the rest still walk. I thought they'd stop."),
    ...say({ by: "yellow", at: "The Grey Road", unless: "greyfallReached" }, "I work with my back to that gate. It helps."),
    ...say({ when: "warlordDead" }, "The Grey Gate's standing open. I went up and touched it."),
  ],

  fen: [
    ...say({ by: "yellow" }, "Mind the third board. There isn't one.", "The sinkhole's under that chapel. Everything round here ends up in it."),
    ...say({ by: "yellow", unless: "warlordDead" }, "My mother used to wash in these pools, when they were warm."),
    ...say({ by: "yellow lancer" }, "That bank's the lizards' and this one's mine. We leave the middle."),
    ...say({ by: "yellow knife" }, "The eels are that slow this winter you can pick them up."),
    ...say({ by: "yellow hammer" }, "She'll float. I've not said for how long."),
    ...say({ by: "yellow", when: "warlordDead" }, "I put my hand in the pool this morning, and it's as cold as ever."),
    // The Stilled.
    ...say({ by: "purple", unless: "warlordDead" }, "Thou'rt warm, child. It will pass.", "One more bucket, and then it can rest.", "Sit down when thou'rt tired. We will not wake thee."),
    ...say({ by: "purple", when: "warlordDead" }, "The feet are still, child. It was not our doing.", "I took my bucket down, child, and forgot to pour it."),
  ],

  saltreach: [
    ...say({ by: "yellow" }, "The Grey won't cross salt. Nor will slugs."),
    ...say({ by: "yellow", unless: "warlordDead" }, "Lanternport says we sold ourselves to the sky. It still buys the salt.", "The causeway's out past the spit. Take dry socks."),
    ...say({ by: "yellow", when: "warlordDead" }, "Somebody asked me for salt to cook with. To cook with!"),
    ...say({ at: "The Fish Market" }, "They warm my coins up their sleeves now before they'll take them."),
    ...say({ at: "The Fish Market", by: "knife" }, "This one bit me. I'm charging extra for it."),
    ...say({ at: "The Saltworks", by: "fetch" }, "You'd not believe how much of this ends up in my eyebrows."),
    ...say({ at: "The Saltworks", by: "wood" }, "If the fire drops, the whole pan spoils. I've not sat down since noon."),
    ...say({ at: "The Net Lofts" }, "She's had three hulls and two keels. She's the same boat."),
    ...say({ at: ["The Wood Rest", "Old Bridge Landing", "Lighthouse Rock"], by: "wood" }, "Halfway. I always tell myself it's more than halfway."),
    ...say({ by: "gold" }, "She's weighed this load twice. I've carried it three times."),
    ...say({ by: "meat" }, "It's fresh. Some of it's still arguing."),
    ...say({ at: "Netmakers' Village", by: "knife" }, "I found a scale in my ear this morning.", "Is that rain? It had better not be rain."),
    ...say({ at: "The Eel Pens", by: "knife" }, "They know what day it is. Look at them."),
    ...say({ at: "Netmakers' Village", by: "monk" }, "I bless the boats out, child, and I count them in again."),
    ...say({ at: "Lighthouse Rock", by: "monk" }, "The light is for anyone, child. Even that lot in the cove."),
    ...say({ at: "The Militia Fort" }, "Sunhold pays on Fridays. We drill hardest on Thursdays.", "There's a low plank behind the fort. It goes where it goes."),
    ...say({ at: "The Militia Fort", by: "tower" }, "The pirates wave at me. I've orders not to wave back."),
    ...say({ at: "Gull Rock" }, "There were no lights in the cove last night. I'd sooner see lights."),
    ...say({ at: "Old Bridge Landing", by: "lancer" }, "Anything to weigh? No? You're my favourite today."),
    ...say({ at: "The Shingle Spit" }, "The lizards came up as far as that stone, so I moved the stone."),
  ],
};

/** Whether `d` is one of the unnamed living, who look up at who comes by. The taken never do. */
export const living = (d: Dweller): boolean => !FOES[d.kind] && d.color !== "black" && (!!d.color || d.kind === "gnome");

/** What `d` may call out where they stand on `map`, as things are: every line of the area's that is theirs to say. */
export function hailsOf(d: Dweller, map: AreaMap, flags: ReadonlySet<WorldFlag>, standing: readonly Standing[]): Hail[] {
  const { area } = savedCell(map, d);
  const district = districtOf(map, Math.round(d.col), Math.round(d.row))?.name ?? "";
  const rank = rankIn(standing, holdOf(area));
  const theirs = [d.act, d.perch ? "tower" : d.kind, d.color];
  const at = (h: Hail): boolean => h.at === undefined || [h.at].flat().includes(district);
  const by = (h: Hail): boolean => !h.by || [h.by].flat().some((w) => w.split(" ").every((x) => theirs.includes(x)));
  return (HAILS[area] ?? []).filter((h) => at(h) && by(h) && shown(h, flags) && (h.rank ?? 0) <= rank);
}
