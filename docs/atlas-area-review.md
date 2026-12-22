# Atlas routes and recovery

Greyfall's strongest trick is letting a hard journey turn into a short, familiar one. Highward gives you routes back to Lanternport. The Grey Keep used to make you repeat the longest fog approach in the game. Keep the climb, shorten the retry.

## What changed

- **Greyfall:** the two door guards now hold the bridge. A fire beside the castle sits beyond them but before the crown check. The shortest walk to the Warlord's fog drops from 58 steps to 25. The previous nearest fire, The High City, starts within resting range of a guard. The new one starts clear. No keys, opponents or existing save points were removed.
- **Stillmere:** two different travel rows said Lizard Warren. The inner fire now reads The Chapel Mound. The map fitter was dropping names when it moved fires. It now carries the name with the coordinates.

## What to try next

1. **Make the Ring Gate fire hard to miss.** On a fresh save, watch whether players rest before the troll. Missing it means 72 steps from Castaway's Camp instead of 34 from Ring Gate to the arena interior. If players miss it, turn the last stretch of tunnel to frame the fire before the opening. Don't reduce the troll's health to solve a navigation problem.
2. **Separate Stillmere's two challenges.** Eight foe starts lie within resting range of the Warren fire, three at the chapel. Leave the camp contested. If people arrive from Hearthdeep and immediately have to fight for the second rest too, try moving the chapel patrol down to the offering route. Test both directions before moving the fire itself.
3. **Check the Bell Stair from the player's side.** The Warden's fog is 31 steps from Bell Stair, 89 from the Chapel. Ask a player who died once to lead the way back. If they take the long route, show the stair from the chapel approach before adding another checkpoint.

## All 21 destinations on the eight playable maps

These comparisons are design references, not claims about player behaviour. The last column is a playtest or proposed change, not shipped work.

| Destination | RPG comparison | What to keep or test |
| --- | --- | --- |
| Tidewake | Dark Souls, Undead Asylum | Let the cave teach one thing before the troll: resting changes where you wake. Watch the Ring Gate stop. |
| The Bull's Ring | Elden Ring, Margit | A first boss should teach the timing of a hit. After a loss, check whether the player gets another attempt without exploring the sea channel by mistake. |
| Lanternport | Dark Souls, Firelink Shrine | Several Highward returns reach the same hub. From each arrival, have a player point back to the gate they just opened. Give the two hardest to tell apart different skyline landmarks. |
| Highward | Bloodborne, Central Yharnam | Preserve the loops. The Bull's fog is 14 steps from Wall Walk; the Warden depends much more on finding Bell Stair. Test that second route separately. |
| Emberwood | Elden Ring, Stormveil Castle | Cinder Ford and Warren Hill are both useful approaches to the Bull at 31 and 38 steps. Make one approach show the burn and the other the camp so choosing a path changes what you learn. |
| Brasscrag | Skyrim, Blackreach | From Tinker Town, try finding the ascent by following machinery alone. The Bridgehead saves 18 steps over East Ridge on the way to the fog. Give the crane a clear sightline there. |
| The Tinker Peak | Dark Souls, Sen's Fortress | The lift is the payoff. After Old Bamboo falls, check that a player sees the route to Sunhold before turning back down the summit path. |
| Stiltwater | The Witcher 3, Skellige | Four fires start clear. Keep this a breather. Test whether the lighthouse helps a player returning from the Eel Pens distinguish the harbour road from the inland causeway. |
| Stillmere | Dark Souls, Blighttown | The spiral makes nearby points expensive to reach. Keep the Warren fight; give the chapel a different recovery rhythm. Test the two newly distinct travel labels. |
| Kingsrest | Elden Ring, Weeping Peninsula | The King's Barrow fire on the moor has a guard nearby; the King's Stair below is clear. See if players understand they can push on to safety instead of clearing the whole field. |
| The King's Barrow | Dark Souls, Tomb of the Giants | Keep the short walk from King's Stair. Before the graves open, check whether the player can identify a safe patch of floor by its shape. |
| Underwell | Dark Souls, Depths | The Well Bottom is clear, the Cisterns and Drowned Chapel contested. Let the first view down the shaft establish the way back; test whether the Ring shortcut is recognizable from below. |
| Graveroad | Elden Ring, catacombs | Robbers' Camp is a guarded dead end. Keep it tempting, but use the spider pillars or silk to distinguish the way to Web Mouth at the last fork. |
| The Weaver's Web | Bloodborne, arena approaches | From Web Mouth the arena interior is 23 steps away, versus 70 from Drowned Graves. Check the fire is visible before the player commits to the descent. |
| Hearthdeep | Elden Ring, Siofra River | Preserve the contrast between the dangerous Sinkhole Landing and quiet Pilgrims' Rest. Test whether a player coming from the sinkhole can spot the refuge across the water. |
| The Shell Isle | Dark Souls, Darkroot Basin | The Causeway is the last clear rest. Give the player a view of the low shore before the lake rises so retreating uphill feels like a decision. |
| Cloudstair | Elden Ring, Crumbling Farum Azula | Use the Bell Isle silhouette as a bearing between broken spans. Test navigation both ways, especially back from Sunhold to the Watch Lift. |
| Sunhold | Dark Souls, Anor Londo | Enter from both Cloudstair and the Gnome Lift. Each route should reveal the same Sun Hall landmark before asking the player to choose a bridge. |
| The Sun Hall | Elden Ring, Stakes of Marika | The West Bridge fire is four steps from the fog. Keep the fast retry. Check that the player can still read the two bridge exits after the floor gives way. |
| Greyfall | Dark Souls, the approach to Gwyn | The court and guards are the final climb. Walk in without the crown and verify the new fire lets the player return directly to the lock after finding the last piece. |
| The Grey Keep | Elden Ring, late boss retries | Die inside, recover the dropped gold and retry. The bridge guards should stay behind the player, and the fog should still seal the fight. |

## Reading the numbers

I used `MAPPED_AREAS` and `playMapId`, not the older README count. For each joined `playMap`, I searched from each fire using `stepsFrom`, excluding `solidCells` and closed arena gates. Distances end one step beside a gate; for the four underground arenas without gate cells, they end beside `arena.inside`. Those two endpoints are different. Counts assume route locks are open and ignore moving enemies, combat, prior discovery and travel time. Rest pressure counts `FOES` starting within `REST_CLEAR` of a fire, not how many enemies will actually engage.

`pnpm area <id> --audit` checks the authored pieces separately, including patrol endpoints. Its exit distances are not joined-map boss distances. In particular, the Grey Keep exit is two steps from the new fire, but the switchback to the actual fog is still ahead.
