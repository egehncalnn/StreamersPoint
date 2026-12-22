import { chromium } from "playwright";
import assert from "node:assert/strict";
const baseURL = "http://127.0.0.1:3000";
const b = await chromium.launch({ channel: "msedge", headless: true });
try {
  const p = await b.newPage({ baseURL });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const m = await (await p.request.get("/manifest.webmanifest")).json();
  assert.equal(m.display, "standalone");
  assert.equal(m.icons.length, 2);
  await p.goto("/");
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await p.setViewportSize({ width: 390, height: 845 });
  await p.locator(".storyIntro [role=group] button").last().click();
  await p
    .locator('#brands[aria-current="true"]')
    .waitFor({ state: "attached" });
  await p.locator("header .mobile button").click();
  await p.locator("#header-mobile").waitFor();
  await p.screenshot({ path: ".local/header24.png" });
  await p.keyboard.press("Escape");
  await p.locator("#header-mobile").waitFor({ state: "detached" });
  await p.locator("header .mobile button").click();
  await p.locator('#header-mobile a[href="/#creators"]').click();
  await p
    .locator('#creators[aria-current="true"]')
    .waitFor({ state: "attached" });
  assert.equal(
    await p
      .locator(".storyIntro [role=group] button")
      .first()
      .getAttribute("aria-pressed"),
    "true",
  );
  console.log("Header, keyboard dismiss and role synchronization OK");
  const assets = await p.evaluate(async () =>
    (await (await caches.open("sp-public-2")).keys())
      .map((r) => new URL(r.url).pathname)
      .sort(),
  );
  assert.deepEqual(assets, ["/offline.html", "/sp-192.png", "/sp-512.png"]);
  await p.context().setOffline(true);
  await p.goto("/help?offline=1");
  await p.getByText("Connection lost.", { exact: false }).waitFor();
  await p.context().setOffline(false);
  console.log("Offline fallback and public cache OK");
  for (const [value, heading] of [
    ["de", "Für deinen Stream"],
    ["es", "Para tu canal,"],
    ["pt", "Para seu canal,"],
  ]) {
    await p.goto("/");
    await p.waitForLoadState("networkidle");
    await p.locator(".tools select").selectOption(value);
    await p.locator("html[lang=" + value + "]").waitFor();
    for (const path of [
      "/",
      "/marketplace",
      "/access",
      "/kick",
      "/help",
      "/demo",
    ]) {
      await p.goto(path);
      if (path === "/")
        assert.ok(
          (await p.locator(".storyIntro h1").innerText())
            .toLowerCase()
            .includes(heading.toLowerCase()),
          value,
        );
      for (const width of [320, 390, 1024, 1440]) {
        await p.setViewportSize({ width, height: 830 });
        await p.waitForTimeout(90);
        const extra = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (extra > 1) errors.push([value, path, width, extra]);
      }
    }
    console.log(value, "checked");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
