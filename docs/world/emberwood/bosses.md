# Emberwood: the keepers

Each boss fights in a room of the land, behind fog, and holds the way on until it falls. Numbers live in the code, not here.

## The Ember Bull

- **Where:** the Ember Hollow, a pan of hot ash steaming from its vents, walled by jungle and ringed by the goblins' fires, pinched at its waist by stands of pine, an ash knoll up a stair on its east side. Emberwood's north end, at the Ash Road's head, fogged where the road comes out of the pines.
- **Who:** One of the horned, the Citadel's oathsworn guard over its pits, and the one who left his post when the cold came up the Cut. He walked west to the warmest ground in Aurum and lay down in it until the hot ash took to his hide. The goblins, who dug under the horn for a hundred years, still obey one: they feed him, wall him in and call him lord. He met the steward on the Ash Road, and the Ember Key hangs from his harness. He is not taken. Folk think him a beast the goblins keep.
- **Guards:** The Crag Stair up to Brasscrag.
- **Its fall:** Drops the Ember Key (`trollKey`), which opens the Keep Gate. Brenna's Grey-Iron Edge and the merchants' later stock come in. Wren goes shooting by Smoke Bluff; Fenn and Dunn each remark on it.
- **Moves:** His hide turns most of a blow except while he stands spent after a move. Up close a horn swipe, a quick hook, then a stomp round him held long. From three tiles off a rush that ends a tile past the mark and leaves him blown for two seconds, the long opening, and sets the ash alight along its line, so every rush dodged leaves less floor. Past half he bellows and stomps, each rush gets a second one after it aimed at where the wanderer went, and after the second he bellows again if you are on him. Slip behind him or stand just outside horn reach and he kicks hot ash in a fan. While fire still burns he can make it erupt underfoot. Watch the old rush tracks as well as the fresh ash. A note at the hollow's mouth says the ash burns. His hoof sends a tremor rolling out six tiles round him, up close or as he squares up for a rush: roll through it as it reaches you.
- **Drawn with:** the minotaur's sheets, ember-tinted.
- **In the code:** stats `FOES.minotaur` in [hero.ts](../../../packages/engine/src/hero.ts) and moves `BOSS_KITS.minotaur` in [beasts.ts](../../../packages/engine/src/bosses/beasts.ts); the arena is `emberHollow()`, grown onto `emberwood()` by `annex()`, in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).
