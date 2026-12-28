# Combat

The blade's lead is Khazan, of Nioh's line ([Direction](../ATLAS.md#direction),
layer 2). The rules in force come first. The log under them says how each came
to be, oldest first; where the two differ, the rules win.

## The rules now

As the code has them, 2026-12-26. The numbers live in `packages/engine/src/hero.ts`
and `packages/engine/src/bosses/`: retune them there.

| Key | Does | Numbers |
| --- | --- | --- |
| K | Three cuts, the third knocking back. At a sprint a running slash, just after a dash a rising cut, on guard a shield bash | 18 stamina a cut |
| O | Pressed as a blow lands, a parry: the foe stands open to a riposte. Held, a guard | Parry in the last 0.2 s; open 1.4 s, 2.5x. A guard lets a fifth through and costs 1.2 stamina a point |
| Space | A dash blows pass through. Timed as one lands, an evade. Held, a sprint | 22 stamina. An evade, in the last 0.2 s, gives it back, and the next hit within 2 s lands 1.5x |
| L | A strong attack no blow stops. Held, a charge. After K a lunge, after K, K a whirl, after a parry or an evade a skybreaker | 2x. Within 0.8 s of a blow held on the shield it is a counter, twice as quick |
| J U M P I | The skills won from bosses, paid in spirit | 20, 40, 40, 50 and the whole ring |
| R | An ember: health back 0.4 s after the press, lost to a whole blow before it | 40 health |

- **Stamina is under every act**, and a string of blows spends most of it. Spirit
  is earned by fighting (8 a blow, 25 an evade, 30 a parry), starts empty and is
  lost at a rest or a death.
- **A blow is read.** Off the body: a flash 0.4 s ahead, and it can be parried or
  evaded. Lit ground: no shield holds it, get off. A red glint: it breaks a guard,
  so parry, dash or step back.
- **A foe's wind-up** breaks to a plain cut in its first half only, a heavy foe's
  not at all, and to a strong attack at any time. A boss's never breaks.
- **A boss reels** when strong attacks, parries and skills fill the thin bar under
  its health, and the first blow on it then lands 2.5x. Let alone 3 s, it shakes
  the bar back down, until half its health is gone.
- **A reckoning** comes twice in a boss's fight: no shield or dash answers it, only
  a row of K, O and L pressed in order. Met, it opens the boss. Missed, it takes
  half the hero's health.
- **A blow that lands whole** stops the hero's swing for 0.3 s, and nothing else
  lands for 0.7 s.
- **A fight asks only for keys already taught.** K, L, O, Space and R are taught
  on the Landing; each skill's key comes with the boss that teaches it.

## The log

Dec 22, 2026 (GRE-240): the hero is always the Warrior. The Lancer's,
Archer's and Monk's player kits are gone, and Intelligence, which only the
Monk used, with them. What is said of those classes below is history. The
band's Lancer, Archer and Monk stay.

Dec 10, 2026. GRE-209.

### Summary

The Warrior and the Lancer carry five combat inputs: K attack, O guard,
P parry, L strong attack and Space roll. Three of them answer the same
question, a telegraphed blade, and the numbers make the roll the answer to
nearly all of it. The hero also takes no hitstun, so trading blows costs
nothing but health. The proposal: fold the parry into the guard as Sekiro
and Witcher 3 do, make L a strong attack that is always there as in the
Souls games, give the hero a flinch, and let parries count against bosses.

### What we have now

| Input | Rule | Numbers |
| --- | --- | --- |
| K | Three-swing combo, third knocks back | 18 stamina a swing, scaled by weapon pace |
| O, held | Raised shield, front only, 80% of a blow kept off | 2.5 stamina a point of the blow; regen at 1/3 while up; too little stamina breaks it for 0.9s |
| P | Parry window closing on contact, telegraphed by a glint | 12 stamina; 0.2s window (per foe 0.1 to 0.24); riposte 2.5x within 1.4s; never a boss, never a missile |
| L | Strong attack, 2x, breaks poise, 2 toward a boss stagger | No stamina, but a full skill bar: 4 landed swings |
| Space | Roll 2.2 tiles with i-frames 0.32s, or a backstep | 22 stamina |

What a single ordinary blow costs to answer, today:

| Foe (attack) | Guard | Roll | Parry |
| --- | --- | --- | --- |
| Torch (6) | 15 stamina, 2 hp | 22 | 12 |
| Spear (8) | 20 stamina, 2 hp | 22 | 12 |
| Minotaur guard (16) | 40 stamina, 4 hp | 22 | 12 |
| A boss blow (30 to 48) | 75 to 120: breaks | 22 | not allowed |

### What goes wrong

1. **The guard is dominated.** For any blow over 8 the roll costs less
   stamina and takes no chip, and the shield slows regen to a third. The
   one case the guard wins, several foes at once, `PACE.engage` caps at
   two.
2. **Guard and parry are two buttons for one decision.** Every game below
   puts them on one input. Split, the player has to pick a key before
   reading the blow, and a missed parry leaves the hero open instead of
   falling back to a block.
3. **L is a meter, not a choice.** Four hits fill it and the right move is
   always to press it. In Dark Souls and Witcher 3 the heavy is always
   there; its price is the slow wind-up and the stamina, so using it is a
   read of the foe.
4. **No hitstun on the hero.** A blow that lands does not stop the swing in
   progress, so pressing K through a foe's swing and drinking an ember is
   a strategy. Defence only matters if being hit costs tempo.
5. **The parry is skipped where it matters.** Bosses cannot be parried at
   all, and a parried blow counts nothing toward the stagger, so the
   hardest skill pays only on the rank and file.

### What the reference games do

| | Dark Souls | Witcher 3 | Sekiro | Takeaway for us |
| --- | --- | --- | --- | --- |
| Block | Hold the shield; stamina drained by the blow against its stability; a 100% shield takes no chip | Hold to block; humans and small beasts only, big monsters go through | Hold to block; costs posture, not health | A guard that is cheap against small blows and useless against big ones |
| Parry | Separate shield input, tight window, a miss leaves you open; most bosses cannot be parried | Same input as block, pressed on time it counters | Same input as block: a tap is a deflect, a hold is a block. Mashing shrinks the window | One input: press is a parry, hold is a guard, a mistimed press falls back to a guard |
| Parry reward | Riposte, a critical strike | Counterattack | Builds the foe's posture toward a deathblow, bosses included | A parried boss blow counts toward its stagger |
| Light / heavy | Both always on, heavy costs more stamina, staggers more | Fast and strong always on; strong is slower | One attack, plus prosthetics | L always on, paid in stamina and wind-up |
| Meter | None for attacks | Adrenaline: grows with hits, lost when hit, fuels the strong variants | Posture bars, both sides | Our skill bar is adrenaline without the loss; drop it, or make it a bonus |
| Dodge | Roll with i-frames, cost and length by equip load | Short dodge cheap, long roll costly; the dodge is widely called too strong | Step dodge, no i-frames worth using against a thrust | Keep the roll for the big blows; do not make it the cheapest answer to small ones |
| Being hit | Hitstun unless your poise holds; heavies carry hyper armour | Hitstun, loses adrenaline | Hitstun | The hero flinches when hit; the strong attack does not |

### Proposal

#### 1. One button for guard and parry (O)

- Pressing O opens the parry window (`PARRY.window`, still the glint).
  Holding past it is the guard. P is freed.
- A press that misses the window is not punished with `PARRY.recover`; it
  is a guard, chip and stamina and all. That is the penalty.
- Mashing: a press within 0.5s of the last one opens no window (Sekiro).
- Delete `parry()`'s own input path and `PARRY.recover`.

#### 2. A guard worth raising

- `STAMINA.block` from 2.5 to 1.2 a point. A torch's blow then costs 7, a
  spear's 10, a minotaur guard's 19: under a roll for the rank and file,
  over it for the heavy hitters. A boss blow still costs 36 to 58 and chips
  20%, so the roll stays the answer there.
- Shields in `ITEMS` scaled by the same 0.48 (`block: -0.36`, `-0.24`):
  both worn leave 0.6 a point, never free.

#### 3. The strong attack always ready (L)

- No skill bar. L costs 1.6x a swing's stamina, keeps its 0.5s wind-up,
  2x weight, poise break and 2 toward a stagger.
- It carries hyper armour: a blow during its wind-up hurts but does not
  break it (rule 4 below). That is why it is worth its wind-up.
- Removes `HEAVY.skill`, `HEAVY.earn`, the HUD bar and the "Not ready"
  float. If a bar is still wanted, Witcher's adrenaline is the shape: it
  only empowers L and drains on every hit taken. Not proposed now.

#### 4. The hero flinches

- A blow that lands whole (not blocked, not rolled) cancels a swing whose
  hit has not landed yet and holds the hero 0.3s. Not during the strong
  attack's wind-up.
- Guard breaks already hold 0.9s; unchanged.

#### 5. Parries count against bosses

- A boss's blows from the front (`shape: "front"`, not waves, slams on a
  circle or burns) can be parried. A parried boss blow gives no
  riposte; it counts 2 toward `BossKit.stagger`, as a strong attack does.
- The Sun Sentinel's shield and the wards stay as they are.

### What landed

All five, Dec 10, 2026, for the Warrior and the Lancer only.

- Guard and parry on O; P is unbound. On a pad, LT parries and guards,
  RT is the strong attack (it had no button before).
- Boss parries apply to `shape: "front"` moves: the Troll's swipe and
  hook, the Bull's gore, the Weaver's bites, the Shell's bite and snap, the
  Warlord's cleave and backhand, Old Bamboo's swat, the Sentinel's bashes.
  A parried boss keeps its string going; only the stagger count moves.
- Not yet played by hand: the 0.5s mash rule and the 0.3s flinch are first
  guesses, to retune after a run through the Landing and the Ring.

### Left as is

- The Archer's and the Monk's kits: no shield, no parry, roll only.
- Poise on foes, the three-swing combo and the roll's numbers.

### Warrior follow-up (GRE-214)

Dec 11, 2026. Two complaints after GRE-209: hits felt weightless, and one
answer still won.

- **K mashing stunlocked the rank and file.** Any hit broke a foe's
  wind-up at any point, and a torch dies in one combo, so it never swung.
  Now a plain hit breaks a wind-up only in its first half
  (`PACE.commit`, `breaksWindup`). Past that the blow comes anyway, and
  the finisher's shove no longer carries the foe out of reach. Late in a
  wind-up the choice is parry, guard, roll or L, which still breaks it.
- **The roll was untouchable from end to end.** I-frames now last the
  first 240ms (`ROLL.safe`), so the 320ms roll ends open, and a heavy
  load's longer roll ends more open. Recovery is 200ms, up from 120.
- **Feel.** Every landed blow to or from the hero holds both sprites'
  frames (70ms, 120ms for L, 50ms on the shield, 110ms on a parry),
  throws sparks and nudges the foe. A blow taken whole also shakes the
  camera.
- Not yet played by hand. The numbers to retune first are `PACE.commit`
  and the hitstop lengths.

### Paying for good timing (GRE-230)

Dec 22, 2026. Only the parry paid for good timing, only two classes have
one, and the boss stagger was counted but never shown.

| From | Theirs | Ours |
| --- | --- | --- |
| [Bayonetta, Breath of the Wild](https://dgmiwiki.wpi.edu/mechanic/perfect_dodge) | A dodge at the last moment opens a free attack | `SLIP`, every class: a roll within 0.2 s of the blow gives its stamina back, and the next hit within 2 s lands 1.5x |
| [Elden Ring, guard counter](https://eldenring.wiki.gg/wiki/Guard_Counter) | A heavy straight off a block; slower than a parry, large stance damage | `COUNTER`: L within 0.8 s of a held blow lands in 0.25 s, not 0.5, and counts 3 toward a stagger, not 2 |
| [Lies of P, fatal attack](https://www.ginx.tv/en/fatal-attacks) | A staggered foe takes one critical blow | The hero's first hit on a reeling boss is a riposte, 2.5x |
| Sekiro, posture bar | The stagger is on screen | A thin gold bar under the boss's health |

- The parry stays the best paid: 2.5x against the slip's 1.5x. The two
  never stack, and a burn spends neither.
- The shield is down while a strong attack winds up, O held or not, so a
  guard counter into a string's second blow is a risk.
- Left out: Bloodborne's rally. Health won back by trading blows undoes
  the flinch, which is there to make trading cost something.
- Left for later: a backstab. Foes notice by distance alone, so it needs
  them to have a line of sight first.
- Driven in the running game with set-up foes, not yet played through. The
  numbers to retune first are `SLIP.window` and the critical's 2.5x, which
  shortens boss fights for whoever earns staggers.

### K's other blows (GRE-241)

Dec 22, 2026. The Warrior had one answer on K whatever was going on. Three
moves join it with no new button, cooldown or meter: `strikeFor` picks by the
moment, `STRIKES` holds the numbers.

| K | Move | Numbers |
| --- | --- | --- |
| At a sprint | Running slash: lunges 1.2 tiles at what is ahead, throws it back | 1.2x a swing, 1.2x its stamina |
| Within 0.3 s of a roll's end | Rising cut: quick, lands in 0.12 s | A plain swing's |
| Shield up | Shield bash: shoves, breaks any wind-up but a boss's | 0.3x, 1.2x the stamina, nothing toward a stagger |

- With a foe open to a riposte or a slip's blow, K behind the shield is a
  full swing, so a bash never wastes the opening.
- The sheets draw only a sword and shield: down cut, up cut, shield thrown
  out. So no move by weapon, and the Bearded Axe, Rampart Bill and Horned
  Maul are shown as the Garrison Broadsword, Rampart Longsword and Horned
  Greatsword (`titleOf`), numbers unchanged. Their keys stay, for saves.
- Driven in the running game against a set-up foe, not played through. The
  numbers to retune first are the bash's 1.2x stamina and `rise.after`.

### The dash and the hit, after Hollow Knight

Dec 23, 2026. Hollow Knight's fights feel fair because the Knight answers at
once and is never hit twice for one mistake. Ours did neither.

| Hollow Knight | Ours before | Now |
| --- | --- | --- |
| The dash goes on the press; in [Silksong](https://hollowknight.wiki/w/Sprint) holding it runs on | Space rolled on release, up to 0.25 s late, so a tap could be told from a hold | Space rolls on the press, held it sprints. Every sprint opens with a roll and its 22 stamina |
| A swing never roots the Knight | A roll pressed mid-swing was dropped, the hero held 0.45 s | The press is kept 0.25 s (`ROLL.buffer`), and a roll cuts a K swing's tail once its blow has landed (0.2 s) |
| The dash runs into a walk | 0.2 s rooted after a roll | The feet are free; the next act still waits out `ROLL.recover` |
| A hit leaves the Knight [untouchable a while](https://hollowknight.wiki.fextralife.com/Stalwart+Shell) | Nothing: two foes or a string could chain hits through the flinch | `HERO.mercy`, 0.7 s, the hero blinking. Burns still hurt |
| The [Shade Cloak](https://hollowknight.wiki/w/Shade_Cloak) dashes through foes | Foes stopped a roll like a wall | A roll passes through them, so it can get behind a boss. The hero leans into it, ghostly while nothing can land |

- Kept: L is committed to the end, that is its price. The flinch, the roll's
  length, i-frames and cost are as they were.
- Left out: healing off hits (soul), for the reason rally was, and the pogo,
  which needs a jump.
- Driven in the running game against a set-up foe, not played through. The
  numbers to retune first are `HERO.mercy` and the roll's cost at a sprint.

### Skills on L, after Khazan

Dec 23, 2026, tried in the `/boss` practice; in the journey too from Dec 24.
No new button: what came before L picks the move
(`skillFor`), and `SKILLS` and `SPIRIT` hold the numbers. They cost no spirit
(below).

| Input | Skill | Best at |
| --- | --- | --- |
| K, L | Rising lunge | Reach: up to 2.4 tiles on, 1.8x |
| K, K, L | Whirl | Groups: 1x twice, all round |
| Parry or evade, then L within 1.5 s | Skybreaker | Bosses: 2.5x and 5 toward a stagger |

- Spirit is a blue ring round the portrait. In the journey it starts empty, is
  earned blow by blow, is carried between areas and is lost at a rest or a
  death; in the practice it is full as a fight opens and refills in the hub: 8 a blow, 30 a parry, 25 an evade; U
  and I earn none. The old L bar went because full always meant press. This one
  is shared by those two, so spending it on one is not having it for the other.
- A skill cuts the K before it as soon as that has landed (0.2 s), rather than
  wait out its 0.65 s, so the cut runs into the glide. K, K, L tapped fast
  keeps all three presses.
- Every pose is a frame of the pack's two attack sheets (`POSES`). They draw a
  falling arc, a rising one and the blade overhead, never a thrust, so the
  lunge ends in a cut. The falling arc before and the rising one mirrored
  behind close into the whirl's ring. The leap is the boat's, its shadow left
  on the ground.
- Driven in the running game against a set-up Troll, not played through. The
  numbers to retune first are the blows.

#### The charge, U and I

Dec 24, 2026. How to play them: the Combos page of
the field menu (C), its numbers read from `SKILLS` and `CHARGE`.

- **From Khazan's greatsword:** a swift attack runs into a charged one (Savage
  Momentum, Mortal Blow), and a charge comes quicker after a finisher or
  another charge (Overwhelm, Heavy Pressure). Read from search summaries of
  [Pro Game Guides](https://progameguides.com/the-first-berserker-khazan/the-first-berserker-khazan-best-greatsword-build/)
  and [Game Rant](https://gamerant.com/first-berserker-khazan-best-skills-greatswords-ranked/);
  the pages would not load, so the timings are ours.
- **L held** stops at the top of its own wind-up and charges (`CHARGE`), so a
  tap is no slower than before. Armoured, and dropped by a dash.
- **Out of a cut, a skill or another charge** it skips that wind-up: the blade
  is drawn from its follow-through round and overhead (`RAISE`, 0.33 s),
  charging all the while. Before, K K K then L held took 1.1 s to show a charge.
- **Last Ember** holds the fight still as a boss's entrance does (`cinema`,
  `crossingFog`): its cuts are only drawn, and the last blow carries it all.
- **An opening's 2.5x is capped** at a strong attack's 5x for skills and
  charges. Uncapped, a full charge did 10x and Last Ember 17.5x, more than the
  Troll's whole health.

#### Combos are free, and chain

Dec 24, 2026. As in Khazan, a string is paid in stamina only; spirit is for the
special skills with keys of their own. A charge never cost any.

- A skill stands in for a swing of the combo (`SKILLS.chain`): the lunge is the
  second, the whirl the third, the skybreaker the first. So K, L, L is a lunge
  into a whirl, K, L, K ends in the finisher, and L held closes any of them
  with a quick charge.
- The next act cuts in once a skill has struck its last pose (`spent`), not
  after its whole recovery. A dash does too.
- Their blows earn spirit, 8 each, as any does.
- Free, the lunge and the whirl went from 2.2x and 1.3x to 1.8x and 1x a cut, or
  K, L would be the only string worth making. What stops one going round for
  ever is stamina: each costs a swing's, so K, L, L and a held L take 83 of
  100 and leave a dash.

#### Special skills are won from bosses

Dec 24, 2026. All five used to work from the first cave: five more keys to learn
beside the blade's, and nothing of the kind left to win. Now a boss's fall
teaches each (`TAUGHT`), as Hollow Knight hands its abilities out.

| Boss | Teaches | Why there |
| --- | --- | --- |
| Rampart Boar | Ember Step | The cheapest, early, so the spirit ring soon has a use. The Boar charges through too |
| Ember Bull | Ember Wave | Reaches fliers, as Wren leaves with the Bull's fall |
| Old Bamboo | Falling Star | His own leap and slam |
| Barrow King | Cinder Storm | His gravefire |
| Sun Sentinel | Last Ember | The strongest, before the Warlord |

- Read from the bosses slain (`knows`), so there is nothing new in a save, and an
  old one keeps the skills of the bosses it has felled.
- K, L, O and their free skills are there from the start. The practice at `/boss`
  has all five.
- The Combos page marks what is not learned. Its key says so in the field.
- The Troll gives an ember, the Warden opens Brenna's stock and the Weaver gives
  the Silk Key; none of them teaches a skill.

#### Specials that chain, and the keys

Dec 24, 2026. Three more in the Last Ember's manner, but about a second long
and played in the running fight (`flourish`). Each stands in for a swing of the
combo, so K and L go on from it, and nothing lands on the hero till it has.

| Key | Skill | Spirit | Does |
| --- | --- | --- | --- |
| J | Ember Step | 20 | Through a foe four tiles off, 1.2x from behind |
| U | Ember Wave | 40 | 2x along five tiles |
| M | Falling Star | 40 | 2.4x and 4 toward a stagger on all within two tiles |
| P | Cinder Storm | 50 | Fires circle the hero 4 s: 0.5x, six times, to all within 1.6 tiles |
| I | Last Ember | 100 | 7x on one |

- Cinder Storm was a flurry of cuts at first, and looked like a short Last
  Ember. It is now the one skill that works while the hero does other things.
  Its fires are burns: past any shield, but no spirit or stagger from them.
- The ring spent on any other comes to less than Last Ember, which has to wait
  for it full.
- The fight's keys are one block under the right hand, U I O P over J K L
  and M, with Space at the thumb; burning an ember stays on R. Dev mode's quest log
  went from J to Q and the HUD from H to V to clear it.
- On a pad, U, I and P are the sticks' clicks and the D-pad's left, J is
  LB and M is Y. LB used to guard as LT does, and Y opened only the dev quest
  log.

### A common foe's other blow

Dec 25, 2026. Each common foe had one blow, so one lesson answered it for the
whole game. Four now have a second (`SECOND`), and it is read, not remembered:

| Foe | Other blow | Wind-up | Blow | Answer |
| --- | --- | --- | --- | --- |
| Torch Goblin | Held back past the beat of its plain swing | 1.1 s, plain 0.6 | 1.4x | Wait for the glint |
| Spear Goblin | Springs from up to 3 tiles off | 0.9 s, plain 0.75 | 1.25x | Step aside as it springs |
| Skull | No shield holds it: a red glint, the guard broken 0.9 s | 0.95 s, plain 0.55 | 1.2x | Parry, dash or step back |
| Gnoll | A second bone 0.55 s after the first | 0.8 s | 1x each | Keep moving after the dash |

- After each plain blow the next is the other half the time (`secondNext`): never
  its first, never twice running. A spear keeps its spring till its mark stands off.
- The Landing's goblins keep the plain one, as that is where the keys are taught.
- Mercy (`HERO.mercy`) still holds, so a gnoll's second bone cannot hurt whom the
  first just hit. It is for whoever dodged the first and stood still.
- `pnpm paper` does not count these blows.

### An ember is a risk

Dec 25, 2026. An ember healed on the keypress, so it answered any blow but the
last. Its health now lands `HERO.mend` (0.4 s) after it, inside the 0.6 s the
hero already stood still for.

- A blow taken whole before then puts it out: the ember is spent, nothing mends.
- The shield is down until it lands, or R then O would be a safe one. The dash
  was already held off.
- Burning ground does not put it out, as it does not stop a swing either.

### A boss's reckoning

Dec 24, 2026. One blow of each boss's that no shield or dodge answers, after
Audition's rows of keys (`RECKONINGS`, `reckon`). It comes twice, past 0.8 and
0.35 of the health its second phase began at; the Troll, who has none, from
half.

- The fight stands still, the boss is on the hero, and a row of the blade's
  keys comes up: 4 for the Troll's first, 9 for the Warlord's last. The row is
  new each time, so it is read, not learned.
- A wrong key starts the row again, on the same clock (`RECKONING.key` 0.55 s
  a key and 1.2 s over).
- Met, each key turns a blow, and the last opens the boss: 4x, and it reels.
  Not met, half the hero's whole health.
- The numbers to retune first are the time a key is given and `hurt`.

### A boss is read, not the floor

Dec 24, 2026. A boss lit the tiles it would hit as it began to wind up, and
hit those tiles whatever the hero did. Walking off them beat every blow,
so nobody had cause to time a parry or a dodge, or to look at the boss.

- **A blow of its body** (`bodily`: a swing, a slam or a charge with no
  colour of its own) lights nothing. It turns with its mark, steps up to
  `BLOW.step` tiles in after it, and is set only `BLOW.lock` s before it
  lands. All of them can be parried or slipped, not only those to the front.
- **The rest** (rings, fire, curses, waves, things thrown) keeps its lit
  ground, since where it falls is the question. No shield catches it. A slam
  called from more than `BLOW.step` tiles off is one of these too.
- **The hit frame is the hit.** `strike` in `beasts.ts` names it for every
  boss: the frames before it fill the wind-up, and it shows as the blow lands.
  A boss with a wind-up sheet used to swing after the damage.
- **The flash comes `BLOW.tell` (0.4 s) ahead.** It used to come as the 0.2 s
  window opened, so a press on seeing it, some 0.25 s later, was always late.
- A charge is parried or slipped as it arrives, its flash timed to that. A
  roll to the side of it counts as well as one through it.
- **A slip leads back in.** The roll carried the hero 2.2 tiles off, facing
  away, so K and L found nobody. The first of either within `SLIP.open` now
  turns on the foe slipped and dashes to it from up to `SLIP.back` tiles, and
  the roll's recovery is waived.
- Still open: a long wind-up (1.3 s and up) can be walked away from. That is
  spacing, and it gives up the opening a parry or a slip would have earned.
- Driven in the running game with real keys pressed 0.22 s after the flash,
  not yet played through: bosses hit more often now, so their damage is the
  first number to retune.

### Bosses against the combos

Dec 24, 2026. K, L, L and a held L, over and over and with no defence at all,
felled most bosses in 10 to 30 s: each string alone filled the stagger, and
blows on a boss already reeling counted toward the next.

- **No lock.** Nothing struck while a boss reels counts toward its next
  stagger. The staggers doubled, and the free skills give less: the lunge 1
  and a full charge 4. A parry gives 4 and a skybreaker 6, so an answer in
  time is the quick way to an opening. Only a strong attack wears down the
  Sentinel's shield, no longer a lunge or a whirl.
- **Damage.** The lunge went from 1.8x to 1.5x, the whirl from 1x to 0.8x a
  cut and the full charge from 4x to 3.4x. Boss health is up 1.5 to 2.8 times,
  most for the later ones, whose foes come with three edges on the blade.
  Their blows' damage is as it was.
- **An answer** (`FLURRY.pressed`). Five blows on a boss on its feet with no
  1.5 s lull between them, and it cuts its own opening short with a quick blow that can be parried. A
  reel, a daze or a charge's run answers nothing: those were earned.
- **A flurry** (`BossKit.flurry`). Its second phase adds a string: two quick
  cuts, then a held one, in most a leap onto the hero (`BossMove.leap`),
  which leaves it open. The King ends in his doom, the Shell in its heave, the
  Boar in its charge. The flash still comes 0.4 s ahead of every blow.
- **Pressure counts**, after Sekiro, where posture comes back to a foe let
  alone and [slower the more it is hurt](https://support.activision.com/sekiro/articles/sekiro-shadows-die-twice-game-mechanics).
  After 3 s untouched a boss shakes off a blow toward its stagger every 0.6 s
  at full health, slower as it falls, and none below half (`POISE`). Khazan's
  [Blade Phantom](https://primagames.com/tips/the-first-berserker-khazan-how-to-beat-blade-phantom-boss)
  refills at rest too.
- **Measured** with a bot in the running game, its health topped up and what
  it took counted. Mashing K, L, L, L with no defence: 31 to 71 s, for 1.2 to
  3.7 times the hero's health, where the embers give 1.7 to 2. Parrying on
  the flash: 0.4 to 1.6 (six bosses tried). The bot stands
  in fire and cannot dodge; no person has played these numbers yet.
- A reckoning may now start in the tail of a swing. It waited for the hero
  to stand idle, so whoever never stopped swinging never met one.

### A reckoning asks only for what is taught

Dec 26, 2026. A reckoning drew from six keys, K O L P U I. The last three are
skills won from later bosses, so the first boss asked for keys the game had not
yet named, and on a pad they were the sticks' clicks and the d-pad.

- The row is K, O and L now (`RECKONING_KEYS`), the three the Landing teaches.
  Its length and its time are as they were, so it is easier: if it is too easy,
  retune `RECKONING.key` first, before adding a key.
- The Sun Sentinel's is Noon Strikes. High Noon was a Western's.
