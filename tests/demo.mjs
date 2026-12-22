import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const url = "http://127.0.0.1:3000";
try {
  for (const [lang, theme, width] of [
    ["tr", "dark", 1440],
    ["en", "light", 390],
    ["tr", "light", 320],
    ["en", "dark", 1024],
  ]) {
    const p = await browser.newPage({ viewport: { width, height: 940 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().addCookies([
      { name: "lang", value: lang, url },
      { name: "theme", value: theme, url },
    ]);
    const fit = async () =>
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        p.url() + " " + width,
      );
    await p.goto(url + "/demo");
    await p.waitForSelector(".candidate");
    await fit();
    const detail = p.locator(".labDetail");
    assert.match(await detail.innerText(), /VeraWave/);
    if (width === 1440 || width === 390)
      await p.screenshot({
        path: ".local/demo-" + lang + ".png",
        fullPage: true,
      });
    await p.locator(".lab select").first().selectOption("Music");
    await p.waitForFunction(() =>
      document.querySelector(".labDetail").innerText.includes("KoraBeat"),
    );
    await p.locator(".lab input").last().press("End");
    await p.waitForSelector(".lab [role=status]");
    assert.equal(await detail.locator(".primary").count(), 0);
    await p.locator(".labTitle button").click();
    await p.locator(".candidate").filter({ hasText: "PixelNorth" }).click();
    assert.equal(await detail.locator(".primary").count(), 0);
    await p.locator(".lab input").first().press("End");
    await p.locator(".candidate").filter({ hasText: "PixelNorth" }).click();
    await detail.locator("button.primary").click();
    assert.match(await detail.innerText(), /1000/);
    await detail.locator("button.primary").click();
    assert.match(await detail.innerText(), /640/);
    await fit();
    await detail.locator("a.primary").click();
    await p.waitForSelector(".introCopy");
    await p.waitForLoadState("networkidle");
    assert.equal(await p.locator("select[name=role]").inputValue(), "brand");
    await fit();
    if (width === 1440)
      await p.screenshot({ path: ".local/register-tr.png", fullPage: true });
    await p.locator("select[name=role]").selectOption("creator");
    await p
      .locator(".introCopy h1")
      .filter({ hasText: /brand|Markalar/ })
      .waitFor();
    await fit();
    await p.goto(url + "/demo?role=creator");
    await p.waitForSelector(".creatorLab");
    await fit();
    const panel = p.locator(".creatorLab .labDetail");
    await p
      .locator(".creatorLab section")
      .first()
      .locator(".candidate")
      .nth(1)
      .click();
    assert.match(await panel.innerText(), /900/);
    await panel.locator("button.primary").click();
    await panel.locator("input").press("End");
    assert.match(await panel.innerText(), /1200/);
    assert.match(await panel.innerText(), /300/);
    await fit();
    if (width === 1440 || width === 390)
      await p.screenshot({
        path: ".local/creator-demo-" + lang + ".png",
        fullPage: true,
      });
    await p.locator(".labTitle button").click();
    await p
      .locator(".creatorLab section")
      .nth(1)
      .locator(".candidate")
      .last()
      .click();
    assert.equal(await panel.locator(".primary").count(), 0);
    await p.locator(".labTitle button").click();
    await panel.locator("button.primary").click();
    await panel.locator("a.primary").click();
    await p.waitForSelector(".introCopy");
    assert.equal(await p.locator("select[name=role]").inputValue(), "creator");
    assert.deepEqual(errors, []);
    console.log(lang, theme, width, "OK");
    await p.close();
  }
} finally {
  await browser.close();
}
