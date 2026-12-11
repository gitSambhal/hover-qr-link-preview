import { chromium } from "playwright";
import { spawn } from "node:child_process";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EXT = path.join(ROOT, "extension");
const DWELL = 1; // the extension waits 1 second

const server = spawn("node", ["server.js"], { cwd: path.join(ROOT, "test-page"), stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "qrpeek-"));
const ctx = await chromium.launchPersistentContext(userDir, {
  headless: false,
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, "--headless=new"],
  viewport: { width: 1280, height: 900 },
});

let sw = ctx.serviceWorkers()[0];
if (!sw) sw = await ctx.waitForEvent("serviceworker", { timeout: 10000 });

const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://localhost:5180/");
await page.waitForSelector('img[src="/img/lazy.png"]', { timeout: 5000 });
await page.waitForTimeout(1500); // let blob/data/cookie images load

const results = [];
const frames = page.frames();
for (const frame of frames) {
  const imgs = await frame.$$("img[data-expect]");
  for (const el of imgs) {
    const expect = await el.getAttribute("data-expect");
    const title = await el.evaluate((e) => {
      const root = e.getRootNode();
      const scope = e.closest(".case") || (root.host && root.host.closest(".case"));
      const h = scope && scope.querySelector("h3");
      return h ? h.textContent : e.id || e.src.slice(-30);
    });
    await el.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(700);
    const box = await el.boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx - 3, cy - 3);
    await page.mouse.move(cx, cy, { steps: 3 });

    let got = null;
    const deadline = Date.now() + DWELL * 1000 + (expect === "none" ? 1800 : 6000);
    while (Date.now() < deadline) {
      const card = await frame.$("#qr-peek-card");
      if (card) {
        got = await card.evaluate((c) => ({ kind: c.dataset.kind, text: c.dataset.text }));
        break;
      }
      await page.waitForTimeout(150);
    }

    let pass;
    let want;
    if (expect === "none") {
      want = "no card";
      pass = got === null;
    } else {
      const [kind, ...rest] = expect.split(":");
      const val = rest.join(":");
      want = `${kind} ${val}`;
      pass = got !== null && got.kind === kind && got.text.startsWith(val);
    }
    results.push({ title, want, got: got ? `${got.kind} ${got.text.slice(0, 60)}` : "no card", pass });
  }
}

// Extra: Open link click, close button
await page.mouse.move(2, 2);
await page.waitForTimeout(700);
await page.evaluate(() => window.scrollTo(0, 0));
const first = await page.$("img[data-expect]");
const fb = await first.boundingBox();
await page.mouse.move(fb.x + 100, fb.y + 100, { steps: 3 });
await page.waitForSelector("#qr-peek-card", { timeout: 6000 });
const cardBox = await (await page.$("#qr-peek-card")).boundingBox();
const inView = cardBox.x >= 0 && cardBox.y >= 0 && cardBox.x + cardBox.width <= 1280 && cardBox.y + cardBox.height <= 900;
results.push({ title: "Card stays inside the window", want: "inside", got: inView ? "inside" : JSON.stringify(cardBox), pass: inView });

// The outline is drawn around the image
const outlineBox = await (await page.$("#qr-peek-outline")).boundingBox();
const imgBox = await first.boundingBox();
const outlined = Math.abs(outlineBox.x - (imgBox.x - 5)) < 2 && Math.abs(outlineBox.width - (imgBox.width + 10)) < 2;
results.push({ title: "Outline is drawn around the QR image", want: "outline 5 px outside", got: outlined ? "outline 5 px outside" : JSON.stringify(outlineBox), pass: outlined });

// click the Open button: shadow is closed, so click by position.
// Bar layout from the right edge: 10 px padding, Dismiss 30, gap 6, Copy 52, gap 6, Open 56.

const popupP = ctx.waitForEvent("page", { timeout: 4000 }).catch(() => null);
await page.mouse.click(cardBox.x + cardBox.width - 132, cardBox.y + cardBox.height / 2);
const popup = await popupP;
results.push({
  title: "Open link click opens a tab",
  want: "tab https://example.com/basic",
  got: popup ? popup.url() : "no tab",
  pass: !!popup && popup.url().startsWith("https://example.com/basic"),
});

console.log("\nRESULTS");
let fail = 0;
for (const r of results) {
  if (!r.pass) fail++;
  console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.title}\n      want: ${r.want}\n      got:  ${r.got}`);
}
console.log(`\n${results.length - fail}/${results.length} passed`);
if (errors.length) console.log("page errors:", errors);

await ctx.close();
server.kill();
process.exit(fail ? 1 : 0);
