import { expect, it } from "vitest";

import { FIRES, FOES, MAPPED_AREAS, REST_CLEAR, areaMap, fireName, playMap, tileDistance } from "../src/index.ts";

it("lists every bonfire as the built maps place and name it (else run pnpm --filter @greyfall/engine fires)", () => {
  const built = MAPPED_AREAS.flatMap((id) => {
    const m = areaMap(id);
    return m.fires.map((f) => ({ area: id, col: f.col, row: f.row, name: fireName(m, f) }));
  });
  expect(FIRES).toEqual(built);
}, 60_000);

it("gives each travel destination in a land a distinct name", () => {
  const labels = FIRES.map((f) => `${f.area}:${f.name}`);
  expect(new Set(labels).size).toBe(labels.length);
});

it("lets the player rest at the Keep without clearing the bridge again", () => {
  const m = playMap("greyfall");
  const fire = m.fires.find((f) => f.name === "The Grey Keep")!;
  expect(m.dwellers.filter((d) => FOES[d.kind] && tileDistance(d, fire) <= REST_CLEAR)).toEqual([]);
});
