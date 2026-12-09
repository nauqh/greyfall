import { expect, it } from "vitest";

import { FIRES, MAPPED_AREAS, areaMap, fireName } from "../src/index.ts";

it("lists every bonfire as the built maps place and name it (else run pnpm --filter @greyfall/engine fires)", () => {
  const built = MAPPED_AREAS.flatMap((id) => {
    const m = areaMap(id);
    return m.fires.map((f) => ({ area: id, col: f.col, row: f.row, name: fireName(m, f) }));
  });
  expect(FIRES).toEqual(built);
}, 60_000);
