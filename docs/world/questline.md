# The folk's questline

For checking. Kept by hand against `../../packages/engine/src/npcs.ts`, so the lines and places here are the ones in the game. Each land's folk and their full lines are in its folder's `questline.md` (see [README.md](README.md)).

## The Grey

The Grey is the cold that came up the Citadel's Deep Cut when the Hearth under Aurum was half put out: it takes colour, then name, then will, and the taken walk on by habit toward any warmth. Folk think the Grey Warlord is the Grey; he is only the drain it runs into, kept warm by his crown. Sunhold, the sky city, shut its gates and sent no aid. The hero comes up out of the sea cave under Lanternport with the tide, nameless and warm, and the folk measure them by what they do, not by a rank. The full canon is in [reach.md](reach.md).

## How it works

After Dark Souls, the hero never speaks. After The Witcher, a few talks end on a choice all the same: not words, but deeds (below). The one help is the quest log (below). It names no goal until Bede, in Highward's Keep, names the crown's pieces ([purpose.md](purpose.md)); from then on it shows the road to the Grey Warlord.

- **Talks.** Each talk to someone plays their next conversation, a few short pages; once all are heard the last one repeats, or a short line is said in its place ("After that" in the lands' lists). A remark marked "once ... when" plays once, after the first talk there, when its flag has happened. A named earlier talk (`afterTalk`) must also have been heard.
- **Calling out.** Folk greet you as you come up to them, again only once you have been gone three quarters of a minute, and call after you if you walk off mid-talk. A station can have its own words for both ("Here, greets you"). One already met who has something new to tell calls you over from four steps off, once a visit.
- **The unnamed.** The living look up from their work as you come by: a walker stops, a worker rests the tool. Now and then one calls out a line of their own, one at a time, twelve seconds apart at the least, the same line never twice in ten minutes, and never over a talk or with a foe near. The taken look up at nobody and say nothing. The lines are in each land's `questline.md`, under The unnamed.
- **Moving on.** Where someone stands depends on world flags. Each NPC has a home and a list of later stations; the last station whose flags have all happened wins. A station with no place means they are gone for good; a dead one lies there and says nothing.
- **Flags from talks.** Some talks set a flag when heard to the end: that is what moves a questline on.
- **Deeds.** Three talks end, on their last page, on two acts the hero can do (W/S to pick, E to do it): never a line to say, always a thing done, such as *Step aside* or *Feed it to the stove*. The deed done is the talk heard: its flag happens, any gift comes as from any talk, and they answer it. Esc (B on a pad) leaves the choice undecided, as walking off does: nothing is done, and the whole talk waits for the next time. A talk already decided is never offered again; talked to after, they give their answer once more. Under the deeds, W/S only pick; A/D still walk.
- **Gifts.** Some talks give an item when heard to the end the first time, free. Where a questline can end two ways, the same item reaches the hero either way: given by the one who lived, or sold by a merchant after the loss.
- **Stock.** A merchant's line can wait on a boss falling or on a world flag.
- **When they move.** Placement is worked out on entering an area, so someone moves between your visits, never in front of you.

## What sets each flag

| Flag | Set by |
| --- | --- |
| died | dying |
| bullWon | falling to the Cinder Troll in the Bull's Ring, which washes the hero up at Lanternport's fire |
| `<area>Reached` | entering that area (`burgReached`), kept apart from the flags for the quest log; `greyfallReached` and `lanternportReached` are flags as well |
| lanternportReached | arriving anywhere past the Bull's Ring, which is Lanternport first: by the boat, or washed up at its fire |
| wrenJoined | taking Wren along the first time, or loading a save with her walking along |
| embersGiven | lighting Lanternport's fire, which Ferrow walks you to: the embers carried from then on, none before but a gift's |
| wellDescended | arriving in Underwell |
| boarDead | the Rampart Boar (kind `rampartBull`) slain, raised on entering any area |
| emberGateOpen | hearing Dunn's **boar** talk to its end, or coming through the Ember Gate from the wood |
| moorGateOpen | coming into Lanternport through the Moor Gate |
| watchLiftOpen | riding the Watch Lift from Cloudstair into the Keep |
| greyfallReached | arriving in Greyfall |
| ladderDown | kicking the Ramparts Ladder down to the Burg |
| hoistOpen | unbarring the Hoist from the Wheel Step |
| oldQuayDown | dropping the Old Quay's plank from the Drowned Village |
| chapelWalkDown | dropping the Chapel Walk from the Chapel Mound to the Drowned Village |
| brokenSpanDown | dropping the Broken Span's planks from the Fallen Quarter |
| tollSpanDown | dropping the Toll Span's planks from the crossing's watch under Cloud Pier |
| bambooDead | Old Bamboo (kind `oldBamboo`) slain, raised on entering any area |
| trollKey | the Ember Bull (kind `minotaur`) slain, raised on entering any area: the Ember Key |
| hornedKey | the Barrow King (kind `barrowKing`) slain, raised on entering any area |
| weaverDead | the Weaver (kind `weaver`) slain, raised on entering any area |
| crownTold | hearing Bede's first talk to its end, in the Keep: the purpose named, and Ferrow's word on the Grey Gate after it |
| warlordDead | the Grey Warlord (kind `warlord`) slain, raised on entering any area |
| shellDead | the Shell Below (kind `shellBelow`) slain, raised on entering any area |
| sentinelDead | the Sun Sentinel (kind `sunSentinel`) slain, raised on entering any area |
| monkFreed | hearing the Drowned Sister's second talk to its end; the Monk joins the band at once |
| tobinDown, tobinDeeper, ysoldeDeeper, sistersStair, anselRoused, watchmanOut, pennyFollows, wageOwed | hearing a talk to its end (marked below) |
| corwinIn, wrenIn, dunnIn, tobinIn, ysoldeIn, sisterIn, pennyIn, tallyIn, quillIn, anselIn, haleIn, mossIn, tareIn | hearing the last talk of that one's own road to its end: they come to stay at the Ingle |
| anselAhead, anselHeld | Ansel's `ahead` talk: *Step aside*, or *Stand in his road* |
| ledgerSaved, ledgerBurned | Quill's `ledger` talk: *Carry it to Tally*, or *Feed it to the stove* |
| tobinStays, tobinHome | Tobin's `stay` talk: *Leave him to his counting*, or *Walk him back up* |

## At a glance

Everyone here but Ferrow and the Watchman comes to stay at the Ingle once their own road has ended, as Ends has it: heard out at their last post (the `...In` flags), Bede once the Warlord falls, and the merchants once their land's lord does (Mags once Bede has spoken, Jory at **weaverDead**, Nim at **bambooDead**). Whoever is dead, or chose to stay (Ansel gone ahead, Ysolde kneeling, Tobin with his brother, Tally unpaid), never comes to stay. Six are there from the first, any fire being a way in, and keep their post at home till then (`hearth`): Brenna, Mags, Ysolde, Corwin, Wren and Tobin.

| Who | Moved on by | Turns up | Ends |
| --- | --- | --- | --- |
| Tobin | his remark on the well, then a talk | Underwell, Smugglers' Nook; then Graveroad, Robbers' Camp | Left to his counting: stays below. Walked back up: home at the Old Well's rope. The Thrown Coin either way |
| Mother Ysolde | the sister freed, then a talk | Underwell, the Drowned Chapel; then Hearthdeep, Pilgrims' Rest | Shell Below alive: kneels over her sisters for good, gives Hollow Water, and Jory sells her candle. Shell Below dead: walks home to the Upper Town and gives the Sister's Candle |
| A Drowned Sister | her second talk | Underwell, the Drowned Chapel | Freed, walks with the hero as the Monk |
| Ansel of the Wall | his remark on the Ember Key | Greyfall, the Ashen Approach | Stood aside for: he goes ahead and dies in Greyfall's High City, and Brenna sells his edge. Stood in the road of, or the Warlord killed before his talk: back on the wall, and gives Ansel's Edge once the Warlord falls |
| Penny | her crows talk, then reaching Greyfall | Greyfall, Gallows Yard, penned with her mum | Talked to: freed in the Yard when the Warlord falls. Never talked to: stays hidden, her mum walks home. Mum's Bread either way |
| Tally | his wage talk, then the Last Ledger | Greyfall, the Pits, at the Crater's lip | Ledger carried to him: reads it, laughs, gives the Digger's Torch. Ledger burned, or the Warlord dead first: goes home unpaid, and Brenna sells the torch |
| Master Quill | Tally's wage talk | Greyfall, the High City, the Counting House | Asked after Tally's talk: puts the Last Ledger in the hero's hands, to carry or to feed his stove. Warlord dead first: the last page already burned. Gives the Stilled Bell in the thaw |
| Sergeant Corwin | the Barrow King dead | Kingsrest, Barrow Field, digging out his forty | Watchman heard out: finds the fortieth and gives the Forty's Banner. Otherwise: stops at thirty-nine |
| The Moor Watchman | his remark on the open Moor Gate | Kingsrest, Gibbet Hill, watching the lights | Lies dead in Barrow Field once the King is dead, the fortieth of Corwin's spears |
| Wren | the Ember Key | Emberwood, at Smoke Bluff's foot | Stays, shooting; remarks on Penny gone |
| Dunn of the Gate Watch | the Ember Gate opened, by him once the Rampart Boar is dead or from the wood | Emberwood, the Palisade, at the gate | Finds the steward's note, and stands the gate he barred on him |
| Brother Fenn | his remark on Bede's hope (`rounds`) | Lanternport, the Ingle, the Cloister | Points the way to the Drawn Plank and the East Bridge from Old Pines; then sits the night watch above the Ingle's fire |
| Edda of the Ingle | | | Always by the Ingle's fire; says where the road goes next |
| Hollis the Castaway | the Stone Warden dead, the bell rung | Lanternport, the Ingle, the hall's gate | Carried up from Tidewake once he has heard the bell |
| Brenna the Smith | the Stone Warden dead, the bell rung | Lanternport, the Ingle, the forge | Brings her tools down and sells the same goods there |
| Old Ferrow | the Harbour's fire lit | Lanternport, beside the fire | Walks you to the cold fire and stays by it, and remarks on the folk's news; tells of the Grey Gate once Bede has spoken |
| Bede the Sexton | the Warlord dead | Lanternport, the Ingle, the Cloister | By the Keep's fire till then; names the crown's pieces, and remarks on each one taken |
| Mags, Jory, Nim | crownTold; the Weaver dead; Old Bamboo dead | Lanternport, the Ingle: the forge, Nim by the mine | Merchants: one talk each at either post, the same stock; it is what the questlines turn up |
| Hale | the Warlord dead, his relief told | Lanternport, the Ingle, the Kings' Court | At his post in the Burg till then |
| Moss | Old Bamboo dead | Brasscrag, Tinker Peak, at the Gnome Lift's head | Keeps the lift in Wick's place; gives the Wheel Cog. Remembers the failed landing once the Broken Span is down |

## Forks

Each turns on one thing the hero does. Three are deeds, chosen at a talk's end; the rest turn on what is done or left undone in the world.

| Fork | The player's action | Outcomes |
| --- | --- | --- |
| The Fortieth Spear | hear the Watchman out after opening the Moor Gate, or don't | forty and the Forty's Banner, or thirty-nine and nothing |
| Ansel | at his `ahead` talk in Greyfall, *Step aside* or *Stand in his road*; or kill the Warlord first | dead and Ansel's Edge from Brenna for gold, or alive on his wall and the Edge free |
| The Last Ledger | at Quill's `ledger` talk, *Carry it to Tally* or *Feed it to the stove* | Tally can draw coal on the signed book and gives his torch; or Quill gets three nights of heat, Tally goes unpaid and Brenna sells the torch |
| Tobin's Brother | at Tobin's `stay` talk, *Leave him to his counting* or *Walk him back up* | Tobin below with his brother; or home at the Old Well, past its rule, and Lanternport's standing the higher. The Thrown Coin either way |
| The Clear Water | kill the Shell Below, or leave it | Ysolde home and the Sister's Candle free; or Ysolde kneeling, her Hollow Water, and the Candle from Jory for gold. Hear her kneel, then kill it, and both are had |
| The Loud Walker | talk Penny through her crows, or don't | penned in the Gallows Yard then freed, or safe at home; Mum's Bread either way |

## The quest log

The field menu's second page (`apps/web/src/app/atlas/Quests.tsx`); the list is kept in `../../packages/engine/src/quests.ts`. Each quest is a few tasks in order, after The Witcher 3's objectives: one act each, done one after another. Each task names an area to head for, or takes its quest's: the pane gives the first step of the road from where the hero stands ("From the Chapel Ward, take the Bell Stair"). A gold mark on the field points at that way out, or at the keeper once in the area: E in the pane tracks the picked one, and until one is picked the first open quest is tracked (`wayOn` routes over the ways open now). Each quest shows once its "after" has happened and is crossed out once any "done" has or once every task is; a done quest's id counts for the quests after it. It reads world flags, the kinds of bosses slain, talks heard to their end as `npc.talk`, and places reached as `<area>Reached` (`burgReached`), kept from every area entered and, for a save from before that, every area with a bonfire rested at. A task that is only a place counts as reached once a later task of its quest is done, since there is no getting past it otherwise. The task on hand is the first not done after the last done, so a talk passed by (Hale never sat with) does not hold the mark back; the log skips it too. The HUD tells a quest as it moves, after The Witcher 3's corner notice: "New quest", "Quest updated" with the task just done, and "Quest completed". The road to the Warlord is listed first, the side roads under it: a side road opens on meeting someone or reaching their land. Tasks give the immediate aim, not the solution. The log shows completed tasks and the current one only. The HUD shows the current task and briefly the one just completed. Each quest is told after The Witcher 3's journal: an opening, then paragraphs added as its facts happen, the outcome last. Each tells one person's or one place's story in the past tense, says who said what (folk may be wrong; the log only reports them), never names which way a fork will go, and leaves one question open. On the dev route J opens a board of every quest instead (`QuestMap.tsx`), each whole entry shown with the facts that tell each paragraph, ticked or crossed.

| Quest | Land | After | Done | Tasks |
| --- | --- | --- | --- | --- |
| Ashore | Tidewake | | `embersGiven` | hear out the castaway (`hollis.first`); leave the shore (`troll` slain, or `bullWon`); make it to Lanternport (`lanternportReached`); warm your hands at Ferrow's fire (`embersGiven`) |
| Highward Climb | Highward | Ashore | `stoneWarden` slain | in under the walls (`burgReached`); sit with the last of the Watch (`hale.first`); top of the Ramparts (`rampartBull`); on toward the silent bell (`chapelReached`); the way out of the Belfry (`stoneWarden`) |
| The Coast Road | Stiltwater | `ferrow.ways` | every task | over the Old Bridge (`saltreachReached`); along to the fen (`fenReached`); onto the moor (`barrowmoorReached`); home by the Moor Gate (`moorGateOpen`) |
| The Old Well | Underwell | `ferrow.ways` | every task | down the rope (`wellDescended`); the Salt Drain opened (`saltDrainOpen`) |
| The Ember Key | Emberwood | Ashore | every task | down into the wood (`emberwoodReached`); the road the steward took (`minotaurMet`, the Bull met in his hollow); what the steward ran off with (`minotaur`); what the key was cut for (`keepReached`); the sexton by the Keep's fire (`bede.first`) |
| The Broken Crown | Highward | `bede.first` | every task | Kingsrest's piece (`barrowKing`); Lanternport's (`weaver`); the Citadel's (`oldBamboo`); Stiltwater's (`sunSentinel`) |
| The Horned Key | Kingsrest | `bede.first` | `barrowKing` slain | over the water (`saltreachReached`); the causeway (`fenReached`); onto the moor (`barrowmoorReached`); the Horned Key up out of the barrow (`barrowKing`) |
| The Silk Key | Graveroad | `bede.first` | `weaver` slain | down after what Lanternport threw away (`wellDescended`); deeper than the cisterns (`deepsReached`); cut the Silk Key loose (`weaver`) |
| The Grey Warlord | Greyfall | The Broken Crown | `warlord` slain | turn both keys at the Grey Gate (`greyfallReached`); trail the taken (`throneReached`); put out what they climb toward (`warlord`) |

Side roads:

| Quest | Land | After | Done | Tasks |
| --- | --- | --- | --- | --- |
| The Fortieth Spear | Kingsrest | `minotaur` slain, `corwin.first` | `corwin.last` or `corwin.forty` | the Moor Gate's bar from the far side (`moorGateOpen`); tell its watchman (`watchmanOut`); what became of the Forty (`corwin.barrows`); the count (`corwin.count`); the last of the digging (`corwin.last` or `corwin.forty`) |
| The Stopped Wheel | Brasscrag | `minotaur` slain | `moss.coat` | ask after the lift (`moss.first`); unbar the Hoist from above (`hoistOpen`); why the wheel stopped (`oldBamboo`); word to the one who waits (`moss.coat`) |
| The Sky City | Sunhold | `bambooDead` | every task | ride the basket up (`gildedReached`); who keeps Sunhold's gold (`sunSentinel`); home by the Watch Lift (`watchLiftOpen`) |
| The Drowned Chapel | Underwell | Ashore, `ysolde.first` | `ysolde.kneel` or `ysolde.ash` | the sisters below the Old Well (`sister.first`); as the last sister asks (`monkFreed`); Ysolde sees the one found (`ysoldeDeeper`); follow her down to the warm water (`ysolde.clear`); stay with her till it is settled (`ysolde.kneel` or `ysolde.ash`) |
| Tobin's Brother | Graveroad | `wellDescended`, `tobinDown` | `tobin.stay` | catch up with Tobin (`tobin.nook`); what kept the brother below (`tobin.camp`); where Tobin goes from here (`tobin.stay`) |
| Ansel of the Wall | Greyfall | `anselRoused` | `warlordDead`, or every task | Ansel out in the Grey (`ansel.out`); what he asks of you (`anselAhead` or `anselHeld`); scale the crag (`throneReached`) |
| Wren of the Butts | Lanternport | `wren.first` | `wren.bluff`, or every task | her word on the goblins (`wren.goblins`); enlist her bow (`wrenJoined`); her new haunt (`wren.bluff`) |
| The Cooling Gold | Stiltwater | `tare.ask` | `tare.gold` | rise to the sky city (`gildedReached`); a hand on the gold where it lies (`sentinelDead`); report to the salt-weigher (`tare.gold`) |
| The Ember Gate | Emberwood | `dunn.first` | every task | the gate's bar lifted (`emberGateOpen`); Dunn at his new post (`dunn.watch`); what he found in the old camp (`dunn.steward`); where the key ended up (`dunn.bull`) |
| The Last Ledger | Greyfall | `wageOwed` | `tally.ledger`, `ledgerBurned` or `warlordDead` | the paymaster (`quill.first`); the season never paid (`quill.ledger`); Tally's account (`tally.ledger` or `ledgerBurned`) |
| The Gallows Yard | Greyfall | `pennyFollows` | `penny.free` or `penny.mum` | where Penny went (`penny.penned`); the ropes on the yard (`warlordDead`); Penny once it is over (`penny.free` or `penny.mum`) |
| The Northwood Bear (a contract) | Lanternport | taken at the Lane House (`northwoodBear.taken`) | `northwoodBear.paid` | its trail (`northwoodBear.trail`); the bear (`northwoodBear.fallen`); the gold at the Lane House (`northwoodBear.paid`) |
| The Shallows Snake (a contract) | Stillmere | taken at the Lane House (`shallowsSnake.taken`) | `shallowsSnake.paid` | its trail (`shallowsSnake.trail`); the snake (`shallowsSnake.fallen`); the gold at the Lane House (`shallowsSnake.paid`) |

Contracts sit in the same log as the folk's roads, after The Witcher 3: each taken one is a side road built from its notice (`contractQuest` in `quests.ts`), its facts the board's own (`noticeFacts` in `notices.ts`), one paragraph added for each clue read. Tracked, the compass points at the next clue, then the beast, then the Lane House door.
