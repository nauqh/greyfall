# Greyfall: the keepers

Each boss fights in an arena area of its own and holds the way on until it falls. Numbers live in the code, not here.

## The Grey Warlord

- **Where:** the Grey Keep, off Greyfall's crown: a long hall split by two lines of staked skulls up to the dais, a raised gallery down each side, dead woods in its corners (area `throne`).
- **Who:** The Citadel's last lord, who ordered the Deep Cut. When the cold came up it he set the warm stone the miners lifted out of the Hearth as a crown and put it on. It keeps him warm by drinking warmth from everything near him, so the Grey lies thickest round him. He has forgotten his name and kept his crown. He is not the Grey; he is the drain it runs into. Folk think he is the Grey itself.
- **Guards:** The Throne Stair up behind his throne to the Throne Isle.
- **Its fall:** Raises `warlordDead`: the crown stops drinking and the Grey thins; it does not go, because the Hearth is still under water. The first ship ties up at Lanternport, Penny is freed in the Gallows Yard, Ansel is back on the wall if he lived, Quill gives the Stilled Bell.
- **Moves:** His crown drains stamina up close. After the cleave he backhands anyone who stays, lunges after a retreat or drops the crown straight away if you run too far. Hold the far end of the hall and he lunges to close it. Dodge the late fall, then spend the stamina it gives back striking through his mail. The Grey lingers along the floor. In the second phase his reach grows and cold rolls out in waves. A broad gold ring marks the last phase. Step inside it, dodge the crown and watch for a rush. Step out of the sweep, back inside the cold ring, then off the mark before the crown falls again. At range a wave of cold or a lunge follows it. He fights alone.
- **Drawn with:** the Black Warrior's sheets, half again as big and tinted warm gold: the one thing in Greyfall that has kept its colour.
- **In the code:** stats `FOES.warlord` in [hero.ts](../../../packages/engine/src/hero.ts) and moves in [champions.ts](../../../packages/engine/src/bosses/champions.ts); the arena is `throne()` in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).
