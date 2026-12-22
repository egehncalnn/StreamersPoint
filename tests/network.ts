import { request, type APIRequestContext } from "playwright";
import { randomBytes } from "node:crypto";
import { hashPassword, symmetricEncrypt } from "better-auth/crypto";
import { createOTP } from "@better-auth/utils/otp";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import assert from "node:assert/strict";
import { connect } from "../src/lib/db";
import * as s from "../src/lib/schema";
const url = "http://127.0.0.1:3148",
  secret = randomBytes(32).toString("hex"),
  key = randomBytes(32).toString("hex");
Object.assign(process.env, {
  BETTER_AUTH_URL: url,
  BETTER_AUTH_SECRET: key,
  SP_TEST_DIR: mkdtempSync(".local/network-"),
  DATABASE_URL: "",
  SMTP_URL: "",
  KICK_CLIENT_ID: "local-fixture",
  KICK_CLIENT_SECRET: "fixture-only",
  SP_PRIVATE_BETA: "0",
  SP_PILOT_EMAILS:
    "admintest@example.test,creatortest@example.test,brandtest@example.test",
  NEXT_TELEMETRY_DISABLED: "1",
});
const c = connect();
await c.migrate();
const password = await hashPassword(key);
for (const role of ["admin", "brand", "creator", "agency"] as const) {
  const u = role + "test";
  await c.db.insert(s.user).values({
    id: u,
    email: u + "@example.test",
    emailVerified: true,
    twoFactorEnabled: role === "admin",
    name: u,
  });
  await c.db.insert(s.account).values({
    id: u,
    userId: u,
    providerId: "credential",
    password,
    accountId: u,
  });
  await c.db.insert(s.membership).values({ userId: u, role });
  if (role === "admin")
    await c.db.insert(s.twoFactor).values({
      id: u,
      userId: u,
      secret: await symmetricEncrypt({ key, data: secret }),
      verified: true,
      backupCodes: await symmetricEncrypt({ key, data: "[]" }),
    });
  else
    await c.db.insert(s.profiles).values({
      userId: u,
      handle: u,
      display: u,
      country: "TR",
      details: {
        ...(role === "brand"
          ? {
              website: "https://example.test",
              contact: "Contact",
              industry: "education",
              registration: "RegistryRef",
              countries: "TR",
            }
          : {}),
        age: "adult",
        kit: "yes",
        schedule: "Friday · 20:00 UTC",
        price1: "175.00",
        service1: "Acoustic live set",
        platform: "Kick",
        languages: "TR",
        categories: "Music",
        available: "yes",
        channel: "https://kick.com/example",
      },
      listed: role === "creator",
    });
}
await c.db.execute(
  (await import("drizzle-orm"))
    .sql`insert into staff_permissions values('admintest','super')`,
);
await c.db.execute(
  (await import("drizzle-orm"))
    .sql`insert into connections(uid,provider,external,slug) values ('creatortest','Kick','fixture','example')`,
);
if (process.env.SP_GRAPH_TEST) {
  const { sql } = await import("drizzle-orm");

  await c.db.insert(s.user).values({
    id: "othertest",
    email: "othertest@example.test",
    emailVerified: true,
    name: "othertest",
  });
  await c.db.insert(s.account).values({
    id: "othertest",
    userId: "othertest",
    providerId: "credential",
    password,
    accountId: "othertest",
  });
  await c.db
    .insert(s.membership)
    .values({ userId: "othertest", role: "creator" });
  await c.db.insert(s.profiles).values({
    userId: "othertest",
    handle: "othertest",
    display: "othertest",
    country: "TR",
    details: {
      age: "adult",
      platform: "Kick",
      languages: "TR",
      categories: "Music",
      available: "yes",
      channel: "https://kick.com/othertest",
    },
    listed: true,
  });
  await c.db.execute(
    sql`insert into connections(uid,provider,external,slug) values ('othertest','Kick','fixture2','othertest')`,
  );
  await c.db.execute(
    sql`insert into reviews(id,owner,kind,body) values(999,'creatortest','signal',${JSON.stringify({ v: 1, provider: "Kick", started: new Date(Date.now() - 3600000).toISOString(), observed: new Date().toISOString(), channel: "example", baseline: 21, samples: [21, 20, 24, 19, 20, 22, 23, 20, 190, 205], pattern: "surge" })})`,
  );
  await c.db
    .execute(sql`insert into metrics(uid,provider,slug,external,viewers,live,category,started,measured)
 select 'creatortest','Kick','example','fixture',34+(n*17)%35+(30-n)+i*6,true,'Music',(current_date-n)::text,current_date-n+i*interval '5 minutes' from generate_series(1,29) n cross join generate_series(0,2) i where n%6<>0`);
}
const agent = "agenttest";
await c.db.insert(s.user).values({
  id: agent,
  name: agent,
  email: agent + "@example.test",
  emailVerified: true,
  twoFactorEnabled: true,
});
await c.db.insert(s.account).values({
  id: agent,
  userId: agent,
  providerId: "credential",
  password,
  accountId: agent,
});
await c.db.insert(s.twoFactor).values({
  id: agent,
  userId: agent,
  secret: await symmetricEncrypt({ key, data: secret }),
  verified: true,
  backupCodes: await symmetricEncrypt({ key, data: "[]" }),
});
await c.close();
const server = spawn(
  process.execPath,
  [
    "--import",
    "./tests/kick-provider.mjs",
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    "3148",
  ],
  { stdio: "inherit", windowsHide: true },
);
try {
  for (let i = 0; i < 40; i++) {
    if (server.exitCode !== null) throw Error();
    if (await fetch(url).catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 400));
  }
  async function login(role: string) {
    const api = await request.newContext({
      baseURL: url,
      extraHTTPHeaders: { origin: url },
    });
    const res = await api.post("/api/auth/sign-in/email", {
      data: { email: role + "test@example.test", password: key },
    });
    assert.equal(res.status(), 200, role);
    if (role === "admin" || role === "agent")
      assert.equal(
        (
          await api.post("/api/auth/two-factor/verify-totp", {
            data: { code: await createOTP(secret).totp() },
          })
        ).status(),
        200,
      );
    return api;
  }
  const brand = await login("brand"),
    creator = await login("creator"),
    admin = await login("admin"),
    agency = await login("agency");
  async function post(
    api: APIRequestContext,
    op: string,
    fields: Record<string, string>,
    ok = true,
  ) {
    const submit = () =>
      api.post("/api/network", {
        form: { op, ...fields },
        maxRedirects: 0,
      });
    let r = await submit();
    if (r.status() === 429) {
      const seconds = Number(r.headers()["retry-after"]);
      assert.ok(seconds > 0 && seconds <= 5);
      await new Promise((resolve) => setTimeout(resolve, seconds * 1000 + 100));
      r = await submit();
    }
    assert.equal(r.status(), 303, op);
    assert.equal(r.headers().location.includes("result=ok"), ok, op);
  }
  async function view(api: APIRequestContext, path: string) {
    const r = await api.get(path),
      html = await r.text();
    assert.ok(
      r.ok() &&
        !html.includes("NEXT_REDIRECT") &&
        !html.includes("Retry / Tekrar dene</button>") &&
        !html.includes("data-dgst="),
      path,
    );
    return html;
  }
  const dataTrial = {
    action: "save",
    task: "channel",
    result: "assisted",
    reason: "navigation",
  };
  const trial = "/api/trial";
  assert.equal((await brand.post(trial, { data: dataTrial })).status(), 400);
  assert.equal((await agency.post(trial, { data: dataTrial })).status(), 403);
  assert.equal((await admin.post(trial, { data: dataTrial })).status(), 403);
  assert.equal(
    (
      await creator.post(trial, { data: { ...dataTrial, result: "alone" } })
    ).status(),
    400,
  );
  assert.equal((await creator.post(trial, { data: dataTrial })).status(), 200);
  assert.equal(
    (
      await creator.post(trial, { data: { ...dataTrial, result: "stuck" } })
    ).status(),
    200,
  );
  assert.equal(
    (
      await brand.post(trial, {
        data: {
          action: "save",
          task: "brief",
          result: "alone",
          reason: "none",
        },
      })
    ).status(),
    200,
  );
  const feedback = (await (await creator.get("/api/export")).json())
    .pilotResponses;
  assert.equal(feedback.length, 1);
  assert.equal(feedback[0].result, "stuck");
  console.log("Pilot task permissions, update and personal export OK");
  const data = {
    title: "Education",
    goal: "Learning",
    total: "200.00",
    fee: "100",
    slots: "2",
    deadline: new Date().toISOString().slice(0, 10),
    landing: "https://example.test/workshop",
    starts: new Date().toISOString().slice(0, 10),
    ends: "2035-02-01",
    platform: "Kick",
    category: "Music",
    language: "TR",
    country: "TR",
    audience: "all",
    format: "Logo",
    reporting: "Share the results",
    deliverables: "Review",
    conditions: "Net 30",
    minimum: "0",
    assets: "",
  };
  await post(brand, "create", { ...data, platform: "Twitch" }, false);
  await post(creator, "create", data, false);
  const draftId = crypto.randomUUID();
  await post(brand, "saveDraft", { draftId, title: "Test Draft" });
  await post(
    brand,
    "saveDraft",
    { draftId, title: "Test Draft", revision: "0" },
    false,
  );
  assert.ok(
    (await view(brand, "/hub?tab=create&edit=" + draftId)).includes(
      "Test Draft",
    ),
  );
  assert.ok(
    !(await view(creator, "/hub?tab=campaigns")).includes("Test Draft"),
  );
  await post(creator, "discardDraft", { draftId, revision: "1" }, false);
  await post(
    brand,
    "create",
    { ...data, total: "100", draftId, revision: "1" },
    false,
  );
  await post(brand, "create", { ...data, draftId, revision: "1" });
  await post(brand, "create", { ...data, draftId, revision: "1" }, false);
  const extract = (h: string, name: string) => {
    const value = h.match(
      new RegExp('name="' + name + '"[^>]*value="([a-f0-9-]{36})"'),
    )?.[1];
    assert.ok(value, name);
    return value;
  };
  const campaign = extract(await view(admin, "/hub?tab=campaigns"), "campaign");
  await post(brand, "publish", { campaign }, false);
  await post(admin, "publish", { campaign, suitable: "on" }, false);
  const evidence = {
    evidence: "https://example.test/team",
    confirm: "on",
    note: "Public team member",
  };
  const verifyId = async () =>
    String(
      (await (await brand.get("/api/export")).json()).reviews
        .filter((r: { kind: string }) => r.kind === "verification")
        .sort((a: { id: number }, b: { id: number }) => b.id - a.id)[0].id,
    );
  await post(creator, "verifyBrand", evidence, false);
  await post(brand, "verifyBrand", evidence);
  const first = await verifyId();
  await post(brand, "verifyBrand", evidence, false);
  assert.ok((await view(admin, "/hub?tab=reviews")).includes("RegistryRef"));
  assert.ok(!(await view(creator, "/hub?tab=reviews")).includes("RegistryRef"));
  await post(admin, "resolve", {
    review: first,
    note: "Clarify your authority",
  });
  await post(brand, "verifyBrand", evidence);
  const review = await verifyId();
  await post(
    admin,
    "resolve",
    { review, note: "Checked", approve: "on" },
    false,
  );
  await post(admin, "resolve", {
    review,
    note: "Checked",
    approve: "on",
    identity: "on",
    authority: "on",
  });
  assert.ok(
    (await view(brand, "/hub?tab=verification")).includes("Verified brand"),
  );
  await post(admin, "reject", { campaign, note: "Please update the goal" });
  assert.ok(
    (await view(brand, "/hub?tab=create&edit=" + campaign)).includes(
      "Please update the goal",
    ),
  );
  await post(brand, "create", {
    ...data,
    campaign,
    draftId: campaign,
    version: "0",
  });
  await post(admin, "publish", { campaign }, false);
  await post(admin, "publish", { campaign, suitable: "on" });
  if (process.env.SP_GRAPH_TEST) {
    const before = await view(brand, "/hub?tab=campaigns&suggest=" + campaign);
    assert.ok(before.includes("offer-" + campaign));
    assert.ok(
      !(await view(brand, "/creator/creatortest")).includes("SP Score"),
    );
    assert.ok((await view(creator, "/hub")).includes("campaign-" + campaign));
    assert.ok((await view(creator, "/hub")).includes("Rising Creator"));
    assert.ok(
      !(await view(brand, "/creator/creatortest")).includes("Rising Creator"),
    );
  }

  const ops = { note: "Review needed", confirm: "on" };
  await post(admin, "staffRole", {
    ...ops,
    target: agent,
    scope: "support",
    previous: "none",
  });
  const agentApi = await login("agent");
  await post(
    agentApi,
    "staffRole",
    { ...ops, target: "admintest", scope: "none", previous: "super" },
    false,
  );
  await post(
    admin,
    "staffRole",
    { ...ops, target: "admintest", scope: "none", previous: "super" },
    false,
  );
  await post(
    admin,
    "staffRole",
    { ...ops, target: "brandtest", scope: "super", previous: "none" },
    false,
  );
  await post(agentApi, "commission", { rate: "12" }, false);
  await post(agentApi, "hold", { ...ops, campaign }, false);
  await post(admin, "hold", { ...ops, campaign });
  await post(creator, "apply", { campaign, note: "Held" }, false);
  await post(admin, "release", { ...ops, campaign });
  await post(admin, "restrict", { ...ops, target: "creatortest" });
  await post(creator, "apply", { campaign, note: "Limited" }, false);
  assert.ok(!(await view(brand, "/marketplace")).includes("creatortest"));
  await post(admin, "restoreAccess", { ...ops, target: "creatortest" });
  await post(creator, "ticket", {
    title: "Kanal bağlantısı",
    topic: "technical",
    note: "Bağlantı durumunu nasıl kontrol ederim?",
  });
  assert.ok(
    (await view(agentApi, "/hub?tab=support")).includes("Kanal bağlantısı"),
  );
  assert.ok(
    !(await view(agency, "/hub?tab=support")).includes("Kanal bağlantısı"),
  );
  await post(
    agency,
    "answer",
    { ticket: "1", note: "unauthorized", version: "0" },
    false,
  );
  await post(agentApi, "answer", {
    ticket: "1",
    note: "Kanal ayarlarını kontrol edin.",
    version: "0",
  });
  await post(creator, "closeTicket", { ticket: "1", version: "1" });
  await post(creator, "reopen", { ticket: "1", version: "2" });
  await post(agentApi, "closeTicket", { ticket: "1", version: "1" }, false);
  await post(admin, "staffRole", {
    ...ops,
    target: agent,
    scope: "none",
    previous: "support",
  });
  assert.equal(
    (
      await agentApi.post("/api/network", {
        form: { op: "answer", ticket: "1", version: "3", note: "revoked" },
      })
    ).status(),
    403,
  );
  await agentApi.dispose();
  console.log(
    "Staff access, revocation, private tickets, restrictions and campaign holds OK",
  );
  await view(brand, "/creator/creatortest");
  await post(creator, "apply", { campaign, note: "hello" });
  if (process.env.SP_GRAPH_TEST)
    assert.ok(
      !(await view(brand, "/hub?tab=campaigns&suggest=" + campaign)).includes(
        "/creator/creatortest#offer-" + campaign,
      ),
    );
  await post(creator, "apply", { campaign, note: "hello" }, false);
  const html = await view(brand, "/hub?tab=deals");
  const deal = html.match(/deal=([a-f0-9-]{36})/)?.[1];
  assert.ok(deal, "deal");
  await post(agency, "message", { deal, note: "bad" }, false);
  await post(admin, "commission", { rate: "1000" });
  await post(brand, "offer", { deal, revision: "0", amount: "100", note: "A" });
  await post(creator, "offer", {
    deal,
    revision: "1",
    amount: "120.15",
    note: "B",
  });
  await post(creator, "accept", { deal }, false);
  await post(brand, "accept", { deal, revision: "1", confirm: "on" }, false);
  await post(admin, "commission", { rate: "750" });
  await post(brand, "accept", { deal, revision: "2", confirm: "on" });
  await post(brand, "message", { deal, note: "OK" });
  const sent = await brand.post("/api/network", {
    multipart: {
      op: "message",
      deal,
      note: "Evidence",
      image: {
        name: "logo.jpg",
        mimeType: "image/jpeg",
        buffer: (await import("node:fs")).readFileSync("public/sp.jpg"),
      },
    },
    maxRedirects: 0,
  });
  assert.ok(sent.headers().location.includes("result=ok"));
  const chat = await view(creator, "/hub?tab=deals&deal=" + deal);
  const file = chat.match(/\/api\/attachment\/[a-f0-9-]{36}/)?.[0];
  assert.ok(file);
  const earlier = await view(
    creator,
    "/hub?tab=deals&deal=" + deal + "&before=2",
  );
  assert.ok(earlier.includes("Return to latest") && !earlier.includes(file));
  assert.equal((await creator.get(file)).status(), 200);
  assert.equal((await agency.get(file)).status(), 404);

  await post(creator, "preferences", {
    metrics: "on",
    rankings: "on",
    portfolio: "on",
    mute_campaigns: "on",
    alerts: "on",
  });
  if (process.env.SP_GRAPH_TEST)
    assert.ok((await view(brand, "/creator/creatortest")).includes("SP Score"));
  const confirm = "on";
  await post(
    creator,
    "proof",
    { deal, version: "0", proof: "https://example.org", note: "Premature" },
    false,
  );
  await post(creator, "fund", { deal, version: "0", confirm }, false);

  const contractPage = "/hub?tab=contracts&deal=" + deal;
  const code = (await view(brand, contractPage)).match(
    /\/go\/([a-f0-9-]{36})/,
  )?.[1];
  assert.ok(code, "campaign code");
  const countLink = async (event: string) =>
    (
      await creator.post("/api/engagement", { data: code + " " + event })
    ).status();
  assert.equal(await countLink("visit"), 404);
  await post(brand, "fund", { deal, version: "0", confirm });
  assert.equal(await countLink("visit"), 204);
  assert.equal(await countLink("click"), 204);
  assert.ok((await view(creator, "/go/" + code)).includes("example.test"));
  const reportUrl = "/api/report?id=" + campaign + "&format=xlsx";
  assert.equal((await creator.get(reportUrl)).status(), 403);
  const book = await brand.get(reportUrl);
  assert.equal(book.status(), 200);
  assert.equal((await book.body()).slice(0, 2).toString(), "PK");
  console.log("Timed campaign link and private workbook OK");
  await post(brand, "fund", { deal, version: "0", confirm }, false);
  const upload = await creator.post("/api/network", {
    multipart: {
      op: "proof",
      deal,
      version: "1",
      note: "First cut",
      image: {
        name: "delivery.jpg",
        mimeType: "image/jpeg",
        buffer: (await import("node:fs")).readFileSync("public/sp.jpg"),
      },
    },
    maxRedirects: 0,
  });
  assert.ok(upload.headers().location.includes("result=ok"));
  const evidencePath = (
    await view(brand, "/hub?tab=contracts&deal=" + deal)
  ).match(/\/api\/attachment\/[a-f0-9-]{36}/)?.[0];
  assert.ok(evidencePath);
  assert.equal((await admin.get(evidencePath)).status(), 404);
  assert.equal((await agency.get(evidencePath)).status(), 404);
  await post(brand, "redo", { deal, version: "2", note: "Include timestamps" });
  await post(creator, "proof", {
    deal,
    version: "3",
    proof: "https://example.org/video",
    note: "Updated cut",
  });
  await post(brand, "approve", { deal, version: "2", confirm }, false);
  await post(creator, "approve", { deal, version: "4", confirm }, false);
  await post(brand, "approve", { deal, version: "4", confirm });
  await post(creator, "dispute", {
    deal,
    version: "5",
    reason: "payment",
    note: "Please verify release",
  });
  await post(brand, "sandbox", { deal, version: "6", confirm }, false);
  await post(brand, "finish", { campaign }, false);
  const claim = String(
    (await (await creator.get("/api/export")).json()).reviews.find(
      (x: { kind: string }) => x.kind === "dispute",
    ).id,
  );
  assert.equal((await admin.get(evidencePath)).status(), 200);
  assert.equal((await admin.get(file)).status(), 404);
  assert.ok(
    (await view(admin, "/hub?tab=cases")).includes("Please verify release"),
  );
  await post(admin, "resolve", { review: claim, note: "Bypass" }, false);
  await post(brand, "statement", {
    deal,
    review: claim,
    version: "6",
    note: "We verified the release",
  });
  const decision = {
    deal,
    review: claim,
    version: "7",
    outcome: "resume",
    note: "Both parties have confirmed.",
    confirm,
  };
  await post(creator, "decide", decision, false);
  await post(admin, "decide", decision);
  await post(admin, "decide", decision, false);
  assert.equal((await admin.get(evidencePath)).status(), 404);
  // Allow two sensitive-action tokens before the simultaneous settlement check.
  await new Promise((resolve) => setTimeout(resolve, 10100));
  const concurrent = await Promise.all(
    [0, 1].map(() =>
      brand.post("/api/network", {
        form: { op: "sandbox", deal, version: "8", confirm },
        maxRedirects: 0,
      }),
    ),
  );
  assert.equal(
    concurrent.filter((r) => r.headers().location?.includes("result=ok"))
      .length,
    1,
  );
  console.log("Concurrent payment and case-scoped proof access OK");
  await post(brand, "sandbox", { deal, version: "9", confirm }, false);
  const details = await view(creator, "/hub?tab=contracts&deal=" + deal);
  assert.ok(
    details.includes("First cut") &&
      details.includes("Updated cut") &&
      details.includes("$108.14"),
    "Locked commission and versions",
  );
  assert.ok(
    (await view(creator, "/hub?tab=cases&filter=closed")).includes(
      "Both parties have confirmed.",
    ),
  );
  console.log(
    "Reservation, rework, version guards, dispute freeze, resolution and single test payout OK",
  );

  await post(brand, "rateBrand", { deal, stars: "4" }, false);
  await post(creator, "rateBrand", { deal, stars: "6" }, false);
  await post(creator, "rateBrand", { deal, stars: "4" });
  await post(creator, "rateBrand", { deal, stars: "2" }, false);
  console.log("Creator feedback role, range and one-time checks OK");
  await post(creator, "rateCreator", { deal, stars: "5" }, false);
  await post(brand, "rateCreator", { deal, stars: "5" });
  await post(brand, "rateCreator", { deal, stars: "4" }, false);
  assert.ok(
    (await view(brand, "/creator/creatortest")).includes("Acoustic live set"),
  );
  await post(brand, "finish", { campaign });
  assert.equal(await countLink("click"), 404);
  assert.ok(
    (await view(brand, "/api/report?id=" + campaign)).includes("12015"),
  );
  await post(agency, "invite", { handle: "creatortest" });
  await post(creator, "authorize", { handle: "agencytest" });
  assert.equal(
    (await creator.post("/api/history", { data: { entries: [] } })).status(),
    404,
  );
  assert.ok(!(await view(creator, "/hub")).includes("tab=history"));
  assert.ok(
    !(await view(brand, "/marketplace?sort=avg")).includes("tab=history"),
  );
  const bounce = await creator.get(
    "/api/twitch?state=test&error=access_denied",
    { headers: { host: "localhost:3148" }, maxRedirects: 0 },
  );
  assert.equal(bounce.status(), 404);
  await post(brand, "favorite", { handle: "creatortest" });
  const denied = await creator.get("/hub?tab=investor", { maxRedirects: 0 });
  const hidden = await denied.text();
  assert.ok(denied.status() === 307 || hidden.includes("NEXT_REDIRECT"));
  assert.ok(!hidden.includes("spInvestor"));
  console.log("Investor access isolation OK");
  for (const api of [creator, brand])
    for (const tab of [
      "overview",
      "campaigns",
      "analytics",
      "contacts",
      "deals&deal=" + deal,
      "settings",
      "notifications",
      "budget",
      "reviews",
    ])
      await view(api, "/hub?tab=" + tab);
  await view(agency, "/hub?tab=contacts");
  await view(admin, "/hub");
  if (process.env.SP_GRAPH_TEST) {
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({
      channel: "msedge",
      headless: true,
    });
    try {
      const ctx = await browser.newContext({
        storageState: await creator.storageState(),
        viewport: { width: 1440, height: 1150 },
      });
      await ctx.addCookies([{ name: "lang", value: "tr", url }]);
      const page = await ctx.newPage();

      const actx = await browser.newContext({
        storageState: await admin.storageState(),
        viewport: { width: 1440, height: 1050 },
      });
      await actx.addCookies([{ name: "lang", value: "tr", url }]);
      const ap = await actx.newPage();
      await view(admin, "/hub?tab=system");
      assert.ok((await view(creator, "/hub")).includes("Weekly summary"));
      await view(admin, "/hub?tab=investor");
      await ap.goto(url + "/hub?tab=investor");
      const panel = ap.locator(".spInvestor");
      await panel.waitFor({ timeout: 5000 });
      assert.equal(await panel.locator("progress").count(), 8);
      assert.ok(!(await panel.innerText()).includes("@example.test"));
      for (const [i, value] of ["100", "10", "35", "2"].entries())
        await panel.locator("input").nth(i).fill(value);
      assert.match(await panel.locator("output").innerText(), /20,00|20[.]00/);
      await ap.screenshot({ path: ".local/investor.png", fullPage: true });
      await panel.locator("button").first().click();
      for (let i = 0; i < 7; i++) {
        const dialog = ap.locator(".spPitch");
        await dialog.screenshot({ path: ".local/pitch" + i + ".png" });
        await dialog.locator("button").last().click();
      }
      await ap.setViewportSize({ width: 320, height: 720 });
      assert.ok(
        await ap.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await ap.setViewportSize({ width: 1440, height: 1050 });
      console.log("Investor pilot panel, cost model, seven views OK");
      for (const tab of [
        "overview",
        "pilot",
        "members",
        "integrity",
        "companies",
        "records",
        "income",
        "staff",
        "support",
      ]) {
        await view(admin, "/hub?tab=" + tab);
        await ap.goto(url + "/hub?tab=" + tab);
        await ap.locator(".control").first().waitFor({ timeout: 5500 });
        if (tab === "pilot") {
          const board = ap.locator(".pilotBoard");
          assert.equal(await board.locator(".trialStat").count(), 2);
          assert.match(
            await board.locator("[data-task=channel]").innerText(),
            /Takıldı 1|Stuck 1/,
          );
          assert.equal(
            await board.locator("progress").first().getAttribute("value"),
            "3",
          );
          assert.equal(
            await board.locator("progress").nth(1).getAttribute("value"),
            "3",
          );
          assert.ok(!(await board.innerText()).includes("@example.test"));
          const totals = await board
            .locator(".outcomes [data-count]")
            .evaluateAll((nodes) =>
              nodes.map((n) => Number(n.getAttribute("data-count"))),
            );
          assert.equal(totals.length, 4);
          assert.ok(
            totals[3] >= 1 &&
              totals.every((v, i) => i === 0 || v <= totals[i - 1]),
          );
          await ap.screenshot({ path: ".local/beta.png", fullPage: true });
        }
        if (tab === "income") {
          await ap.locator(".scenario16 summary").click();
          const inputs = ap.locator(".scenario16 input");
          await inputs.nth(0).fill("120.15");
          await inputs.nth(2).fill("10");
          assert.ok(
            (await ap.locator(".scenario16").innerText()).includes("$36.03"),
          );
          await inputs.nth(2).fill("101");
          await ap.locator(".scenario16 [role=alert]").waitFor();
          await inputs.nth(2).fill("7,5");
        }
        if (tab === "income")
          assert.ok(
            (await ap.locator(".feeBoard").innerText()).includes("$12.01"),
          );
        if (tab === "support")
          await ap.locator(".supportTicket summary").first().click();
        if (["overview", "income", "members", "support"].includes(tab))
          await ap.screenshot({
            path: ".local/control-" + tab + ".png",
            fullPage: true,
          });
        await ap.setViewportSize({ width: 390, height: 844 });
        assert.ok(
          await ap.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "overflow " + tab,
        );
        await ap.setViewportSize({ width: 1440, height: 1050 });
      }
      console.log("Administration screens and mobile OK");
      const reviewUrl = "/hub?tab=reviews&filter=signals";
      await ap.goto(url + reviewUrl);
      await ap.locator(".trace").waitFor({ timeout: 6000 });
      await ap.screenshot({ path: ".local/review-tr.png" });
      assert.ok(
        !(await view(brand, reviewUrl)).includes("Consecutive high readings"),
      );
      await post(brand, "explain", { review: "999", note: "invalid" }, false);
      await post(creator, "explain", { review: "999", note: "Channel raid" });
      assert.ok((await view(admin, reviewUrl)).includes("Channel raid"));
      await post(brand, "resolve", { review: "999", note: "test" }, false);
      await post(admin, "resolve", { review: "999", note: "Reviewed fixture" });
      assert.ok((await view(creator, reviewUrl)).includes("Reviewed fixture"));
      await post(creator, "appeal", { review: "999", note: "Review again" });
      assert.ok((await view(admin, reviewUrl)).includes("Review again"));
      await post(admin, "resolve", { review: "999", note: "Closed" });
      await post(
        creator,
        "appeal",
        { review: "999", note: "Duplicate" },
        false,
      );
      await actx.close();
      const bctx = await browser.newContext({
        storageState: await brand.storageState(),
        viewport: { width: 1440, height: 1150 },
      });
      await bctx.addCookies([{ name: "lang", value: "tr", url }]);
      const bp = await bctx.newPage();
      await bp.goto(url + "/hub");
      await bp.getByText("Kampanya planı", { exact: true }).waitFor();
      await bp.screenshot({
        path: ".local/brand-tr.png",
        animations: "disabled",
      });
      bp.setDefaultTimeout(7500);
      await bp.keyboard.press("Control+k");
      await bp.locator(".deskDialog input").fill("takvim");
      await bp.locator(".deskDialog input").press("Enter");
      await bp.locator(".deskSchedule").waitFor();
      await bp.goto(url + "/hub?tab=settings");
      await bp
        .locator("select")
        .filter({ has: bp.locator("option[value='Europe/Istanbul']") })
        .count();
      await bp
        .locator("label")
        .filter({ hasText: "Panel saat dilimi" })
        .locator("select")
        .selectOption({ label: "Europe/Istanbul" });
      await bp.waitForLoadState("load");
      assert.ok((await bctx.cookies()).some((c) => c.name === "spzone"));
      await bp.goto(url + "/marketplace?compare=creatortest,othertest");
      await bp.locator(".discovery .archiveTable").waitFor();
      await bp.locator("#creatorFilters [name=q]").fill("creatortest");
      await bp.locator("#creatorFilters .primary").click();
      await bp.waitForURL(/q=creatortest/);
      await bp.locator(".discovery .archiveTable").waitFor();
      assert.ok(
        (await bp.locator(".discovery .archiveTable").innerText()).includes(
          "@othertest",
        ),
      );
      await bp.screenshot({ path: ".local/discover-tr.png", fullPage: true });
      await bp.setViewportSize({ width: 375, height: 830 });
      assert.ok(
        await bp.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await bp.setViewportSize({ width: 1440, height: 960 });
      console.log(
        "Quick menu, calendar, time zone, persistent comparison and mobile OK",
      );
      for (const [name, path] of [
        ["kit", "/creator/creatortest"],
        ["performance", "/hub?tab=analytics&campaign=" + campaign],
      ]) {
        await bp.goto(url + path);
        await bp.locator(".document").first().waitFor();
        if (path.includes("tab=analytics")) {
          assert.ok(
            (await bp.locator("[data-outcome]").innerText()).includes("1 / 1"),
          );
          await bp.setViewportSize({ width: 390, height: 844 });
          assert.ok(
            await bp.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          await bp.screenshot({
            path: ".local/report-mobile.png",
            fullPage: true,
          });
          await bp.setViewportSize({ width: 1440, height: 1050 });
        } else if (path.includes("/creator/") && process.env.SP_GRAPH_TEST) {
          assert.equal(await bp.locator("[data-kit-measurements]").count(), 1);
          assert.equal(await bp.locator(".spWeeks>div").count(), 8);
          await bp.setViewportSize({ width: 375, height: 830 });
          await bp.screenshot({
            path: ".local/kit-mobile25.png",
            fullPage: true,
          });
          assert.ok(
            await bp.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          await bp.setViewportSize({ width: 1440, height: 1050 });
          await bp
            .locator(".spPassport")
            .screenshot({ path: ".local/sample-passport.png" });
          await bp
            .locator("[data-kit-measurements]")
            .screenshot({ path: ".local/sample-measure.png" });
        }
        await bp.screenshot({
          path: ".local/" + name + ".png",
          fullPage: true,
        });
        if (name === "kit") await bp.getByText("Acoustic live set").waitFor();
        await bp.setViewportSize({ width: 390, height: 844 });
        assert.ok(
          await bp.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + " overflow",
        );
        await bp.setViewportSize({ width: 1440, height: 1150 });
      }
      await bp.goto(url + "/hub?tab=verification");
      await bp.screenshot({ path: ".local/verify-tr.png" });
      await bp.goto(url + "/hub?tab=create");
      const fill = async (k: string, v: string) =>
        bp.locator(".composer [name=" + k + "]").fill(v);
      const next = async () => bp.locator(".workbench button.primary").click();
      await fill("title", "Eğitim Serisi");
      await bp.getByRole("button", { name: "Taslağı kaydet" }).click();
      await bp.waitForURL("**/hub?tab=campaigns&saved=draft");
      await bp
        .getByText("Düzenlemeye devam et", { exact: false })
        .first()
        .click();
      await fill("goal", "Yayın sırasında eğitim programını tanıt.");
      await next();
      await fill("audience", "Öğrenme toplulukları");
      await next();
      await fill("total", "300");
      await fill("fee", "125");
      await fill("slots", "3");
      for (const k of ["starts", "ends", "deadline"] as const)
        await fill(k, data[k]);
      await next();
      await bp.getByText("Bütçe tüm kontenjanları karşılamıyor").waitFor();
      await fill("total", "400");
      await bp.screenshot({ path: ".local/planner-tr.png" });
      await next();
      await fill("deliverables", "Yayın başında 60 saniye tanıtım");
      await fill("conditions", "Yayın kaydı marka onayına sunulacak.");
      await fill("reporting", "Yayın bağlantısı ve tarih");
      await next();
      await bp.locator(".recap").first().waitFor();
      await bp.setViewportSize({ width: 390, height: 844 });
      assert.ok(
        await bp.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await bp.setViewportSize({ width: 1440, height: 1150 });
      await next();
      await bp.waitForURL("**/hub?tab=campaigns&saved=review");
      console.log("Campaign wizard, budget, preview and draft OK");
      await bp.goto(url + "/marketplace");
      await bp.locator(".cards .check input").first().check();
      await bp.getByText("Bir yayıncı daha seç").waitFor();
      await bp.locator(".cards .check input").nth(1).check();
      await bp.locator(".archiveTable tbody tr").first().waitFor();
      const marketId = crypto.randomUUID(),
        second = crypto.randomUUID();
      for (const [id, title, platform, fee] of [
        [marketId, "Canlı Müzik Atölyesi", "Kick", "100"],
        [second, "Stüdyo Sohbetleri", "Kick", "150"],
      ]) {
        await post(brand, "create", {
          ...data,
          draftId: id,
          title,
          platform,
          fee,
          minimum: id === second ? "100000" : "0",
          total: "400",
          goal: "Yayında müzik üretim sürecini anlat ve atölye programını tanıt.",
        });
        await post(admin, "publish", { campaign: id, suitable: "on" });
      }
      page.setDefaultTimeout(7000);
      await page.goto(url + "/hub?tab=analytics&kick=connected");
      const matches = page.locator('.launch28[data-verified="true"] a.primary');
      await matches.waitFor();
      await page.screenshot({ path: ".local/verified28.png" });
      await matches.click();
      await page.locator(".listing").first().waitFor();
      assert.equal(await page.locator(".listing").count(), 1);
      assert.ok(await page.getByLabel("Başvurabileceklerim").isChecked());
      console.log("Verified Kick to eligible campaigns OK");
      await page.goto(url + "/hub?tab=campaigns");
      await page.locator(".listing").first().waitFor();
      assert.equal(await page.locator(".listing").count(), 2);
      await page.screenshot({ path: ".local/exchange.png", fullPage: true });
      await page.getByLabel("Başvurabileceklerim").check();
      assert.equal(await page.locator(".listing").count(), 1);
      await page.getByLabel("Kampanya ara").fill("stüdyo");
      assert.equal(await page.locator(".listing").count(), 0);
      await page.getByRole("button", { name: "Filtreleri sıfırla" }).click();
      await page.getByLabel("Sıralama").selectOption("fee");
      assert.ok(
        (await page.locator(".listing").first().innerText()).includes("Stüdyo"),
      );
      await page.setViewportSize({ width: 390, height: 844 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "market overflow",
      );
      await page
        .locator("#campaign-" + marketId + " button[aria-expanded]")
        .click();
      await page
        .getByLabel("Başvuru notu")
        .fill("Canlı performans öncesinde programı tanıtabilirim.");
      await page.getByRole("button", { name: "Başvur", exact: true }).click();
      await page.waitForURL("**/hub?tab=campaigns&applied=yes&result=ok");
      await page.setViewportSize({ width: 1440, height: 1150 });
      const other = await login("other");
      await post(other, "apply", {
        campaign: marketId,
        note: "Atölye için akustik bir set hazırlayabilirim.",
      });
      const cmp = "/hub?tab=campaigns&compare=" + marketId;
      assert.ok(!(await view(creator, cmp)).includes("akustik bir set"));
      await bp.goto(url + "/hub?tab=campaigns");
      await bp.locator('a[href="' + cmp + '"]').click();
      await bp.waitForLoadState("load");
      await bp.locator(".candidate input").first().check();
      await bp.locator(".matrix thead th").nth(1).waitFor();
      await bp.locator(".candidate input").nth(1).check();
      await bp.locator(".matrix thead th").nth(2).waitFor();
      assert.equal(await bp.locator(".matrix thead th").count(), 3);
      assert.ok(
        (await bp.locator(".matrix").innerText()).includes("akustik bir set"),
      );
      await bp
        .locator(".matrix")
        .first()
        .screenshot({ path: ".local/sample-compare.png" });
      await bp.screenshot({ path: ".local/compare.png", fullPage: true });
      await bp.setViewportSize({ width: 390, height: 844 });
      assert.ok(
        await bp.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "comparison overflow",
      );
      await bp.setViewportSize({ width: 1440, height: 1150 });
      console.log(
        "Creator market, eligibility, application, protected comparison and mobile OK",
      );
      const otherLink = await bp
        .locator(".candidate")
        .filter({ hasText: "othertest" })
        .locator("a")
        .getAttribute("href");
      assert.ok(otherLink);
      const otherDeal = otherLink.split("deal=")[1];
      assert.equal(
        (await other.post("/api/kick", { maxRedirects: 0 })).status(),
        303,
      );
      await post(
        brand,
        "offer",
        {
          deal: otherDeal,
          revision: "0",
          amount: "30",
          note: "Valid invitation while disconnected",
        },
        false,
      );
      await post(brand, "decline", {
        deal: otherDeal,
        revision: "0",
        note: "Schedule conflict",
      });
      assert.ok((await view(other, otherLink)).includes("Schedule conflict"));
      const verifiedList = await view(brand, "/marketplace?verified=on");
      assert.ok(verifiedList.includes("/creator/creatortest"));
      assert.ok(!verifiedList.includes("/creator/othertest"));
      await other.dispose();
      const line = bp.locator(".candidate").filter({ hasText: "creatortest" });
      const target = await line.locator("a").getAttribute("href");
      assert.ok(target);
      const liveId = target.split("deal=")[1];
      await bp.goto(url + target);
      await page.goto(url + target);
      await page
        .locator(".composeBar textarea")
        .fill("Yayın saatini netleştirelim.");
      await bp
        .locator(".composeBar textarea")
        .fill("Merhaba, cuma akşamı atölye tanıtımı için uygun musun?");
      await bp.locator(".composeBar button").click();
      await page
        .locator(".chat")
        .getByText(/Merhaba, cuma/)
        .waitFor();
      assert.equal(
        await page.locator(".composeBar textarea").inputValue(),
        "Yayın saatini netleştirelim.",
      );
      await bp.locator(".mine").getByText("Okundu", { exact: true }).waitFor();
      await page.locator(".composeBar button").click();
      await bp
        .locator(".chat")
        .getByText(/Yayın saatini/)
        .waitFor();
      await page
        .locator(".mine")
        .getByText("Okundu", { exact: true })
        .waitFor();
      await bp.locator(".termsBox input[name=amount]").fill("95");
      await bp
        .locator(".termsBox textarea[required]")
        .fill("Yayının ilk yarısında 60 saniyelik tanıtım.");
      await bp
        .getByRole("button", { name: "Teklif gönder", exact: true })
        .click();
      await page
        .locator(".latestOffer strong")
        .filter({ hasText: "$95.00" })
        .waitFor();
      await page.locator(".termsBox input[name=amount]").fill("120");
      await page
        .locator(".termsBox form.stack textarea[required]")
        .first()
        .fill("Tanıtıma ek olarak sohbet bağlantısını da sabitleyebilirim.");
      await page
        .locator(".termsBox button.primary")
        .filter({ hasText: "Karşı teklif" })
        .first()
        .click();
      await bp
        .locator(".latestOffer strong")
        .filter({ hasText: "$120.00" })
        .waitFor();
      await bp.screenshot({ path: ".local/negotiation.png", fullPage: true });
      await bp.setViewportSize({ width: 390, height: 844 });
      assert.ok(
        await bp.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "thread overflow",
      );
      await bp.setViewportSize({ width: 1440, height: 1150 });
      await bp.goto(url + "/hub?tab=notifications");
      await post(creator, "message", {
        deal: liveId,
        note: "Cuma saat 20.00 uygun.",
      });
      await bp
        .locator(".alertLine.fresh")
        .filter({ hasText: "Yeni mesaj" })
        .filter({ hasText: "Canlı Müzik" })
        .first()
        .waitFor();
      await bp.screenshot({ path: ".local/notifications.png", fullPage: true });
      await bp
        .locator(".alertLine.fresh")
        .filter({ hasText: "Yeni mesaj" })
        .first()
        .locator("a")
        .click();
      await bp.waitForURL(url + target);
      await bp.getByText("Cuma saat 20.00 uygun.", { exact: true }).waitFor();
      await bp.goto(url + "/hub?tab=notifications");
      await bp.getByRole("button", { name: /^Teklif ve başvurular ·/ }).click();
      await bp.locator(".alertLine.fresh button").first().click();
      await bp.getByRole("button", { name: "Tümünü okundu işaretle" }).click();
      await bp.locator(".alertLine.fresh").first().waitFor({ state: "hidden" });
      await bp.getByRole("button", { name: /^Tümü ·/ }).click();
      await bp.locator(".alertLine.fresh").first().waitFor({ state: "hidden" });
      console.log(
        "Two live sessions, preserved draft, seen receipts, offer revisions, mobile and notification center OK",
      );

      await bp.goto(url + target);
      await bp.locator('.termsBox input[name="confirm"]').check();
      await bp.getByRole("button", { name: /Kabul et ·/ }).click();
      await bp
        .getByText("Sözleşme ve teslimatı yönet", { exact: false })
        .first()
        .click();
      await bp.locator(".agreement input[name=confirm]").check();
      await bp.getByRole("button", { name: "Test tutarını ayır" }).click();
      await page.goto(url + "/hub?tab=contracts&deal=" + liveId);
      await page
        .locator("input[name=proof]")
        .fill("https://example.org/workshop");
      await page
        .locator(".agreement textarea")
        .first()
        .fill("Atölye tanıtımı 12. dakikada, bağlantı sohbet panelinde.");
      await page.getByRole("button", { name: "Teslimatı gönder" }).click();
      await bp.getByRole("button", { name: "Teslimatı onayla" }).waitFor();
      await bp.screenshot({ path: ".local/agreement.png", fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "agreement overflow",
      );
      await page.setViewportSize({ width: 1440, height: 1150 });
      await post(creator, "dispute", {
        deal: liveId,
        version: "2",
        reason: "delivery",
        note: "Teslim saati ve kapsamın incelenmesini rica ediyorum.",
      });
      await bp.goto(url + "/hub?tab=cases");
      await bp
        .getByText(/Teslim saati/)
        .first()
        .waitFor();
      await bp.screenshot({ path: ".local/claim.png", fullPage: true });
      await bp.goto(url + "/hub?tab=budget");
      await bp.screenshot({ path: ".local/payments.png", fullPage: true });
      const holdId = String(
        (await (await creator.get("/api/export")).json()).reviews.find(
          (x: { deal: string }) => x.deal === liveId,
        ).id,
      );
      await post(admin, "decide", {
        deal: liveId,
        version: "3",
        review: holdId,
        outcome: "void",
        note: "Mutual cancellation",
        confirm,
      });
      await post(
        brand,
        "approve",
        { deal: liveId, version: "4", confirm },
        false,
      );
      console.log(
        "Contract, payment and resolution UI, cancellation and mobile OK",
      );

      const change = async (site: string) => {
        const res = await brand.post("/api/profile", {
          multipart: {
            role: "brand",
            display: "brandtest",
            country: "TR",
            handle: "brandtest",
            countries: "TR",
            contact: "Contact",
            registration: "RegistryRef",
            website: site,
            industry: "education",
            budget: "1234",
            goals: "Workshops",
            audience: "Students",
          },
        });
        assert.equal(res.status(), 200);
      };
      await change("https://example.test");
      assert.ok(
        (await view(brand, "/hub?tab=verification")).includes("Verified brand"),
      );
      await change("https://new.example.test");
      assert.ok(
        !(await view(brand, "/hub?tab=verification")).includes(
          "Verified brand",
        ),
      );
      await bp.goto(url + "/hub?tab=verification");
      await bp
        .locator("input[name=evidence]")
        .fill("https://new.example.test/team");
      await bp
        .locator("textarea[name=note]")
        .fill(
          "Şirketin iletişim sayfasında görevim ve iş e-postam yer alıyor.",
        );
      await bp.locator("input[name=confirm]").check();
      await bp.screenshot({
        path: ".local/verification-form.png",
        fullPage: true,
      });
      await bp.locator(".proofBox form button.primary").click();
      await bp
        .locator(".proofBox")
        .getByText("İncelemede", { exact: true })
        .waitFor();
      const stale = await verifyId();
      await change("https://updated.example.test");
      await post(
        admin,
        "resolve",
        {
          review: stale,
          approve: "on",
          authority: "on",
          identity: "on",
          note: "Stale",
        },
        false,
      );
      console.log(
        "Business identity changes, preserved badge, stale request rejection OK",
      );
      await bctx.close();
      await page.goto(url + "/hub?tab=analytics&days=7");
      const periods = page.locator(".periods30");
      await periods.waitFor();
      await periods.locator("[data-coverage]").waitFor();
      assert.equal(await periods.locator("a").count(), 3);
      await periods.screenshot({ path: ".local/periods30.png" });
      await periods.locator("a").last().click();
      await page
        .locator('.periods30 a[href$="days=90"][aria-current="page"]')
        .waitFor();
      await page.setViewportSize({ width: 360, height: 800 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page
        .locator(".periods30")
        .screenshot({ path: ".local/mobile30.png" });
      await page.setViewportSize({ width: 1440, height: 950 });
      await page.goto(url + "/hub?tab=analytics&days=7");
      console.log("7/30/90 comparison, navigation and mobile OK");
      const trend = page.locator(".periodGrowth");
      await trend.waitFor({ timeout: 7000 });
      assert.equal(await page.locator(".spHours meter").count(), 6);
      await page
        .locator(".spHours")
        .screenshot({ path: ".local/kick-hours.png" });
      assert.equal(await trend.locator(".trendColumns b").count(), 4);
      assert.ok((await trend.innerText()).includes("Dönem karşılaştırması"));
      await trend.screenshot({ path: ".local/trend.png" });
      console.log("Previous complete period analytics OK");
      await page.goto(url + "/hub");
      await page.locator(".column").first().waitFor();
      assert.equal(await page.locator(".column").count(), 30);
      await page.getByRole("button", { name: "Zirve", exact: true }).click();
      await page.locator(".column").nth(26).focus();
      await page.screenshot({
        path: ".local/chart-tr.png",
        animations: "disabled",
      });
      await page.locator(".rhythm summary").click();
      await page
        .locator(".rhythm")
        .screenshot({ path: ".local/activity-tr.png" });
      await page.locator(".spRating summary").click();
      await page
        .locator(".spRating")
        .screenshot({ path: ".local/score-tr.png" });
      await page.getByRole("link", { name: "7G", exact: true }).click();
      await page.locator(".column").first().waitFor();
      assert.equal(await page.locator(".column").count(), 7);
      await page.setViewportSize({ width: 390, height: 844 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.ok(
        (await view(brand, "/creator/creatortest")).includes(
          "Established Creator",
        ),
      );
      await post(creator, "preferences", { alerts: "on" });
      assert.ok(
        !(await view(brand, "/creator/creatortest")).includes(
          "Established Creator",
        ),
      );
      await post(creator, "preferences", { metrics: "on", paused: "on" });
      assert.ok((await view(creator, "/hub")).includes("On a break"));
      assert.ok(!(await view(brand, "/marketplace")).includes("creatortest"));
      await post(creator, "preferences", { metrics: "on" });
      assert.ok(
        (await view(brand, "/creator/creatortest")).includes(
          "Established Creator",
        ),
      );
      console.log("Level privacy, pause and return OK");
      console.log("TR chart, date ranges, peak and mobile layout passed");
    } finally {
      await browser.close();
    }
  }
  const refund = {
    deal,
    version: "9",
    note: "Test credit adjustment",
    confirm: "on",
  };
  await post(brand, "refund", refund, false);
  await post(admin, "refund", refund);
  await post(admin, "refund", refund, false);
  assert.ok(
    (await view(brand, "/api/report?id=" + campaign)).includes("refunded"),
  );
  assert.ok((await view(admin, "/hub?tab=income")).includes("Test refunds"));
  console.log("Full refund, reconciliation and duplicate prevention OK");
  assert.equal(
    (await creator.post("/api/kick", { maxRedirects: 0 })).status(),
    303,
  );
  assert.equal(
    (await (await creator.get("/api/export")).json()).role,
    "creator",
  );
  const authStart = await creator.get("/api/kick", { maxRedirects: 0 });
  assert.equal(authStart.status(), 307);
  {
    const grant = new URL(authStart.headers().location);
    assert.equal(grant.origin, "https://id.kick.com");
    assert.equal(grant.searchParams.get("redirect_uri"), url + "/api/kick");
    assert.equal(grant.searchParams.get("code_challenge_method"), "S256");
    assert.equal(grant.searchParams.get("scope"), "channel:read");
    const cancel =
      "/api/kick?error=access_denied&state=" + grant.searchParams.get("state");
    for (const expected of ["cancelled", "expired"]) {
      const response = await creator.get(cancel, { maxRedirects: 0 });
      assert.equal(
        new URL(response.headers().location).searchParams.get("kick"),
        expected,
      );
    }
    console.log("Kick authorization, cancellation and single-use state OK");
    for (const [code, expected] of [
      ["wrong", "mismatch"],
      ["match", "connected"],
    ]) {
      const init = await creator.get("/api/kick", { maxRedirects: 0 });
      const state = new URL(init.headers().location).searchParams.get("state");
      const finish = await creator.get(
        "/api/kick?code=" + code + "&state=" + state,
        { maxRedirects: 0 },
      );
      assert.equal(
        new URL(finish.headers().location).searchParams.get("kick"),
        expected,
      );
    }
    console.log("Isolated Kick OAuth mismatch and successful reconnect OK");
  }
  const exports = await Promise.all(
    Array.from({ length: 7 }, () => creator.get("/api/export")),
  );
  const blocked = exports.find((r) => r.status() === 429);
  assert.ok(blocked && Number(blocked.headers()["retry-after"]) > 0);
  console.log("Export throttle and Retry-After OK");
  console.log("Network workflows passed");
} finally {
  server.kill();
}
