// The opening cutscene's script: screens of narration before a new game's Tidewake, each a few paragraphs that come
// up one after another. Lanternport's voice: it may say only what docs/world/reach.md "Who knows what" gives
// Lanternport, and keeps to that file's "How we tell it". Played by apps/web/src/app/atlas/ProloguePlayer.tsx.

export const PROLOGUE = {
  screens: [
    [
      "At dusk the bell of Highward used to carry clear across the water. In Lanternport they called the watch by name, and the men coming off duty handed over their keys.",
      "The children knew the order of the names. Sometimes a child would call out for his father before the man could draw breath.",
    ],
    [
      "In the days of the old kings of Aurum, even the water drawn in winter came up warm. A coin would keep the heat of the rock long after it passed out of a miner's hand. The old folk called the warmth beneath the land the Hearth.",
      "The kings had one law for the digging of gold. Dig no deeper than a grave. When a king died they laid him as close to the warmth as his own law allowed.",
    ],
    [
      "The last king left no heir. Five lords broke his crown between them. A piece went to Lanternport and one to Highward, one to Stiltwater on the salt, one to Kingsrest among the barrows, and one to the Citadel in the east.",
      "The Citadel grew rich. In those years the gnomes raised Sunhold into the sky. On a clear evening the gold on its roofs caught the sun long after the lamps were lit below.",
    ],
    [
      "In the Cold Year the Grey rose in the east. First the colour went out of folk, then their names. A man would stand his watch, come off at the bell and walk past his own door.",
      "The lord of the Citadel lost his name. They call him the Grey Warlord. The western lords rode against him. Their banners came into sight once more, flying grey on his walls. Sunhold sent no aid.",
    ],
    [
      "One evening the bell fell silent. For three winters now, no ship has put in at Lanternport. Still they light the lantern on the harbour wall.",
      "This morning, for the first time in all those winters, the fire in the square was cold. In the caves below it the tide left a stranger, half drowned and warm.",
    ],
  ],
  /** Each land's name in its colour: the art's blue for Lanternport and Highward, then gold, salt-sea, barrow
   *  violet and Grey, each dark enough for 5:1 on the paper. */
  lands: {
    Aurum: "#94561a",
    Lanternport: "#2f5f9a",
    Highward: "#3c5a85",
    Stiltwater: "#1f6b69",
    Kingsrest: "#5c5a8a",
    Citadel: "#55585f",
    Sunhold: "#7a5e0a",
  } as Record<string, string>,
  title: "GREYFALL",
  subtitle: "Ashen Crown",
};

/** The closing cutscene once the Grey Warlord falls, on the prologue's paper and in its voice, under the same rules.
 *  Its title card is the credits. Played by the same ProloguePlayer. */
export const EPILOGUE = {
  screens: [
    [
      "In the Grey Keep the last lord of the Citadel fell, and the crown he wore went dark.",
      "Across the east the taken stopped where they stood. For the first time since the Cold Year, folk could go out among them to look for their own.",
    ],
    [
      "That winter the wind off the moor came in a little less cold. One evening, as they lit the lantern on the harbour wall, a light answered it out at sea.",
      "A ship put in at Lanternport, the first in four winters. By the time the crew had made her fast, half the town was on the quay.",
    ],
    [
      "That night they called the watch in the square. A child answered for her father. He had to wait for the laughter to die down before he could answer for himself.",
      "The springs at Stillmere run cold to this day. The stranger the tide brought in carries the crown of the old kings, whole again and warm. Of the five holds, not one has asked for its share back.",
    ],
  ],
  title: "GREYFALL",
  subtitle: "Made by Nauqh, with Pixel Frog's Tiny Swords",
};
