type Entry = { href?: string; action?: "new" | "journey"; disabled?: boolean; label: string; hint: string; off?: boolean };

export const MENU: readonly Entry[] = [
  { action: "journey", label: "Journey", hint: "The story. Wake in the sea caves below Lanternport and climb to Highward's silent bell." },
  { href: "/map", off: true, label: "War", hint: "Real-time war on one island: dig gold, raise an army, bring down the red hall." },
  { href: "/versus", off: true, label: "Versus", hint: "Auto chess. Buy, merge and place your band, then outlast AI clans or friends." },
  { label: "Settings", off: true, hint: "Keys and mouse for every mode." },
];

export function journeyMenu(saved: boolean): readonly Entry[] {
  return [
    { action: "new", label: "New Game", hint: "Choose a name, a class and a gift." },
    { href: "/load", label: "Load Game", hint: "Sign in to load a saved journey." },
    { href: "/atlas/landing", label: "Continue", disabled: !saved, hint: saved ? "Return to your last bonfire." : "No journey to continue on this device." },
  ];
}

/** The title's keys, on the slip in its corner. */
export const TITLE_KEYS = "W/S navigate   E select";
