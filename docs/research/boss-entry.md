# Crossing a boss gate from above

Read 2026-12-18.

Keep E as the decision to enter. From above, the player can see the ground on
both sides of the gate. A diagonal slide or a jump to the middle of the room
breaks that spatial connection.

- In Shattered Pixel Dungeon, [SewerBossLevel.seal and unseal](https://cdn.jsdelivr.net/gh/00-Evan/shattered-pixel-dungeon@master/core/src/main/java/com/shatteredpixel/shatteredpixeldungeon/levels/SewerBossLevel.java)
  change the entrance terrain and update the map. In Greyfall, keep the fog
  visible and solid behind the party. Part the room mist as the captain
  reaches the threshold, so the player can see where they land.
- [Mob.restoreAllies](https://cdn.jsdelivr.net/gh/00-Evan/shattered-pixel-dungeon@master/core/src/main/java/com/shatteredpixel/shatteredpixeldungeon/actors/mobs/Mob.java)
  checks nearby terrain and occupants when bringing allies back. Reserve the
  first clear tile for Greyfall's living companion. The captain takes the
  next step. Keep the same companion and health, then resume Follow.
- Greyfall's [tileDistance](../../packages/engine/src/island.ts) counts a
  diagonal and a straight step equally. Picking the first nearest fog cell
  can send a player diagonally even when standing squarely before the gate.
  The [maps](../../packages/engine/src/areas.ts) have five gate runs, including
  two perpendicular entrances to the Bull's Wall. Cross straight through the
  facing tile, then step sideways if the Ash Road trees block the second step.

Playtest: approach the Emberwood fog from (65, 42) with a wounded companion
on Hold. Press E once. The captain should turn left past the fog, the companion
should emerge on the first tile with unchanged health, and walking back should
fail. Repeat with a fallen companion, who should stay down.
