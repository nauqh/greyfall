// A watchable tour of the Atlas: a browser opens each area's dev route in the route's order and flies the free camera
// over its arrival, bonfires, boss room and ways out. Needs pnpm dev up. Sightseeing only: no hero walks, nothing fights.
//   pnpm tour                         every area, landing to throne
//   pnpm tour keep,steps              only these, in this order
//   pnpm tour --from barrowmoor       the route from there on
//   --hold ms   time on each sight (default 2500)    --record dir   saves the tour as one .webm into dir    --headless
// The dev cookie is the one scripts/shot.mjs builds, from DEV_PASSWORD in apps/web/.env.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

import { areaMap, AREAS } from "../packages/engine/src/index.ts";

/** packages/engine/scripts/paper-run.ts's route: the lands' weights in order, each boss's arena after its land. */
const ROUTE = ["landing", "ring", "harbour", "burg", "ramparts", "bullwall", "chapel", "belfry", "emberwood", "trollpit", "saltreach", "crags", "peak", "barrowmoor", "barrow", "undercroft", "deeps", "web", "fen", "keep", "steps", "hollow", "shellisle", "gilded", "sunhall", "greyfall", "throne"];

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const hold = Number(flag("--hold") ?? 2500);
const record = flag("--record");
const from = flag("--from");
const headless = args.includes("--headless") && !!args.splice(args.indexOf("--headless"), 1);
const route = args[0] ? args[0].split(",") : ROUTE.slice(from ? Math.max(0, ROUTE.indexOf(from)) : 0);
const base = process.env.SHOT_BASE ?? "http://localhost:3000";

const env = (() => {
  try {
    return readFileSync(new URL("../apps/web/.env", import.meta.url), "utf8");
  } catch {
    return "";
  }
})();
const password = process.env.DEV_PASSWORD ?? env.match(/^DEV_PASSWORD=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, "");

/** Arrival first, then always the nearest sight not yet seen; sights within 6 cells of one already kept are dropped. */
function sights(id) {
  const m = areaMap(id);
  const all = [{ at: m.entry, what: "arrival" }, ...m.fires.map((at) => ({ at, what: "bonfire" })), ...(m.arena ? [{ at: m.arena.inside, what: `boss: ${m.arena.boss}` }] : []), ...m.exits.map((e) => ({ at: e.at, what: `way to ${e.name}` }))];
  const near = (a, b) => Math.hypot(a.col - b.col, a.row - b.row);
  const kept = [];
  for (const s of all) if (!kept.some((k) => near(k.at, s.at) < 6)) kept.push(s);
  const order = [kept.shift()];
  while (kept.length) {
    const last = order.at(-1).at;
    kept.sort((a, b) => near(a.at, last) - near(b.at, last));
    order.push(kept.shift());
  }
  return order;
}

const browser = await chromium.launch({ headless, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...(record ? { recordVideo: { dir: record, size: { width: 1280, height: 800 } } } : {}) });
if (password) await context.addCookies([{ name: "greyfall-dev", value: createHash("sha256").update(password).digest("hex"), url: base }]);
const page = await context.newPage();
browser.on("disconnected", () => process.exit(0));

for (const id of route) {
  const name = AREAS.find((a) => a.id === id)?.name ?? id;
  console.log(`\n${name}`);
  await page.goto(new URL(`atlas/dev/${id}`, `${base}/`).href);
  await page.waitForFunction(() => window.greyfallShot?.opened, null, { timeout: 150000, polling: 500 });
  await page.addStyleTag({ content: ".devPanel { display: none !important; }" });
  // The area's name comes up over the arrival; let it read before the camera leaves.
  await page.waitForTimeout(hold);
  for (const s of sights(id).slice(1)) {
    console.log(`  ${s.what} (${s.at.col},${s.at.row})`);
    await page.evaluate(([c, r]) => window.greyfallShot?.look(c, r, 1500), [s.at.col, s.at.row]);
    await page.waitForTimeout(1500 + hold);
  }
}
await context.close();
await browser.close();
if (record) console.log(`\nvideos in ${record}`);
