# Boss fights after Hollow Knight

Nov 30, 2026. GRE-64.

## What Hollow Knight does that ours did not

| Hollow Knight | Ours before | Now |
| --- | --- | --- |
| Moves picked at random, weighted, with a cap on repeats, so a fight is read, not memorised | Every `pick` a fixed function of range and the last move: one loop, solved after one cycle | `vary(last, ...options)` picks at random, never the last move again while another is left. Weight by listing a move twice |
| Stagger: after a set number of hits (False Knight, Hornet, Soul Master; 12 to 13 for the late bosses) the boss reels, open. Playing well makes the opening | Openings only when the boss chose to give one (recover, daze, eat) | `BossKit.stagger`: that many blows (burns aside, parried or warded ones don't count) and it reels 2s, its blow undone, hurt in full. Stone hits count, so pressing an armoured boss pays |
| Shockwaves that travel (False Knight, Dung Defender): dodged by timing, not by standing outside a marker | Every blow a static red patch: step off it | `shape: "wave"`: a ring rolls out to `radius` at `speed` tiles a second and only its front hurts, once. Roll through it as it reaches you |
| Hornet's parry stance, Soul Master's teleports, constant repositioning | Bosses walk | Not done |

## Per boss

- **Troll:** stagger 8, sweep or slam up close. Still the lesson fight, no wave.
- **Ember Bull:** `tremor` wave (6 tiles), up close or at range in place of a rush; stagger 10.
- **Stone Warden:** buffet or toll up close, toll or dive a step off, dive or rubble far; stagger 10.
- **Barrow King:** `wail` wave (7 tiles, slow) past his line; hex or gravefire; stagger 12 (only while unwarded).
- **Weaver:** bite or web up close, web or leap off; pounces unasked once raging; stagger 9.
- **Shell Below, Rampart Boar:** no stagger, the wall or tree stays their only opening. The Shell may stamp up close.
- **Warlord:** `frost` wave (7 tiles, quick) past his line; stagger 14.
- **Old Bamboo:** rolls or tosses at range, quakes up close when raging; stagger 10.
- **Sun Sentinel:** bash or sunburst up close, thrust or sunfire off; `dawn` wave past its line; stagger 10, counted only from behind.

## Second pass (GRE-244)

Dec 22, 2026. Each `pick` was run 4000 times against six fixed habits: hug,
behind, two tiles off, mid, kite and a mix.

| Found | Now |
| --- | --- |
| `every` still paced the bosses, so they stood idle but armoured for up to 29% of a fight (the Warlord past his line), and more once raging | A boss is paced by each move's `recover` alone. The Warlord's follow-up to a cleave comes 0.85 s after its wind-up starts, not 2 s |
| The Ember Bull never struck again at a mark two tiles off, or one that kept away after a rush. The Warlord only walked at one past 7 tiles | Both answer: tremor or stomp, lunge or pursuit |
| Stone Warden past half: dive, swoop, for good. Rampart Boar past its line: only the bolt. The Shell, the Sentinel and the Warlord's last phase: two or three moves in a fixed order | A choice at each: `crash` or `buffet`, `stamp`, `geyser` or `spin`, `pivot`, `lunge` |
| Old Bamboo always threw after a slam | He may swat or roll instead |
| A wave passed through walls | Whatever a body cannot stand on stops it, so pillars, trees and pits are cover |
| Dropped frames ran a phase's opener late, cutting short a blow already wound up | The boss is held, unharmed, until its opener |

Left alone: the Troll's lesson fight, the Barrow King, the Weaver, and the
Shell's slow last third. `boss-movesets.test.ts` keeps the stalls out. Driven in
the running game, not played through: the numbers to retune first are the late
phases', which now give less time to drink an ember.

## Later, if play asks

- A parry stance (Hornet): struck during it, the boss counters. Punishes mashing.
- A hop back before a lunge (Hornet's evade), so bosses move like fighters, not walkers.

## Sources

- [Hornet (Boss), Fextralife wiki](https://hollowknight.wiki.fextralife.com/Hornet_(Boss)): her parry stance and lunges.
- [False Knight, Hollow Knight Wiki](https://hollowknight.wiki/w/False_Knight): the shockwave slam and the stagger.
- [Pure Vessel](https://hollowknight.fandom.com/wiki/Pure_Vessel), [Hollow Knight](https://hollowknight.fandom.com/wiki/Hollow_Knight): stagger hit counts.
- [Hollow Knight Design Critique, GameDev.net](https://www.gamedev.net/articles/game-design/game-design-and-theory/hollow-knight-design-critique-r4996/).
