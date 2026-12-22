import type { AreaId } from "./atlas.ts";
import type { FoeStats } from "./hero.ts";
import type { Cell } from "./island.ts";

/** A note pinned up in the Lane House: a foe and how many of it, paid once that many have fallen where it says. */
export interface Notice {
  id: string;
  title: string;
  /** Who pinned it: an office or a hall, never a name. */
  from: string;
  text: string;
  reward: number;
  area: AreaId;
  kind: string;
  count: number;
  /** A contract, after The Witcher's: taken at the board, then a trail of marks to read in `area`, each shown once the
   *  one before it is read, and the beast at its den once the last is. */
  contract?: Contract;
}

export interface Contract {
  /** The beast as the task log names it: "the bear". */
  quarry: string;
  clues: readonly { at: Cell; text: string }[];
  /** One beast of `kind`'s sheets, made more of; `hide` is the share of a plain swing that bites, a strong attack whole. */
  beast: { at: Cell; scale: number; stats: FoeStats };
  /** Told on the note once it is paid. */
  after: string;
}

/** Where a notice stands: still up, taken (a contract on its trail), its foes fallen with the gold waiting, or paid. */
export type NoticeState = "up" | "taken" | "fallen" | "paid";

/** A notice's state from its foes felled (or "paid") and, for a contract, the clues read since it was taken. */
export function noticeState(n: Notice, felled: number | "paid" | undefined, read: number | undefined): NoticeState {
  if (felled === "paid") return "paid";
  if ((felled ?? 0) >= n.count) return "fallen";
  return n.contract && read === undefined ? "up" : n.contract ? "taken" : "up";
}

/** The contract's clue on the ground now: the first unread, or null before it is taken or once the trail is read. */
export function clueShown(n: Notice, read: number | undefined): number | null {
  if (!n.contract || read === undefined || read >= n.contract.clues.length) return null;
  return read;
}

/**
 * What the board's book says has happened, as task-log facts: `<id>.taken`, `<id>.clue1` and on for each clue read,
 * `<id>.trail` once all are, `<id>.fallen` and `<id>.paid`. `done` is the board's saved tally, clues read under `<id>.read`.
 */
export function noticeFacts(done: Readonly<Record<string, number | "paid">>): string[] {
  return NOTICES.flatMap((n) => {
    const read = done[`${n.id}.read`] as number | undefined;
    const state = noticeState(n, done[n.id], read);
    const out: string[] = [];
    if (read !== undefined) out.push(`${n.id}.taken`);
    for (let i = 1; i <= (read ?? 0); i++) out.push(`${n.id}.clue${i}`);
    if (n.contract && (read ?? 0) >= n.contract.clues.length) out.push(`${n.id}.trail`);
    if (state === "fallen" || state === "paid") out.push(`${n.id}.fallen`);
    if (state === "paid") out.push(`${n.id}.paid`);
    return out;
  });
}

/** Whether a contract's beast waits at its den: every clue read and the beast not yet fallen. */
export function beastOut(n: Notice, read: number | undefined, felled: number | "paid" | undefined): boolean {
  return !!n.contract && read !== undefined && read >= n.contract.clues.length && noticeState(n, felled, read) === "taken";
}

/** The Lane House door, at the head of the east lane: the notices are read there. */
export const LANE_HOUSE: { area: AreaId; at: Cell } = { area: "harbour", at: { col: 73, row: 15 } };

export const NOTICES: Notice[] = [
  {
    id: "northwoodBear",
    title: "The Northwood Bear",
    from: "The lumber camp",
    text: "A bear came down off the Northwood crag and took a woodcutter at his pile. Bears never came down past the Mine Hills before. Its trail starts at the cabins.",
    reward: 150,
    area: "harbour",
    kind: "bear",
    count: 1,
    contract: {
      quarry: "the bear",
      clues: [
        { at: { col: 10, row: 24 }, text: "Claw marks down the cabin door, higher than a man reaches. The trail goes up into the trees, north." },
        { at: { col: 9, row: 20 }, text: "An axe, its haft bitten through. No blood on the head. The ground is torn up eastward, into the thick of the wood." },
        { at: { col: 18, row: 20 }, text: "A den dug under a felled pine. Sheep bones. The fur on the roots is stiff with ash. An edge slides off a hide like that; put your whole weight behind it." },
      ],
      beast: {
        at: { col: 20, row: 18 },
        scale: 1.3,
        stats: { hp: 260, attack: 16, every: 2.2, windup: 0.8, parry: 0.18, poise: true, aggro: 7, leash: 12, speed: 2.4, gold: 40, hide: 0.4 },
      },
      after: "The lumber camp paid. Under the den the ground was warm to the hand, and the bear had been digging toward it. Of the woodcutter there was only the axe.",
    },
  },
  {
    id: "torches",
    title: "Torches in the Emberwood",
    from: "The Lane House",
    text: "Goblins carry fire through the Emberwood, eight of them or more. The wood is burnt already. They light it again anyway.",
    reward: 40,
    area: "emberwood",
    kind: "torch",
    count: 8,
  },
  {
    id: "thieves",
    title: "Two in the Emberwood",
    from: "The market",
    text: "Two thieves wait in the Emberwood for whoever goes in. The last man came back with everything but his boots.",
    reward: 30,
    area: "emberwood",
    kind: "thief",
    count: 2,
  },
  {
    id: "webs",
    title: "Webs down the Old Well",
    from: "The town watch",
    text: "Spiders nest under the Old Well. The bucket comes up with web in it, and twice now with a rat wrapped in the web.",
    reward: 25,
    area: "undercroft",
    kind: "spider",
    count: 5,
  },
  {
    id: "diggers",
    title: "Diggers on the moor",
    from: "The Moor Watch",
    text: "Gnolls are digging in the barrows past the Moor Gate. Leave whatever they dug up where it lies.",
    reward: 60,
    area: "barrowmoor",
    kind: "gnoll",
    count: 3,
  },
  {
    id: "shallowsSnake",
    title: "The Shallows Snake",
    from: "The eel boats",
    text: "Three eel boats went out on the Shallows in Stillmere and drifted back empty, their nets bitten through. The boats will not go out again until it is dead. The first of them lies on the shingle at the Causeway Landing.",
    reward: 400,
    area: "fen",
    kind: "snake",
    count: 1,
    contract: {
      quarry: "the snake",
      clues: [
        { at: { col: 32, row: 21 }, text: "An eel boat, its side stove in from under the water. Something was dragged off it over the shingle. The drag goes back into the reeds, east, toward the Shallows." },
        { at: { col: 62, row: 17 }, text: "Eel baskets bitten open, and the eels still in them. It did not come here for eels. The reeds are pressed flat southwest, toward the old village." },
        { at: { col: 34, row: 45 }, text: "A shed skin in the lane, longer than the house it lies against. The scales turn a light cut; put your whole weight behind it. The mud is still moving, east along the lane." },
      ],
      beast: {
        at: { col: 44, row: 50 },
        scale: 1.9,
        stats: { hp: 520, attack: 30, every: 2, windup: 0.7, parry: 0.16, poise: true, aggro: 7, leash: 12, speed: 2.6, gold: 90, hide: 0.4 },
      },
      after: "The eel boats paid, and went out again the same week. There was no eel in the snake's belly, only net floats and a boot. The springs it was hatched in have been cold for years, and the snake was warm.",
    },
  },
];

/** The board's notes sit two to a row. */
const NOTICE_COLS = 2;

/** The pick after one step on the board: A/D across a row, W/S between rows, held at the edges. */
export function stepNotice(pick: number, count: number, dx: number, dy: number): number {
  const to = pick + dx + dy * NOTICE_COLS;
  const sameRow = Math.floor(to / NOTICE_COLS) === Math.floor(pick / NOTICE_COLS);
  if (to < 0 || to >= count || (dx && !sameRow)) return dy > 0 && Math.floor(pick / NOTICE_COLS) < Math.floor((count - 1) / NOTICE_COLS) ? count - 1 : pick;
  return to;
}
