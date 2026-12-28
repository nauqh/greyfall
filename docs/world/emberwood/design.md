# Emberwood

The wood between Highward and the Ember Bull. A jungle over warm ground,
the old pines only on its west edge; goblins burned clearings for their
camps, the Bull took the hollow. The story is in [lore.md](lore.md). The
player comes down into it from the Belfry, after the Stone
Warden, and leaves it north for the Ember Hollow. Built by `emberwood()` in
`packages/engine/src/areas.ts`.

Coordinates here are the builder's, on the 128 by 72 map. `areaMap()` pads
the map three tiles, so a cell in play (an NPC's `at`, a test) is three more
on each axis: Wren's spot (29, 44) is (26, 41) here.

## The feel

After Bloodborne's Forbidden Woods, with Sekiro's Mibu Village under it
(see [../inspirations.md](../inspirations.md)).

- **Dusk under the canopy.** The wood is kept at dusk in the underground's
  light (`DUSK` in the scene): violet and low, but for pools of warm light
  round its fires, watch fires and ways out. A torch goblin carries its own
  light, so the goblins' torches are seen before the goblins are. Steam off
  the warm ground drifts over it in place of mist, and rises off the hot
  pools.
- **A village that worships what it feeds.** The goblins obey the Bull's
  horn and carry him meat. Their camps are a village round his road:
  horned skull totems, the Ash Road a pilgrim road.
- **The houses are the threat.** Goblins come out of the huts and the
  thickets, never stand in rows in front of them.
- **Held by the warmth.** Like Mibu's villagers and their water, the goblins
  never leave the hot ground and no longer know why. They sit in the hot
  pools and keep the great fire lit in a wood that needs no fire.
- **Outsiders are few.** The gnomes at Crag Foot are stragglers, a hut and
  a shaft, not a town.

## The wood's own architecture

Two storeys, cut by one river.

- **The floor** is the jungle maze: woods everywhere but the lanes `maze()`
  carves, the trees the walls. Steam off the warm ground, goblins in the
  clearings, no way to see far. Every road on it is a goblin path or Highward's old timber road.
  The lanes bend and the trees stand back from every road, camp and prop by a
  wandering reach, so no clearing's edge runs ruled; thickets hold the camps
  apart, between the Palisade and the Burn either side of the road, and
  between the Palisade and the ford's toll post. The north bank is wood
  between its places: the ford's camp, the post at the Ash Road's foot, the
  steward's end, the crag road's post and the prospectors' yard are its
  clearings, the roads its lanes.
- **The Boughs** are the goblins' second storey: raised tables of rock and
  timber (landforms at height 2 and 3) standing up out of the steam, the
  warrens and lookouts on them, joined by plank walks (raised `span` decks)
  over the floor and the water. Up there the goblins move fast and shoot
  down; down on the floor the player picks a way through the trees. The wood
  has three of them: Warren Hill and Smoke Bluff, joined by the Treetop Walk
  over the Run, and the Chief's Mound in the Burn, joined by the Ash Walk to
  the Postern Crag's first step.
- **The Ember Run** meanders across the whole map west to east, edge to edge, so the
  south bank (Lanternport's side) and the north bank (the goblins' and the
  bull's) meet only at its crossings, and every way north picks one: the
  Pine Ford in the west, the Treetop Walk raised over it, the Cinder Ford in
  the middle, the East Bridge under Crag Foot. Its banks and the sea's shore
  run in coves and spits, never ruled, but for the Ember Gate's causeway.

No other area has the split: the floor a maze to read, the Boughs a faster
way to earn.

## The way through

The player arrives on the Postern Crag's crown and leaves by the Ash Road. In
between, three jobs pull them across the wood:

1. **Open the way home.** The Ember Gate is barred from Lanternport's side
   until the Rampart Boar falls and Dunn lifts the bar, so the wood has two ways
   in: his gate, or the Postern past the Stone Warden. Walking through it from the wood opens it for good (`emberGateOpen`), and
   Lanternport's fire is then one step from the wood.
2. **Rest before the bull.** The wood has two bonfires: one on the Postern
   Crag's crown, the rest after the Stone Warden, and the Cinder Ford's, on
   the north bank where the Ash Road starts. The goblins' other camps
   have none: the fire sprite is a bonfire only.
3. **Follow the steward.** He came out the same Postern with the Keep's key
   and never reached Lanternport. His notes run from the crag to the Ash
   Road, and the last one says where the key went.

### Main route

One line. In by the Ember Gate at the Palisade; the Rockpile shuts the ford
ahead, so west through Old Pines, north over the Pine Ford, round Warren Hill
(its bell clears the Rockpile), along to the Cinder Ford's bonfire, and up
the Ash Road to the bull. In by the Postern instead, down the crag and west
through the Burn, it joins the line at the Palisade.

### Branches to come back for

- **The Crag Road** (a `lock` on the bull, `guard: "minotaur"`): the goblins
  fence the way to Crag Foot at both ends, on the East Bridge and by the ford,
  and both fences are seen on the way past. The bull's fall opens them: the
  prospectors' yard, the gold in the seams and the flooded workings behind.
- **The Treetop Walk:** seen from Smoke Bluff early, opened from Warren Hill.

### Loops

- **East loop**, once the bull is dead: the Burn north over the East Bridge
  into Crag Foot, west along the crag road to the Cinder Ford. A way that
  skips the Palisade.
- **West loop:** the Palisade west into Old Pines, north over the Pine Ford's
  stepping stones behind Warren Hill, round the hill and down its east side
  to the Cinder Ford's north bank.
- **The Boughs:** from the Postern Crag's first step west along the Ash Walk
  straight onto the Chief's Mound, over the Burn's floor; from Warren Hill
  south down the Treetop Walk onto Smoke Bluff, over the Run.

### Shortcuts opened from the far side

- **The Ember Gate** (exit, `opens: "emberGateOpen"`): the wood to
  Lanternport's square.
- **The Drawn Plank** (a `lock` with `from`, flag `drawnPlankDown`): the
  Treetop Walk's north end is barred. From Smoke Bluff it is a fence across
  the planks; reached the long way (the Pine Ford and Warren Hill), E on the
  hill's side drops the plank, and from then the walk runs from Smoke Bluff,
  a short way from the Palisade and Lanternport, straight onto the warrens.

- **The Rockpile** (a `lock` with `lever`, flag `rockpileDown`): the
  goblins heaped boulders on the Cinder Ford's bridge to hold the crossing,
  so the ford's fire is reached the long way round, by the Pine Ford, or once
  the bull is dead the East Bridge. On Warren Hill's crest stands Highward's old watch keep, its
  alarm bell still hung: ring it (E) and the goblins roll the boulders into
  the Run, as they answered a horn in the shafts. The camera leaves the hero, settles on the pile, and
  watches the boulders lurch, tip off the bridge's sides one after another
  and go under, then comes back. From then the bridge is the short way from
  the Palisade to the fire and the Ash Road.

No one-way drops: the engine's drops are area exits, and the wood has none.

## Districts

Boxes are rough, `x0-x1, y0-y1`; ground goes to the nearest seed, so borders
bend.

### Postern Crag (96-127, 44-71), the arrival

- **Job:** where the player comes in. The Belfry's Postern stair lands on
  the crag's crown (height 4); the crag steps down in three ledges to the
  floor, a stair at each end of every ledge, looking out over the Burn's
  smoke.
- **Why go:** it is the way in, and the way back to the Chapel Ward.
- **Stands there:** The Postern (exit to the Belfry) in a clearing just
  past the crown's north lip, Highward's blue tower beside it and the bonfire
  on the crown, lanterns at
  the second ledge; the steward's first note beside the exit; the bones of his escort on
  the second ledge, a goblin spear post on the first step's west end (spears
  in threes), out of the fire's reach; scorched trees on the ledges. The
  first step runs out west to meet the Ash Walk, and two buttresses step its
  south face down to the shore, a bay between them. The escort's gold lies
  with their bones.
- **Note:** "Keep Gate barred behind me. The key is on my belt. The wood
  road to the Harbour, then."

### The Burn (60-95, 44-71), the goblins' war camp

- **Job:** the wood's big fight, between the arrival and the gate. The
  goblins cleared the jungle by fire: ash, stumps and dead trees, huts round one
  great fire.
- **Why go:** it lies between the crag and the Palisade; its Chief's Mound
  holds the goblins' plunder (gold).
- **Stands there:** the Chief's Mound (height 2) in the middle, the war
  band's shaman and a gnoll on it with the plunder under a lookout: the
  chief's hut at its head, the Palisade's timber and tools, meat and gold
  heaped round, skulls at each stair's head; two rings
  of huts round the fire, horned skull totems on poles round it, and two hot
  pools the warm ground fills, steaming; skulls in pairs
  where the roads come in; torches round the fire,
  thieves among the huts. The road from the Palisade passes the mound's
  north side on to the East Bridge; a second skirts its south foot toward
  the crag. The mound's east shoulder and the crag's first step reach for
  each other, so the Ash Walk between them is short; a cove of the sea comes
  in under it. Two more huts stand on the Burn's north edge.
- **Hook:** the mound's crown, for a named goblin chief later.

### The Palisade (28-58, 54-71), the gate camp

- **Job:** the shortcut home. Highward's lumber camp at the Ember Gate,
  overrun: its fences broken, the woodcutters fled through the gate and the
  town barred it behind them. Goblins camp in it, in threes, as Wren warns.
- **Why go:** the Ember Gate (to Lanternport), and the gate road north.
- **Stands there:** a blue tower either side of the gate road at the Ember
  Gate, the lumber house and its log stack, the woodcutters' huts in a row
  along the camp's back, stumps and tools where they were dropped, the
  camp's fire (a campfire); torches and spears in threes. Wood stands thick
  on its west (the pines), its east (toward the Burn) and its north (toward
  the ford's toll post). Once the gate is open (`emberGateOpen`) the yard
  works again: six fell the camp's edges, carriers bring the logs to the
  stack, haulers take them down the gate road, menders hammer at the broken
  fence; a lancer stands the gate.
- **Note:** "Ran for the gate. Barred. No blame."

### Old Pines (0-27, 44-71), the cool edge

- **Job:** the quiet district. The west edge, where the ground runs cooler
  and the old pine wood still stands: thick pines, a pool, beasts, no goblins,
  who will not live where it is cold.
- **Why go:** the hermit, loot in the thicket behind the bears, and the Pine
  Ford north (the west loop).
- **Stands there:** the hermit's hut by the pool and the hermit (purple,
  the Order), the oldest pine over the pool and younger ones round it and
  along the bears' side; bears, bees, a turtle at the pool; gold behind the
  bears, at the stand's north end.
- **Hook:** the hermit, for an NPC.

### Smoke Bluff (18-40, 40-53), the gnolls' perch

- **Job:** a Bough on the south bank: a raised bluff over the Run, the
  Treetop Walk's south end.
- **Why go:** the Drawn Plank, once dropped, is the short way from the
  Palisade onto Warren Hill; the gnolls on it shoot down on the Pine Ford
  road.
- **Stands there:** gnolls lying along the north rim behind boulders, more
  of them at the middle, three nests of gnawed bones in a row at the back, where
  the bluff juts out under them, the
  Grey's dead trees, a lookout over the walk. Wren stands at its foot once the bull is dead (26, 41).

### Warren Hill (0-40, 0-34), the goblins' home

- **Job:** the goblins' warrens stacked on a hill in two heights, the
  biggest Bough.
- **Why go:** the warren hoard by the keep's door (gold), the keep's bell
  that clears the Rockpile off the Cinder Ford's bridge, and the Drawn
  Plank's lever: from here the Treetop Walk is opened for good. Behind the
  hill the old cutting runs east along the coast to the Ash Road, where a
  woodcutter hid from the goblins with his gold and never came out.
- **Stands there:** Highward's blue watch keep on the crest, the larder by
  it (pigs, meat racks), the shaman by the crest fire (a campfire); huts in
  terraces along both rims of the lower height, the newest along the north
  rim over the cutting, and against the crest's face; a shoulder on the east
  face over the ford road; the woodcutter's hut at the cutting's bend;
  torches, a slinger on the Treetop Walk, a watchtower over the
  walk's end, trophies. Its foot opens east onto the Cinder Ford
  and west onto the Pine Ford.

### Cinder Ford (40-58, 26-50), the crossing and the fire

- **Job:** where the gate road crosses the Run, and the last rest before the
  bull.
- **Why go:** the bonfire, on the north bank at the foot of the Ash Road;
  every loop comes back here.
- **Stands there:** the bridge over the Run, the bonfire on the north bank
  in its own clearing, the old timber landing round it (stumps, a stack
  nobody came back for), a footpath up to the post at the Ash Road's foot,
  a goblin post (three huts in a row and spears) watching the crossing from the south,
  skulls either side of the bridge's foot.

### The Ash Road (52-76, 0-25), the way to the bull

- **Job:** the goblins' road north to the bull they feed, skull-lined.
- **Why go:** The Ash Road exit (to the Ember Hollow) at its head, and the
  steward's end.
- **Stands there:** the road winding through one dead stand, open only along
  it and the cutting (no maze there); horned skull totems in pairs the length of it, a pilgrim
  road to the horned lord at its head; spears on watch with their hut and
  watch fire, set back up the road out of the ford fire's reach, dead trees; halfway
  up, the steward's bones and his last note.
- **Note:** "Goblins on the ford. Round by the north road. Something big
  breathing in the smoke."

### Crag Foot (77-127, 0-30), the gnomes' rock

- **Job:** the rock rising toward Brasscrag in two steps, the gnome
  prospectors cut off on it.
- **Why go:** gold in the seams, and the East Bridge: the east loop from the
  Burn to the Cinder Ford.
- **Stands there:** the gnomes' hut and tower on the rock, gnomes, gold
  stones; the shaft under the rock's south face, its ore heaped in the yard
  and the prospectors walking between them, their huts in a row along the
  yard's back; buttresses stepping the rock's south face down either side of
  the shaft; a goblin post, three huts along the crag road, where it leaves
  the wood.
- **Hook:** a gnome prospector at the hut, for an NPC.

## Exits

| Name | Target | Where | Kind |
| --- | --- | --- | --- |
| Ember Gate | harbour | the Palisade, south edge (40, 70) | gate, `opens: "emberGateOpen"` |
| The Postern | burg (Highward) | just past the Postern Crag crown's north lip (113, 53); arrivals stand on the crown | open, plain |
| Crag Stair | crags | the Ember Hollow's north edge, past the Bull | open, `guard: "minotaur"` |

The Ash Road is no longer a way out: its head runs on into the Ember Hollow, grown onto the wood's north shore (`emberHollow()` and `annex()`), with fog where the road comes out of the pines. The wood's builder cells are as drawn here; on the played map they sit 38 rows lower, under the hollow.
