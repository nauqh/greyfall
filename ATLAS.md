# The Atlas

Aurum and the game played on it: what Greyfall is, how it plays, then the world
as one map. The map reference is in [docs/atlas-map.md](docs/atlas-map.md).

## Direction

The standard every other choice is checked against, set 2026-12-26. Where
another doc, a screen or a line of code disagrees with it, that one changes.

**Greyfall is a top-down Soulslike told like a folk tale, in a bright toy world
going cold.**

### Four leads

One game leads each layer. Where two disagree, the higher row wins. There is no
fifth lead: any other game named in these docs lent one detail and nothing more.

| Layer | Lead | We take | We leave |
| --- | --- | --- | --- |
| 1. The world, and what a death costs | Dark Souls | Bonfires, foes that rise at a rest, gold left where you fell, shortcuts home, no travel between bonfires till well in, a keeper on each way out, lore stated and never explained | Classes, rules the game never tells you |
| 2. The blade | The First Berserker: Khazan, which comes from Nioh's line | Stamina under every act; guard, parry and dash, each the answer to something; blows read off the body; spirit earned by fighting and spent on skills won from bosses | Stances, heaps of random loot, rarity colours, gear sets |
| 3. The folk and their work | The Witcher 3 | Contracts with a trail, the bestiary, oils, the quest log, a few deeds that cost something | A hero who speaks, dialogue trees, a minimap |
| 4. The person | Kingdom Come: Deliverance II | Standing earned by what you do, gear as plain numbers on a body, folk with work to be at | Hunger, sleep, crafting |

### What that means

1. **A fight is learned, not guessed.** Every blow can be read before it lands:
   off the body, by a glint, or by lit ground. A fight asks only for keys the
   player has been taught, and what the game says about a foe is true.
2. **Warm against cold.** Fire, gold and blue cloth are warm
   ([reach.md](docs/world/reach.md), rule 14). The Grey takes colour first: what
   grows and what is worn fades towards Greyfall, where every tree is dead wood.
   The ground keeps a colour for each height, so a step always reads.
3. **Bright bodies, grave words.** The art is Tiny Swords as it comes, never
   darkened to look grim. The weight is in what happened to these people, told
   plainly and with dry humour.
4. **One of many.** The hero is one more washed ashore, not a chosen one. Nobody
   asks their name, and power is a steward and a harbourmaster.
5. **One look.** Paper, wood and ribbon, one typeface, blue key caps, a picked
   row in brown ([docs/ui/menus.md](docs/ui/menus.md)).
6. **One word per thing** ([GLOSSARY.md](GLOSSARY.md)). The player's character is
   the hero. Menus may say boss, quest, task and combo; the folk, the notes and
   the item text never do.

7. **Open roads, not an open world.** One hub, a few roads out of it from the
   start, each told of and each as dangerous as it is told, and shortcuts that
   loop home. No land is reached by one boss alone where a second road can be
   had, and no foe is weakened to make a road fair: the player turns back.
   Inside a land the same holds, after Black Myth: Wukong: the journey is one
   line, and its branches start shut, to come back and open. A branch is
   seen early, shown to be shut and told why; a boss's fall, a key, a bell or
   its far side opens it. The land's own shape, tall or wide, is free
   (`land-design.md`, "Roads, not fields").

### Adding something

Name the layer it serves and what in that lead it answers to. If it serves none,
or stands in the last column, it is not built.

War and Versus are side modes on the same engine, off the title for now. They
keep the look and the words; the leads above are the Atlas's.

## The game

The numbers are starting values, to be tuned from full runs (`/atlas/run`).

### The pitch

You come ashore under Lanternport with no name and no lord. You climb Highward,
where the sexton knows the warm thing in your sack for a piece of the old kings'
crown. Four lords hold the rest. With all five you can walk into the Grey Keep and
put an end to the Grey Warlord. One companion at a time goes with you, and every
road loops back to the bonfire in Lanternport square.

### Controls

The keys are listed once, in `apps/web/src/app/settings/controls.ts`, which the
Settings page shows. What each does in a fight, with its numbers, is in
[docs/combat.md](docs/combat.md).

- **Keys only.** The left hand walks and the right hand fights: K, O and L from
  the start, then J, U, M, P and I as bosses teach them. The mouse works the
  menus and the free camera, never the hero.
- **A pad presses the same keys** (`apps/web/src/game/pad.ts`, Xbox layout, after
  Elden Ring), so the hints on screen still name keys. Under a menu B goes back
  and the d-pad picks.
- **The camera** follows the hero, 15 rows tall.

### The hero

A knight in blue with no banner, always the Warrior: sword and shield. Before the
Landing the player picks a gift and a name, both kept for the run. The name is the
player's own; Aurum does not know it and the folk never say it. Left blank, it is
Nameless.

The gifts, one taken ashore, are goods like the merchants', never sold:

| Gift | Gives |
| --- | --- |
| Drowned Locket | +20 max health |
| Notched Whetstone | +2 attack |
| Tinder Tin | +1 ember |
| Gull-Picked Purse | +25% gold from kills |

| Stat | Start | Notes |
| --- | --- | --- |
| HP | 100 | 50, and 10 a Vigour |
| Stamina | 100 | 60, and 10 an Endurance. A swing costs 18, more for a slower blade; a dash 22; sprinting 15 a second; a blow on the shield 1.2 for each point of it. Comes back 45 a second after a second unspent, a third as fast behind the shield. At nothing, no swing or dash |
| Attack | 12 a swing | A combo of 3: the first two 0.65 s apart, the third knocks back and takes 1.1 s to recover. An edge or charm adds its attack times the weapon's swing, so a slow blade gains as much a second as a quick one |
| Embers | 3 | Each heals 40 HP, 0.4 s after the press with the shield down; a whole blow before then loses it. Refilled at a bonfire |

A foe that falls gives XP, twice its gold. The first level takes 150 XP and each
after it 15% more. A level is a point, spent on an attribute at a bonfire under
Level up. Six attributes, after the Souls games and Kingdom Come:

| Attribute | Start | Each level |
| --- | --- | --- |
| Vigour | 5 | +10 health |
| Endurance | 4 | +10 stamina |
| Strength | 2 | +2 attack |
| Agility | 2 | Swings 1.5% quicker (to 30%), a dash 0.5 stamina cheaper (to 12); +1 attack |
| Warmth | 3 | +4 healed per ember |
| Luck | 3 | +5% gold and +5% trade goods from kills |

The attack is the sword you come ashore with; any other weapon grows with
attributes of its own (`scales`). Past 20 in one attribute, each level gives half.

### The band

One companion at a time, a person met in the world, drawn in blue. Each
walks with you for a stretch of their own questline and then goes their own
way; none is hired, and none is tied to another of the folk.

A new game comes ashore alone.

| Companion | Role | Behaviour | Walks with you |
| --- | --- | --- | --- |
| Sergeant Corwin (Lancer) | Tank | Charges your target and draws aggro | From the Keep, E beside him, Take along; until the Barrow King is dead (`hornedKey`), when he stays in Barrow Field to dig out his forty |
| Wren (Archer) | Ranged | Keeps 5 tiles back and shoots | From the Lanternport butts, the same way; until the bull is dead (`trollKey`), when she stays shooting at Smoke Bluff's foot |
| A Drowned Sister (Monk) | Healer | Heals whoever is lowest below 60% within 4 tiles for 30, 8 s cooldown; never fights | Joins as soon as she is freed in the Drowned Chapel (Underwell); sent home, she waits there to be asked again |

- **1 Follow** guards the four tiles around you. Corwin intercepts the foe
  closest to you. Wren favours the closest threat within bow range before
  moving. **2 Attack** takes your last target instead, falling back to Follow
  without one. **3 Hold** sets a post. The Sister only follows or holds,
  mending in either case.
- Taking one along sends whoever walked with you home, to where their
  questline has them stand. The menu's note says who.
- When a companion's questline moves them on, they leave your side at once
  and are found at their new spot the next time you enter it.
- Who walks with whom is `band.ts` (`COMPANIONS`, `willWalk`).
- A companion who falls stays down until the next bonfire rest.
- Companions use the engine's own combat rules for stats, targeting and
  damage. A fight is the same simulation, run in real time with the hero
  inside it.

### The Souls loop

- **Bonfires.** Resting fully heals the hero and the band, refills embers, saves,
  and respawns every enemy in the area. Bosses and opened shortcuts stay as
  they are. A land has up to five bonfires, standing cold on the maps until
  the hero lights one with E, which only kindles it: the next E rests.
  After a rest you sit by the fire, as in Dark Souls: your numbers over
  the fire's list, where Travel opens the bonfires by tier and land, Level
  up holds points to raise until you accept, the Ingle takes you among the
  folk, and Leave stands you up.
- **Death.** You wake at the last bonfire you rested at. The exception is a
  boss who guards a way out, the Cinder Troll in the Ring: fall to him and you wake
  past him. Your carried gold and the XP you have toward the next level stay
  where you fell. Reach them again and they are yours; die on the way and they
  are gone. A level reached is never lost.
- **Travel** between bonfires waits on the first piece of the crown, any of the
  five, after Dark Souls' Lordvessel: until then the player walks, learns how
  the lands join, and the shortcuts are worth opening. The Ingle is the one way
  round it: any fire leads in, and Lanternport is a short walk out, so a long
  road never strands anyone. Going back out by its fire returns to the one left.
- **Three ways out of Lanternport.** Ferrow tells of them once his fire is lit,
  and the log keeps each: Highward, the Old Bridge to the coast, the Old Well.
  With the Cinder Troll dead, 14 of the 22 areas can be walked to.
- **Shortcuts.** Gates and lifts that open from one side only, such as the
  Moor Gate and the Watch Lift, or the Coffin Stair from the Graves' crest
  down toward Lanternport's fire. Opening one is permanent and turns the area
  into a loop.
- **Keys.** Keys follow Firelink's two bells, one up and one down. The Ember
  Key is Highward's own. Its steward fled into Emberwood with it when
  the Grey came, and the Ember Bull has it now. It opens the Keep Gate.
  Above it stand the bailey and the garrison (Corwin's Lancers), the Keep and
  the Watch Lift to the sky. The Grey Gate takes two other keys, one from each
  way out of Lanternport: the Barrow King's Horned Key, from Kingsrest out
  the Moor Gate, and the Weaver's Silk Key, from the Graveroad down the Old
  Well. It is locked from Kingsrest until both are carried, and opens freely from
  Greyfall's side. The Sky Bridge from Brasscrag is the other, harder way in.
- **The crown.** The Ember Bull, the Barrow King, the Weaver, Old Bamboo and the
  Sun Sentinel each hold a piece. The Grey Keep, and the Throne Stair behind
  it, stay shut until you carry all five.

### Foes

All from the Tiny Swords enemy pack. Who stands where is in the areas' table
below and in `areas.ts`; how they are fought is in
[docs/combat.md](docs/combat.md), and every number in `FOES`
(`packages/engine/src/hero.ts`).

The soldiers on Greyfall's walls are what the Grey left of the Citadel's
garrison. They keep their posts because the posts are all they remember.

Gnolls and hex shamans throw from four or five tiles away instead of closing
in. Bats, imps and bees fly, out of a short blade's reach, yours and Corwin's:
Wren's arrows, the Rampart Longsword or a skill that costs spirit bring them
down. A thrown or shot missile needs a clear line. A house, a hut, a tower, a dead
tree or the woods hide whoever stands behind them, and a thrower walks round
for a clear shot. Wren needs a clear line too.

No more than two blades press one mark at a time; the rest hold back and wait
their turn.

A foe chases as far as its leash from its post, then walks back.

The further a land lies from the shore, the harder its rank and file: their
health, blow and gold are weighed by the land, 1 on Tidewake and in
Lanternport up to 2.4 in Greyfall, so they keep pace with the levels earned on
the way. Bosses keep their own numbers (`AREA_WEIGHT` in
`packages/engine/src/hero.ts`).

### Loot and gold

- **Gold** drops from enemies where they fall. It also lies in gold stones
  (25 each, taken once) and in chests. Walk up to it to pick it up. Gold is
  the only currency, and buys goods and edges for the sword; levels come of XP.
- **Gear is numbers.** Your sprite is fixed, so what you wear changes only
  numbers, after Kingdom Come. E in the sack puts a good on or takes it off,
  and only worn ones count:
  - **3 charm slots.** The creation gifts are charms, and the Thrown Coin,
    the Stilled Bell and the Wheel Cog. A charm gained goes on if a slot is
    free.
  - **One weapon:** its attack, swing speed, reach and the attributes it grows
    with replace those of the sword you come ashore with.
  - **One coat:** health, and a weight that slows a dash (by the weight)
    and stamina coming back (by half the weight).
  - **One oil on the blade**, after The Witcher's: kept once bought, it
    lands 30% more of every blow (yours, not the band's) on one family.
    Pitch Oil (goblins) from Brenna, Hunter's Oil (beasts) from Mags, Grave
    Oil (the dead) from Jory, Salt Oil (the Grey's own) from Nim.
- **Finds**, after the Souls games: one good lies in each land from
  Emberwood on, watched by a foe and marked by a pale glow. E picks
  it up, once; none is ever sold. The list is `FINDS` in
  `packages/engine/src/finds.ts`.
- **Standing** in a hold rises with what is done for it, after Kingdom
  Come: Stranger, Known, Trusted, Honoured. Lanternport weighs its keepers
  felled (the Rampart Boar, the Stone Warden, the Ember Bull, the
  Warlord), its gates opened, the fortieth spear found, Ysolde home,
  Tobin walked back up, Ansel turned back to his wall, and every notice
  paid; Tinker Town the Hoist, Old Bamboo and Moss's lift. Its
  merchants sell 5, 10 and 20% cheaper by rank and greet warmer; a rise is
  told on the banner, and the sack keeps each hold's under Standing.
- **The bestiary** (the field menu's third page) has a page for each
  kind felled: what it is at once, its numbers (health, blow, wind-up, parry
  window, what it shrugs off) once three have fallen, a keeper of a way once.
  Its family names the oil to carry (`packages/engine/src/bestiary.ts`).
- **Brenna**, in the Chapel Ward's forge yard, sells three edges for your
  sword: the first from the start, the next once the Stone Warden falls, the last
  once the Ember Bull does. She sells the Watch Hanger and Quilted Jack, the
  Rampart Longsword once the Rampart Boar falls, and the Garrison Broadsword and
  Keeper's Mail once the Stone Warden does.

### How the code splits

- **Engine** (`packages/engine`, tested without a screen): stats, damage,
  aggro and leash, companion AI, bonfire and respawn rules, save data. Runs at
  20 ticks a second.
- **Scene** (`apps/web`): input, camera, animations, hit effects, the HUD
  (health, stamina, spirit, embers, the companion), lit ground.
- **Save:** in the browser, and copied to the account of whoever signs in at
  `/load`. One save holds opened shortcuts, keys, the spot where gold and XP
  were dropped, and the band.

### Open questions

Defaults in brackets, used until decided.

1. More companions past the first three (a Pawn who carries, a gnome who
   throws bombs): who are they, and where does each one's walk end? [None
   until written]
2. After the Warlord: a single campaign, or New Game+? [Single campaign]

## One world

`/atlas` starts the game on Tidewake. Aurum stands in three tiers on one grid:

- **The Sky:** Sunhold and the Cloudstair overhead.
- **The Surface:** eight lands on the sea.
- **The Underneath:** four lands of caverns cut from the rock below.

Within a tier, areas are joined only at named gates, the way a Souls map
joins them. Between tiers, lifts, wells, a sinkhole and a stair join them at
the same spot on the grid, so what is above a place is really above it.

The map format, terrain, buildings and tests are in [docs/atlas-map.md](docs/atlas-map.md).

## Aurum

The world and its story are told in full in [docs/world/reach.md](docs/world/reach.md),
which wins wherever this file disagrees. In short:

Under Aurum lies the Hearth, the warmth the land lives on, and every grain of
gold is a little of it. The old kings' law was to dig no deeper than a grave.
The lords of the Citadel broke it: the gnomes raised Sunhold into the sky on
warm gold, goblins dug the shafts, and the last of them, the Deep Cut, broke
into the Hearth. Stillmere drained down onto it and half put it out. The cold
that came up is the Grey. It takes colour, then name, then will; the taken
walk on by habit toward any warmth, and last of all go to stone. Fire holds it
off, salt slows it, gold pushes it back.

The Citadel's last lord ordered the Cut and wears a crown of the Hearth's own
gold, which drinks warmth from everything round him to keep one man warm. Folk
think he is the Grey. He is only the drain it runs into: kill him and the Grey
thins, the way a fever thins, and Aurum is left to bury what it lost.

Sunhold shut its gate and sent no spears, because it floats on the same gold
and will not spend it. Lanternport held, on the salt, under Highward, round one
fire. The hero comes up out of the sea cave beneath it, one of the drowned
given back warm by the Hearth's water; no text in the game says so.

## From Dark Souls

| Dark Souls | Here |
| --- | --- |
| Areas stacked over each other: Anor Londo over Blighttown, the Depths under the Burg ([TheGamer](https://www.thegamer.com/dark-souls-1-fromsoftwares-magnum-opus-of-interconnected-level-design/), [James Roha](https://medium.com/@Jamesroha/world-design-lessons-from-fromsoftware-78cadc8982df)) | Sunhold floats over Brasscrag and Greyfall; Underwell lies under the town, Graveroad under the moor, Hearthdeep under the fen |
| Firelink as the hub every road returns to | Lanternport: the Old Bridge, the Ember Gate, the Moor Gate, the Old Well down and the Watch Lift up all start in it |
| Elevators that open as shortcuts home | The Moor Gate opens from the moor; the Watch Lift opens from the sky and drops you on Highward |
| Ash Lake: a quiet wonder at the very bottom ([Medium](https://medium.com/@bramasolejm030206/preface-ec08bc1459d0)) | Hearthdeep: a still lake under the fen, stone trees, gold in the rock, and the Shell Below asleep |
| One-way drops that commit you | The Old Well and the Fen Sinkhole go down only. The Underneath has its own way back up: the Barrow Cave. |

## The tiers and areas

| Tier | Area | Who's there | Keeper |
| --- | --- | --- | --- |
| Sky | Cloudstair | drifting isles with watch posts, a lift down onto Highward | |
| Sky | Sunhold | the gnome-kings' sky city, its gate shut, yellow guard, a monastery, bees, the Throne Isle, given up to the Grey, with imps and the lords' taken guard | The Sun Sentinel |
| Surface | Stiltwater | militia in Sunhold's yellow and pay, fishing villages, turtles, sharks offshore, pirate towers | |
| Surface | Lanternport (hub) | the town on the salt: the fire square and the way through to the Ingle, the Old Well, pawns at work; skulls and gnolls among the Graves on the hill | |
| Surface | Highward | the castle over the town, ward by ward: skulls and thieves in the Burg, goblins on the Ramparts, the Belfry, the Keep that held | The Rampart Boar, the Stone Warden |
| Surface | Emberwood | a jungle over warm ground, old pines on its cooler west edge only; goblin camps, gnolls on Smoke Bluff; the Ember Hollow behind fog | The Ember Bull |
| Surface | Brasscrag | a rock that climbs in five steps to the Tinker Peak; gnomes who trade, bamboo-folk who fight, golems, the Gnome Lift up | Old Bamboo |
| Surface | Kingsrest | the old kings' moor: barrows, the dead walking their own roads, the cave down into the King's Barrow | |
| Surface | Stillmere | a drained fen: fenfolk, a chapel of the Order that prays to the Grey, the sinkhole | |
| Surface | Greyfall | the Citadel, the Grey Keep on its crown, the Warlord kept warm by his crown, the Throne Stair up | The Grey Warlord |
| Below | Tidewake (start) | the sea cave where a new game starts, notes in the tunnels that teach the keys, goblins to learn on | The Cinder Troll (in the Ring) |
| Below | The King's Barrow | the throne hall round its ring of pillars | The Barrow King |
| Below | Underwell | cisterns and pillars under the well, a crypt, spiders, a thief | |
| Below | Graveroad | tomb daises, skull guards, a dead troll's bones | The Weaver (a giant spider) |
| Below | Hearthdeep | the underground lake, stone trees, turtles, glowing gold | The Shell Below (a giant turtle) |

## Gates and lifts

```
SKY       Cloudstair ──Cloud Bridge── Sunhold
               │ Watch Lift (shortcut)       │ Gnome Lift      │ Throne Stair
SURFACE   Lanternport ...(gates as before)... Brasscrag ... Greyfall
               │ Old Well (drop)      │ Barrow Cave (lift)  │ Fen Sinkhole (drop)
BELOW     Underwell ──Cistern Run── Graveroad ──Sinking Stair── Hearthdeep
                                   King's Barrow ──King's Stair──┘
```

- **Surface gates:**
  - Open: Old Bridge, Burg Gate, the Postern (past the Stone Warden), Crag
    Stair (past the Ember Bull), Fen Causeway, Barrow Path.
  - Barred: the Ember Gate, from Lanternport's side till the Rampart Boar falls
    and Dunn lifts the bar; the Postern, from both sides while the Stone Warden
    stands; and the Sisters' Stair.
  - Shortcut: the Moor Gate, the Old Lift.
  - Locked: the Grey Gate, the Grey Keep.
  - High road: the Sky Bridge.
- **Lifts:**
  - **Both ways:** the Gnome Lift off the Tinker Peak, the Throne Stair from
    the Grey Keep, the Barrow Cave, the Shell Stair (past the Shell Below).
  - **Down only:** the Old Well and the Fen Sinkhole.
  - **Shortcut:** the Watch Lift, opened from the Steps, after which it is
    the road home.

## Area maps

Every area has its own large map (`areas.ts`, from 50 x 36 tiles for an arena to
283 x 92 for Highward), built with the same `tierBuilder`, at `/atlas/<area>`.
Areas side by side on one tier are joined into one map and walked between
(`playMapId`: the southern lowlands, the sky, the Underneath); any other exit, or
a lift or well, takes you to the next map, and the camera stays inside the one
you are on. Resting at a bonfire sits you by it, with Travel, Level up, the Ingle
and Leave: Travel opens every bonfire by tier and land, and a lit one travels
there.

Crossing between areas never leaves the page. The scene rebuilds itself as
the next map inside the same game (`travel` on its api), while the address
follows quietly (`/atlas/<area>?from=<area>`). You arrive at the exit back
the way you came, not the area's front door. Each kind of crossing has its
own cover, held while the next map is built. Walking out fades to dark
and lifts on the next map, the same veil every page change uses.
A drop closes the dark in on the hole, then the view falls onto the spot
with a jolt. A lift passes rock upward going down and cloud downward going
up. A stair into the deep closes in slowly on the stairway. The first time
you take a one-way drop, it asks first. The area's name is not announced
again when you step straight back into the area you just left.
Each crossing is drawn as the thing it is: the Old Well a ring of stones
with posts and a rope beam, the Fen Sinkhole a reed-ringed pool of black
water drawing down, a lift by its own building (the cave, the gnomes'
tower, the keep) and nothing more, and a lift standing alone a railed plank
floor. The dark hole and the white shaft of light that marked every
crossing are gone.

- `block(level, x, y, w, h)` lays out exact terraces. A castle is nested
  blocks, each with its own cliff faces. `block(1, ...)` cuts a notch back to
  the ground, as for a gatehouse.
- `stair(level, col, row, side)` puts in an authored stair. Terraces built
  from blocks only get the stairs you author, so the way up is designed.
- `span(level, x, y, w, h)` raises a bridge deck between two tables of that
  height, over water or a ravine. A deck joins tables of its own height only:
  the hills at each end keep their own stairs. Over the sea, give it
  `stair()`s at its ends. The deck takes its height's colour, the same as
  the land at its ends (a contrasting colour was tried and read as a
  stripe that did not belong to either side).
- `grove(cx, cy, rx, ry, density)` plants woods on lowland.
- **Mazes, in Emberwood alone.** Its lowland is woods unless carved open;
  every other area is built its own way (the history, below).
  `maze()` links a jittered grid of waypoints (one per 11 tiles) with a randomized depth-first tree plus a few extra links for
  loops, carves those corridors about 3 tiles wide with ragged edges, opens
  small clearings at some waypoints and a room round each district's seed
  (its `clearing`, 6 by default; Lanternport's town and fields are wider).
  Roads, buildings, fires and stairs stay clear. Woods block, so the trees
  are the walls; cliffs wall the high ground.
- After the woods, every pocket nobody can reach gets a path cut to the rest,
  all pockets in one pass and never along a cliff's face, and a pocket with
  no way out at all goes to woods whole.
- **Districts** split a big area into quarters. Each has its own name on the
  land, its own tileset colour per height (lowland first, following the
  Tiny Swords tilemap guide's advice to colour each level differently) and
  the decor style of an atlas area it borrows (`dress`). Land goes to a
  district's `box` if it has one, otherwise to the nearest seed, with borders
  bent by noise.
- How each area's map came to be, rework by rework, and the rules each one
  left behind (districts, landforms, heights, fences, roads, each land's
  own build) are in [docs/atlas-history.md](docs/atlas-history.md).

## Playing an area map

The hero stands where you arrived, and the camera holds on it 15 rows tall. It
walks at 2.8 tiles a second the way the keys point, diagonals too, sliding along
what blocks. There is no minimap: it reached barely past the view and only drew
it again. The way on is marked on the field instead, as top-down games mark what
is off screen: a gold pin with the task's icon stands over the tracked task's goal
(`wayGoal()` in `AtlasScene.ts`), and while that is out of view it rides the view's
edge with its tip aimed there. It goes once the hero is within two tiles, and
through a boss's fight.

Dev mode (`/atlas/dev/<area>`, behind `DEV_PASSWORD`) plays as the game does,
with a side panel to go to any area (grouped by land), talk to anyone from
anywhere, open any screen and set the save; V hides it with the HUD. Its free
camera (the backquote key, or "Free camera" at the top) shows the whole area map,
centred, with the wheel and drag back, and stands the hero still; it carries
across crossings.

## The folk's questline

The folk move out into Aurum as you do. Where each stands comes from
`whereabouts()` in `npcs.ts`, read from world flags, and changes only on entering
an area. The hero never speaks. Three talks end on a deed, two acts to pick
between, and the quest log keeps the roads. How it works, what sets each flag and
where every road ends is in [docs/world/questline.md](docs/world/questline.md);
the lines are in each land's own `questline.md`.

## The opening

What plays before a new game begins at Tidewake. The words are `PROLOGUE` in
`packages/engine/src/prologue.ts`, played by `ProloguePlayer.tsx`, and their why is in
[reach.md](docs/world/reach.md) and
[docs/research/prologue.md](docs/research/prologue.md). What holds of any rewrite:

- **A grave narrator over near-still pictures**, after Dark Souls: plain
  declaratives, names said with what they do and never explained, and the player
  not in it until the end.
- **Short.** The game is reached quickly, one idea to a paragraph, each opening a
  question it does not answer.
- **Read off the screen, not the page.** Mixed case, left aligned, held 360 ms a
  word, about 165 words a minute, the slow end of what the
  [BBC gives subtitles](https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/).
- **Any key moves on**, and holding Esc, Space or Enter skips to the end.
- **The camera hands over.** The tide drains off the hero, held close, the camera
  eases back to where the follow camera sits, and only then do the HUD and the
  keys come alive (`intro()` in `AtlasScene.ts`).
