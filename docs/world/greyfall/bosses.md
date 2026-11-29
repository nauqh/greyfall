# Greyfall: the keepers

Each boss fights in an arena area of its own and holds the way on until it falls. Numbers live in the code, not here.

## The Grey Warlord

- **Where:** the Grey Keep, off Greyfall's crown (area `throne`).
- **Who:** The Citadel's last lord, who ordered the Deep Cut. When the cold came up it he set the warm stone the miners lifted out of the Hearth as a crown and put it on. It keeps him warm by drinking warmth from everything near him, so the Grey lies thickest round him. He has forgotten his name and kept his crown. He is not the Grey; he is the drain it runs into. Folk think he is the Grey itself.
- **Guards:** The Throne Stair up behind his throne to the Throne Isle.
- **Its fall:** Raises `warlordDead`: the crown stops drinking and the Grey thins; it does not go, because the Hearth is still under water. The first ship ties up at Lanternport, Penny is freed in the Gallows Yard, Ansel is back on the wall if he lived, Quill gives the Stilled Bell.
- **Moves:** His crown drinks the warmth from whoever stands within two tiles of him, drawn as a grey ring: the wanderer's stamina bleeds away there and does not come back. His mail turns most of a blow except after the crown comes down, the last blow of each string: a cleave, a quick second, then the crown brought down late; or a lunge that ends at the mark and the crown after it. Count the blows, wait out the crown, strike, step out. The Grey run along the ground, lying long, so the hall closes in. Past seven tenths the cold rings out round him, the ring reaches three tiles, and his taken garrison comes after a crown when none stand. A note at the door says the warmth leaves you near him. Past his line the cold also rolls out from him seven tiles in a quick wave: roll through it as it passes.
- **Drawn with:** the Black Warrior's sheets, half again as big and tinted warm gold: the one thing in Greyfall that has kept its colour. His taken are Black Warriors tinted grey (`FOES.taken`).
- **In the code:** stats `FOES.warlord` and moves `BOSS_KITS.warlord` in [hero.ts](../../../packages/engine/src/hero.ts); the arena is `throne()` in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).
