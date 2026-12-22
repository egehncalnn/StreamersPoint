import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  const p = await b.newPage({ offline: true });
  await p.goto(pathToFileURL("../StreamersPoint-Investor.html").href);
  for (const width of [1440, 320]) {
    await p.setViewportSize({ width, height: width === 320 ? 700 : 900 });
    for (let l = 0; l < 2; l++) {
      for (let i = 0; i < 7; i++) {
        assert.ok((await p.locator("h2").innerText()).length > 2);
        assert.ok(
          await p.evaluate(
            () =>
              document.querySelector("main").scrollWidth <=
              document.querySelector("main").clientWidth + 1,
          ),
          "overflow " + i + " " + width,
        );
        if (!l && width === 1440)
          await p.screenshot({ path: ".local/deck" + i + ".png" });
        await p.keyboard.press("ArrowRight");
      }
      await p.locator("#lang").click();
    }
  }
  console.log("Offline TR/EN, 7 slides, 320 and 1440 OK");
} finally {
  await b.close();
}
