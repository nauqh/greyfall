// The opening cutscene's script: screens of narration before a new game's Tidewake, each a few paragraphs that come
// up one after another. Lanternport's voice: it may say only what docs/world/reach.md "Who knows what" gives
// Lanternport, and keeps to that file's "How we tell it". Played by apps/web/src/app/atlas/ProloguePlayer.tsx.

export const PROLOGUE = {
  screens: [
    [
      "Aurum lies far to the north, yet in the days of the old kings its springs ran warm all winter. Even the gold they dug from the hills kept its warmth, no matter how many hands it passed through.",
      "The old kings wore a crown of that same gold. When the last king died without an heir, his crown was broken into five pieces, one for each of the five lords of Aurum.",
    ],
    [
      "One piece came here to Lanternport, and another went to Highward, the castle on the hill above us. Every evening its bell called our fathers home from the watch.",
      "We children knew the roll by heart. One little girl could tell by the way the sergeant drew breath when her father's name was coming, and she'd answer for him.",
    ],
    [
      "Then the Grey came out of the east. First it took the colour from folk's faces, then their names. One evening the girl answered as she always had, and her father walked past her without a word.",
    ],
    [
      "In the three winters since the bell fell silent, not a ship has come into port. Still we light the harbour lantern every night.",
      "Last night the fire in our square went out. This morning the tide washed you into the caves beneath Lanternport, half drowned and still warm.",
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
