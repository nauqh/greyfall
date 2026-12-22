# Hearthdeep: the keepers

Each boss fights in an arena area of its own and holds the way on until it falls. Numbers live in the code, not here.

## The Shell Below

- **Where:** the Shell Isle, off Hearthdeep's lake, the Pilgrims' candles set round it inside the line the water takes (area `shellisle`).
- **Who:** A turtle that came down for the warmth long ago and grew old and vast on it, asleep on its isle over the Hearth's warmest water. The Pilgrims at Pilgrims' Rest pray to it as the Hearth's keeper and want it woken. It is only a beast, and only warm.
- **Guards:** The Shell Stair up to Stillmere, shut from the fen until it falls.
- **Its fall:** Raises `shellDead`: Ysolde walks home to the Upper Town and gives the Sister's Candle.
- **Moves:** The first blow wakes it and lands whole. Its shell turns part of a blow until it rests after an attack. Draw its spin into a stone tree or the lake to keep it on its back longer. At its head it bites, snaps and stamps late; at its tail it stamps straight away. A surge rolls out across the isle, stopped by the stone trees, and the warm water under it bursts up in patches round you. Below six tenths, make room after the surge: it can breach just past you and lie open. In its last third it heaves up close or breaches across the isle, slow to right itself after either.
- **Drawn with:** the turtle's sheets.
- **In the code:** stats `FOES.shellBelow` and moves `BOSS_KITS.shellBelow` in [ancients.ts](../../../packages/engine/src/bosses/ancients.ts); the arena is `shellisle()` in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).
