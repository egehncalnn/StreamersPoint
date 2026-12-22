import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:3000";
const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  const p = await b.newPage();
  await p.context().addCookies([{ url, name: "lang", value: "tr" }]);
  await p.goto(url + "/kick");
  await p.waitForLoadState("networkidle");
  const result = p.waitForResponse((r) =>
    r.url().endsWith("/api/kick/channel"),
  );
  await p.locator(".exampleKick").click();
  const r = await result;
  console.log("Kick status", r.status());
  assert.equal(r.status(), 200);
  const data = await r.json();
  assert.deepEqual(Object.keys(data).sort(), [
    "checked",
    "live",
    "slug",
    "viewers",
  ]);
  assert.equal(data.slug.toLowerCase(), "kick");
  await p.locator(".kickLookup article").waitFor();
  for (const width of [1440, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width !== 320)
      await p.screenshot({
        path: ".local/kick-live-" + width + ".png",
        fullPage: true,
      });
  }
  await p.locator(".kickLookup input").fill("https://twitch.tv/name");
  await p.locator(".kickLookup form button").click();
  await p.locator(".kickLookup [role=alert]").waitFor();
  assert.equal(await p.locator(".kickLookup article").count(), 0);
  for (const path of [
    "/",
    "/access?mode=register",
    "/marketplace",
    "/demo",
    "/demo?role=creator",
    "/help",
  ]) {
    await p.goto(url + path);
    assert.ok(!/twitch/i.test(await p.locator("body").innerText()), path);
  }
  console.log("Kick lookup, invalid channel, beta copy and mobile OK");
} finally {
  await b.close();
}
