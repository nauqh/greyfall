# Building a land's map

How to make a land's area map read as a place rather than a level: the bar, the order of work, the patterns that carry it and the traps in the builder. Learned reworking Greyfall after Lanternport (`harbour()`, the bar every land is held to). A land's own layout lives in its `design.md`; the builder's API is under "Area maps" in [ATLAS.md](../../ATLAS.md).

## The bar

Run `pnpm area <id>` before and after. It prints density against Lanternport's, straight edges against Lanternport's, runback from each way out to the nearest bonfire, and foes in resting range of a fire, all in builder coordinates. Its flags (listed at the top of `scripts/area-report.ts`) draw the map (`--map`, `--png`), place every way out, fire and boss (`--where`), survey for the faults below (`--audit`), and run a boss's charges on its arena (`--boss <kind>`).

The survey (`packages/engine/src/survey.ts`) is the bar made checkable: ground nobody reaches, houses that stand badly, stairs under higher ground, woods sunk in a table, and edges. The area tests hold every land to it, with each land's leftovers as ceilings (`CEILING` in `test/areas.test.ts`) that a rework lowers.

Lanternport sits near 4 props per 100 land tiles, 100 buildings and 50 folk at work. Greyfall read as empty at 1.7 props and 36 buildings, and was accepted at 3.6 and 65. Density is the symptom; the cause is in the patterns below.

Edges and purpose are the structure, and density passing does not make up for them. A land is done at or under Lanternport's straight edges (about 7 tiles per 100 land, none longer than 6 but a stair or bridge row) and flat edges (about 4, none longer than 12), with every place and every raised level holding a reason to go there. The Highward wards passed density and were rejected as boxes; reworked to 1 to 3 on both, they were taken.

**Rock walls meet along an edge or stay apart.** Never leave two rock tiles (`%`) in opposite corners of a 2x2 square with floor or water in both other corners. The cliff faces look disconnected. Trim the weaker tip rather than block a path or remove deliberate cover. The test `never joins rock walls only at a corner` in `packages/engine/test/areas.test.ts` checks every playable map after the caverns are joined.

## The order of work

1. **Lore first.** Give each area of interest one job in the land's `lore.md`: what was done there, and what is left doing it. The map is built to the lore, never the other way.
   Then a table in the same file: every place, and every raised level or ledge in it, and why a player goes there: the way on, a shortcut that opens back, loot, a keeper or merchant, a camp to clear, a note, a view of the next goal. A level with no row is cut or given one, and the map delivers each row.
2. **Map.** Each area of interest becomes its own structure (below).
3. **Folk.** Residents with questlines go on the drawn ground last, once their spots exist.

## Patterns

**One landform per place.** Each area of interest is a shape of its own, not a band of a wide tier. The kit:

- an island in a moat or chasm, one bridge (`span`) onto it, a stair off a ledge under it (Lanternport's crown, Greyfall's Keep);
- a court sunk a height into a tier, a rock raised a height out of it (the Champions' Pit, the Treasury Rock);
- a gallery `span` across a sunk court;
- a spur, mine benches stepping up, a spoil ring round a crater (the Chapel Spur, the Mine Hills, the Pits).

**Roads, not fields.** The journey is a line: with every shut way shut, a land has one way from its door to its boss. Side branches hang on something won later (`locks`: a `guard`, a `key`, a `lever`, or `from` the far side); a branch that is only a second way round is shut or cut. Test it as "has one way to the bull" does in `areas.test.ts`. A land is one main way, four to six tiles wide and bending, with two to four branches, each ending in something worth the walk: loot, a person, a view, a shortcut back. A clearing eight to ten wide opens where there is a fight or a stop. Woods, water and cliffs shut the rest. `harbour()` lists its `lanes` and `clearings` and plants every other lowland tile; Stiltwater and Kingsrest are the same shape. After closing ground, check the runbacks have not grown, and lay no `track` across a whole land: districts split along it.

**Narrow and packed.** Ground is ledges, terraces and alleys. A tier of open flat reads empty however many props it holds.

**Buildings in rows.**

- An alley two wide: houses at its west column minus 3 and its east column plus 2, three rows apart, pinned.
- A garrison in one line along a rim: barracks, stores, butts, guns, the drill on the ground in front.
- A gate or an arch stands only where there is rock or a building to go into. A road that walks on into the next land gets a torch post either side, and a rail across it while it is barred (`exitMark` in `AtlasScene.ts`).
- A pen holds something, and has two clear rows inside if beasts live in it. `areas.test.ts` checks both.
- A gate bastion jutting off a face: a tower either side of the road, a stair up each outer corner, a lantern at each stair's foot.
- Lanterns (`sconce`) in pairs up an avenue.
- An archer perched on each tower: `who("archer", c, r + 0.25, { perch: 1.85 })`.

**Houses on terraces.** A house stands on its own ground a tile round, with no cliff face over the row behind it and its door on open ground (`standsWell` in the survey; Highward's `seated()` moves a house onto the nearest spot that holds). So a terrace holding a row of houses is four rows deep: the foot of the cliff above, a clear row, the house row, the door row. Rows of houses stand three rows apart, never stacked.

**Draw terraces by hand.** Terraces generated from rings or noise read as a template or lose ledges to the reach check; draw them tile by tile, as Lanternport's `UPPER_TOWN` and the Lower Burg's hills are, each ledge sized for the row it holds and each stair placed.

**Let the cliffs be the walls.** In `BigBanner_03.gif` the keep sits on a broad crown, the guards have a shelf barely deep enough to patrol, and a tower stands on a scrap of rock in the bay. Draw the silhouette before placing buildings. Cut a deep inlet under a lookout, carry a narrow battery out over the water or turn a stair round the end of a wall. Keep the stone square at the turn. Break the long runs, not every corner. See Lantern Point in `harbour()` and the Militia Fort in `saltreach()`.

**Check the [Tiny Swords Tilemap Guide](https://pixelfrog-assets.itch.io/tiny-swords/devlog/1138989/tilemap-guide) at play scale.** Give successive heights distinct grass colours. On the 64 px grid, paint water and staggered foam, then flat ground. For each rise repeat the overlapping 128 px shadows one cell south of the walkable tops, then the elevated ground. A cliff ending in water needs the wet face and foam; one over a yard needs the dry face. A stair beside open ground joins at the top only; beside a cliff it joins at the foot too. Check both ends in a screenshot. `apps/web/src/game/islandMap.ts` draws these layers.

**Woods stand at two heights.** The alphabet has woods on the lowland (`T`) and on the first table (`%`) only. Higher up, a wood is the table's own ground with trees on it as props; a clump of `T` ringed by higher ground is a pit cut to hold trees. `lifted()` keeps a ward's woods on its ground.

**Highward carries no paving and nothing lying on the ground** (no gold, bones, meat, logs or tools): the user's call, December 2026. Ask before taking either to another land.

**A landmark breaks every grid**: a great tree on a square (`deadTree` or `tree`, `scale: 1.6`, pinned), a market at a crossroads.

**Work moves things between places.** Diggers go in at a shaft and haul to a heap (`act: "dig"`, `heap()`), carriers fetch from it (`act: "fetch"`), woodcutters fell and stack (`fell()`). Folk standing at an act on the spot (`hammer`, `pickaxe`) fill a corner; folk walking between places make it a town.

**Flags change the scene.** `when` and `unless` on a dweller or prop: the drill stops, the pens empty, the lighthouse is lit when the land's boss falls.

**No edge runs straight.** Step each side of a tier in or out a tile in runs of two to four rows, and round a crater or a ring as a wobbling ellipse. Lay each tier on an underlay of the tier below, so a notch drops one height rather than opening a hole to the marsh. Hold straight only the rows a stair or a bridge needs. One-tile comb teeth (`##..##..##`) along a straight line are not stepping: an edge drifts two or more rows, in bays and bulges, within any ten tiles. Houses on a rim move with the rim, their rows staggered, rather than notches cut between them.

**A boss gets a forecourt, not a corridor.** The ground before the fog is a place of its own: a rest or a post, a yard wide enough to turn in, and where there is room two ways to it. A room laid onto its land by `annex()` or `compose()` needs the join shaped by hand with `spans()`, or it reads as a strip across the water. `test/approaches.test.ts` holds four of them.

## Bonfires

- Place them by measured runback (`pnpm area`): Greyfall keeps its farthest walkable tile at 46, the Keep door 33 from a fire.
- A fire is rested at only with no live foe within `REST_CLEAR` (8, Chebyshev) of it. Foes in range make it a fire to clear first, which many lands use; the fire a player arrives at, and the one before a boss, should be clear.
- The fire sprite is a bonfire and nothing else: a camp that is not a rest shows its life with `flame`, wood piles and its folk, never a fire.

## Foes and their ground

A kind's camp stands on the ground its bestiary page (`packages/engine/src/bestiary.ts`) gives it, and that ground shows before the foe does, so a player who has read the page knows what is ahead and which oil to bring. No foe camp inside a place folk still live in (a gravedigger's plot, a city of the taken, a camp the gate clears are not lived in).

| Kind | Ground | Shown by |
|---|---|---|
| Spider | dark, wet hollows | still pools, dead or stone trees in a clump, bones |
| Snake | reeds, pool edges | bushes at the waterline, `waterRock` |
| Lizard | the top of a stair it holds | a row of `skullSpike` |
| Bee | flowers, groves, gardens | a live grove, bushes |
| Bear | crags, high rock | rocks, logs, stumps |
| Torch, spear goblin | burnt edges, their camps | `flame`, `goblinHut`, stumps |
| Thief | where the road narrows | a lone hut, a choke between trees or rocks |
| Skull, skull guard | graves, barrows | `skullSpike` in rows, bones |
| Hex shaman | barrow mounds, shrines | `hornTotem`, a shrine fire |
| Gnoll | the edge of the Grey, ruins | bones, a hide hut, dead grass |
| Taken, bullman | the Grey's posts, the old garrison | black towers, barracks |
| Imp | gold left lying | `goldStone`, bones |
| Bat | caves, lofts, tower tops | a cave mouth, a tower |

The builder lays the small signs itself (`SIGNS` in `packages/engine/src/areas.ts`): a foe with none of its signs within five tiles gets one beside it. Goblins, the taken, bullmen, bats and thieves are left to the hand, since their ground is a camp, a building or a road's shape that one prop cannot make.

## Traps in the builder

- A prop with a `color` is drawn from a building sheet; only buildings have one. A coloured `watchtower` crashed the scene (a test guards it now).
- A `cave` or `goldMine` door reads right only with a cliff over it.
- A stamp writes every tile it covers: its `~` is lowland and overwrites a `shape()` under it. Draw a join into the stamp itself.
- The fitter moves an unpinned prop that lacks clear ground, sometimes across a gorge. Pin (`fixed: true`) every prop a scene depends on, and check `--map`.
- The row under a raised tile is its cliff foot, not ground: an NPC or a fire there is unwalkable.
- An NPC's `at` is in play coordinates: builder plus 3 on each axis on a padded map (the surface and the sky), the same underneath.
- A cavern is `chamber`s joined by `burrow`s, then one `erode` pass (Tidewake). Water laid across a chamber wall to wall cuts off its far side, and the finisher turns floor nobody can reach into rock.
- A stair needs lower ground at its open side and a row below that ([stairs climb diagonally](../../packages/engine/src/island.ts) along their ramp); `areas.test.ts` fails a stair whose top goes nowhere.
- The cliff foot also cuts a band: a one-tile strip of a height beside a higher band is all cliff foot where the higher one runs above it, so two pieces of one height that meet only there are cut off. `areas.test.ts` names the first unreached tile in play coordinates.
- The finisher woods any lowland pocket it cannot join to the rest by a path; a cove dug across a strand turns everything past it into woods.
- Water laid after a `stamp` overwrites the stamped ground under it: keep a pond's rows clear of a drawn table's.
