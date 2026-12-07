// An entry without an href opens the settings in place of the menu. An `off` entry only toasts that it is not open yet.
// Journey goes straight to the Landing: through /atlas, its redirect showed bare sea before the page came up.
export const MENU: readonly { href?: string; label: string; hint: string; off?: boolean }[] = [
  { href: "/atlas/landing", label: "Journey", hint: "The story. Wash ashore nameless, and learn what the tide gave you back for." },
  { href: "/map", off: true, label: "War", hint: "Real-time war on one island: dig gold, raise an army, bring down the red hall." },
  { href: "/versus", off: true, label: "Versus", hint: "Auto chess. Buy, merge and place your band, then outlast AI clans or friends." },
  { label: "Settings", off: true, hint: "Keys and mouse for every mode." },
];

/** The title's keys, on the slip in its corner. */
export const TITLE_KEYS = "W/S navigate   E select";
