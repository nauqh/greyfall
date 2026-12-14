import { tileDistance, type Cell } from "../island.ts";

/** One of `options` at random, never `last` again while another is left: a boss with a choice, not a loop learnt once. */
export function vary(last: string | null, ...options: string[]): string {
  const fresh = options.filter((o) => o !== last);
  const from = fresh.length ? fresh : options;
  return from[Math.floor(Math.random() * from.length)]!;
}

export function bossWindupMs(seconds: number, haste: number, chained: boolean): number {
  const floor = chained ? 400 : 650;
  return Math.round(Math.max(Math.min(seconds * 1000, floor), seconds * haste * 1000));
}

export function bossStep(kind: string, self: Cell, mark: Cell, options: readonly Cell[], turned: boolean): Cell | undefined {
  const distance = tileDistance(self, mark);
  switch (kind) {
    case "barrowKing":
    case "weaver":
    case "stoneWarden":
      if (distance <= (kind === "barrowKing" ? 3 : 2))
        return options.find(c => tileDistance(c, mark) > distance);
      break;
    case "sunSentinel":
    case "warlord":
      if ((kind === "warlord" || turned) && distance > 1 && distance <= 5)
        return options.find(c => tileDistance(c, mark) < distance);
      if (distance <= 3) return options.find(c => tileDistance(c, mark) === distance);
      break;
    case "rampartBull":
      if (distance >= 3 && self.col !== mark.col && self.row !== mark.row)
        return options.find(c => c.col === mark.col || c.row === mark.row);
  }
}
