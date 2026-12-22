import { chromium } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
const baseURL = "http://127.0.0.1:3000";
const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  const p = await b.newPage({
    baseURL,
    viewport: { width: 1440, height: 880 },
  });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.context().addCookies([{ name: "lang", value: "tr", url: baseURL }]);
  await p.goto("/");
  await p.waitForLoadState("networkidle");
  for (const i of [1, 2, 0]) {
    await p.locator(".spChapters button").nth(i).click();
    await p.locator('#story[data-part="' + i + '"]').waitFor();
  }
  for (const lang of ["en", "tr"]) {
    const img = await p.request.get("/social?lang=" + lang);
    assert.equal(img.status(), 200);
    const data = await img.body(),
      dims = await sharp(data).metadata();
    assert.equal(dims.width, 1200);
    assert.equal(dims.height, 630);
    await sharp(data).toFile(".local/og-" + lang + ".png");
  }
  for (const path of ["/robots.txt", "/sitemap.xml"])
    assert.equal((await p.request.get(path)).status(), 200);
  for (const lang of ["en", "tr", "de", "es", "pt"]) {
    await p.goto("/company?lang=" + lang);
    await p.locator('.spCompany[lang="' + lang + '"]').waitFor();
    for (const width of [320, 390, 1440]) {
      await p.setViewportSize({ width, height: 920 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        lang + width,
      );
    }
  }
  await p.goto("/marketplace?rising=on");
  await p.locator("#creatorFilters").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Chapters, social cards, sitemap, robots, 5 company locales and rising filter OK",
  );
} finally {
  await b.close();
}
