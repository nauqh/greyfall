// The opening cutscene's script: screens of narration before a new game's Tidewake, each a few paragraphs that come
// up one after another. Lanternport's voice: it may say only what docs/world/reach.md "Who knows what" gives
// Lanternport, and keeps to that file's "How we tell it". Played by apps/web/src/app/atlas/ProloguePlayer.tsx.

export const PROLOGUE = {
  screens: [
    [
      "Aurum, a land of moors and sea crags with gold in its hills, lies far to the north. Yet it was warm once. Its springs steamed all winter, and the gold its miners brought up stayed warm through every hand that held it. The old folk called that warmth the Hearth.",
      "The old kings let no one dig deeper than a grave, for fear of disturbing it. When a king died he was buried at that very depth, so that he would lie warm.",
    ],
    [
      "The last king left no heir, so his five lords broke the crown between them and each took a piece home. Lanternport had one, by the sea. Highward, on the hill above, had another. The rest went to Stiltwater, to Kingsrest and to the Citadel in the east.",
      "The lord of the Citadel dug more gold than all the others. He sent it up to the gnome-kings, who roofed Sunhold with it, their city in the sky.",
    ],
    [
      "Then, in the Cold Year, the Grey came out of the east. It took the colour from people's faces, and then their names, and still they kept walking, toward any fire they could see.",
      "Nobody remembers what the lord of the Citadel was called. He wears a crown of his own making, and folk call him the Grey Warlord. Highward sent forty spears across the moor against him, and one man came home. Sunhold shut its gates.",
    ],
    [
      "Highward's bell used to ring at dusk, and in the square at Lanternport the sergeant would read out the names of the watch. One girl always shouted for her father before he could open his mouth.",
      "One evening the bell did not ring. The sergeant read the names all the same. The girl shouted for her father, and they all stood and waited for him to answer.",
    ],
    [
      "That was three winters ago. No ship has come in since. Every night Lanternport still lights the lantern on its harbour wall.",
      "Last night the fire in the square went out for the first time. This morning the tide left a stranger in the caves below the town, half drowned, and warm as the gold used to be.",
    ],
  ],
  /** Each screen's name, on the ribbon over it. */
  heads: ["The Hearth", "The Broken Crown", "The Cold Year", "The Watch at Dusk", "The Harbour Lantern"],
  /** Each land's marker, drawn over its name: the art's blue for Lanternport and Highward, then gold, salt-sea, barrow
   *  violet and Grey, each light enough for the brown ink to read at 4.5:1. */
  lands: {
    Aurum: "#f2a541",
    Lanternport: "#6bbcf0",
    Highward: "#9db2f7",
    Stiltwater: "#55d3bb",
    Kingsrest: "#cb9df5",
    Citadel: "#b3b7c4",
    Sunhold: "#ffd23e",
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
