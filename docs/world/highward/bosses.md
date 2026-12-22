# Highward: the keepers

Each boss fights in a room of its ward, behind fog, and holds the way on until it falls. Numbers live in the code, not here.

## The Rampart Boar

- **Where:** the Bull's Wall, the curtain wall alone, three wide over the drop (two once its north lane falls), wandering with the hill between its gun bastions, from the Ramparts' walk to the Chapel Door: Highward's wall between the Ramparts and the Chapel Ward, fogged at both its ends. It holds the level stretch between two turns.
- **Who:** The garrison's iron-shod war boar, taken by the Grey at its post: it forgot who fed it but not the wall. Goblins running west for Emberwood came over the wall behind it, and one rides it; goblins know pit pigs. Folk still call it the Rampart Bull.
- **Guards:** The Ladder down to the Burg's square, and the Chapel Door.
- **Its fall:** The Ladder drops (`ladderDown`), a loop home through the wards.
- **Moves:** Its hide shrugs off nearly every blow; only a charge run into the parapet leaves it dazed and open. Up close a gore, then a buck round it held late. Its charge is one string: down one lane, the chief hauls it round at once to charge again where the hero went, then calls the goblins' cannons down on the wall while it turns. A daze breaks the string. Get behind it or stay beside it after the buck and it checks you with its flank. If you pull away after the check or the cannon fire, the chief can rake the lane between you with a volley before the boar charges down your new line. Past six tenths the boar throws its chief: he lands rolling and fights on afoot (`FOES.boarChief`), and the boar, drawn riderless from then on, no longer calls the cannons; it charges and doubles straight back, quicker, and between charges it can stamp a shock down the wall.
- **Drawn with:** the pig rider's sheets.
- **In the code:** stats `FOES.rampartBull` in [hero.ts](../../../packages/engine/src/hero.ts) and moves `BOSS_KITS.rampartBull` in [beasts.ts](../../../packages/engine/src/bosses/beasts.ts); the arena is `bullwall()`, grown onto Highward by `annex()` in `highward()`, in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).

## The Stone Warden

- **Where:** the Belfry, the bell loft alone, cramped round the bell's timber frame: up the Chapel Ward's Bell Stair, over the bell roof, fogged where the stair comes into the loft. Wooded hill lies under it, not open sea.
- **Who:** The belfry's bat, which roosted in the warm loft over the Keepers' bell. The bell roof is Highward's highest, coldest edge, so the Grey reached it first: the bell stopped, and the bat, taken, went on to the last stage and set as stone, still keeping the loft. It is what the end of the Grey looks like. In game, why the bell stopped is never said.
- **Guards:** The Postern down to the Emberwood.
- **Its fall:** The Postern opens: the way into the Emberwood.
- **Moves:** Stone-skinned: a blow takes a fifth but while it stands open after a move. It drops off the bell's frame onto the wanderer as they near it, like the troll. Up close its wings beat twice, then it rises and crashes onto the mark late; a step off, the bell's toll in a ring round it; further, a dive over the bell's frame; the roof's stones shaken down. Slip behind it and it skims past, banks and dives back before the roof stones fall. Past half its mate wakes on the far turret (`FOES.gargoyle`) and the Warden keeps to the air: no more toll. After the roof stones it dives, or crashes onto the mark, or beats its wings at whoever stands under it. While its mate lives it makes those banking passes between straight dives. A swing beside the bell rings it, and its toll dazes all the stone in the loft for a few seconds, once every twelve; the note at the stair says to ring it.
- **Drawn with:** the giant bat's sheets, in stone.
- **In the code:** stats `FOES.stoneWarden` in [hero.ts](../../../packages/engine/src/hero.ts) and moves `BOSS_KITS.stoneWarden` in [predators.ts](../../../packages/engine/src/bosses/predators.ts); the arena is `belfry()`, grown onto the Chapel Ward by `annex()` in `highward()`, in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).
