import { chromium } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const p = await browser.newPage();
const url = "http://127.0.0.1:3000/";
const errors = [],
  loaded = new Set();
p.on("pageerror", (e) => errors.push(e.message));
p.on("response", (res) => {
  const path = new URL(res.url()).pathname;
  if (path.startsWith("/studio/")) {
    if (!res.ok()) errors.push(path);
    else loaded.add(path);
  }
});
await p.context().addCookies([{ url, name: "lang", value: "tr" }]);
try {
  await p.goto(url);
  await p.waitForLoadState("networkidle");
  for (const [width, height, shots] of [
    [1440, 880, [0, 0.22, 0.31, 0.42, 0.51, 0.64, 0.96]],
    [390, 844, [0, 0.42, 0.98]],
    [820, 900, [0]],
    [320, 568, [0, 0.98]],
    [1366, 768, [0.97]],
  ]) {
    await p.setViewportSize({ width, height });
    for (const f of shots) {
      await p.evaluate((v) => {
        const section = document.querySelector("#story");
        scrollTo({
          top:
            section.offsetTop +
            (section.offsetHeight - section.firstChild.clientHeight) * v,
          behavior: "instant",
        });
      }, f);
      await p.waitForTimeout(220);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      const name = ".local/film-" + width + "-" + Math.round(f * 100);
      const bytes = await p.screenshot({ path: name + ".png" });
      await sharp(bytes)
        .resize(Math.min(width, 760))
        .jpeg({ quality: 89 })
        .toFile(name + ".jpg");
      console.log(name, await p.locator("#story").getAttribute("data-part"));
    }
  }
  assert.equal(loaded.size, 0, "Legacy film should never load 3D studio frames");
  await p.setViewportSize({ width: 1360, height: 800 });
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const buttons = p.locator(".audience16 button");
  await buttons.last().click();
  assert.match(
    await p.locator(".filmActions a").first().getAttribute("href"),
    /role=brand/,
  );
  await p.screenshot({ path: ".local/film-brand.png", animations: "disabled" });
  await buttons.first().click();
  assert.match(
    await p.locator(".filmActions a").first().getAttribute("href"),
    /role=creator/,
  );
  const seek = p.locator(".filmTrack input");
  await seek.press("End");
  await p.waitForSelector('#story[data-part="2"]');
  await seek.press("Home");
  await p.waitForSelector('#story[data-part="0"]');
  const toggle = p.locator(".filmPlay");
  await toggle.click({ timeout: 5000 });
  await p.waitForTimeout(800);
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.ok((await p.evaluate(() => scrollY)) > 20);
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");
  await toggle.click();
  await p.waitForTimeout(220);
  await p.mouse.wheel(0, 100);
  await p.waitForTimeout(150);
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");
  console.log("Playback, pause and wheel interrupt OK");
  await p.locator(".filmSkip").click({ timeout: 4000 });
  await p.waitForTimeout(1400);
  assert.ok(
    Math.abs(
      await p
        .locator("#explore")
        .evaluate((el) => el.getBoundingClientRect().top),
    ) < 3,
  );
  await p.screenshot({ path: ".local/explore26.png" });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.waitForTimeout(200);
  assert.ok(
    await p
      .locator(".story")
      .evaluate((el) => el.clientHeight <= innerHeight + 1),
  );
  assert.deepEqual(errors, []);
  console.log("Skip and reduced motion OK");
} finally {
  await browser.close();
}
