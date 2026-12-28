<div align="center">

# Greyfall

**A top-down Soulslike told like a folk tale, in a bright world going cold.**

[![CI](https://github.com/nauqh/greyfall/actions/workflows/ci.yml/badge.svg)](https://github.com/nauqh/greyfall/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![Phaser](https://img.shields.io/badge/Phaser-3.90-8B5CF6?logo=phaser&logoColor=white)

</div>

Aurum is going cold. The Grey rose in the east, and Sunhold, the city in the
sky, sent no aid. The morning Lanternport's fire goes out, a nameless
survivor wakes in the sea caves beneath the town.

The Atlas is the focus. Its world and its losses are after Dark Souls, its
blade after The First Berserker: Khazan, its folk and their work after The
Witcher 3, and its hero after Kingdom Come: Deliverance II.

Come ashore at Lanternport and climb Highward to ring the watch bell for
a stranded knight. In the Keep, the sexton recognises a piece of the old
kings' crown in your sack. The other four are scattered across Aurum.
You need all five to reach the Grey Warlord. The direction every choice is
checked against, and the design under it, are in [ATLAS.md](ATLAS.md); the
world and its folk are in [docs/world](docs/world/README.md).

Greyfall is played in the browser, drawn entirely with Pixel Frog's
[Tiny Swords](https://pixelfrog-assets.itch.io/tiny-swords) pack, and headed
for Discord as an Activity that friends launch from a voice call.

## The Atlas

- **One world.** Aurum in three tiers: the sky, the surface, the
  underneath. Every area its own map, joined by gates and lifts. `/atlas`
  starts at Tidewake; a bonfire travels to any other lit one.
- **Souls structure.** Bonfires, shortcuts, keys, bosses, and gold you drop
  when you die. You play a Warrior, with one companion at a time met on
  the road.
- **The Grey.** A cold, not an army: it takes colour, then names, then will.
  The Grey Warlord keeps himself warm in a crown of its gold. Sunhold shut
  its gates and sent no aid. The player is a nameless survivor.

## Other modes

The same engine runs two side modes: the real-time war (`/map`) and the auto
chess Versus (`/versus`), played solo against three clans (`/battle`) or one
against one over a room code. The design is in
[docs/skirmish.md](docs/skirmish.md).

## Current state

The Atlas is the focus, and the whole of it is built: all 22 areas in 14 lands,
Tidewake to the Grey Keep, with every boss in place and the folk's questlines, forks and
contracts. The numbers are still the starting values. Next is tuning them from
a full run, logged area by area at `/atlas/run`.

The real-time war is playable solo against the red AI. Versus is auto chess:
three AI clans solo, or one against one online joined by a room code. Each
planning phase lasts 30s and ends early once both players are ready.

## Goals

- Play the Atlas from the shore to the Grey Warlord and tune it from the run:
  deaths, time, gold and level in each area.
- Balance the war and give the AI real-time play of its own.
- Lockstep multiplayer on the island. The engine already takes commands
  between ticks, so this adds networking without touching the rules.
- Server-authoritative matches, with fog filtered per player and saved games.
- Launch as a Discord Activity with Discord sign-in, shareable replays and a
  leaderboard.
- Polish.

## Play

| Mode | Route | |
| --- | --- | --- |
| Atlas | `/atlas` | The focus: the Soulslike in Aurum |
| Play | `/map` | The real-time war against the AI |
| Versus | `/versus` | Auto chess, solo (`/battle`) or online over a room code |
| Run log | `/atlas/run` | The current Atlas run, area by area: time, deaths, gold and level on arrival, for tuning |

The Atlas plays on the keyboard or a gamepad; its Settings page lists the keys.
The war uses left click to select and right click to order; **H** opens the
field guide.

## Docs

| Doc | What it is |
| --- | --- |
| [ATLAS.md](ATLAS.md) | The Atlas: the direction every choice is checked against, then the game, the world and its areas. |
| [docs/combat.md](docs/combat.md) | The fight: the rules now, then how each came to be. |
| [docs/ui/menus.md](docs/ui/menus.md) | Menus and panels: how they look and take keys. |
| [docs/atlas-map.md](docs/atlas-map.md) | The map reference: terrain, buildings, tests, dressing. |
| [docs/atlas-history.md](docs/atlas-history.md) | How each area map was built, rework by rework. |
| [docs/world/](docs/world/README.md) | The world: its lore, its folk's questlines and its bosses, a folder per land. |
| [GLOSSARY.md](GLOSSARY.md) | The words: one per thing, and what to avoid. |
| [docs/skirmish.md](docs/skirmish.md) | Skirmish: the auto chess mode. |


## Getting started

You need Node 24 and pnpm 10, plus AWS credentials that can read the art pack.
The pack's license forbids redistribution, so it is not in this repository; it
lives in a private S3 object and each machine fetches its own copy.

```bash
git clone https://github.com/nauqh/greyfall.git
cd greyfall
pnpm install
cp apps/web/.env.example apps/web/.env   # TINY_SWORDS_S3 is already set
pnpm dev                                 # fetches the pack, then starts Next
```

Versus keeps each room in the server process for the length of the match, so
it needs a single long-lived instance. Vercel's serverless functions are not
that: each instance would hold its own rooms.

Other scripts:

```bash
pnpm test                         # engine unit and property tests
pnpm typecheck                    # both packages
pnpm test:assets                  # every sprite path the game asks for exists
pnpm war -- --realtime --seed 3   # a real-time war, AI against AI, in the terminal
pnpm war -- --map                 # print the island
pnpm battle -- --seed 7 --moves   # one Skirmish battle in the terminal
pnpm paper                        # the Atlas run on paper: level, blows and hits area by area, for tuning
pnpm assets                       # fetch and unpack the art pack
```

The CLIs need no art, so they are the quickest check that the engine works.

## Troubleshooting

**Blank board, 404s for `/tiny-swords/...`.** The art pack is missing. Check
`TINY_SWORDS_S3` and your AWS credentials, then run `pnpm assets`.

**`Region is missing`.** The SDK found no region. Set `AWS_REGION` or a
region in `~/.aws/config`.

**`Invalid character in header content`.** A placeholder AWS value is set in
`.env`. Leave those variables unset locally so `~/.aws` is used.

## Deployment

<details>
<summary>Environment variables and host setup</summary>

Set these in the host's environment (on Vercel, Project Settings >
Environment Variables), not in a file:

| Variable | Value |
| --- | --- |
| `TINY_SWORDS_S3` | `s3://greyfall-assets/tiny-swords/tiny-swords.zip` |
| `AWS_ACCESS_KEY_ID` | the deploy user's key |
| `AWS_SECRET_ACCESS_KEY` | its secret |
| `AWS_REGION` | `ap-southeast-1` |
| `DEV_PASSWORD` | opens the atlas dev mode at `/atlas/dev/<area>`; unset, it stays locked |

- On Vercel, set the Root Directory to `apps/web`. A missing `TINY_SWORDS_S3`
  fails the build there rather than shipping a game with no art;
  `pnpm assets --require` does the same anywhere.
- The fetch script lives in `apps/web/scripts/`, because Vercel's Root
  Directory forbids reaching outside it with `..`. That once shipped a build
  with no art and no error.
- Give the deploy its own IAM user scoped to `s3:GetObject` on that one key.
- The SDK signs each request on purpose: a public object would be a
  redistributable copy, and a presigned URL expires within 7 days.
- CI needs none of this: the build never reads the art.
- Every pack request goes through `packUrl`, prefixed by
  `NEXT_PUBLIC_ASSET_BASE` (default `/tiny-swords`). A Discord Activity is
  proxied and needs `/.proxy/tiny-swords`.

There is one pack, `tiny-swords.zip`, zipped from the `tiny-swords/` folder at
the repo root. To change it, overwrite that object; `pnpm assets` (and so
`pnpm dev`) notices the new ETag and fetches it again:

```bash
powershell -Command "Compress-Archive -Force -Path tiny-swords\* -DestinationPath tiny-swords.zip"
aws s3 cp tiny-swords.zip s3://greyfall-assets/tiny-swords/tiny-swords.zip
```

</details>


## Technical foundation

| | |
| --- | --- |
| Engine | TypeScript with no dependencies, tested with Vitest and fast-check |
| Client | Next.js 15, React 19, Phaser 3.90 |
| API and data | tRPC, Zod, in-process room state |
| Tooling | pnpm workspaces, GitHub Actions |

```
packages/engine   the simulation: the Atlas world and game, the island, pathing
                  and vision, the tick-stepped war, the Skirmish battle,
                  balance tables, seeded rng, and the two CLIs
apps/web          the Next.js app: Phaser scenes for the title, the Atlas, the
                  island and the Skirmish board; React menus; tRPC and the
                  room Map for Versus
```

The engine steps at 10 ticks a second for the war and 20 for the Atlas, and
touches no I/O, so the same code can run on a server and keep every player's
view in agreement.


## Special thanks

- Pixel Frog, for Tiny Swords.
- Lorc, Delapouite and Caro Asercion, for the map's tier icons, the
  lands' banner charges and the stat icons, from [game-icons.net](https://game-icons.net),
  [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Delapouite:
  `floating-platforms`, `hill-fort`, `underground-cave`, `old-lantern`,
  `watchtower`, `well`, `double-fish`, `fish-eggs`, `lungs`. Caro Asercion:
  `heraldic-sun`. Lorc: `wave-crest`, `ringing-bell`, `turtle-shell`,
  `crown`, `bull-horns`, `cog`, `crowned-skull`, `spider-web`,
  `glass-heart`, `broadsword`, `small-fire`, `striking-arrows`,
  `leather-boot`.
- Matt Firth (shikashipx), for the goods' pictures, from
  [Shikashi's Fantasy Icons Pack](https://shikashipx.itch.io/shikashis-fantasy-icons-pack),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), many of
  them after designs on [game-icons.net](https://game-icons.net).
- [1500 Archers on a 28.8](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond)
  and [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/),
  the models the engine is built on.
