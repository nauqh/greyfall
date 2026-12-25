# Atlas structure, rewards, foes and economy

Every area against the RPGs it borrows from, for what the player gets by going there. Routes, fires and runback are in [atlas-area-review.md](atlas-area-review.md). December 2026, GRE-231.

## The gap

In Dark Souls, Elden Ring and The Witcher 3, leaving the road can change how you fight. Here it paid 25 gold a stone. All 36 goods were gifts, talks or shop stock; none lay in the world. The last weapon went on sale at the Stone Warden, around level 8 of 19, and the only contract was at level 2.

## What changed

- **Eleven finds** (`packages/engine/src/finds.ts`), one good to a land from Emberwood on: off the road where the map allows it, always with a foe near, marked by a pale glow. Each does something the shops do not, and charms share three slots, so a find is a choice.
- **The Shallows Snake**, a second contract, in Stillmere at level 16: three clues from the Causeway Landing through the Shallows to the Drowned Village. Contracts can now be set on the joined maps; before, a trail there would not have been laid where it was written.
- **Trade goods** from skull guards (Grave Beads) and the horned (Scrap Iron), which dropped none.

## Structure

Measured on the maps as walked (joined), by how the named places connect. A loop is a second way round; a land with none is walked out and back.

| Map | Places | Loops | Places on no loop |
| --- | --- | --- | --- |
| Highward | 33 | 19 | 11, most of them wall tops and gates |
| Stiltwater, Stillmere, Kingsrest | 31, was 30 | 12, was 11 | Pirate Cove, the Moor Gate, the Cold Springs. The Warren and the Chapel Mound count here only while the Chapel Walk is up |
| The Underneath | 34, was 32 | 12, was 11 | The boss rooms, Tidewake, Cistern Mouth. Smugglers' Nook and Robbers' Camp each have two ways, both to the same neighbour |
| Greyfall | 14 | 9 | The Grey Keep |
| Emberwood | 11 | 7 | Postern Crag, the Ember Hollow, the Crag Stair |
| Cloudstair, Sunhold | 23, was 21 | 10, was 7 | Cloud Landing |
| Lanternport | 12 | 6 | The Graves, the Charnel, the Burg Gate |
| Brasscrag | 15 | 6 | The Fallen Cage, the Workshop, the Bridgehead, the Peak |

Stillmere was the outlier: one spiral, a single way in and out. Built since:

- **The Old Quay**: two terraces off the drowned street, its plank dropped from that side only. From the Landing fire the Warren goes from 132 steps to 51 and the chapel from 141 to 60.
- **The Cold Springs**: an islet off the Shallows, the fenfolk's old laying pools, with a guarded rock over the coat.
- **The robbers' cut**: Robbers' Camp in Graveroad was a dead end; it now runs through to the lower road.
- **The Broken Span**: Sunhold's Fallen Quarter was a dead end; its planks now drop up to the Sun Steps, and both its isles have a height.
- **Cloudstair**: the Toll Span drops from Toll Watch back up to Cloud Pier, and Low Watch, a new isle, gives Watch Isle a second road from the Graves. All three ends have a ledge.
- **Smugglers' Nook**: a cut from its far corner to the cisterns' door, and its cache up on a ledge.
- **The Wood Rest**: a high timber walk from the Net Lofts to Lighthouse Rock, over Gull Rock's low road.
- **The Militia Fort's back walk**: planks from the drill yard to Smugglers' Steps; the gold there goes from 64 steps to 25.
- **The Chapel Walk**: dropped from the Chapel Mound to the Drowned Village. The first way in is as long as it was; with both of Stillmere's planks down it is about a third.
- **Names underground**: the Weaver's Web in Graveroad and the West Shallows owned no ground, and the Ossuary Galleries only their ledge; the next place over had taken it. Each now has its own.
- **West Fields**: the farm steps down in three heights, house, wheat, pastures.
- **Raised ground**: a gallery for the Ossuary's keeper, a knoll under the Pilgrims' shrine in Hearthdeep.

## Every area

Foes are rank and file; "fly" are those no blade reaches.

| Area | Compare | Foes | What going there pays | Next |
| --- | --- | --- | --- | --- |
| Tidewake | Undead Asylum | 6 | Nine notes, the lent gaff | Leave it |
| The Bull's Ring | Asylum Demon | the Troll | The fourth ember | Leave it |
| Lanternport | Firelink Shrine | 15, 1 flies | Shops, the board, the bear | Leave it |
| Highward | Undead Burg | 35 | Two bosses, Brenna's stock | 1,354 XP takes the hero from level 3 to 8. Move some to Emberwood |
| Emberwood | Forbidden Woods | 45, 4 fly | 19 stones; **Stolen Boots** by the board's two thieves | Leave it |
| Stiltwater | Skellige, a quiet port | 5 | **False Weight** in Pirate Cove | No notes at all: one at the weigh-house |
| Brasscrag | Earthen Peak | 18, 4 fly | **Cagewright's Harness** at the Workshop | Leave it |
| The Tinker Peak | Sen's Fortress roof | Old Bamboo | The lift | Boss reward, below |
| Kingsrest | Weeping Peninsula | 32, 1 flies | 14 stones; **Barrow Blade** behind the barrow, for a warmth build | Leave it: ten kinds, the best mix |
| The King's Barrow | Tomb of the Giants | the King | The Horned Key | Boss reward, below |
| Stillmere | Farron Keep | 20 | No gold; **Eel-Skin Coat** at the Cold Springs, the snake, the Old Quay's shortcut | Leave it |
| Underwell | The Depths | 19, 1 flies | **Silk Wraps** in the Spider Pillars | The planned Ossuary Warden |
| Graveroad | The Catacombs | 21 | **King's Arm-Ring** in the Great Barrow | Leave it |
| The Weaver's Web | Quelaag's Domain | the Weaver | The Silk Key | Boss reward, below |
| Hearthdeep | Ash Lake | 10, 2 fly | 13 stones; **Stone Root** in the Stone Grove | No notes, in the land with most to tell |
| The Shell Isle | Ash Lake's dragon | the Shell | The Shell Stair | An optional boss should pay more than its gold |
| Cloudstair | Farum Azula | 17, 6 fly | 12 stones; **Bell Clapper** on the Broken Stair | Leave it |
| Sunhold | Anor Londo | 18, 9 fly | 18 stones; **Gilder's Wax** in the Fallen Quarter | Six of the nine fliers are the gardens' bees |
| The Sun Hall | Ornstein and Smough | the Sentinel | The Sun Key | Boss reward, below |
| Greyfall | Leyndell in ash | 31, 2 fly | 8 stones; **Horned Maul** in the High City | Leave it |
| The Grey Keep | Gwyn's kiln | the Warlord | The end | Leave it |

## What to decide next

1. **Give Sunhold ground foes.** Done, Dec 25, 2026: the lords' guard on the Throne Isle, two more dead in the Fallen Quarter. The yellow guard stay bystanders, as the city still stands.
2. **A choice from each late boss**, as Souls games make a weapon of a boss's soul. Four of them give a key or a way on and nothing to use.
3. **Bows and prayer beads.** Weapons are ignored by the Archer and the Monk; finds give them charms only.

## Numbers

`pnpm paper` walks a Warrior through once: level 19 and 10,295 gold at the end, buying nothing. All 25 shop goods cost 13,650, so gold is not in surplus. With 10 levels in Strength and no edges, the starting sword does 41 damage a second, the Garrison Broadsword 46 and the Horned Greatsword 52; with every edge, 59, 65 and 70. The Watch Hanger does 43 and 65 with 10 in Agility. The Rampart Longsword does less, 37 and 55, for its longer reach.
