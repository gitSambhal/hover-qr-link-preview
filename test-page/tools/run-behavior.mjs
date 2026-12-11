// Checks the timing and the card behavior: wait time, close button, leave early, scroll.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EXT = path.join(ROOT, "extension");
const server = spawn("node", ["server.js"], { cwd: path.join(ROOT, "test-page"), stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "qrpeek-")), {
  headless: false,
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, "--headless=new"],
  viewport: { width: 1280, height: 900 },
});
const page = await ctx.newPage();
await page.goto("http://localhost:5180/");
await page.waitForTimeout(1500);
const img = await page.$("img[data-expect]");
const b = await img.boundingBox();
const hover = async () => {
  await page.mouse.move(2, 2);
  await page.waitForTimeout(800);
  await page.mouse.move(b.x + 100, b.y + 100, { steps: 3 });
};
const has = async () => !!(await page.$("#qr-peek-card"));
const out = [];

// 1. wait time is about 1 second: no card at 0.5 s, card by 2.5 s
await hover();
await page.waitForTimeout(500);
out.push(["no card at 0.5 s", !(await has())]);
await page.waitForTimeout(2000);
out.push(["card by 2.5 s", await has()]);

// 2. close button (top right of the card)
const cb = await (await page.$("#qr-peek-card")).boundingBox();
await page.mouse.click(cb.x + cb.width - 14, cb.y + 14);
await page.waitForTimeout(300);
out.push(["close button removes card", !(await has())]);

// 3. leave before the wait ends: no scan
await page.mouse.move(2, 2);
await page.waitForTimeout(800);
await page.mouse.move(b.x + 100, b.y + 100, { steps: 3 });
await page.waitForTimeout(400);
await page.mouse.move(2, 2);
await page.waitForTimeout(2000);
out.push(["leave before wait: no card", !(await has())]);

// 4. scroll closes the card
await hover();
await page.waitForTimeout(2200);
await page.mouse.wheel(0, 200);
await page.waitForTimeout(400);
out.push(["scroll closes card", !(await has())]);

let fail = 0;
for (const [n, ok] of out) {
  if (!ok) fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${n}`);
}
await ctx.close();
server.kill();
process.exit(fail ? 1 : 0);
