import type { AreaId } from "./atlas.ts";
import type { ItemName } from "./hero.ts";
import type { Cell } from "./island.ts";

/** One good lying in each land past the Ember Key's, off the road and watched, after the Souls games: picked up once
 *  with E, never sold. Cells are each area's own, as a save keeps them (`mapCell` places them on a joined map). */
export const FINDS: readonly { item: ItemName; area: AreaId; at: Cell }[] = [
  { item: "Stolen Boots", area: "emberwood", at: { col: 71, row: 101 } },
  { item: "False Weight", area: "saltreach", at: { col: 9, row: 34 } },
  { item: "Cagewright's Harness", area: "crags", at: { col: 57, row: 8 } },
  { item: "Barrow Blade", area: "barrowmoor", at: { col: 71, row: 18 } },
  { item: "Eel-Skin Coat", area: "fen", at: { col: 53, row: 58 } },
  { item: "Silk Wraps", area: "undercroft", at: { col: 95, row: 18 } },
  { item: "King's Arm-Ring", area: "deeps", at: { col: 52, row: 12 } },
  { item: "Stone Root", area: "hollow", at: { col: 89, row: 27 } },
  { item: "Bell Clapper", area: "steps", at: { col: 85, row: 24 } },
  { item: "Gilder's Wax", area: "gilded", at: { col: 102, row: 63 } },
  { item: "Horned Maul", area: "greyfall", at: { col: 77, row: 38 } },
];
