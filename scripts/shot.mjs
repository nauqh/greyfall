// A screenshot of one page of the running dev server (pnpm dev), for an agent to look at before calling a visual change
// done. pnpm shot <path> [out.png] [wait ms] [--keys k1,k2], e.g. pnpm shot atlas/dev/landing, or "atlas/landing?create"
// for creation. --keys presses playwright key names in order after the wait, to reach a menu: --keys Escape,d,s.
// On the dev route it first waits for the clouds to open, then the wait (default 1000ms there);
// --at col,row flies the free camera onto that cell first, in the map's own cells (pnpm area's plus 3 on the surface).
// On the dev route, before the keys: --gold n fills the dev panel's Gold, --click text presses that Screens button (a
// shopkeeper's name, Notice board, Rest), then the free camera goes off and the panel with it. --scale n shoots at that pixel ratio (default 1).
// --no-dev hides the dev panel but keeps the HUD, for the compass and the rest of the top right.
// Recipes for each screen: docs/ui/menus.md "Looking at a screen".
// No leading slash: Git Bash turns one into a Windows path.
// A dev route takes the cookie the middleware wants, hashed from DEV_PASSWORD in apps/web/.env; it is never printed.
// Shots from every session on the machine take turns on a lock in the temp dir, so parallel agents never run two browsers at once.
import { createHash } from "node:crypto";
import { openSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const at = args.indexOf("--keys");
const keys = at < 0 ? [] : (args.splice(at, 2)[1] ?? "").split(",").filter(Boolean);
const aim = args.indexOf("--at");
const cell = aim < 0 ? null : (args.splice(aim, 2)[1] ?? "").split(",").map(Number);
const flag = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : args.splice(i, 2)[1];
};
const gold = flag("--gold");
const click = flag("--click");
const scale = Number(flag("--scale") ?? 1);
const noDev = args.includes("--no-dev") && args.splice(args.indexOf("--no-dev"), 1);
const [path = "", out = "shot.png", waitArg] = args;
const dev = /^atlas\/dev(\/(?!login)|\?|$)/.test(path);
const wait = waitArg ?? (dev ? "1000" : "4000");
const base = process.env.SHOT_BASE ?? "http://localhost:3000";
const env = (() => {
  try {
    return readFileSync(new URL("../apps/web/.env", import.meta.url), "utf8");
  } catch {
    return "";
  }
})();
const password = process.env.DEV_PASSWORD ?? env.match(/^DEV_PASSWORD=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, "");

const lock = join(tmpdir(), "greyfall-shot.lock");
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};
for (let told = false; ; ) {
  try {
    writeFileSync(openSync(lock, "wx"), String(process.pid));
    break;
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    let holder;
    try {
      holder = Number(readFileSync(lock, "utf8"));
    } catch {
      continue;
    }
    // An empty file is a peer between its create and its write.
    if (holder && !alive(holder)) {
      try {
        unlinkSync(lock);
      } catch {}
      continue;
    }
    if (!told) console.error(`waiting for another shot (pid ${holder || "?"})`);
    told = true;
    await new Promise((r) => setTimeout(r, 500));
  }
}
process.on("exit", () => {
  try {
    if (readFileSync(lock, "utf8") === String(process.pid)) unlinkSync(lock);
  } catch {}
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(130));

// Headless falls back to SwiftShader, WebGL on the CPU; ANGLE on D3D11 puts it on the real GPU.
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: scale });
if (password) await context.addCookies([{ name: "greyfall-dev", value: createHash("sha256").update(password).digest("hex"), url: base }]);
const page = await context.newPage();
await page.goto(new URL(path, `${base}/`).href);
if (dev) await page.waitForFunction(() => window.greyfallShot?.opened, null, { timeout: 150000, polling: 500 });
if (cell) {
  // A 1ms fly: at headless's few frames a second the usual 900ms pan is still under way at the shot.
  await page.evaluate(([c, r]) => window.greyfallShot?.look(c, r, 1), cell);
  await page.waitForTimeout(1500);
}
await page.waitForTimeout(Number(wait));
// The dev panel shows only under the free camera; the backquote after (unless a screen already set the hero down) plays on.
if (gold !== undefined || click) await page.keyboard.press("Backquote");
if (gold !== undefined) {
  await page.getByRole("tab", { name: "Hero" }).click();
  const field = page.getByLabel("Gold", { exact: true });
  await field.fill(gold);
  await field.blur();
}
if (click) {
  await page.getByRole("tab", { name: "Screens" }).click();
  await page.locator(".devScreens button").filter({ hasText: click }).first().click();
  await page.waitForTimeout(2500);
}
if ((gold !== undefined || click) && (await page.locator(".devPanel").count())) await page.keyboard.press("Backquote");
// The dev panel shows with the HUD and covers the top right; --no-dev drops it to see what is under it.
if (noDev) await page.addStyleTag({ content: ".devPanel { display: none !important; }" });
for (const key of keys) {
  await page.keyboard.press(key);
  // Past a side panel's 300ms delay and 600ms entrance (panel.css .sideDock).
  await page.waitForTimeout(1000);
}
await page.screenshot({ path: out });
await browser.close();
console.log(out);
