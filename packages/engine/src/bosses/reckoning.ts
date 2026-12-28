/** The keys a reckoning is made of: the blade's own, taught on the Landing. The rest are skills won later. */
export const RECKONING_KEYS = ["K", "O", "L"] as const;

/**
 * A boss's one blow no shield or dash answers, met by a row of keys, after Audition: pressed in order, a wrong one starts
 * the row again. It comes as the boss falls past each `at` share of its rage line, `rest` s apart at least, with `key` s a
 * key and `lead` over. Met, the boss is struck for `blow` swings and left reeling; not met, it takes `hurt` of the
 * hero's whole health.
 */
export const RECKONING = { at: [0.8, 0.35], key: 0.55, lead: 1.2, rest: 10, blow: 4, hurt: 0.5 } as const;

/** What each boss calls down, and how many keys answer it the first time and the last. */
export const RECKONINGS: Record<string, { name: string; keys: readonly [number, number] }> = {
  troll: { name: "Club and All", keys: [4, 5] },
  rampartBull: { name: "Through the Gate", keys: [4, 5] },
  stoneWarden: { name: "The Belfry Falls", keys: [5, 6] },
  minotaur: { name: "The Ring Burns", keys: [5, 6] },
  oldBamboo: { name: "The Grove Comes Down", keys: [5, 7] },
  barrowKing: { name: "A Grave Kept Open", keys: [6, 7] },
  weaver: { name: "The Last Thread", keys: [6, 7] },
  shellBelow: { name: "The Isle Turns Over", keys: [6, 8] },
  sunSentinel: { name: "Noon Strikes", keys: [7, 8] },
  warlord: { name: "The Crown Falls", keys: [7, 9] },
};

/** A row of `n` keys, never one three times running. */
export function reckoningRow(n: number, rnd: () => number = Math.random): string[] {
  const row: string[] = [];
  while (row.length < n) {
    const free = RECKONING_KEYS.filter((k) => !(row.at(-1) === k && row.at(-2) === k));
    row.push(free[Math.floor(rnd() * free.length)]!);
  }
  return row;
}

/** Keys right so far after `key`: one more, or back to none; the wrong key counts if it is the row's first. */
export function reckoningStep(row: readonly string[], done: number, key: string): number {
  return row[done] === key ? done + 1 : row[0] === key ? 1 : 0;
}

/** Whether a boss at `hp` of its health, its rage line at `line`, has its next reckoning due after `met` of them. */
export function reckoningDue(hp: number, line: number, met: number): boolean {
  return met < RECKONING.at.length && hp <= line * RECKONING.at[met]!;
}
