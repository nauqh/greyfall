# Sunhold: the keepers

Each boss fights in an arena area of its own and holds the way on until it falls. Numbers live in the code, not here.

## The Sun Sentinel

- **Where:** the Sun Hall, hung in the sky between the city's crown and the Throne Isle, a raised gallery along its north wall, the floor between the south towers giving way (area `sunhall`).
- **Who:** Sunhold's keeper of the Sun Hall, behind its shield. The hoard heaped in the hall keeps the isles in the air; the Sentinel guards the city's height, not its treasure. Who rules Sunhold now the gnome-kings are not seen is left open.
- **Guards:** The Gilded Span over to the Throne Isle.
- **Its fall:** Drops the Sun Key, which unbars the Gilded Span.
- **Moves:** The raised shield lets 15% of a frontal blow through. Three blocked heavy blows or one parried bash stagger the Sentinel for two seconds. It takes full damage from the front in recovery and half again from behind while it carries the shield. The tower archers fire twice, aiming afresh each time. Stay close through the late ring after the pivot or double bash. Back off a little after a thrust and the ring catches you; back off further and sunfire falls ahead of the next thrust. At low health it casts the shield down in a flare. Watch for the return thrust before striking. It answers a close pursuit with another flare and a retreat with a wave. Stay on it after a flare and it may swing round instead of thrusting: parry that.
- **Drawn with:** the yellow lancer's sheets, behind its shield.
- **In the code:** stats `FOES.sunSentinel` in [hero.ts](../../../packages/engine/src/hero.ts) and moves in [champions.ts](../../../packages/engine/src/bosses/champions.ts); the arena is `sunhall()` in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).
