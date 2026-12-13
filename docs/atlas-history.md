# The Atlas: how the maps were built

How each area map came to be, rework by rework, and the rules each one left
behind. It is history: where it and the code disagree, the code wins. The
game's design is in [../ATLAS.md](../ATLAS.md); the map format, terrain and
tests are in [atlas-map.md](atlas-map.md); the bar a land is held to now is
[world/land-design.md](world/land-design.md).

## Area maps

- Lanternport was mapped first, in eight districts: Highward (three
  terraces up to the keep), Old Town (two raised streets round the square),
  the Docks (the Sea Wall across the bay), West Fields, the Northwood and the
  Keepwood, the Mine Hills and the Moor Watch. Two raised bridges: the Knoll
  Bridge and the Sea Wall.
  Emberwood is the second: the Ember Run (a river, cut with `river()`) splits
  it, crossed at the Cinder Ford, an east bridge, the Pine Ford, and the
  Treetop Walk raised from Smoke Bluff to the goblins' Warren Hill. The Cinder
  Troll waits in Troll's Hollow, a ring of rock with one gap. Exits carry no
  sign: a cloud bank lies across each, and E's prompt names where it goes.
  The castle wards sit on the atlas where their gates say: the Burg over the
  Burg Gate, the Keep west of it, the Ramparts north of it, and the Chapel
  east past the Gun Bridge, joined by the drawn road from the Burg Gate into
  the Chapel.
  Brasscrag is the third: the Tinker Rock climbs in five gnome-built
  steps, each two overlapping blocks so no ledge runs an even width, with
  every stair at the far end from the last, so the climb walks each ledge
  (on at the south-west, up at the east, the west, the east again). Old
  Bamboo holds the fourth step where the climb arrives; the Gnome Lift
  rises off the summit, and the Sky Bridge runs off it east, raised, to the
  map's edge toward Greyfall. Its terraces carry cannon batteries on every rim, watchtowers, a raised Gun Platform with
  its own stair, and fenced workshop yards with wood, tools and stores.
  Reworked after Lanternport and Emberwood (`docs/world/tinker-crags/design.md`): the rock
  is stamped whole (`TINKER_ROCK`) and climbed on switchbacks, gnome
  gantries reaching off the fourth step to the Workshop's knob and the
  East Ridge. Tinker Town at its foot is the hub (fire, Nim's goods, the
  lift-keeper's family); the Works, the Batteries and the Wheel Step are
  steps two to four; the Bridgehead on the fifth holds the gnolls come
  over the Sky Bridge, a fire, and the summit path to The Tinker Peak,
  Old Bamboo's own area (`peak`), which the Gnome Lift now leaves from.
  The Hoist (`hoistOpen`) drops from the Wheel Step to the town, unbarred
  from above; the East Ridge is a back way up past the first steps. Old
  Bamboo's fall raises `bambooDead`, and the gnomes come back up the rock.
  Greyfall began as the fourth, a castle that is the level, after
  Stormveil: a walkable curtain wall with a bastion on each corner, the
  locked Grey Gate a gap in its west side over the Ashen Approach, and the
  Sky Bridge landing on the north rampart. The rampart runs straight into
  the Middle Ward, the other way in, past the bailey. Inside were the
  ruined Outer Bailey, the Ruined Chapel and the Gallows Yard (the
  Lanternport's folk penned), then the Middle Ward, the Upper Ward with the
  Warlord's hall, and the Grey Keep on the fourth height, its stairs changing
  sides each step. `ground()` lays exact rectangles of land, so walls stand
  on ground to their corners.
  It was reworked after Caelid and Sellia. A river of rot runs down the
  bailey into the Crater. A lake (`lake()`) holds a shrine and bonfire on
  its isle, crags stand out of the rot, and gnolls serve as its dogs. The
  wards are now the High City: six raised blocks, each standing alone with
  a street on every side and a stair at both front corners (blocks that
  touched each other or the walls fused into one slab and stranded their
  stairs), raised walkways over the streets, the Warlord's Hall and the
  Grey Keep's tier above, and the Grey Keep on the fourth height, each block
  furnished as its own quarter.
  Highward and Old Town and Emberwood's warrens got the same
  furnishing as Brasscrag: trails, guns on the walls, stores and trophies.
  Sunhold is the fifth, a city of isles in the sky after Anor Londo
  and Leyndell. Each quarter has its own isle (Cloud Landing, the Gold
  Market, the Bee Gardens, Gnome Landing, the Gilded Gate, the Sun Chapel),
  joined by narrow bridges over open sky. The capital climbs the Sun Steps
  in three terraces to the Sun Hall, where the Sun Sentinel stands. The
  Throne Isle hangs off the east end, reached only by the raised Gilded
  Span.
  The city climbs from fresh green to gold, and only the Throne Isle is
  dark. The yellow guard hold the span's foot, with a tower either side and
  archers on its landing, because the span is the one way the Grey's
  creatures can come in. The Gilded Gate isle is their garrison. The market
  keeps its livestock in a pen.
  Cloudstair is the sixth, a descent after the Ringed City's broken
  stairs. From the Cloud Pier, the way runs up the Broken Stair, across the
  raised Old Span to the Windward Rest, down its steps, then by rope bridges
  over the Hanging Graves and the Bell Isle to the Watch Isle and its lift
  onto Highward. The Hermit's Rock and the Gold Wreck are dead
  ends off the way. The Gold Wreck's barge hangs off the isle's edge where
  it fell short, its timbers and gold spilt across the rock for the imps. A
  stair onto the third height must rise from second-height ground, so a high
  isle steps down through a ledge to its lowland. A bridge must run from
  well inside one isle, as a ragged rim leaves one that stops at the edge
  joined to nothing.
  Underwell is the seventh and the first underground: a chain of
  caverns joined by tunnels (Well Bottom, Cisterns, Spider Pillars,
  Drowned Chapel, the raised Ossuary, Smugglers' Nook, the Dig), its maze
  walls turned to standing rock by `stone()`, dressed in rubble, not
  trees. A tunnel must run from well inside one cavern to well inside the
  next: one ending at a ragged rim joins nothing, and everything past it
  goes to wall.
  Graveroad is the eighth, a tall shaft of tombs after the Catacombs
  and the Tomb of Giants: the Barrow Cave lift lands on the crown of the
  Great Barrow, a tomb in two steps, and every way from it goes down, past
  the Ossuary Galleries, the Drowned Graves, the Robbers' Camp and the
  Collapsed Hall, to the Weaver's Web, a pillared vault where the Weaver
  waits, and the Sinking Stair on toward Hearthdeep.
  Hearthdeep is the ninth, the bottom of the world after Ash
  Lake: a great still lake with a ring of shore round it (the Stair Foot,
  the Stone Grove, the West Shallows, Pilgrims' Rest, Sinkhole Landing),
  two causeways over the Gold Shoals out to the raised Shell Isle where
  the Shell Below sleeps. Two rules came out of it: shores that only
  graze each other count as sealed and go to rock, so join them with
  tunnels centre to centre; and underground, rock is high ground, so a
  tile directly under rock is a cliff face: an exit at a map's top edge
  stands a row down.
  Kingsrest is the tenth, the old kings' moor after Limgrave's heath and
  Lordran's graveyards: a broad moor with three tongues out to its gates
  (the Moor Gate, the Grey Road to the Grey Gate, the Fen Path), grassy
  barrows rising out of the dead wood of the Heath and Barrow Field,
  Gibbet Hill, the Dead Mere, and the King's Barrow, two exact steps with
  the Barrow King on its crown and the Barrow Cave at its foot. A grown
  relief lost its top step there, so the great mound is built from blocks,
  with land of its own under it so its back does not stand in the sea.
- **The three underground maps are three different places.** The
  Underwell is the one people built: square halls and straight
  corridors on a cross from the well (`ground()` rectangles, `tunnel()`
  lines), torches in brackets along the walls (`sconce`), lit warm amber
  on brown-black rock, with only the Dig left as ragged rock because it
  is the tunnel nobody admits to. Graveroad is a tomb: the darkest map,
  cold black rock, its fires burning ghost-green, green grave-mist, and
  the dead laid in rows (the kings' two ranks before the Great Barrow,
  the Ossuary Galleries' rows, graves running into the Drowned Graves'
  pool). Hearthdeep is the quiet wonder: the brightest map, pale
  blue on deep-blue rock, few fires, the gold glowing far over the
  water, stone trees standing in the lake and in the Stone Grove. Each
  map's light is `UNDER` in `AtlasScene.ts`.
- **Every unit is under the light.** The cloud, light and HUD layers sit
  above any map up to 300 tiles tall: they once sat at 5000, so on a map
  over 63 tiles tall (Graveroad is 96) everything south of row 63
  sorted above the darkness and shone at full brightness.
- **Underground maps are rooms and passages in the dark**, not mazes:
  separate chambers cut from solid rock, joined by bending `tunnel()`s
  three tiles wide (under rock a tile is a cliff face, so a narrower one
  cannot be walked), fallen rock (`rubble()`) in the larger chambers, and
  most of the canvas left as rock. The scene lights them near black but in
  pools round fires, exits and gold, and open water takes the area's own
  tone, dimmed. Underwell branches from the well, Graveroad zig-zag
  down to the Weaver, Hearthdeep is a lake with shores on three sides and
  bare rock on the fourth. Passages are `passage()`s: a tunnel with
  alcoves cut into alternate walls every few tiles, bones or a spike in
  most and a torch in one. Pools are ragged `lake()`s and winding
  `river()`s, never `pond()` strips; no trees grow below (`stone()` turns
  leftover woods to floor); floors stay teal, olive and at most mid green,
  the light coming from the fires.
- **Every area is built its own way, and floats.** Sea and sky maps are
  padded 10 tiles with open sea or sky (`pad()`, which runs each edge
  exit out along a causeway to the new edge), so land never fills the
  frame. Only Emberwood keeps the wooded `maze()`; elsewhere the ground
  is shaped to its place: Lanternport an open town with hedgerowed fields
  (`hedge()`), Brasscrag knolls, outcrops and scrub copses round the
  mountain's foot, Greyfall open courts with clumps of dead wood in
  its bailey, Sunhold plazas with tree avenues (`avenue()`) and
  one hanging garden, the Steps bare isles with lone trees, Kingsrest
  clearings walled by dead thicket.
- **Stillmere** is a spiral that climbs: one causeway of reed coiling two
  turns inward through black water, each district a tier higher than the
  last (Causeway Landing on the lowland, the Eel Shallows, the Drowned
  Village, the Lizard Warren ringing the heart, the Chapel Mound on the
  fifth height at the centre over the sinkhole). The engine's heights stop
  at five, so five districts. A tier ends where the coil runs east-west,
  the only place a stair can stand (stairs sit beside a table's bottom
  row). The higher tier's first two columns are cut back below the coil's
  centre line in a straight notch, so the stair has lower ground above and
  below it. A notch that followed the ragged edge put the stair over water,
  and the engine then erased every tier above.
  The fen tells its story inward along the causeway, and each thing stands
  where its people would put it (`spot(turns, along, out)` places on the
  coil, `out` toward the water side). Stiltwater's militia hold the landing,
  with a jetty, a hut over the water and its boat below. The moor's dead
  are buried at the Barrow Rise beside the Barrow Path, stakes in rows. The
  fishers' stilt village runs along Eel Shallows, each hut with its boat and
  catch, one shared fire. The Drowned Village's houses still line both
  sides of its old street, no fire lit, reed closing over its end. The
  lizard-folk's stakes stand at the top of the stair, their huts ringing
  one fire. The cult's ring of stakes circles the sinkhole under the chapel.
  Sharks keep to the deep channels, out of the shallows.
- **Stiltwater** is a stilt town: no land to speak of, a web of a dozen
  small timber platforms on the shallows knotted by boardwalks into short
  ways and loops. Each platform is a room with one job (the toll landing,
  the fish market, the saltworks, the net lofts, the village, Gull Rock,
  Pirate Cove, the raised Lighthouse Rock and Militia Fort, Smugglers'
  Steps, the eel pens, the Shingle Spit out to the Fen). It is compact, not
  an open world: the boardwalks are the only ways.
  The walks tell its story. The catch and the salt go out over the Old
  Bridge, so the market and saltworks crowd the landing. The fishers live
  at the heart, where every walk meets. The pirates hold the far west,
  joined to the town by one plank off Gull Rock, where the militia keep a
  watch, and the fort's guns face the cove. The smugglers' landing under
  the village has no way on but the water. Boats are moored at the
  platforms, sharks keep offshore past the pirates, and the town stands on
  one green timber, the pirates' and smugglers' ground a shade darker.
- **Kingsrest is clearings in dead thicket**, about a screen each, so
  every few steps is a new place: the Moor Gate, the Wayshrine (the first
  fire), Barrow Field's four mounds, Gibbet Hill, the Burned Hamlet, the
  Mourners' Way up to the King's Barrow (two steps, the Barrow King on its
  crown, the cave at its foot), the Diggings, the Troll's Grave, the
  Dead Mere, the Grey Road and the Fen Path. `finish()`'s `open` is the
  clearings' ragged ellipses; the lanes are roads, so they stay clear, with
  loops round the Mourners' Way and the Troll's Grave. It was a
  tableland, one plateau 88 by 50 with a few trees on it: up close it
  read as empty, and woods grow only on lowland, so nothing could wall
  it. Ground a landform names is never absorbed as a pocket, so a small
  barrow keeps its district's colour.
- **Greyfall is now a citadel-crag**: no walls or blocks, but one
  great rock rising out of the rot-marsh in four ragged tiers (the Lower
  City, the High City, the Warlord's Hall, the Grey Keep on its crown), the
  tiers alternating stone colours, with a spur west for the gnomes' Sky
  Bridge to land on. Rotfield, the Crater shrine, the Ruined Chapel, the
  Gallows Yard and the Ashen Approach lie in the marsh round its foot.
- **Greyfall is drawn after Lanternport** (`CITADEL`, `PITS`): each
  place its own landform, packed narrow, not tiers of open flat. The Grey
  Keep on its own crag in a chasm of rot, reached by one bridge off the
  Warlord's Hall, a horseshoe round the chasm (Lanternport's crown in its
  moat); the High City walled, towers and perched archers at its corners,
  Lords' Row as a two-wide alley of houses under the Counting House, the
  Champions' Pit sunk a height into it, the Garrison in one line on the
  east rim, a gate bastion off its south face; the Lower City's smelter
  row along the wall's foot and the goblins' alley of huts; the Pits a
  spoil rim round a bench round the Crater's floor, the rot falling
  through a gorge in the rim, diggers hauling to an ore heap nothing
  takes; Rotfield's fenced crop boxes; the Gallows' gibbet avenue and
  pens. No side runs straight: `jrect` steps each tier's edges in by a
  tile or two in runs of two to four, on an underlay of the tier below
  so a notch drops one height, holding the rows and columns a stair or
  bridge needs. The High City breaks its grid with the Ash Square's dead
  great tree on Lords' Row, the Gilt Market at the crossroads, the
  Treasury Rock raised a height, and a gallery bridged over the
  Champions' Pit. The taken at work are black pawns, harmless, and stand still once
  the Warlord falls; the pens empty and the drill stops.
  Fires by runback: the road in (Grey Gate 21), the Sky Bridge's head
  (40), the Gallows, and the Hall's forecourt (Keep door 34); farthest
  tile 48. Tally's fire on the Pits' rim is a campfire. No foe stands
  within REST_CLEAR of a fire.
- **Emberwood** keeps its maze, but its hills and Troll's Hollow (once a
  rectangular ring of blocks, now a raised arena of ash) are landforms.
  The whole wood has one floor colour: per-district colours met in
  straight lines through the trees and read as painted patches. Colour
  changes only up a cliff (Smoke Bluff, Troll's Hollow and the Burn's
  mound in ash-gold), the Burn is scorched by its dead trees, and the
  pines run through every wooded district with yellow among them. On
  every area map a forest tile takes its tree kind from a spot up to four
  tiles off, so two districts' woods mingle at their border. A fire at
  the Cinder Ford is the rest before the bull, and goblin posts hold the
  ford and the climb to Crag Foot.
  Reworked after Lanternport (`docs/world/emberwood/design.md`): two storeys cut by one
  river. The floor is the burnt maze; the Boughs are the goblins' raised
  tables over it, Warren Hill and Smoke Bluff joined by the Treetop Walk
  over the Run, the Chief's Mound in the Burn by the Ash Walk to the
  Postern Crag. The Run now crosses edge to edge, so every way north picks
  a crossing: the Pine Ford, the Treetop Walk, the Cinder Ford, the East
  Bridge. The Postern lands on the crag's crown in the south-east and
  steps down three ledges over the Burn. Three jobs pull the player across:
  open the Ember Gate home through the overrun Palisade, rest at the
  Cinder Ford (the wood has one more bonfire, on the Postern crown; every
  other fire is a campfire), and follow the steward's notes from the crag
  to his bones on the Ash Road.
  The Rockpile (`rockpileDown`) heaps the Cinder Ford's bridge shut until the
  bell of Highward's old keep on Warren Hill's crest is rung; a cutscene
  watches the boulders roll into the Run.
  The Drawn Plank (`drawnPlankDown`) bars the Treetop Walk from the bluff
  until dropped from Warren Hill. Folk back each place: Dunn returns
  to the Palisade once the gate opens, Brother Fenn in Old Pines, Wren at
  Smoke Bluff's foot.
- **No rectangles left.** Sunhold's Sun Steps and Throne Isle,
  the Cloudstair' Broken Stair, Windward Rest and Bell Isle, the
  Underwell's Ossuary, Graveroad's Great Barrow and Hearthdeep's Shell
  Isle are landforms now; no area map calls `block()`.
- **Fences, buildings and woods keep their distance.** A fence stands on
  open ground of one height, a tile clear of any building, fire or other
  fence, off the roads, and moves to the nearest place that fits; a
  building never stands on a road (stock may); authored woods on a cliff
  face are cleared once the terrain is laid; a thin line of woods is
  drawn as a hedgerow of bushes, and only a mass of woods mingles its
  trees with the next district's.
- **Area maps carry no banner**: an area's name is on its land, and
  "Leave to the title" is the one control left at the top.
- **Area maps draw no roads.** A road there is open ground in the
  district's own colour: the engine's roads still keep woods and buildings
  off it, but a road tile's other colour read as a stripe painted across
  the districts. The atlas keeps its drawn roads.
- **Districts are landforms, packed like the atlas.** `shape(level, cx,
  cy, rx, ry)` lays irregular ground at an exact height, an ellipse whose
  rim wanders by noise, with a corner squared off on each lower flank so a
  stair can stand there. Each landform finds its own stairs onto the ground
  under it. Lanternport is built from them: the Keep on Highward's crown,
  the Upper Town and Old Town below it, the Northwood and the Mine Hills as
  uplands either side, and the Moor Watch's bluff. Land runs to the frame's
  edge (sea and sky maps keep a margin of only 3 tiles), except behind Highward, where
  open sea puts the Keep on a sea cliff. West Fields owns a `box` edged on
  its hedgerows: by nearest seed, flat ground met the Lower Town in a
  straight diagonal. A market of stock heaps and traders' houses fills the
  square's east side.
  The capital's tiers nest, each wholly inside the one below with ground all
  round, so a tier is reached only from the tier under it. Overhanging tiers
  stood on the lowland with stairs from the ground to the third and fourth
  heights. The hub is the brightest map, green ground climbing through fresh
  green to a gold capital. The capital is a hill town: Highward on a
  headland with the sea on two sides, the tiers stepping down to the
  south-east, each tier its own work (the garrison's soldiers drilling, the
  chapel and gardens, Old Town's market and trades). The Lower Town is
  clusters after the Witcher's Oxenfurt: a paved market round the Old Well,
  a west quarter thinning toward the archery butts, an east quarter of
  smithy, garden and barracks, the docks, and a watchtower at each gate,
  joined by bending streets the map draws (`streets: true` on the area). A
  grid of houses read as two rows. Roads run on to the farm, the lumber
  camp, the miners' camp and the lighthouse, and carriers walk between them.
  West Fields is a farm of fenced fields drawn in crop rows (`crops` on a
  district) and fenced pastures, on the town's own green: painted field
  colours read as flat patches, and tree hedgerows as walls. Stacked
  rectangles and full-width bands both read as slabs and were dropped. A
  landform names its district (`shape(..., owner)`) and gives it every tile
  it covers, so one landform is one colour. A district's `levels` names the
  heights it takes on the lowland and elsewhere. Any patch of a district
  under 60 tiles that is not its main piece goes to the district round it,
  so the noise in the borders leaves no islands. `districtAt` is base-36,
  read with `districtOf()`.
- **One bonfire in Lanternport.** It stands in the market square; the
  town's other fires are `campfires`, lit but no rest. The Lower Town is a
  bowl after Firelink: `rim()` rings the square with raised ground, cut a
  tile clear of every road. The main road west and east and the docks lane
  south are the passes out, Old Town's cliff closes the north, and the
  rim's stairs stand in the passes. The houses sit on the rim. The Old Well
  is on its east ledge, off the square but in view of the fire. The two
  back lanes that cut the rim's corners are gone. The bonfire stands at the
  bowl's centre, with copses on the rim and in its corners.
  Every way out starts on the bowl's floor. The high ground is the climb,
  after Firelink's stair to the Burg: twin stairs up the bowl's north wall
  onto Old Town, then the Upper Town, Highward and the Keep stacked up
  the bonfire's column to Highward on its sea cliff. Rim arms reaching
  out as ridges (`ridge()`) were tried and dropped: they read as nowhere.
  Lantern Point holds five ways, each with a tell: the Lantern Road west
  (`lanterns()` along it; golden motes drifting off the fire along it,
  after Elden Ring's guidance of grace, were tried and dropped as odd), the
  Graves up the hill north, the Old Well by the fire, the pier south and the
  cove east. `solidCells()` is what no one walks through (props but gold,
  bones and boats; fence posts). The scene adds rocks and stumps standing
  in open ground, never at an edge, so none seals a pass, and a test walks
  every area round the solid props.
- **The castle is a region, not a terrace stack.** After the Undead
  Burg, the Undead Parish and Dark Souls 3's Undead Settlement, the
  castle above Lanternport splits into areas of their own, joined in a
  climb: the Lower Burg, the Ramparts, the Chapel Ward, the Keep (laid
  out as hillsides now, below). On the Ramparts the Rampart Boar (the
  minotaur's sheets, iron-tinted, bigger, harder) holds the Bull's Wall.
  Past him the Ladder (`opens: "ladderDown"`) drops to the Burg's square,
  where its foot is `shut` until then, and the Gun Bridge crosses the
  ravine under slingshot gnomes to the Chapel Ward's door. A crossing
  lands at the exit of the same name (`greyfall.via`), since two ways
  join the Burg and the Ramparts. The upper ward's back stair climbs to a
  landing on the Bull's Wall, fogged with the walk's two ends while he
  stands (an arena's `gate` holds any number of fog runs): a second way
  into the boss room, and once he falls a loop home through the wards,
  its gold at the wall's foot where the walk looks down on it.
  The Chapel Ward (`chapel`), after the Undead Parish: the cloister walk
  round a square pond (dead monks on their rounds), up to the chapel
  terrace and the Ward's bonfire at the monastery's door, after Dark
  Souls 3's Cleansing Chapel, one fire every way starts from. West along
  the terrace, the bell roof a height above, fogged while the Stone
  Warden (the troll's sheets in stone, no troll's moves) holds it, the
  Postern to Emberwood off the roof, barred until he falls; east along
  the terrace at its own height, the forge yard, Brenna, and the pier to
  the Old Lift (opened by riding it); the yard's stair down to the
  cloister closes the loop. The town's Ember Gate is now a shortcut, opened from the wood: Emberwood
  comes after Highward. Every way between areas is a thing to see: a
  stair in the terrain's own tiles, a gateway between towers or a bridge or causeway to it, and
  no fog across it (fog marks only a boss room): a road off the map's edge ends between two
  torch posts, a way in the map's middle is a building's door or an arch in the rock, gone
  into with E; a ladder is a run of fence, a lift its platform. Solid props block a base centred under their art (an
  even width rounds down), so none juts out to one side. The Keep
  (`keep`), Highward's crown, its own area where the harbour's castle
  and Keep terraces used to be: in at the Keep Gate off the Burg's Upper
  Streets (an exit with a `key`, barred by the pack's fence until the
  Ember Key is carried), the gate court, the bailey (Corwin at the
  barracks, the Keep's bonfire; no guns or drill, so after the Burg and
  the troll it reads as a rest, like Firelink), and Highward on its terrace a
  stair up, Ansel on the wall, the Watch Lift up to the Cloudstair,
  shut until ridden down. Tidewake is a sea cave on the underground
  tier, narrow tunnels from the grotto to the antechamber's fog; the
  Bull's Ring is its own cavern area past it, walked straight into with
  no fog (an arena with an empty `gate` has no fog, mist or seal; its
  boss bar shows once you stand in the room with the boss in
  view), and the boat out to Lanternport. Every
  fightable boss fights in a closed arena; walking into its fog walks you
  two steps in, and it holds until the boss or you fall.
  Since then, after the Ring, the first four bosses each hold an area of
  their own, and that area is the arena and nothing else, a land apart:
  in at a gate from the land before, straight into the room, and
  past the boss his exit (`guard`) into a new land. Like the Ring, each is
  walked straight into with no fog (an empty `gate`): the land is the
  room. The Bull's Wall (`bullwall`): the curtain wall alone, three wide
  over the drop, from the Ramparts' walk to the Chapel
  Door, no way round him; the Ladder to the Burg drops off it past him.
  The Belfry (`belfry`): the bell loft alone, cramped round the bell's
  timber frame (a fence), from the chapel terrace's Bell Stair to the
  Postern down to Emberwood. The Ember Hollow (`trollpit`): a round floor
  of ash walled by pines and ringed by fires, room for every charge, from
  Emberwood's Ash Road to the Crag Stair, so Brasscrag now come after
  the troll. The King's Barrow (`barrow`, under the moor): the throne hall
  alone round its ring of pillars; the Barrow Cave's lift lands in it, not
  Graveroad, and the King's Stair goes on down to Graveroad's Great Barrow.
  On the world map the Chapel moved east and Emberwood six tiles west
  to make room.
  That was turned back: a land apart for each room read as too many
  small areas, so each boss room grows onto its land instead, at its own
  size, after the Souls games' rooms at a land's end. `annex()` lays the
  room's finished map onto the land's at an offset, keeps only a belt of
  the woods it was framed in so the land takes the room's own shape, joins
  the two along the road that used to be an exit, and puts fog across the
  room's mouth. The Ember Hollow was first: it stands on Emberwood's
  north shore at the Ash Road's head, which moved the wood 38 rows down
  its own map. `MOVED` in `areas.ts` records each such move, so a save's
  lit fires, gold stones, rest and dropped gold follow it once
  (`rehome()` in the scene); "Take the road the steward took" is now done
  on meeting the Bull (`minotaurMet`). On the world map Emberwood is drawn
  at a fifth, two tiles further west, to stay clear of the Keep.
  Highward's six wards went to three the same way. The Outer Burg
  (`burg`) is the Lower Burg with the Ramparts north of it up the Rampart
  Gate's road and the Bull's Wall on east off the walk, fogged where the
  walk comes onto it. The Chapel Ward (`chapel`) has the Belfry over its
  bell roof, fogged where the Bell Stair comes into the loft. The Keep
  stays its own, behind the Ember Key. The Ladder and the Bell Stair
  join two spots of one map that no ground joins, so `annex()` keeps them
  (`keep`) as ways from one end to the other of the same name: the page
  reloads the same area and the scene lands at the end not left
  (`greyfall.viaAt`); a guard on one is not lifted by a fire lit past it,
  there being none.
  First laid, the Ramparts' streets were lowland against the Burg's crest
  three heights up, and a stair cannot climb off a table's north side
  (it lands a row south), so there was no walking up; the Ramparts and
  the Bull's Wall now stand two heights higher (`lifted()`), level with
  the crest. The two wards are no longer hill areas framed in woods to
  the edge: `unframed()` turns woods out of reach of ground to sea, a
  belt two to four deep left, and `frayed()` bites the old frames'
  ruled shores into bays, so each ward is its own shape in the sea.
  Then the three became one, Highward (`burg`), a single hill. The
  Chapel Ward stands east of the Gun Bridge, which steps down four
  heights off the wall to its door, one stair and landing a height,
  each a row lower (a stair descends east only so, landing a row
  south); the Bull's Wall is fogged at both its ends. The Keep stands
  west of the Burg, its gate road a step down onto the Burg's, and the
  Keep Gate is a lock on the Ember Key, no longer a way out. An area
  now holds any number of boss rooms (`arenas`): fog, mist and shifts
  are kept by the boss's kind, and the boss bar takes the room the
  captain stands in. A quarter grown on keeps the place it was
  (`ward`): walking into it counts that place reached (`keepReached`),
  the compass points at it while a task still wants it, and its foes
  keep that place's weight (`weight`: the Chapel Ward 1.3, the Keep
  2.1). `districtAt` takes 62 quarters a map, past base 36. On the
  world map Highward is drawn at a twelfth, a tile its land where a
  sixteenth of its block is, so its walls and bridges hold together.
  For a time, the hub moved off the town to Lantern Point, a headland in
  the south-east corner (Firelink is a ledge at the edge, not the middle):
  the Shore Road from Tidewake lands on it, the lighthouse fire is the
  Lanternport's first bonfire, an inlet against the Moor Watch's bluff leaves
  the shore path the one way west, and the Moor Watch's hill behind the
  point is the Graves: a path up its slope through gnolls and gold bait
  to the Moor Gate on its seaward edge (the coast strip that once ran
  north to a lowland gate read as a dead end, and the hill as scenery). An
  exit's `shut` flag bars a shortcut from this side until it is opened
  from the far one (the Moor Gate, the Watch Lift). The market's fire is
  a campfire; the goblin camp's on the Ember road is the second bonfire.
  After Firelink, the bowl carries one axis through the fire: north the
  stair up to Highward and the sky, south the Old Well on the bowl's
  floor, down to the drowned. A gate tower marks each pass mouth. Ferrow
  at the fire says the goal (the Grey Gate's two keys), why Highward is
  shut, and warns off the well. The countryside is thresholds, each a
  taste of the region past it: Stiltwater's fishers and yellow militia at
  the Old Bridge, the lumber and goblin camps on the Ember road, the
  moor's dead along the Moor Gate road, the mine's ore carried to the
  smith; the lighthouse keeps gold and a note. Notes on the ground at the
  well's lip, on the Keep looking east, and at the lighthouse. The castle's stairs are an
  area `lock`: shut until the Ember Key is carried, or opened from inside
  by coming down the Watch Lift.
  Reworked since, and what holds now: the hub is Lanternport's one
  bonfire on the Lower Town's shore (a corner hub with the way on in the
  far corner was a cross-map trek; the bowl's fire was moved down here),
  Ferrow and Tobin at it, the Old Well above it. You come from the Bull's Ring by boat (`The Boat`,
  a `lift` crossing drawn as a moored boat, E says "Take the boat to"), not a lift
  up through the rock, landing on the docks' pier below the bowl. The
  climb runs straight up from the fire to the Burg Gate, Highward's
  gatehouse on the hill's crown, towers beside it. The way to the Burg is
  the gatehouse's door, on its front facing the bridge, so the climb ends at
  the gate and not round the back. The woods run right up to the citadel's
  back wall (`wooded(m, top)`), with no way along there. The Upper Town is
  three heights in one line and every stair goes on: the Great Gate's
  stairs onto the Lower Circle, the gate square's two and a west one
  onto the Wind Ward, its bridge over the moat to the crown. The sea is gone, since a gate to an
  inland area must not lead into the sea. The Old Lift from the Chapel
  lands at Old Town's east foot, near the hub. The castle areas are no
  longer rooms in the void or terrace pyramids: each is a hillside of its
  own ground with woods round it (`HILL`, `wooded()`; the woods take the
  nearest district's dress, a boss room's excluded so its mist stays
  tight). The Burg is a town of blocks, each a yard or house a height
  above three-wide lanes up its own stair, dead hedges closing some
  lanes, the square sunk in a bay of the upper town's wall; the Ramparts
  three heights, the lower ward with its gate yard, drill yard and
  stores, the upper ward's burned tenements under the wall, and the wall
  walk over both, the east tower and Gun Bridge reachable only along it; the Chapel a cloister, a terrace and the bell
  roof, the forge yard raised with a pier to the Old Lift on its lip; the
  Keep a gate court, bailey and castle terrace. Every way out on foot is
  a path three wide to the map's edge (`edgeWay()`), its road painted,
  and needs no fog: a gate is seen by its path, fog is for boss rooms only
  (Tidewake's antechamber gate lost its fog too). Two traps met on the way: high ground no
  stair reaches is lowered by `finish()`, so a stepped base with no
  stairs flattens; and a ground strip only reachable along a cliff's foot
  is no way at all, as the row under a terrace is its face.
- **A district is one colour.** A district's `palette` can be a single
  tileset colour for all its heights; Lanternport's districts each are, in
  the atlas's family (an olive lower town climbing to a gold castle,
  fresh-green fields), and district borders are
  broad and gentle so the colours meet in curves, not a patchwork. A
  district's `decor` thickens its bushes and rocks, for the atlas's
  texture in the grass.
- **Each height a shade lighter.** `groundColours()` paints an area map:
  each shelf is at least one shade lighter than the ground just below it
  (teal, olive, green, fresh green, gold, darkest to lightest), so every
  cliff reads as a step up; only gold over gold is allowed, at the
  Lanternport's Keep and Brasscrag's summit, five heights with no teal lowland
  (teal ground reads as the sea). Palettes start dark enough to climb, so
  the lift rarely changes a tile; a test holds every area to it.
- **Brasscrag is a mountain, not a pyramid:** five reliefs of their own
  shapes grown into each other (the summit massif, a broad west shoulder
  where Old Bamboo waits, a long thin east ridge, a squat north crag with
  the workshop yard, a low south spur with the gold mine), outlines
  wandered by noise, the stairs placed by the terrain. Nested rectangular
  blocks read as a stepped pyramid and were dropped. The mountain's
  districts share one ramp by height (`MOUNTAIN`: fresh grass, green
  slopes, bare rock, a gold summit) so its tiers read without a patchwork;
  scrub dresses its lower slopes and boulders its upper. A stream runs off
  its west face under a footbridge, a tarn sits under the outcrops, and the
  gnomes' Terraces, a raised shelf on the southern spur, are fenced plots with their stock.
- **Each area has its own frame and silhouette:** Lanternport taller,
  with Lighthouse Point curling round the bay; Emberwood a long valley
  with the sea biting its corners; Brasscrag tall, with the Southern Spur
  running into the sea; Greyfall's coast broken into coves and
  stacks; Underwell a chain of caverns.
  `test/areas.test.ts` checks every mapped area: every exit and height can be
  reached from the entry, every bridge deck stays raised, all land belongs to
  a district, and every building sits wholly on its ground.

## The forge yard

Built in the Chapel Ward, where Brenna works. The pack has no smithy, forge
or anvil, but it has enough to compose one.

| Piece | Asset | Use |
| --- | --- | --- |
| Workshop | `Buildings/<Colour> Buildings/House3.png`, open-fronted and timber-framed | The forge shed |
| Armoury look | `Barracks.png`, crossed swords over the door | A bigger weapon smith |
| The smith | `Units/<Colour> Units/Pawn/Pawn_Interact Hammer.png`, 6 frames (plus `Idle Hammer`, `Run Hammer`) | A pawn hammering at the forge |
| Forge fire | `Effects/Fire/Fire.png`, 7 frames; `Particle FX/Fire_01..03` | The glow, and sparks |
| Smoke | `Particle FX/Dust_01`, `Dust_02` | Smoke from the chimney |
| Tools | `Terrain/Resources/Tools/Tool_01..04`: hammer, axe, knife, pickaxe (64px) | A tool rack beside the shed |
| Ore and stock | `Terrain/Resources/Gold/Gold Stones/Gold Stone 1..6`, the wood and meat piles | Stockpiles |
| Swords | `UI Elements/UI Elements/Swords/Swords.png` | A UI icon for a smith's menu, not world art |

Missing:
- **An anvil.** The one piece that says "blacksmith" at a glance. Use a
  decor rock as a stand-in, or draw a 32x32 anvil in the pack's style.
- **A forge, furnace, chimney or bellows.**
- **A smith character.** The hammering pawn is a builder; it reads as a
  smith only beside a forge.

The plan it was built from: `House3` as the shed, a hammering pawn
at an anvil out front, a looping fire with sparks and chimney smoke, and the
tool icons and ore laid out beside it.
