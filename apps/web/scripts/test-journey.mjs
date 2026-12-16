// With pnpm dev running. Keep the account and all writes in this browser test.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const slot = {
    player: "test", revision: 3, email: "test@example.invalid", updated: new Date().toISOString(),
    data: { hero: JSON.stringify("Alder"), prologue: "1", rest: JSON.stringify({ area: "harbour", col: 49, row: 56 }) },
  };
  let upload;
  await page.route("**/api/save", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: slot });
    upload = route.request().postDataJSON();
    return route.fulfill({ status: 409 });
  });
  await page.goto("http://localhost:3000/");
  await page.evaluate(() => {
    localStorage.setItem("greyfall.hero", JSON.stringify("Guest"));
    localStorage.setItem("greyfall.token", "not-a-save");
  });
  const journey = page.getByRole("button", { name: "Journey" });
  await journey.waitFor();
  const load = page.getByRole("link", { name: "Load Game" });
  assert.equal(await load.count(), 0);
  await journey.click();
  await page.getByRole("button", { name: "New Game" }).waitFor();
  const resume = page.getByRole("button", { name: "Continue" });
  assert.ok(await resume.isDisabled());
  assert.equal(await page.getByRole("button", { name: "Back" }).count(), 0);
  await page.keyboard.press("q");
  await journey.waitFor();
  await page.evaluate(() => localStorage.setItem("greyfall.prologue", "1"));
  await journey.click();
  await page.getByRole("link", { name: "Continue" }).waitFor();
  const fresh = await browser.newPage({ storageState: await page.context().storageState() });
  await fresh.goto("http://localhost:3000/");
  await fresh.getByRole("button", { name: "Journey" }).click();
  let prompted = false;
  fresh.on("dialog", (dialog) => {
    prompted = true;
    return dialog.dismiss();
  });
  await fresh.getByRole("button", { name: "New Game" }).click();
  assert.equal(prompted, false);
  await fresh.waitForURL("**/atlas/landing");
  await fresh.close();
  await load.click();
  await page.getByRole("heading", { name: "Alder" }).waitFor();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL((url) => url.pathname === "/atlas/harbour");
  assert.equal(await page.evaluate(() => localStorage.getItem("greyfall.hero")), JSON.stringify("Guest"));
  await page.evaluate(() => sessionStorage.setItem("greyfall.gold", "17"));
  await page.getByText(/Cloud save paused/).waitFor();
  assert.equal(upload.revision, 3);
  assert.equal(upload.data.hero, slot.data.hero);
  assert.equal(upload.data.token, undefined);
  console.log("Journey: resume, guest isolation and stale save warning passed");
} finally {
  await browser.close();
}
