# Brasscrag: the keepers

Each boss fights in an arena area of its own and holds the way on until it falls. Numbers live in the code, not here.

## Old Bamboo

- **Where:** the Tinker Peak, the rock's bamboo-ringed summit, a land of its own, stands of bamboo his roll breaks on and a rock lookout off its east rim (area `peak`).
- **Who:** The bamboo-folk's grandsire, who walked the wheel that winds the Gnome Lift for the gnomes, paid in bamboo. The Grey came over the Sky Bridge and got into him at his wheel, the highest, coldest place on the rock; he is taken, and eats from habit. His cubs are not taken and stand round him, and run at the first blow.
- **Guards:** The Gnome Lift up to Sunhold.
- **Its fall:** Raises `bambooDead`: Moss goes up to the peak to keep the lift, and gives the Wheel Cog.
- **Moves:** A swat and a late belly slam, or a roll out and back before the slam. Get behind him and he sits down hard. His cubs run at the first blow. After the slam he throws bamboo, or swats or rolls again. After throwing he eats a portion, mending until struck. His fur parts while he eats. Past half he shakes the peak, calls back missing cubs if all fled, and throws twice. Once the food runs out he heaves a last heavy bundle at the spot where you stood after each volley. Step clear and strike while he catches his breath.
- **Drawn with:** the panda's sheets.
- **In the code:** stats `FOES.oldBamboo` in [hero.ts](../../../packages/engine/src/hero.ts) and moves `BOSS_KITS.oldBamboo` in [predators.ts](../../../packages/engine/src/bosses/predators.ts); the arena is `peak()` in [areas.ts](../../../packages/engine/src/areas.ts); its look, key and flag in `BEAST`, `BOSS_KEY` and `BOSS_FLAG` in [AtlasScene.ts](../../../apps/web/src/game/AtlasScene.ts).
