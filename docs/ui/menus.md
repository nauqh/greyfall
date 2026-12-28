# Menus and panels

How Greyfall's menus look and take keys: the "One look" of [ATLAS.md](../../ATLAS.md#direction),
after Dark Souls III's system menu but on the game's paper and wood. The field menu (`apps/web/src/app/atlas/Pack.tsx`, styles
in `atlas/sack.css`) is the model; build a new menu like it.
The Dark Souls screens it answers to are in `docs/ui/refs/` (inventory, its
annotated copy, create character, level up): open the one for your screen
before laying it out, and add a new reference there under a name that says what
it shows.

## Layout

- **A side panel** (the rest, the level up, a merchant) is built on `SidePanel` and
  docks left in `.sideDock`, centred top to bottom, with the HUD off under it. It keeps
  its brown frame and its framed sheets, as Dark Souls frames its sheet. Its choices are the bonfire's (`.bonfirePanel` in
  `atlas/rest.css`): flat rows on a faint rule, the picked one brown, never raised buttons.
- **Small caps for a side panel's heads only**: a column's head and a panel's kicker, as the Dark Souls sheets label theirs. Running text,
  key strips and rows stay in sentence case.
- **The field menu** (`.packSheet` in `atlas/sack.css`): beige over the castle for Sack and Settings, the writing desk
  for Quests and the tavern for Bestiary. The sheets start on one line and end with their contents. Use
  `--parchmentPane`, with `paperBare.png` for the edges only. Labels on the backdrop are dark ink.
- **Tabs**: a mark (`TAB_ICON` in `Pack.tsx`) beside each name in sentence case, A and D key caps at the ends,
  the page's numbers at the right. Pick the open tab like a row.
- **Heads on a sheet** are sentence case in `--gold` over a fading rule. Slots are the kit's slot cloth
  (`bannerSlots.png`), unframed.
- **A picked row** (goods, quests, kinds, buttons) is `--brown` with `--onPicked` text and `--onPickedNote` details.
  Alternate a faint band on stat and settings rows, without rules between them.
- **Rows** as Dark Souls sets a setting: name right-aligned on the left, value
  on the right, no rule between rows. The picked row's name gets an ember glow
  rising to its end (`.setRow.picked dt`), never a box.
- **Buttons** (a page's actions, `Defaults`): narrow (220px), 48px tall, text
  centred on paper, brown when picked.
- **Sliders** in the panel's inks (`.setRange` in `settings/settings.css`):
  rust fill to the level, faint rust past it, a paper knob. The bar spans only
  the knob centre's travel, so at 0 and 100 the knob covers the end.

## Title

The menu and its key slip are laid out for 1280x720 and grow on a large screen by `zoom`, in steps set by media query
(`globals.css`). A script that writes px onto them divides by `currentCSSZoom`, as the logo's flight in `Fold.tsx` does.

## Creation

`Creation.tsx` and `creation.css`: one sheet of the kit's scroll at the left, the hero's islet in the open sea beside
it, never a boxed window. The step's question is on the ribbon, then its choices, then what the cursor is on, all on the
one paper with no frames inside it. The keys stand under the board, on the sea. No attributes: they are the same for
every new hero, so there is nothing in them to choose by. The picked row is the side panels' brown bar; the hero's
name stands on a ribbon over the islet and its gift lies at its feet.

It is laid out for 1280x720 in `--u`, which grows with the screen, so nothing keeps a fixed size on a large one. The
kit's scroll grows by `--art` and the goods' pictures by `--icon`, in whole steps set by media query; the islet takes
the largest whole scale its room allows (`zoom` in `CreationScene.tsx`). An upright screen stands the islet over the
sheet. The sheet is placed by its four edges only, since the title's fold (`Fold.tsx`) grows it by them.

## Field menu

The sack, the quests, the bestiary and the settings are one screen (`atlas/Pack.tsx`, styles in
`atlas/sack.css`), after The Witcher 3 and Kingdom Come: Deliverance II: one
backdrop per page over the paused world, the content centred at up to 1472px; it appears in place
with a short fade, never sliding. The head's right end, after The Blood of Dawnwalker, carries the page's own count (gold, quests done,
kinds felled) and last the level XP has reached, large, with the XP toward the next over a thin bar (`xpLevel`). The pages are named in one row across its
head, as both games do, with the page keys A and D at its ends.
Tab opens it at the sack, Esc at the settings, and Tab, Q or Esc shuts it from any page; the pages are
tabs, so A/D turn them. The settings show the keys in three panes, two at a time (F slides on, R back), beside
the volume and the way out, fixed: S steps down from the tabs onto a level, A/D set it, E runs the rest. The sack's
columns run goods by kind (weapons, armour, charms, oils, what is kept for good, then trade goods with what they
fetch), each row one line of what it gives and a tag when it is worn; then the hero in the middle as both games
stand theirs between goods and numbers: name on the kit's blue ribbon and any points left to spend over the figure, weapon, armour and oil
down its left, the charms down its right, each slot a button to its good, and the picked good told on a card under
them with its key; then the status, each number beside what wearing the pick would make it, `--good` or `--bad`,
and the six attributes under it. The
quests run list, the picked quest's story and tasks, then where its task on hand
leads: the place, its land, its blurb and the road there, as The Witcher 3's
journal names a quest's region. The bestiary runs every kind down the left under
its family's head with how many of each are felled (a kind never felled is not listed at all), the picked one stood
in the middle as the sack stands its hero: its name over it, the figure, its oil in a slot under it, and its numbers
two to a line ending on the list's last line, how many more falls learn them at the right of their head. Every
ordinary kind is drawn at one pixel scale (a goblin as tall as the sack's hero) and a keeper of a way half again;
on a short pane all ordinary kinds shrink by one share, so none stands smaller than another. The right sheet
is its page of writing (`LORE` in `bestiary.ts`) under "What is known": its line, what Lanternport
knows of it, how it fights, and its traits once learned, as The Witcher 3's bestiary sits beside its journal. A new page here
is a tab, not another drawer. The combos (`Combos.tsx`, C) are laid out as the bestiary: each
move with its keys at the row's end, the picked one performed in the middle with its keys lit in time.
Only the picked one's group is open; W/S runs on into the next and round from the last to the first.

## Colours

Every menu colour is a token in `:root` (`globals.css`); write the token, never
the hex. Parchment `--parchmentPane` (a pane: the sack, a shop, a side panel),
`--parchmentNote` (a pinned note) and `--parchment` (the prologue): one even colour under
`--grain`, never shaded or browned at the edges. Paper
`--paper` (open tab) and `--paperRaised` (options, cells). Inks `--brown`, `--bark`, `--mute` (the faintest that still reads on
the paper). Lines `--frame`, gilt `--goldLine`, gold sums and heads `--gold`.
`--good` and `--bad` for a rise and a fall. Side panels and the field menu share `--onPicked` over
the brown bar, with `--onPickedNote` on the second line. `pnpm --filter @greyfall/web
test` (`scripts/check-colours.mjs`) enforces this and the text contrast; a
colour that is truly the screen's own carries an `/* own colour: why */` note.

## The hero's numbers

The portrait stands in a dial rimmed in ink and wood, and the bars run out from behind it as one piece: health, and
stamina hung from its rim, each as long as it is deep. Spirit is a ring in the dial, not a bar.
The portrait itself is the embers,
after Black Myth: Wukong's gourd: its colour drains from the top as they are spent, and it is cold grey with none left.

## The way on

No minimap. The tracked task's goal has one gold pin (`.wayMark`): over its ground in view, at the view's edge and aimed
at it out of view, on an ellipse that dips under the health bars. Keep it the only mark there. The task's words stand top right.

## Messages

What is said over the world has no box: a talk, the E prompt and the toast are the map labels' outlined lettering. A talk
stands on a shade that fades up from the foot of the screen, its lines balanced, its E a key cap. Only a note is on
paper: the kit's scroll, unrolled at the left, as tall as its words. They grow on a large screen by `zoom`
(`globals.css`), in smaller steps than the title.

## Keys

- **Every key on screen is a `.keyCap`** (`globals.css`): the blue
  `TinySquareBlueButton` of the field's E prompt. `.keyCap.wide` for a named
  key (Esc, Tab), framed inside its 26px height so it stands as tall as E.
- **A hint strip is `KeyHints`** (`atlas/SidePanel.tsx`), written as
  `"W/S pick   E select   Q back"`: three spaces between hints, `/` between
  keys. It shows them as Dark Souls 1 does, `W/S: Pick`: a colon after the
  keys and the word capitalised.
- **The practice's keys** (`.trialKeys`) are the exception to a slip: a bare column down the left edge under the bars, each key before its
  act in the map labels' outlined lettering. V hides it with the HUD.
- **Fighting is all under the right hand**, round K and L: U I O P over J K L, M below, with Space at the thumb.
  A key for anything else goes under the left (Q dev mode's quest log, E use, R an ember, C combos, V the HUD), never in that block.
- **A key message with no screen of its own is a `.keySlip`** (`globals.css`):
  a `KeyHints` strip on a slip of the menu's paper. The title's slip has inked
  edges; the sack nudge uses bare paper. The field's E prompt is not a slip,
  it keeps the map labels' outlined lettering. Place a slip by layout, not a
  `-50%` shift: off the pixel grid its thin ink blurs.
- **Every screen's keys sit inside it**, never apart over the world, but for creation's. A panel's
  are its footer (`.panelKeys`, through `SidePanel`'s or `TravelPane`'s
  `foot`): inside the paper, left-aligned, in the panel's ink under one rule.
  Creation's stand in cream on the sea just under its
  board, the Lane House board outlines them along the wood's foot. The page
  keys (A/D) are the key caps at the tab row's ends, not repeated in the foot.
  Settings puts F next or R back on the sheet it turns, and the action hint on the volume sheet.
  The sack and quests show only what E does on the pick (wear, follow), under the pick's
  own telling and pressed by mouse too, and nothing when E does nothing: no W/S or Q there.
- **The bonfire's Travel** stands dim, with a note saying why, till a piece of the
  crown is won (`firesCarry` in the engine); E on it then only sounds the error.
- **The bonfire's way to the Ingle** sits between Level up and Leave once
  Lanternport's fire is lit: "Enter the Ingle", or at the Ingle's own fire
  "Go back", naming the bonfire left (`ingleWay` in `TravelMap.tsx`).
- **The keys**: A/D change (the page, or the picked level), W/S pick, E select,
  Q back, in those words on every strip. Esc backs everywhere Q does and no hint says so; the controls list names it only for opening the pause.
  E takes the deed's own word where it spends or moves the hero (buy, sell, travel, accept, take). A talk that ends on deeds takes the same keys over the
  world, under its last page: W/S pick, E select, Q leave it undecided
  (`talkDeeds` in `globals.css`), the picked deed lit by an ember from beneath. Tabs start with the pick on the tab bar; S steps down
  into the page. Arrow keys mirror WASD except on a focused slider.
  Creation's strip reads `E: Select` and `Q: Back`, as the title's does; in the name field, where both are letters,
  Enter goes on, and Back is a button with no key shown (Esc does it). Q on its first step leaves to the title.

## Looking at a screen

With `pnpm dev` up, each screen is one `pnpm shot` (flags in `scripts/shot.mjs`).
Highward has a shop and stands near enough to everything:

| Screen | Command |
| --- | --- |
| Creation | `pnpm shot "atlas/landing?create" out.png` |
| Shop talk | `pnpm shot atlas/dev/burg out.png --click Brenna` |
| Shop goods | `pnpm shot atlas/dev/burg out.png --click Brenna --keys s,e` |
| Sack with goods (the click no longer finds Brenna) | `pnpm shot atlas/dev/burg out.png --gold 5000 --click Brenna --keys s,e,e,s,e,Escape,Escape,Tab` |
| Lane House board | `pnpm shot atlas/dev/burg out.png 4000 --click "Notice board"` |
| Bonfire rest | `pnpm shot atlas/dev/burg out.png --click Rest` |
| Settings | `pnpm shot atlas/dev/burg out.png --keys Escape` |
| Combos | `pnpm shot boss out.png 5000 --keys c` |
| A standing stone's foes | walk to a stone in the Ingle's west, or at `/boss`, the same ground, E: the bonfire's panel, the picked foe's picture framed beside it (`app/boss/illustration.ts`) |
| Tracked quest | `pnpm shot atlas/dev/burg out.png --no-dev` |
| Field menu, quests | `pnpm shot atlas/harbour out.png 20000 --keys Tab,d` (a fresh save) |
| Field menu, sack | `pnpm shot atlas/harbour out.png 20000 --keys Tab` |
| Field menu, bestiary | `pnpm shot atlas/harbour out.png 20000 --keys Tab,a` (empty on a fresh save) |
| Questline board (dev) | `pnpm shot atlas/dev/harbour out.png --keys j` |

The board's wood and ribbon load late: give it the 4000ms wait. Leave `--scale` at
1 unless you need the detail: a 2x shot costs four times the pixels to read.

## Sound

Levels live in `apps/web/src/app/sound.ts`: each channel (music, effects) runs
through its own Web Audio gain, so a slider can go past the file's full volume.
Defaults (music 30%, effects 50%) play the mix as made; the field music sits
about 8 dB (LUFS) under the blows, so it shows lower.

## Sources

The field menu after The Witcher 3's and Kingdom Come: Deliverance II's menus,
read 2026-12-03:

5. [KCD2 controls, Fextralife wiki](https://kingdomcomedeliverance2.wiki.fextralife.com/Controls)
6. [KCD2 interface breakdown, Medium](https://medium.com/@kelsnoopy/%D1%80%D0%B0%D0%B7%D0%B1%D0%BE%D1%80-%D0%B8%D0%BD%D1%82%D0%B5%D1%80%D1%84%D0%B5%D0%B9%D1%81%D0%B0-kingdom-come-deliverance-ii-b3c64017419b)
7. [Ink and Iron UI, a Witcher 3 menu mod, Nexus Mods](https://www.nexusmods.com/witcher3/mods/13111)

The Dark Souls III and Elden Ring menus (smoked panel, hairline frame, ember
glow on the picked row, a prompt bar apart at the foot) and Skyrim's controls
list, read 2026-11-15:

1. [Elden Ring Keyboard And Mouse, That Video Game Blog](https://thatvideogameblog.com/elden-ring-keyboard-mouse/)
2. [Elden Ring's mouse and keyboard controls, PC Gamer](https://www.pcgamer.com/elden-ring-pc-keyboard-mouse-controls/)
3. [Skyrim:Controls, UESP Wiki](https://en.uesp.net/wiki/Skyrim:Controls)
4. [Controls, Skyrim Wiki (Fextralife)](https://skyrim.wiki.fextralife.com/Controls)
