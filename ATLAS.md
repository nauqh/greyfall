# The Atlas

Aurum and the game played on it. The game comes first, the world
second, the opening last. The map reference is in
[docs/atlas-map.md](docs/atlas-map.md).

## The game

A Souls-structured action RPG. You lead a small warband through Aurum with Diablo-style control and maze maps, and Dark Souls structure:
bonfires, shortcuts, keys, bosses, and gold you drop when you die.

The world is the Atlas below: three tiers of areas joined by gates and
lifts, each area its own large map. This section is the design of the game played
on it. The numbers are starting values, to be tuned once it is playable.

### The pitch

You come ashore at Lanternport with no name and no lord. With one companion
at a time at your side you push out through Aurum, take the boss keys, open
the Grey Gate, and put an end to the thing the Grey made of the Citadel's
last lord. Every road loops back to the bonfire in Lanternport square.


### Controls

Keyboard and mouse after Dark Souls on a PC. The camera follows the hero
inside the area map.

| Input | Action |
| --- | --- |
| W A S D or the arrows | Walk the way they point, diagonals too, sliding along walls; in a merchant's menu, W and S move the pick |
| K | Attack the way the hero faces: the monster in reach nearest ahead. An Archer draws while it is held; a press made mid-swing is kept |
| O | Parry, then guard while held (Warrior, Lancer), after Sekiro. The press throws the shield out as a gold glint flashes on a blade, through to its strike (0.12 to 0.22 s, by monster; a lizard's frill and an imp's breath cannot be caught). A blade landing then does nothing, breaks its swing and leaves it open 1.4 s, its next hit from you taken 2.5 times over (a riposte). A boss's blow from the front (a bite, a swat, a bash) is caught too: no riposte, but two blows toward its stagger. Missiles are not caught. A press within 0.5 s of the last opens no window. Held, the guard: walk at your pace behind the shield, turned to the nearest monster, stamina coming back at a third the speed; a blow from the front lets a fifth through and costs 1.2 stamina a point of it. Space rolls straight out of it |
| L | Strong attack (Warrior, Lancer), after the Souls games' heavy: a longer swing at twice a swing's weight, with a longer recovery, committed once begun, for 1.6 times a swing's stamina. A blow taken while it winds up does not stop it. It breaks any wind-up, a gnoll's or a lizard's too, and knocks back; on a boss it breaks nothing but counts two blows toward its stagger. Pressed within 0.8 s of a blow held on the shield it is a guard counter, after Elden Ring: it lands in half the time and counts three blows toward a stagger. The shield is down until it lands |
| Space (tap) | Roll the way you walk, or backstep standing still: nothing lands during it, costs stamina. Pressed within 0.2 s of a blow landing, or with a missile, a charge or a wave passing through it, the blow is evaded: the stamina comes back and your next hit within 2 s lands 1.5 times over. Every class has it |
| Space (hold, moving) | Sprint, draining stamina |
| E | Interact: talk and turn the page, light or rest at a bonfire, traverse the clouds at a way out (or ride the lift, or drop) |
| R | Burn an ember |
| 1 | Band: Follow (stay close, defend the hero) |
| 2 | Band: Attack the monster you last struck |
| 3 | Band: Hold here (guard the spot) |
| Tab | The sack: your numbers and the goods kept, beside play without pausing it. Told once, with the first good. A touch screen gets a Sack button instead |

A standard gamepad (Xbox layout) plays too, after Elden Ring on a pad. It
presses the keys above (`apps/web/src/game/pad.ts`), so the on-screen hints
still name keys. B and the d-pad change under a menu: a talk, a bonfire, a
merchant, the notice board, the pause screen or the task log. The sack sits
beside play, so B still rolls there.

A boss struck often enough staggers (`BossKit.stagger`): it stands open 2 s and your
first hit on it lands 2.5 times over. The thin gold bar under its health shows how
near that is.

| Pad | In play | Under a menu |
| --- | --- | --- |
| Left stick | Walk (W A S D) | Pick (W A S D) |
| D-pad | Up: band Follow (1), right: Attack (2), down: Hold (3) | Pick (W A S D) |
| A | Interact (E) | Choose, turn the page (E) |
| B | Roll on a tap, sprint held (Space) | Back (Esc) |
| X | Burn an ember (R) | |
| Y | The task log (J) | Close the task log (J) |
| RB | Attack (K) | |
| LB or LT | Parry, hold to guard (O) | |
| RT | Strong attack (L) | |
| View | The sack (Tab) | The sack (Tab) |
| Menu | Pause and settings (Esc) | Back (Esc) |

### The hero

A knight in blue, with no banner. On the prologue's black before the
Landing, after Dark Souls' character creation, the player picks a class, a
gift and a name, all kept for the run. The name is the player's own; Aurum
does not know it, and the folk still never say it. Blank, it is
Nameless. A save from before the pick is a Warrior with no gift, and the
sack calls it the Wanderer.

| Class | HP | Stamina | Attack | Swings | Reach | Walk |
| --- | --- | --- | --- | --- | --- | --- |
| Warrior | 100 | 100 | 12 | 0.65 s, finisher 1.1 s | 1 tile | 2.8 tiles/s |
| Lancer | 130 | 90 | 17 | 0.9 s, finisher 1.4 s | 1 tile | 2.5 tiles/s |
| Archer | 80 | 100 | 12 | 0.8 s, third 1.3 s | 5 tiles | 3 tiles/s |
| Monk | 80 | 100 | 9 | 0.8 s, third 1.3 s | 4 tiles | 2.6 tiles/s |

The Warrior and the Lancer carry a shield, guard and parry; the Lancer's
every thrust knocks back. The Archer shoots, fliers too: every third arrow
pins, a held shot draws heavier, and a fire arrow takes the place of a
guard. The Monk casts from afar and every third prayer mends a tenth of its
health. Neither of those two has a guard. The numbers are `CLASSES` in
`packages/engine/src/hero.ts`.

The gifts, one taken ashore, are goods like the merchants', never sold:

| Gift | Gives |
| --- | --- |
| Drowned Locket | +20 max health |
| Notched Whetstone | +2 attack |
| Tinder Tin | +1 ember |
| Gull-Picked Purse | +25% gold from kills |

| Stat | Start | Notes |
| --- | --- | --- |
| HP | 100 | The Warrior's; the class's Vigour sets it |
| Stamina | 100 | As in Dark Souls: a swing 18 (a slower blade more: the Lancer's 25, the Bearded Axe 23, the Watch Hanger 15), a roll 22, sprinting 15 a second, a blow on the shield 2.5 times its weight (too little left breaks the guard: it lands whole and staggers). Comes back 45 a second after a second unspent, a third as fast behind the shield. At nothing, no swing or roll |
| Attack | 12 a swing | The Warrior's. Combo of 3: the first two 0.65 s apart, the third knocks back and takes 1.1 s to recover. An edge or charm adds its attack times the weapon's swing, so a slow blade gains as much a second as a quick one |
| Embers | 3 | Each heals 40 HP, 0.4 s after the press with the shield down; a whole blow before then loses it. Refilled at a bonfire |

Levelling is Souls-style: spend gold at a bonfire, under Level up when sat by
the fire. The first level costs 150 gold and each one after costs 15% more.
Seven attributes, after the Souls games and Kingdom Come:

| Attribute | Each level |
| --- | --- |
| Vigour | +10 health |
| Endurance | +10 stamina |
| Strength | Attack, for the classes that scale with it |
| Agility | Swings 1.5% quicker (to 30%), rolls 0.5 stamina cheaper (to 12); attack for those that scale with it |
| Intelligence | Attack for the Monk, whose prayers scale with it |
| Warmth | +4 healed per ember |
| Luck | +5% gold and +5% trade goods from kills |

Each class starts on its own spread, twenty levels in all, as a Dark Souls
class does, and the creation screen shows it. The numbers come from the
attributes: health 50 + 10 a Vigour, stamina 60 + 10 an Endurance, ember heal
28 + 4 a Warmth, roll cost 23 - 0.5 an Agility.

| Class | Vig | End | Str | Agi | Int | Warm | Luck | Health | Attack |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Warrior | 5 | 4 | 2 | 2 | 1 | 3 | 3 | 100 | 12 |
| Lancer | 8 | 3 | 4 | 1 | 0 | 3 | 1 | 130 | 17 |
| Archer | 3 | 4 | 1 | 5 | 1 | 2 | 4 | 80 | 12 |
| Monk | 3 | 4 | 0 | 2 | 5 | 4 | 2 | 80 | 9 |

A class's attack is its weapon's own weight and a share of +2 for each level
in the attributes it scales with, as a Souls weapon scales: Warrior Strength 1
and Agility 0.5, Lancer Strength 1 and Vigour 0.25, Archer Agility 1, Monk
Intelligence 0.75. Past 20 in one attribute, each level gives half. The level counts only levels bought, so
every class starts at 1. A save keeps the levels bought; one from before the
seven reads its three as Vigour, Strength and Endurance.

### The band

One companion at a time, a person met in the world, drawn in blue. Each
walks with you for a stretch of their own questline and then goes their own
way; none is hired, and none is tied to another of the folk.

A new game from the New game button on an area map clears the save. You
come ashore alone.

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
- A companion who falls stays down until the next bonfire rest. On Hardcore,
  a fallen companion is gone for good.
- Companions use the engine's own combat rules for stats, targeting and
  damage. A fight is the same simulation, run in real time with the hero
  inside it.

### The Souls loop

- **Bonfires.** Resting fully heals the hero and the band, refills embers, saves,
  and respawns every enemy in the area. Bosses and opened shortcuts stay as
  they are. Each area has 1 to 4 bonfires, standing cold on the maps until
  the hero lights one with E, which only kindles it: the next E rests.
  After a rest you sit by the fire, as in Dark Souls: your numbers over
  the fire's list, where Travel opens the bonfires by tier and land, Level
  up holds points to raise until you accept, and Leave stands you up.
- **Death.** You wake at the last bonfire you rested at. The exception is a
  boss who guards a way out, the Cinder Troll in the Ring: fall to him and you wake
  past him. Your carried gold and the XP you have toward the next level stay
  where you fell. Reach them again and they are yours; die on the way and they
  are gone. A level reached is never lost.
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
  Well. The Sky Bridge from Brasscrag is the other, harder way into the
  Greyfall. The Warlord holds no key. He is the drain the Grey runs into. The Grey Gate is
  locked from Kingsrest until both keys are carried, and opens freely from
  Greyfall's side.

### Enemies by area

All from the Tiny Swords enemy pack.

| Area | Rank and file | Elite | Boss |
| --- | --- | --- | --- |
| Emberwood | Torch and spear goblins | Shaman (fire) | Ember Bull |
| Brasscrag | Gnomes, slingers, cannons | Bamboo-folk guard | Old Bamboo |
| Underwell | Skeletons, spiders | Skull guard | Ossuary Warden (mini-boss) |
| Kingsrest | Skeletons, bats | Skull guard | The Barrow King (a mask) |
| Greyfall | The taken, gnolls | Minotaur champion | The Grey Warlord |
| Sunhold | Yellow guard | Lancers | The Sun Sentinel |

The soldiers on Greyfall's walls are what the Grey left of the Citadel's
garrison. They keep their posts because the posts are all they remember.

Gnolls, slingshot gnomes and hex shamans throw from four or five tiles away
instead of closing in. Bats, imps and bees fly, and no blade reaches them,
not yours nor Corwin's. Only a bow or a prayer brings them down: an Archer
or a Monk, or Wren at your side. A blade alone can guard and walk away.
A thrown or shot missile needs a clear line. A house, a hut, a tower, a dead
tree or the woods hide whoever stands behind them, and a thrower walks round
for a clear shot. Wren needs a clear line too.

A monster winds up before it strikes, its attack playing out with a white
flash at the start. Roll or raise the shield then, and strike back while it
recovers. No more than two blades press one mark at a time; the rest hold
back and wait their turn. A hit breaks a light monster's wind-up, and it tries again 0.8 s on. Gnolls,
lizards and shamans do not flinch, but a strong attack (L) breaks theirs too.
The Warrior and the Lancer flinch as well: a blow that lands whole, not on the
shield, undoes a swing not yet landed and holds them 0.3 s, unless a strong
attack is winding up.

Camps sit in the maze rooms. An enemy chases up to 10 tiles from its post,
then walks back. The engine already has a guard leash.

The further a land lies from the shore, the harder its rank and file: their
health, blow and gold are weighed by the land, 1 on Tidewake and in
Lanternport up to 2.4 in Greyfall, so they keep pace with the levels bought on
the way. Bosses keep their own numbers (`AREA_WEIGHT` in
`packages/engine/src/hero.ts`).

### Loot and gold

- **Gold** drops from enemies where they fall. It also lies in gold stones
  (25 each, taken once) and in chests. Walk up to it to pick it up. Gold is
  the only currency: levels, goods, sword upgrades.
- **Gear is numbers.** Your sprite is fixed, so what you wear changes only
  numbers, after Kingdom Come. E in the sack puts a good on or takes it off,
  and only worn ones count:
  - **3 charm slots.** The creation gifts are charms, and the Thrown Coin,
    the Stilled Bell and the Wheel Cog. A charm gained goes on if a slot is
    free.
  - **One weapon** (Warrior, Lancer): its attack, swing time, reach and the
    attributes it grows with replace the class's own. No weapon is the
    class's own.
  - **One coat:** health, and a weight that slows a roll (by the weight)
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
- **The bestiary** (B, the field menu's third page) has a page for each
  kind felled: what it is at once, its numbers (health, blow, wind-up, parry
  window, what it shrugs off) once three have fallen, a keeper of a way once.
  Its family names the oil to carry (`packages/engine/src/bestiary.ts`).
- **Brenna**, in the Chapel Ward's forge yard, puts an edge on your sword,
  +1 to +5, for gold and ore from the Mine Hills and Brasscrag. She sells
  the Watch Hanger and Quilted Jack, the Rampart Bill once the Rampart Boar
  falls, and the Bearded Axe and Keeper's Mail once the Stone Warden does.

### The first slice

1. **Tidewake:** a sea cave under Lanternport, where a new game starts.
   You wake with the tide and find the way out through narrow lit tunnels,
   past two goblins and the notes, to the antechamber's gate and the Bull's
   Ring, a cavern of its own. From the Ring the boat goes out along the sea
   channel to Lanternport's docks. (Earlier, the beach south of Lanternport
   up the Shore Road.) You come ashore alone.

   A bonfire, two goblins, notes on the ground that teach the controls (read
   with E), and the Cinder Troll, a tutorial boss in the Bull's Ring. The
   Ring is a round cavern, walked straight into from the cave's tunnel, with
   no fog. It is the arena, and the troll guards the boat on. A boss bar with
   his name shows low and centred once you stand in the Ring with him in
   view. Kill him and the road opens. Fall to him and you wash up on the
   Lanternport's pier, as after Elden Ring's Grafted Scion: lost, not
   over, and wake at Lanternport's fire after the next death. The
   troll keeps the Ring, the boat goes back to him whenever you like, and
   his fall is worth a fourth ember for good. Either way the training is
   over.
2. **Lanternport:** the hub is the village's bowl, after Firelink. The
   Lanternport's one bonfire stands cold on the Lower Town's shore, under the
   Old Well in the hill's cave (going down; bats below, only bows reach them),
   with Old Ferrow beside it saying where to go. The boat's pier lies east, on
   the docks; Ferrow walks you to the fire and has you light it. The
   climb runs straight up from the fire through Old Town and the Upper Town
   to the Burg Gate, Highward's gatehouse on the hill's crown, its door
   facing the climb and opening into the Lower Burg. Behind the town is
   only woods.

   The Lower Burg is a town of walled yards and lanes, with the square's
   fire. The Ramparts lead to the Rampart Boar on the Bull's Wall. The Chapel
   Ward holds the Stone Warden, the Old Lift home to Old Town's foot, and
   the Postern to Emberwood. The Keep comes last, shut until the Ember Key.
   West, the Lantern Road runs to the fields and the Old Bridge to Stiltwater
   (hard). North-west, the Ember Gate is shut from this side and opens later
   from the wood. East, past Lantern Point's lighthouse, the Graves stand on
   the hill: gold in plain view, three gnolls and a shaman among the graves,
   and the Moor Gate on the hill's edge, shut from this side. That is the way
   that kills a new arrival. Every way out on foot is a path running off the
   map's edge. Buildings, heaps, fence posts and rocks in open ground are
   solid: no one walks through them.
3. **Emberwood:** the first hostile area. Goblin camps through the maze,
   two bonfires, the Treetop Walk shortcut.
4. **The Ember Bull** in the Ember Hollow (it was the Cinder Troll's,
   who now keeps the Ring): a horn swipe, a stomp, a rush that ends by you.
5. **Reward:** the Ember Key and its gold.

**Done when:** you can walk out of Lanternport, die in Emberwood, recover
your gold, open the shortcut, and kill the Ember Bull with a companion at
your side.

Build order: the hero walking and swinging in Lanternport with one enemy
camp; then death, bonfires and dropped gold; then companions; then the
Emberwood and the Ember Bull.

### How the code splits

- **Engine** (`packages/engine`, tested without a screen): stats, damage,
  aggro and leash, companion AI, bonfire and respawn rules, save data. Runs
  at 20 ticks a second, like the existing battle sim.
- **Scene** (`apps/web`): input, camera, animations, hit effects, the HUD
  (hearts, stamina, embers, band portraits), boss warning circles.
- **Save:** browser storage first. One save holds opened shortcuts, keys,
  the spot where gold and XP were dropped, and the band.

### Open questions

Defaults in brackets, used until decided.

1. Fallen companions: back at the next bonfire, or gone for good outside
   Hardcore? [Back at the bonfire]
2. More companions past the first three (a Pawn who carries, a gnome who
   throws bombs): who are they, and where does each one's walk end? [None
   until written]
3. After the Warlord: a single campaign, or New Game+? [Single campaign]

## Summary

Aurum as one world. `/atlas` starts the game on Tidewake;
the whole world is the travel map, set aside for now: the dev panel's Open map shows it.
It stands in three tiers on one grid:

- **The Sky:** Sunhold and the Cloudstair overhead.
- **The Surface:** seven lands on the sea.
- **The Underneath:** caverns cut from the rock below.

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
fire. The wanderer comes up out of the sea cave beneath it, one of the drowned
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
| Surface | Lanternport (hub) | Highward on its own height above the town, the bonfire square, the Old Well, pawns at work | |
| Surface | Emberwood | goblin warrens in pine the Grey burned, the big pines (standing still), gnolls on Smoke Bluff; at the Ash Road's head the Ember Hollow, a round floor of ash in the pines behind fog | The Ember Bull |
| Surface | Brasscrag | a rock that climbs in five steps to the Tinker Peak, gnomes, bears, pandas, the Gnome Lift up | Old Bamboo |
| Surface | Kingsrest | barrows, bones, the cave down into the King's Barrow | |
| Surface | Stillmere | a chapel of the Order that prays to the Grey, lizards, the sinkhole | |
| Surface | Greyfall | the Citadel, the Grey Keep on its crown, the Warlord kept warm by his crown, the Throne Stair up | The Grey Warlord |
| Below | Tidewake (start) | the sea cave where a new game starts, notes in the tunnels that teach the controls, two goblins to learn on | Cinder Troll (in the Ring) |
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
  - Open: Old Bridge, Crag Stair (from the Ember Hollow), Fen Causeway, Barrow Path.
  - Barred: the Ember Gate.
  - Shortcut: the Moor Gate.
  - Locked: the Grey Gate.
  - High road: the Sky Bridge.
- **Lifts:**
  - **Both ways:** the Gnome Lift off the Tinker Peak, the Throne Stair from
    the Grey Keep, the Barrow Cave.
  - **Down only:** the Old Well and the Fen Sinkhole.
  - **Shortcut:** the Watch Lift, opened from the Steps, after which it is
    the road home.


## Area maps

Every area has its own large map (`areas.ts`, 112 x 72 tiles), built with
the same `tierBuilder`, at `/atlas/<area>`, and the camera stays inside
that map. An exit at its edge, or a lift or well inside it, takes you to
the next area's map. Resting at a bonfire sits you by it, with
Travel, Level up and Leave: Travel opens every bonfire by tier and land, and a lit one
travels there.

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
- **Mazes, in Emberwood alone.** Its lowland is woods unless carved open,
  as in Diablo; every other area is built its own way (the history, below).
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

An area map is played. The hero (in blue, drawn as its class) stands where you arrived,
and the camera holds on it 15 rows tall. A round minimap, top right after
The Witcher 3's, draws the area five pixels a tile round the hero, a white
dot (`chart()` in `AtlasScene.ts`). It keeps the world's own colours (each
tile's ground sampled from its tileset, woods a shade darker, the sea's
teal), rims each shore and cliff in dark, and draws a town's streets and
buildings; past the edge it runs on in the edge's colour, as the woods and
sea do on screen. Bonfires show as flames and ways out as small diamonds.
The tracked task's goal is The Witcher 3's: a gold ring round its ground
once it is on the map; until then a gold crescent on the rim toward
it, the task's icon on it in a gold badge
(dev mode shows the whole map). The hero walks at 2.8 tiles a second in straight legs
(the grid path pulled taut, `smoothPath`), at a steady speed rather than a
hop a cell. Hold the mouse to keep walking toward it, or steer with WASD or
the arrows, sliding along what blocks. A click on the woods or the sea
walks to the nearest ground beside it (`routeToward`), and a ring marks
where a walk ends. Click the ground to walk there by the engine's own path,
a monster to walk up and fight it until it dies, an exit to walk to it and
through. With nothing else to do, the hero turns on a monster beside it.
Monsters (`FOES` in `packages/engine/src/hero.ts`, the game section's numbers) wait
at their posts, chase a hero within their aggro range, strike when beside
it, and walk home past their leash. A hero at nothing wakes where it
arrived, whole. Bonfires and dropped gold come next. The first fight is the
goblins' camp outside Lanternport's Ember Gate: two torches and a spear,
winnable with the sword alone (three met at once killed in five seconds).

Dev mode (`/atlas/dev/<area>`, behind `DEV_PASSWORD`) plays as the game
does, with a side panel to go to any area (grouped by land), talk to
anyone from anywhere and set the save; H hides it with the HUD. Its free camera (the backquote
key, or "Free camera" at the top) shows the whole area map, centred,
with the wheel and drag back, and stands the hero still; it carries
across crossings.


## Not done yet

- The hero walks, fights, rolls, rests at bonfires, burns embers, picks
  up gold and walks with one companion at a time. The Ember Bull drops
  the Ember Key, which opens the Keep Gate.
- Ten bosses can be killed: the Cinder Troll, Rampart Boar, Stone
  Warden, Ember Bull, Barrow King, Weaver, Shell Below, Old Bamboo, the
  Sun Sentinel and the Grey Warlord.
  Ten bosses fight with moves of their own (`BOSS_KITS` in `hero.ts`),
  each warned on the ground for its wind-up; all but the first two
  hurry below half health:
  - The Cinder Troll, in the Ring, the lesson: club slam, charge, embers
    that burn, all warned long and light; a charge cut short by the Ring's
    rocks leaves him dazed and open; a note at the Ring's mouth says so.
  - The Ember Bull, in the Ember Hollow: a horn swipe and a stomp round
    him after it up close; from four tiles off a rush that ends a tile past
    the mark and leaves him open, never two running; the pines round the
    hollow stop a rush and daze him.
  - The Rampart Boar (the pig rider's sheets): a gore up close, a charge
    the whole width of its wall, the goblins' cannons scattered down on
    the wall, and raging, its spearmen called up onto the wall.
  - The Stone Warden (the giant bat's sheets, in stone): stone-skinned,
    a blow takes a fifth but while it stands open after a move; a wing
    buffet up close, the bell's toll in a ring round it, a dive over the
    bell's frame, the roof's stones shaken down.
  - The Barrow King (the hex shaman's sheets, huge): warded from all harm
    while the three grave totems round his hall stand; a hex burst under
    the mark, grave fire along the ground to it that burns on, and the
    dead raised, three at most.
  - The Weaver, in the Weaver's Web (`web`, under Graveroad, the Sinking
    Stair on past her to Hearthdeep): a bite, a leap over anything,
    venom that burns on, webs that hold whoever walks into them (a
    `snare` on the burning ground), and her brood let down, four at most.
  - The Shell Below, on the Shell Isle (`shellisle`, off Hearthdeep): no
    blade gets through its shell but while it stands open (`stone` 0); a
    bite, a stamp round it, a spin that the lake stops dead and flips it
    open. Past it the Shell Stair up to the Fen, shut from the Fen until
    it falls (a `guard` on the Fen's side).
  - The Grey Warlord, in the Grey Keep (`throne`, off Greyfall's
    crown, the Throne Stair up behind his throne): a cleave, a lunge that
    ends at the mark, the Grey run along the ground to burn on, and past
    half the Grey's dead raised after every lunge.
  - Old Bamboo, on the Tinker Peak (`peak`, the Gnome Lift up past him):
    now fought (the panda's sheets). A roll, a belly slam, bamboo hurled,
    and his cubs called down: he heals while any of them stands.
  - The Sun Sentinel, in the Sun Hall (`sunhall`, in the sky between the
    city and the Throne Isle): now fought (the yellow lancer's sheets
    behind its shield). Its shield parries every blow from the side it
    faces, so it is beaten from behind; a thrust that runs it past you,
    a sunburst ring, sunfire that burns on. It drops the Sun Key, which
    unbars the Gilded Span to the Throne Isle.
  Every boss now has an arena area of its own. On the world map the Fen
  moved ten tiles east for the Shell Stair, and the Steps keep a road to
  the Cloud Bridge so its scattered woods never cut it.
- Zoom out with the wheel; ride a lift to change tier.


## The folk's questline

The folk move out into Aurum as you do, after Dark Souls. There is no log and no choice, and you never speak. Where each stands comes from `whereabouts()` in `npcs.ts`, read from world flags. Some flags are set by hearing a talk to its end (`Talk.sets`). Positions change only on entering an area.

The full lines and stations are in [docs/world/](docs/world/README.md), each land's folk in its own `questline.md`.


| Who | Moved on by | Turns up | Ends |
| --- | --- | --- | --- |
| Tobin | his remark on the well, then a talk | Underwell, Smugglers' Nook; then Graveroad, Robbers' Camp | Stays below counting what his brother steals; gives the Thrown Coin |
| Mother Ysolde | the sister freed, then a talk | Underwell, the Drowned Chapel; then Hearthdeep, Pilgrims' Rest | Shell Below alive: kneels over her sisters for good, gives Hollow Water, and Jory sells her candle. Shell Below dead: walks home to the Upper Town and gives the Sister's Candle |
| A Drowned Sister | her second talk | Underwell, the Drowned Chapel | Freed, walks with the wanderer as the Monk |
| Ansel of the Wall | his remark on the Ember Key | Greyfall, the Ashen Approach | Hear him out twice and he goes ahead and dies in the High City, and Brenna sells his edge; kill the Warlord first and he is back on the wall and gives Ansel's Edge |
| Penny | her crows talk, then reaching Greyfall | Greyfall, Gallows Yard, penned with her mum | Talked to: freed in the Yard when the Warlord falls. Never talked to: stays hidden, her mum walks home. Mum's Bread either way |
| Sergeant Corwin | the Barrow King dead | Kingsrest, Barrow Field, digging out his forty | Watchman heard out: finds the fortieth and gives the Forty's Banner. Otherwise: stops at thirty-nine |
| The Moor Watchman | his remark on the open Moor Gate | Kingsrest, Gibbet Hill, watching the lights | Lies dead in Barrow Field once the King is dead, the fortieth of Corwin's spears |
| Wren | the Ember Key | Emberwood, at Smoke Bluff's foot | Stays, shooting; remarks on Penny gone |
| Old Ferrow | the Harbour's fire lit | Lanternport, beside the fire | Walks you to the cold fire and stays by it, and remarks on the folk's news |
| Brenna, Mags, Jory, Nim | | | Merchants: one talk each, never move; their stock is what the questlines turn up |
| Hale | | | Stays at his post in the Burg |


## The opening

What plays before a new game begins at Tidewake. The script is `PROLOGUE`
in `apps/web/src/app/atlas/prologue.ts`, played by `ProloguePlayer.tsx`; this
file is the why.

### Tone

- **Dark Souls, the opening.** A grave narrator over slow, near-still shots.
  It runs in three movements: an age, its fall, the last ember. Lore is told as
  fact and never explained, names are dropped and not glossed, and the hero is
  not in it until the end, when the game cuts to an undead in a cell.
  [Fandom: Opening (Dark Souls)](https://darksouls.fandom.com/wiki/Opening_(Dark_Souls)),
  [transcript](https://game-scripts-wiki.blogspot.com/2021/10/dark-souls-transcript.html).
- **Skyrim, the cold open.** The player wakes bound in a cart, carried to an
  execution for reasons they do not know. The hero is nameless, a captive,
  moved by others.
  [Game Rant: the opening scene](https://gamerant.com/skyrim-15th-anniversary-opening-scene/),
  [Symbolically Speaking: In the Beginning](https://symbolicallyspeaking.substack.com/p/symbolism-in-skyrim-in-the-beginning).

Taken from both: plain declaratives, no simile, and a turn to the player as a
captive given to the tide. Unlike Dark Souls, each name is said with what it
does (the Grey takes, the Warlord is what it wears, Sunhold refused),
because a cold reader lost the thread when names were only dropped. The cart becomes the tide. Every
paragraph earns its place by carrying one fact: what the realm was, what broke
it, who did not come, what is left, who the player is.

The cutscene is words on black, no shots. An earlier draft cut between the
narration and a live war played by `StrategicScene`; the war read as a trailer
competing with the words, so the film mode was dropped and the screen stays
black. The wording and the pace of its reveal are the whole cutscene.

#### The story it tells

Aurum was a land of lords, bound by oaths and roads. The Grey rose in the
east: not an army but a rot, and what it took went on walking. In the Citadel
it took the first of the lords and wears him still, as the Grey Warlord. The
lords asked Sunhold for aid, were refused, and rode against him alone.
They did not come back. Only Lanternport held, with one fire still burning.
Now the tide has carried a stranger into the caves beneath it. That is the
whole opening: a realm, the Grey, its Warlord, a refusal, a last fire, and the
one left at its foot, who still has to climb to it.

### Storytelling and pacing

- **Reach the game quickly.** A common exercise puts an opening cutscene under
  300 words from fade in to gameplay; this one is 145. Fewer words also mean
  fewer facts to hold before the first choice.
  [Opening Cutscene, Kelsey Reyes](https://www.kelseyfoxreyes.com/post/opening-cutscene)
- **Leave something unknown.** Mystery holds attention better than a complete
  explanation; each paragraph should open a question it does not answer.
  [Writing a More Compelling Game Narrative](https://www.gamedeveloper.com/game-platforms/writing-a-more-compelling-game-narrative)
- **One idea per paragraph.** Readers skip the rest once they lose the thread,
  so each paragraph carries one turn: the realm of lords, the Grey, the
  Warlord it wears, Sunhold's refusal, the last fire, the nameless
  survivor. The Grey and its Warlord used to share one paragraph, and readers
  could not tell who the Warlord was; they have one each now.
  [How Users Read on the Web, NN/g](https://www.nngroup.com/articles/how-users-read-on-the-web/)
- **Read off the screen, not the page.** BBC guidance is 160-180 words a minute
  (about 0.3 s a word) with at least a 1.5 s gap between captions; Netflix caps
  adult subtitles at 20 characters a second. This runs at 360 ms a word, about
  165 wpm, with a 1.5 s black gap, so the text sits below the ceiling rather
  than at it.
  [BBC Subtitle Guidelines](https://www.bbc.co.uk/accessibility/forproducts/guides/subtitles/),
  [Netflix English Timed Text Style Guide](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide)
- **Mixed case, left edge, room to breathe.** For blocks longer than a few
  words, mixed case, unjustified left alignment, 1.5 line spacing and about 70
  characters a line are the readable defaults; all caps is not meant for full
  paragraphs. The narration is therefore Georgia, mixed case, left aligned in
  a centred block, at 1.55 line height, while Cinzel stays for the title.
  [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/use-simple-clear-text-formatting/),
  [Typography for Glanceable Reading, NN/g](https://www.nngroup.com/articles/glanceable-fonts/)

### Lore it rests on

The game and world sections above are the authority for places and mechanics. The opening is the
front-facing telling, and it uses the names survivors would use: the Grey, the
Sunhold, a nameless survivor for the hero the game later gives a class.
Where it chooses different words, it says why.

- Aurum is a realm of lords in the world section above; Last
  Lanternport is its hub, and every road out of it comes back to Lanternport's
  fire (Ferrow: "Every road out of here comes back to this fire").
- The Grey rose from the deeps under Greyfall; Lanternport, west of it,
  says it came out of the east, and the script keeps Lanternport's telling.
  It is thickest in Greyfall. It crowned the Grey Warlord. The black
  soldiers are the taken, and the gnolls run with the Grey as its dogs. Ansel
  says the Grey smells of "wet ash and old iron".
- Sunhold is the sky city. Ansel says it "never sent us a single
  spear when the Grey came"; the script turns that into "sent no aid", which is
  what Aurum remembers.
- Old Ferrow keeps Lanternport's fire, and the script's "one fire still
  burning" is his. He is not named in it: the player meets him a minute later
  and hears "Ah. Another one." from him, which the opening should not spoil.
- The Grey Warlord has no personal name in the world; the script calls him
  only by his title. He is the Grey's crown, not its general.
- The player is the survivor the tide brings in. The game's docs give the hero
  a class, not a rank; the opening refuses even the name. It ends in the
  caves, not the town, because that is where the game starts: Tidewake,
  with Lanternport's fire still to reach.

### The beats

Six short paragraphs, shown one at a time, then the title. The spine is a
chain anyone can follow: the lords held Aurum, the Grey rose, it took the
first lord and wears him as the Grey Warlord, Sunhold sent no aid, the
lords rode against him alone and did not return, Lanternport held with one
fire, and the tide left a stranger in the caves beneath it.

Six names at most: Aurum, the Grey, the Citadel, the Grey Warlord, the
Sunhold, Lanternport. An earlier draft also named the old kings, their
barrows and Old Ferrow; none paid off inside the opening, and a cold reader
could not hold them all. Each beat is shown alone on black, so none leans on
the one before it for its meaning ("the town", not "it").

The forty spears and the Citadel were cut from an earlier draft. Corwin's forty
died in the barrows, not at the Citadel, and "the Citadel" was easy to confuse
with Highward, so the line was both confusing and wrong. What remains is
Ansel's plain claim: Sunhold sent no aid.

| # | Paragraph | Why |
| --- | --- | --- |
| 1 | Aurum was a land of lords. Each kept his own hall, and oaths and roads bound the halls together. | The world before |
| 2 | Then the Grey rose in the east. It was no army. It was a rot. The fields it touched went grey, and the men it took went on walking after their names were gone. | What the Grey is, and what it does to people |
| 3 | In the Citadel it took the first of the lords, and wears him still. He is called the Grey Warlord, and where he stands, the Grey is thickest. | Who the Warlord is, and where the player must go |
| 4 | The lords asked Sunhold in the sky for aid. Its gates stayed shut, and they rode against the Warlord alone. Their banners did not return. | The refusal, then the cost after a pause |
| 5 | Only Lanternport held: a town at the edge of the sea, its gates barred, one fire still burning. | The last hold, and the fire the player will rest at |
| 6 | Now the tide has carried a stranger into the caves beneath the town. Nameless, half-drowned, and alive. | The player, below the last hold, not yet in it; "Now" marks the turn from history to the present |

Then the title card, **GREYFALL**, *Ashen Crown*, and the black fades
out on Tidewake: the sea cave behind the overlay is the arrival.

### Playing it

- Each paragraph opens on 1.5 s of black, fades in whole over 1.8 s, holds
  fully visible for 360 ms a word, then fades out over 1.2 s. The next
  paragraph starts on black again, so nothing is read while it moves. The
  Sunhold card opens on 2.5 s of black; its paragraph holds, fades out
  over 1.2 s, and after 1 s of black its last sentence fades in alone in the
  same place, the cost given a card of its own. The whole run is about 90 s
  including the title.
- The title holds 5.2 s, then the overlay fades over 1.6 s, not onto the
  hero but onto the whole Landing at once, the camera pulled out to fit it
  (`intro()` in `AtlasScene.ts`). The wide shot holds 2.2 s from the title's
  end, then the camera flies in to the hero over 3.4 s, eased in and out,
  and lands exactly where the bounded follow camera sits, so play takes over
  without a jump. Only then do the HUD fade up (0.9 s), Tidewake's name
  rise, and the hero answer the keys. This is the camera handoff of
  cutscene-led games (Uncharted 4, God of War 2018): the scripted camera
  blends into the gameplay one, and the interface comes last.
  [Game Anim: Interactive Cinematics in Uncharted 4](https://www.gameanim.com/2018/03/09/interactive-cinematics-in-uncharted-4/),
  [80.lv: the evolution of game cinematics](https://80.lv/articles/from-pixel-scenes-to-one-shot-cameras-the-evolution-of-game-cinematics)
- A click or any key moves to the next card; holding Esc, Space or Enter for a
  second skips to the end.
