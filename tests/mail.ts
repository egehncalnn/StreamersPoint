import { hashPassword } from "better-auth/crypto";
import * as schema from "../src/lib/schema";
import net from "node:net";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";
import { connect } from "../src/lib/db";

const url = "http://127.0.0.1:3151";
fs.mkdirSync(".local", { recursive: true });
const dir = fs.mkdtempSync(".local/mail-test-");
const letters: string[] = [];
const smtp = net.createServer((socket) => {
  let buffer = "",
    data = false,
    letter = "";
  socket.setEncoding("utf8");
  socket.write("220 localhost\r\n");
  socket.on("data", (chunk) => {
    buffer += chunk;
    while (buffer.includes("\r\n")) {
      const i = buffer.indexOf("\r\n");
      const line = buffer.slice(0, i);
      buffer = buffer.slice(i + 2);
      if (data && line !== ".") {
        letter += line + "\r\n";
        continue;
      }
      if (data) {
        letters.push(letter);
        letter = "";
        data = false;
      }
      if (line === "QUIT") {
        socket.end("221 Bye\r\n");
        return;
      }
      if (line === "DATA") data = true;
      socket.write(data ? "354 Send\r\n" : "250 OK\r\n");
    }
  });
});
smtp.listen(0, "127.0.0.1");
await once(smtp, "listening");
const port = (smtp.address() as net.AddressInfo).port;
const email = "pilot@example.test";
Object.assign(process.env, {
  BETTER_AUTH_URL: url,
  BETTER_AUTH_SECRET: randomBytes(48).toString("hex"),
  DATABASE_URL: "",
  SP_TEST_DIR: dir,
  SMTP_URL: "smtp://127.0.0.1:" + port,
  MAIL_FROM: "team@example.test",
  SP_PILOT_EMAILS: email,
  SP_PRIVATE_BETA: "1",
  NEXT_TELEMETRY_DISABLED: "1",
});
const db = connect();
await db.migrate();
const password = randomBytes(24).toString("hex");
const old = "previous@example.test";
await db.db.insert(schema.user).values({
  id: "previous",
  name: "Previous",
  email: old,
  emailVerified: true,
});
await db.db.insert(schema.account).values({
  id: "previous",
  userId: "previous",
  providerId: "credential",
  accountId: "previous",
  password: await hashPassword(password),
});
await db.close();
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3151"],
  { windowsHide: true, stdio: "ignore" },
);

function post(path: string, address: string) {
  return fetch(url + "/api/auth/" + path, {
    method: "POST",
    headers: { origin: url, "content-type": "application/json" },
    body: JSON.stringify({
      email: address,
      name: "Pilot Test",
      password,
      callbackURL: url + "/access",
    }),
  });
}
async function expectGate(res: Response) {
  if (res.status === 307)
    assert.ok(res.headers.get("location")?.includes("/access"));
  else {
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.ok(!body.includes('class="row filters"'));
    assert.ok(
      body.includes("NEXT_REDIRECT;replace;/access") ||
        body.includes("url=/access"),
      "Missing access redirect " + res.url,
    );
  }
}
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
  assert.equal(child.exitCode, null);
  for (const path of ["/marketplace", "/creator/test", "/go/test"]) {
    const response = await fetch(url + path, { redirect: "manual" });
    await expectGate(response);
  }
  assert.equal(
    (
      await fetch(url + "/api/engagement", {
        method: "POST",
        headers: { origin: url },
        body: "test visit",
      })
    ).status,
    403,
  );
  const previous = await post("sign-in/email", old);
  assert.ok(previous.ok);
  const headers = {
    cookie: previous.headers
      .getSetCookie()
      .map((v) => v.split(";")[0])
      .join("; "),
  };
  for (const path of ["/marketplace", "/hub", "/workspace"]) {
    const res = await fetch(url + path, { headers, redirect: "manual" });
    await expectGate(res);
  }
  for (const path of ["/security", "/api/export", "/access"]) {
    assert.equal(
      (await fetch(url + path, { headers, redirect: "manual" })).status,
      200,
    );
  }
  const exported = await fetch(url + "/api/export", { headers });
  assert.equal((await exported.json()).user.email, old);
  assert.equal((await fetch(url + "/api/pulse", { headers })).status, 403);
  await post("sign-up/email", "outside@example.test");
  assert.equal(letters.length, 0);
  assert.ok((await post("sign-up/email", email)).ok);
  assert.equal(letters.length, 1);
  assert.ok((await post("send-verification-email", email)).ok);
  assert.equal(Number(letters.length), 2);
  assert.ok(
    letters[1].includes("text/html") && letters[1].includes("text/plain"),
  );
  const letter = letters[1]
    .replace(/=\r\n/g, "")
    .replace(/=([A-F0-9]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const link = letter.match(
    /http:\/\/127\.0\.0\.1:3151\/api\/auth\/verify-email\?\S+/,
  )?.[0];
  assert.ok(link);
  const verified = await fetch(link, { redirect: "manual" });
  assert.ok(verified.status < 400);
  const login = await post("sign-in/email", email);
  assert.ok(login.ok);
  const cookie = login.headers
    .getSetCookie()
    .map((v) => v.split(";")[0])
    .join("; ");
  assert.ok(cookie);
  const directory = await fetch(url + "/marketplace", {
    headers: { cookie },
    redirect: "manual",
  });
  assert.equal(directory.status, 200);
  const content = await directory.text();
  assert.ok(content.includes('class="row filters"'));
  assert.ok(!content.includes("NEXT_REDIRECT"));
  console.log("Private directory, campaign, engagement and media kit gates OK");
  console.log("Pilot signup, SMTP resend, verification and login OK");
  const request = (path: string, body: object) =>
    fetch(url + "/api/auth/" + path, {
      method: "POST",
      headers: { origin: url, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const before = letters.length;
  const resetRequest = await request("request-password-reset", {
    email,
    redirectTo: url + "/access?mode=reset",
  });
  assert.ok(resetRequest.ok);
  assert.equal(letters.length, before + 1);
  const raw = letters
    .at(-1)!
    .replace(/=\r\n/g, "")
    .replace(/=([A-F0-9]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const resetLink = raw.match(
    /http:\/\/127\.0\.0\.1:3151\/api\/auth\/reset-password\/[^\s"<>]+/,
  )?.[0];
  assert.ok(resetLink, "Reset URL missing");
  const target = await fetch(resetLink, { redirect: "manual" });
  const dest = new URL(target.headers.get("location")!, url);
  assert.equal(dest.origin, url);
  assert.equal(dest.pathname, "/access");
  assert.equal(dest.searchParams.get("mode"), "reset");
  const token = dest.searchParams.get("token");
  assert.ok(token);
  const newPassword = randomBytes(24).toString("hex");
  assert.ok((await request("reset-password", { token, newPassword })).ok);
  assert.ok(
    !(await request("reset-password", { token, newPassword: password })).ok,
  );
  assert.ok(!(await post("sign-in/email", email)).ok);
  assert.ok(
    (await request("sign-in/email", { email, password: newPassword })).ok,
  );
  assert.equal(
    (await fetch(url + "/api/export", { headers: { cookie } })).status,
    401,
  );
  console.log(
    "SMTP password reset, one-time link, old password and session revocation OK",
  );
  const times: number[] = [];
  for (let i = 0; i < 6; i++)
    await Promise.all(
      Array.from({ length: 5 }, async (_, j) => {
        const start = performance.now();
        const res = await fetch(url + (j % 2 ? "/" : "/api/health"));
        assert.ok(res.ok);
        await res.arrayBuffer();
        times.push(performance.now() - start);
      }),
    );
  console.log(
    "30 requests, concurrency 5, p95 ms",
    Math.ceil(times.sort((a, b) => a - b)[28]),
  );
} finally {
  smtp.close();
  if (child.exitCode === null) {
    const closed = once(child, "exit");
    child.kill();
    await closed;
  }
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 });
}
