import fs from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as pause } from "node:timers/promises";
import { randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { connect } from "../src/lib/db";
import * as schema from "../src/lib/schema";
const url = "http://127.0.0.1:3153";
const ids = Array.from({ length: 13 }, (_, i) =>
  i < 10 ? "caster" + i : "studio" + (i - 10),
);
const email = (id: string) => id + "@example.test";
fs.mkdirSync(".local", { recursive: true });
const dir = fs.mkdtempSync(".local/pilot-");
const key = () => randomBytes(40).toString("hex");
Object.assign(process.env, {
  SP_TEST_DIR: dir,
  DATABASE_URL: "",
  BETTER_AUTH_URL: url,
  BETTER_AUTH_SECRET: key(),
  SMTP_URL: "",
  SP_PRIVATE_BETA: "1",
  SP_PILOT_EMAILS: ids.map(email).join(","),
  NEXT_TELEMETRY_DISABLED: "1",
  KICK_CLIENT_ID: "test",
  KICK_CLIENT_SECRET: "test",
  TWITCH_CLIENT_ID: "test",
  TWITCH_CLIENT_SECRET: "test",
});
const conn = connect(),
  db = conn.db;
const pw = key(),
  password = await hashPassword(pw);
try {
  await conn.migrate();
  await conn.migrate();
  for (const [i, id] of ids.entries()) {
    const creator = i < 10,
      provider = "Kick";
    await db
      .insert(schema.user)
      .values({ id, name: id, email: email(id), emailVerified: true });
    await db.insert(schema.account).values({
      id,
      userId: id,
      providerId: "credential",
      accountId: id,
      password,
    });
    await db
      .insert(schema.membership)
      .values({ userId: id, role: creator ? "creator" : "brand" });
    await db.insert(schema.profiles).values({
      userId: id,
      display: id,
      handle: id,
      country: "TR",
      listed: creator,
      details: creator
        ? {
            age: "adult",
            platform: provider,
            languages: "Türkçe",
            categories: "Müzik",
            available: "yes",
            channel: "https://" + "kick.com" + "/" + id,
            industries: "Teknoloji",
          }
        : {
            industry: "technology",
            website: "https://example.test",
            countries: "TR",
            contact: "Pilot",
          },
    });
    if (creator) {
      await db.execute(
        sql`insert into preferences(uid,metrics,paused) values(${id},${i !== 2},${i === 4})`,
      );
      await db.execute(
        sql`insert into connections(uid,provider,external,slug,last_error) values (${id},${provider},${id},${id},${i === 5 ? "offline-error" : null})`,
      );
      await db.execute(
        sql`insert into metrics(uid,provider,external,slug,live,started,viewers,measured) values(${id},${provider},${i === 7 ? "old" : id},${id},true,'2026-10-10',27,now()-(${i === 3 ? 30 : 1}::int*interval '1 minute'))`,
      );
      if ([2, 3, 4, 8].includes(i))
        await db.execute(
          sql`insert into metrics(uid,provider,external,slug,live,started,viewers,measured) select ${id},${provider},${id},${id},true,'2026-10-10',case when daynum<=14 then 45 else 20 end,now()-daynum*interval '1 day' from generate_series(1,27) daynum`,
        );
      if (i === 6)
        await db.execute(
          sql`insert into metrics(uid,provider,external,slug,live) values(${id},${provider},${id},${id},false)`,
        );
    } else {
      await db.execute(sql`insert into brand_checks(uid) values(${id})`);
      const brief = {
        platform: "Kick",
        category: "Music",
        language: "TR",
        country: "TR",
        format: "Logo",
        minimum: 0,
        goal: "Pilot",
        deliverables: "Demo",
        conditions: "Demo",
        assets: "",
        audience: "*",
      };
      await db.execute(
        sql`insert into campaigns(brand,title,brief,total,fee,slots,deadline,starts,ends,state) values(${id},${"Pilot " + id},${JSON.stringify(brief)}::jsonb,40000,10000,4,current_date+2,current_date+3,current_date+10,'published')`,
      );
    }
  }
  await db.execute(sql`insert into links values ('caster8','studio0','block')`);
} finally {
  await conn.close();
}
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3153"],
  { windowsHide: true, stdio: "inherit" },
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (let n = 0; n < 60; n++) {
    assert.equal(child.exitCode, null);
    if (
      await fetch(url + "/api/health")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await pause(250);
  }
  const p = await browser.newPage({ viewport: { width: 1440, height: 930 } });
  p.setDefaultTimeout(6500);
  const login = async (id: string) => {
    await p.context().clearCookies();
    await p.context().addCookies([{ url, name: "lang", value: "tr" }]);
    const res = await p.request.post(url + "/api/auth/sign-in/email", {
      headers: { origin: url },
      data: { email: email(id), password: pw },
    });
    assert.equal(res.status(), 200);
  };
  await login("studio0");
  await p.goto(url + "/hub?tab=budget");
  const planner = p.locator("details:has(.spPlan)");
  await planner.locator("summary").click();
  const fields = planner.locator("input");
  await fields.nth(0).fill("1000");
  await fields.nth(1).fill("1");
  await fields.nth(2).fill("501");
  assert.match(await planner.locator("output").innerText(), /1–500/);
  await fields.nth(2).fill("500");
  assert.match(await planner.locator("output").innerText(), /500$/);
  await p.goto(url + "/marketplace?live=on");
  const cards = p.locator(".discovery .cards article");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 3);
  const names = await cards.allInnerTexts();
  for (const id of ["caster0", "caster1", "caster9"])
    assert.ok(names.some((v) => v.includes(id)));
  await cards.first().locator(".saveCreator").click();
  await cards.first().locator('[aria-pressed="true"]').waitFor();
  await p.goto(url + "/marketplace?saved=on");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 1);
  const handle = (await cards
    .first()
    .locator("a.link")
    .first()
    .getAttribute("href"))!
    .split("/")
    .pop()!;
  const group = async (op: string, ok = true) => {
    const response = await p.request.post(url + "/api/network", {
      headers: { origin: url, accept: "application/json" },
      form: { op, handle, label: "Müzik 2027" },
    });
    assert.equal((await response.json()).ok, ok);
  };
  await group("group");
  await p.goto(url + "/hub?tab=contacts");
  await p.getByText("Müzik 2027", { exact: true }).first().waitFor();
  await p.goto(url + "/marketplace?group=" + encodeURIComponent("Müzik 2027"));
  await cards.first().waitFor();
  assert.equal(await cards.count(), 1);
  await login("studio1");
  await group("group", false);
  await p.goto(url + "/marketplace?group=" + encodeURIComponent("Müzik 2027"));
  await p.locator(".discovery .empty").waitFor();
  await login("studio0");
  await group("ungroup");
  assert.equal(
    (await (await p.request.get(url + "/api/export")).json()).collections
      .length,
    0,
  );
  await p.goto(url + "/creator/caster1");
  const pin = p.locator(".tools25 .saveCreator");
  await pin.waitFor();
  const initiallySaved = (await pin.getAttribute("aria-pressed")) === "true";
  const waitSaved = (value: boolean) =>
    p.locator('.tools25 .saveCreator[aria-pressed="' + value + '"]').waitFor();
  await pin.click();
  await waitSaved(!initiallySaved);
  await p.reload();
  await waitSaved(!initiallySaved);
  await pin.click();
  await waitSaved(initiallySaved);
  await p.goto(url + "/creator/caster2");
  await p.locator(".identity25").waitFor();
  assert.equal(await p.locator("[data-kit-measurements]").count(), 0);
  console.log("Profile favorite persistence and private metrics OK");
  await p.goto(url + "/marketplace?rising=on");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 1);
  assert.ok((await cards.first().innerText()).includes("caster3"));
  console.log("Rising filter, measurement consent and private collections OK");
  await p.goto(url + "/marketplace?compare=caster0,caster1,caster8");
  await p.locator(".archiveTable").waitFor();
  assert.ok(!(await p.locator("body").innerText()).includes("caster8"));
  assert.equal(await cards.count(), 8);
  assert.equal(await p.locator(".brief16 option").count(), 2);
  await p.locator(".brief16 select").selectOption({ index: 1 });
  await p.locator(".brief16 button").click();
  await p.locator(".archiveTable .fit16").first().waitFor();
  assert.equal(
    await p.locator(".archiveTable .fit16[data-match=true]").count(),
    2,
  );
  const before = await p.locator(".archiveTable tr").count();
  await p.locator(".toggle16").click();
  assert.ok((await p.locator(".archiveTable tr").count()) < before);
  assert.ok(!(await p.locator("body").innerText()).includes("studio1"));
  await p.screenshot({ path: ".local/pilot-directory.png", fullPage: true });
  assert.equal(await p.locator("#creatorFilters").count(), 1);
  await p.locator(".browseQuick input[name=live]").check();
  await p.waitForURL(/live=on/);
  await p
    .locator(".discovery .cards article")
    .nth(3)
    .waitFor({ state: "detached" });
  assert.equal(await cards.count(), 3);
  await p.locator(".browseQuick a").click();
  await p.waitForURL(
    (u) =>
      !u.searchParams.has("live") &&
      u.searchParams.has("brief") &&
      u.searchParams.has("compare"),
  );
  await cards.nth(7).waitFor();
  await p.locator(".moreCriteria summary").click();
  await p.locator("input[name=min]").fill("150");
  await p.locator("input[name=max]").fill("100");
  await p.locator(".moreCriteria button").click();
  await p.locator(".rangeError").waitFor();
  await p.locator(".browseQuick a").click();
  assert.equal(await p.locator("input[name=min]").inputValue(), "");
  console.log("Live filter, retained comparison and range validation OK");
  for (const width of [320, 390, 760, 1024, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "directory overflow " + width,
    );
  }
  await p.goto(url + "/hub");
  await p.locator(".focus16").waitFor();
  assert.equal(await p.locator(".tasks25 a").count(), 3);
  await p.locator(".brand25").screenshot({ path: ".local/board25.png" });
  await p.screenshot({
    path: ".local/focus-brand.png",
    animations: "disabled",
  });
  await p.locator(".ideas16 a").first().click();
  await p.locator(".composer").waitFor();
  assert.equal(
    await p.locator(".composer select").nth(1).inputValue(),
    "Product",
  );
  await p.goto(url + "/creator/caster8");
  await p.getByText("Sayfa bulunamadı", { exact: true }).waitFor();
  console.log(
    "10 creator + 3 brand isolated cohort, live data freshness, disconnects, consent, blocks and favorites OK",
  );
  for (const brand of ["studio0", "studio1", "studio2"]) {
    if (brand !== "studio0") await login(brand);
    await p.goto(url + "/hub?tab=calendar");
    await p.locator(".deskLine").first().waitFor();
    const content = await p.locator(".deskSchedule").innerText();
    assert.ok(content.includes("Pilot " + brand));
    assert.equal(await p.locator(".deskLine").count(), 1);
    if (brand === "studio0") {
      if (!(await p.locator('.deskDays [data-event="true"]').count()))
        await p.getByRole("button", { name: "Sonraki ay" }).click();
      await p.locator('.deskDays [data-event="true"]').first().click();
      assert.equal(await p.locator(".deskLine").count(), 1);
      await p.locator(".deskMonth>.link").click();
      const received = p.waitForEvent("download");
      await p.locator(".deskSchedule .btn").click();
      const file = await received;
      const data = fs.readFileSync(await file.path(), "utf8");
      assert.ok(
        data.includes("TRIGGER:-P1D") &&
          data.includes("Pilot studio0") &&
          !data.includes("studio1"),
      );
      await p.screenshot({ path: ".local/pilot-calendar.png", fullPage: true });
      await p.keyboard.press("Control+k");
      await p.locator(".deskDialog input").fill("takvim");
      await p.locator(".deskDialog nav a").first().waitFor();
      await p.screenshot({ path: ".local/pilot-menu.png" });
      await p.keyboard.press("Escape");
    }
  }
  await login("caster0");
  await p.goto(url + "/brand/studio0");
  await p.getByText("Pilot studio0 ↗", { exact: true }).first().waitFor();
  assert.ok(!(await p.locator("body").innerText()).includes("@example.test"));
  await p.goto(url + "/hub?tab=trial");
  const card = p.locator(".trial17 section").nth(1);
  await card.locator(".trialButtons button").last().click();
  assert.ok(await card.locator(".saveTrial").isDisabled());
  await card.locator("select").selectOption("navigation");
  await card.locator(".saveTrial").click();
  await p.getByText("Yanıt kaydedildi", { exact: true }).waitFor();
  await p.reload();
  await card.locator("select").waitFor();
  assert.equal(await card.locator("select").inputValue(), "navigation");
  await p.setViewportSize({ width: 375, height: 810 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({ path: ".local/trial-phone.png", fullPage: true });
  await card.getByText("Yanıtı sil", { exact: true }).click();
  await p.getByText("Yanıt silindi", { exact: true }).waitFor();
  await p.reload();
  await p.locator(".trial17 progress").waitFor();
  assert.equal(await p.locator(".trial17 progress").getAttribute("value"), "0");
  await p.setViewportSize({ width: 1440, height: 930 });
  console.log("Pilot mobile form, persistence and removal OK");
  await p.goto(url + "/hub");
  await p.getByText("Sana uygun kampanyalar", { exact: true }).waitFor();
  assert.ok(
    (await p.locator(".spMatch").first().innerText()).includes("100/100"),
  );
  await p.screenshot({
    path: ".local/focus-creator.png",
    animations: "disabled",
  });
  await p.setViewportSize({ width: 375, height: 820 });
  await p.screenshot({
    path: ".local/focus-phone.png",
    animations: "disabled",
  });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.locator(".moreMenu").click();
  await p.locator(".deskDialog[open]").waitFor();
  await p.screenshot({ path: ".local/menu24.png", animations: "disabled" });
  await p.locator(".deskDialog input").fill("kampanya");
  await p.locator(".deskDialog input").press("ArrowDown");
  assert.equal(
    await p.locator(".deskDialog input").getAttribute("aria-activedescendant"),
    "jump-0",
  );
  await p.locator(".deskDialog input").fill("");
  await p.locator(".deskDialog input").press("ArrowDown");
  await p.locator(".deskDialog input").press("Enter");
  await p.waitForURL(/tab=campaigns/);
  console.log("Mobile menu and keyboard selection OK");
  await p.goto(url + "/hub?tab=calendar");
  await p.locator(".deskSchedule").waitFor();
  await p.screenshot({ path: ".local/calendar-mobile.png", fullPage: true });
  assert.equal(await p.locator(".deskLine").count(), 0);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "Three private brand calendars, ICS alarm, role navigation and creator matching OK",
  );
  for (const user of ["caster0", "studio0"]) {
    if (user === "studio0") await login(user);
    for (const value of ["de", "es", "pt"]) {
      await p.context().addCookies([{ url, name: "lang", value }]);
      for (const tab of [
        "overview",
        "settings",
        user === "studio0" ? "create" : "analytics",
      ]) {
        await p.goto(url + "/hub?tab=" + tab);
        await p.waitForTimeout(170);
        const txt = await p.locator("body").innerText();
        assert.equal(await p.locator("html").getAttribute("lang"), value);
        assert.ok(
          !/▁|We couldn’t load|Weekly summary|Plan a campaign budget|Recommended campaigns|Workspace time zone/.test(
            txt,
          ),
        );
        if (tab === "overview")
          await p.screenshot({
            path: ".local/" + user + value + ".png",
            animations: "disabled",
          });
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          user + value + tab,
        );
      }
    }
  }
  console.log("DE ES PT brand and creator mobile workspaces OK");
} finally {
  await browser.close();
  if (child.exitCode === null) {
    const closed = once(child, "exit");
    child.kill();
    await closed;
  }
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
}
