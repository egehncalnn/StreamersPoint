import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { connect } from "../src/lib/db";
const url = "http://127.0.0.1:3147";
const dir = fs.mkdtempSync(".local/e2e-");
const key = randomBytes(32).toString("hex");
Object.assign(process.env, {
  BETTER_AUTH_URL: url,
  BETTER_AUTH_SECRET: key,
  SP_TEST_DIR: dir,
  KICK_CLIENT_ID: "test-kick",
  KICK_CLIENT_SECRET: "sample-local",
  DATABASE_URL: "",
  SMTP_URL: "",
  SP_PRIVATE_BETA: "0",
  SP_PILOT_EMAILS: "",
  NEXT_TELEMETRY_DISABLED: "1",
});
const conn = connect();
await conn.migrate();
await conn.close();
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3147"],
  { stdio: "inherit", windowsHide: true },
);
const b = await chromium.launch({ channel: "msedge", headless: true });
const page = await b.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(9000);
page.on("pageerror", (e) => console.error("Browser error", e.message));
page.on("response", (r) => {
  if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
});
try {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw Error("server unavailable");
    if (await fetch(url).catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: ".local/home.png" });
  for (const width of [320, 360, 768, 834, 1024, 1190, 1280, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "layout " + width,
    );
  }
  assert.equal(await page.locator(".stage img").count(), 0);

  assert.equal(
    await page.locator(".platformPick a").getAttribute("href"),
    "/kick",
  );
  await page.locator('.finder [name="q"]').fill("Music");
  await page.locator(".finder .check").first().click();
  await page.locator(".finder .primary").click();
  await page.waitForURL("**/marketplace?**");
  assert.equal(new URL(page.url()).searchParams.get("platform"), "Kick");
  assert.equal(new URL(page.url()).searchParams.get("verified"), "on");
  assert.equal(new URL(page.url()).searchParams.get("q"), "Music");
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  await page.locator(".finderTabs button").last().click();
  await page.locator(".finder input[required]").fill("sample_user");
  await page.locator(".finder .primary").click();
  await page.waitForURL("**/access?**");
  assert.equal(new URL(page.url()).searchParams.get("role"), "creator");
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".local/mobile.png" });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".tools button").last().click();
  await page.locator(".tools select").selectOption("tr");
  await page.locator("html[lang=tr][data-theme=light]").waitFor();
  await page.screenshot({ animations: "disabled", path: ".local/light.png" });
  await page.locator("#brands").click();
  await page.getByText("Kampanyayı tanımla", { exact: true }).waitFor();
  await page.locator("#creators").click();
  await page.getByText("Kanalını bağla", { exact: true }).waitFor();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: ".local/studio-light.png" });
  await page.locator(".tools button").last().click();
  await page.locator("html[lang=tr][data-theme=dark]").waitFor();
  await page.screenshot({
    animations: "disabled",
    path: ".local/studio-tr.png",
    fullPage: true,
  });
  await page.locator(".tools button").last().click();
  await page.locator("html[lang=tr][data-theme=light]").waitFor();
  await page.locator(".tools select").selectOption("en");
  await page.locator("html[lang=en]").waitFor();
  await page.setViewportSize({ width: 1320, height: 920 });
  await page.goto(url + "/help#channels");
  await page.locator("#channels h2").waitFor();
  await page.screenshot({ path: ".local/help.png", fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.goto(url + "/missing-page");
  await page.getByText("Page unavailable").waitFor();
  console.log("Help and missing page OK");
  console.log("Responsive landing, TR/EN, dark/light OK");
  const field = (k: string) => page.locator("[name=" + k + "]");
  const submit = () => page.locator("form button.primary").click();
  const email = "creator@example.test",
    password = key.slice(0, 21) + "X!";
  const login = async () => {
    await field("email").fill(email);
    await field("password").fill(password);
    await submit();
  };
  await page.goto(url + "/access?mode=verified&error=expired");
  await page.getByText("Link invalid or expired.").waitFor();
  assert.equal(
    await page.getByText("Email verified.", { exact: false }).count(),
    0,
  );
  await page.goto(url + "/access?mode=register&role=creator");
  await page.setViewportSize({ width: 1440, height: 930 });
  await page.screenshot({ path: ".local/signup28.png" });
  await page.setViewportSize({ width: 360, height: 810 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".pass28 button").click();
  assert.equal(await field("password").getAttribute("type"), "text");
  await page.locator(".pass28 button").click();
  assert.equal(await field("password").getAttribute("type"), "password");
  await field("name").fill("Test Creator");
  await login();
  await page.getByText("Check your email", { exact: true }).waitFor();
  await page.locator("button.link").click();
  assert.equal(await field("email").inputValue(), email);
  await page.setViewportSize({ width: 1320, height: 920 });
  const mail = () =>
    fs
      .readFileSync(
        dir +
          "/mail/" +
          fs
            .readdirSync(dir + "/mail")
            .filter((f) => f.endsWith(".txt"))
            .sort()
            .at(-1),
        "utf8",
      )
      .split("\n")
      .at(-1)!;
  const localLink =
    dir +
    "/mail/links/" +
    fs
      .readdirSync(dir + "/mail/links")
      .sort()
      .at(-1);
  await page.goto((await import("node:url")).pathToFileURL(localLink).href);
  await page.locator("a").click();
  await page.getByText("Email verified.", { exact: false }).waitFor();
  await login();
  await page.waitForURL("**/onboarding");
  await page.locator('input[name="channel"]').waitFor();
  await page.locator(".guide16 button").click();
  assert.ok(
    await page.evaluate(() => document.activeElement?.matches("[required]")),
  );
  await page.waitForFunction(
    () =>
      document.querySelector<HTMLInputElement>('input[name="channel"]')
        ?.value === "https://kick.com/sample_user",
    undefined,
    { timeout: 4000 },
  );
  console.log("Signup, channel draft, local verification and login OK");
  for (const [k, v] of Object.entries({
    handle: "example_123",
    country: "TR",
    channel: "@example",
    languages: "TR",
    categories: "Music",
    bio: "Example text",
  }))
    await field(k).fill(v);
  for (const [k, v] of Object.entries({
    platform: "Kick",
    age: "adult",
    available: "yes",
    listed: "yes",
  }))
    await field(k).selectOption(v);
  assert.equal(await field("channel").inputValue(), "https://kick.com/example");
  await field("avatar").setInputFiles("public/sp.jpg");
  await submit();
  await page.waitForURL("**/workspace?saved=1");
  await page.locator(".launch28 .connect28").waitFor();
  assert.equal(
    await page.locator(".connect28").getAttribute("href"),
    "/api/kick",
  );
  await page.screenshot({ path: ".local/link28.png" });
  await page.setViewportSize({ width: 360, height: 810 });
  await page.screenshot({ path: ".local/link28-mobile.png" });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1320, height: 920 });
  console.log(
    "Registration, resend, Kick handle normalization and connect action OK",
  );
  await page.goto(url + "/hub");
  await page.locator("aside").waitFor();
  await page.locator(".tools button").last().click();
  await page.locator("html[data-theme=dark]").waitFor();
  await page.screenshot({ path: ".local/dashboard.png" });
  await page.goto(url + "/hub?tab=analytics&days=7");
  await page.locator(".kickbox").waitFor();
  await page.screenshot({ path: ".local/analytics.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1320, height: 920 });
  const api = page.request;
  const info = await api.get(url + "/api/export");
  assert.equal((await info.json()).role, "creator");
  const injected = await api.post(url + "/api/profile", {
    headers: { origin: url },
    multipart: { viewers: "98765" },
  });
  assert.equal(injected.status(), 400);
  assert.equal((await injected.json()).error, "metrics");
  console.log("Manual viewer counts rejected");
  const roleAttack = await api.post(url + "/api/profile", {
    headers: { origin: url },
    multipart: {
      role: "brand",
      handle: "example",
      display: "Example",
      country: "TR",
      industry: "gaming",
      website: "https://example.org",
      countries: "TR",
      audience: "All",
      goals: "Goal",
      budget: "100",
      contact: "example",
    },
  });
  assert.equal(roleAttack.status(), 403);
  assert.equal(
    (
      await api.post(url + "/api/profile", {
        headers: { origin: "https://example.invalid" },
        multipart: { role: "brand" },
      })
    ).status(),
    403,
  );
  await page.goto(url + "/marketplace?platform=Kick");
  await page.getByText("@example_123", { exact: false }).waitFor();
  await page.goto(url + "/onboarding");
  const beforeChange = (await page
    .locator("form:has([name=age])")
    .evaluate((el) =>
      Object.fromEntries(
        Array.from(new FormData(el as HTMLFormElement)).filter(
          ([, v]) => typeof v === "string",
        ),
      ),
    )) as Record<string, string>;
  await field("age").selectOption("minor");
  await submit();
  await page.waitForURL("**/workspace?saved=1");
  await page.goto(url + "/marketplace");
  await page.getByText("No public profiles yet").waitFor();
  const ageChange = await api.post(url + "/api/profile", {
    headers: { origin: url },
    multipart: { ...beforeChange, age: "adult" },
  });
  assert.equal(ageChange.status(), 403);
  assert.equal((await ageChange.json()).error, "age");
  console.log("Image, directory, age privacy, CSRF, role restrictions OK");
  await page.goto(url + "/security");
  await page.getByText("Sign out", { exact: true }).click();
  await page.waitForURL(url + "/");
  assert.equal((await api.get(url + "/api/export")).status(), 401);
  await page.goto(url + "/access?mode=forgot");
  await field("email").fill(email);
  await submit();
  await page.getByText("Check your email", { exact: true }).waitFor();
  await page.goto(mail());
  await field("password").fill(password + "2");
  await submit();
  await page.waitForURL("**/access?mode=changed");
  console.log("Logout, private export and reset OK");
  const signin = async (mail: string, pw: string) => {
    await field("email").fill(mail);
    await field("password").fill(pw);
    await submit();
  };
  const exit = async () => {
    await page.getByText("Sign out", { exact: true }).click();
    await page.waitForURL(url + "/");
  };
  await signin(email, password + "2");
  await page.waitForURL("**/workspace");
  await page.goto(url + "/security");
  await field("password").fill(password + "2");
  const response = page.waitForResponse((r) =>
    r.url().endsWith("/two-factor/enable"),
  );
  await submit();
  const config = await (await response).json();
  const seed = new URL(config.totpURI).searchParams.get("secret")!;
  const code = await createOTP(
    new TextDecoder().decode(base32.decode(seed)),
  ).totp();
  await field("code").fill(code);
  await submit();
  await page.getByText("Disable 2FA").waitFor();
  await exit();
  await page.goto(url + "/access");
  await signin(email, password + "2");
  await page.getByText("Use recovery code").click();
  await field("code").fill(config.backupCodes[0]);
  await submit();
  await page.waitForURL("**/workspace");
  console.log("2FA authenticator setup and recovery login OK");
  await page.goto(url + "/security");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Delete account", { exact: true }).click();
  await page.getByText("Check your email.", { exact: true }).waitFor();
  await page.goto(mail());
  assert.equal((await api.get(url + "/api/export")).status(), 401);
  console.log("Email-confirmed deletion OK");
  for (const role of ["brand", "agency"]) {
    await page.goto(url + "/access?mode=register&role=" + role);
    await field("name").fill(role);
    await signin(role + "@example.test", password);
    await page.getByText("Check your email", { exact: true }).waitFor();
    await page.goto(mail());
    await signin(role + "@example.test", password);
    await page.waitForURL("**/onboarding");
    await field("industry").selectOption("education");
    const extra: Record<string, string> =
      role === "brand"
        ? { budget: "2000.05", audience: "All", goals: "Learning" }
        : { services: "Media" };
    for (const [k, v] of Object.entries({
      handle: role + "123",
      country: "TR",
      countries: "TR",
      website: "https://example.org",
      contact: "Example",
      ...extra,
    }))
      await field(k).fill(v);
    await submit();
    await page.waitForURL("**/workspace?saved=1");
    assert.equal(
      (await (await api.get(url + "/api/export")).json()).role,
      role,
    );
    await exit();
    console.log(role + " onboarding and private dashboard OK");
  }
} catch (e) {
  console.log(
    "Page",
    new URL(page.url()).pathname,
    (await page.locator("body").innerText()).slice(0, 420),
  );
  throw e;
} finally {
  await b.close();
  child.kill();
}
