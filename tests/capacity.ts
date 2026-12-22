import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { mkdtempSync, writeFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { connect } from "../src/lib/db";
const root = "http://127.0.0.1:3158";
Object.assign(process.env, {
  SP_TEST_DIR: mkdtempSync(".local/capacity-"),
  BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
  BETTER_AUTH_URL: root,
  SMTP_URL: "",
  DATABASE_URL: "",
  SP_PRIVATE_BETA: "0",
  NEXT_TELEMETRY_DISABLED: "1",
  KICK_CLIENT_ID: "",
  KICK_CLIENT_SECRET: "",
});
const c = connect();
try {
  await c.migrate();
  for (const q of [
    sql`insert into users(id,name,email,email_verified) select 'test'||i,'Sample '||i,'test'||i||'@example.test',true from generate_series(1,1000) i`,
    sql`insert into memberships(user_id,role) select id,'creator' from users`,
    sql`insert into profiles(user_id,handle,display,country,details,listed) select id,id,name,'TR',jsonb_build_object('age','adult','platform','Kick','channel','https://kick.com/'||id,'languages','TR','categories','Music','available','yes'),true from users`,
    sql`insert into connections(uid,provider,external,slug) select id,'Kick',id,id from users`,
    sql`insert into preferences(uid,metrics) select id,true from users`,
    sql`insert into metrics(uid,provider,external,slug,viewers,live,started,measured) select id,'Kick',id,id,20+i,true,now()-i*interval '1 day',now()-i*interval '1 day'+j*interval '5 minutes' from users cross join generate_series(1,28) i cross join generate_series(1,3) j`,
  ])
    await c.db.execute(q);
} finally {
  await c.close();
}
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3158"],
  { windowsHide: true, stdio: "inherit" },
);
try {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw Error("server");
    if (
      await fetch(root + "/api/health")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await wait(350);
  }
  const paths = [
    "/",
    "/marketplace?verified=on",
    "/company",
    "/help",
    "/marketplace?rising=on",
    "/kick",
    "/demo",
    "/access",
  ];
  async function probe(i: number) {
    const start = performance.now(),
      path = paths[i % paths.length];
    try {
      const r = await fetch(root + path, {
        signal: AbortSignal.timeout(45000),
      });
      const body = await r.text();
      return {
        path,
        ms: Math.round(performance.now() - start),
        ok:
          r.ok &&
          body.includes("StreamersPoint") &&
          !body.includes("data-dgst=") &&
          !body.includes("NEXT_REDIRECT"),
      };
    } catch {
      return { path, ms: Math.round(performance.now() - start), ok: false };
    }
  }
  await Promise.all(paths.map((_, i) => probe(i)));
  const report = [];
  for (const batch of [10, 50, 200]) {
    const start = performance.now(),
      v = await Promise.all(Array.from({ length: batch }, (_, i) => probe(i)));
    v.sort((a, b) => a.ms - b.ms);
    const result = {
      batch,
      elapsed: Math.round(performance.now() - start),
      errors: v.filter((x) => !x.ok).length,
      p50: v[Math.ceil(0.5 * batch) - 1].ms,
      p95: v[Math.ceil(0.95 * batch) - 1].ms,
      max: v.at(-1)!.ms,
    };
    console.log(result);
    report.push(result);
    if (result.errors) process.exitCode = 1;
  }
  writeFileSync(".local/capacity.json", JSON.stringify(report, null, 2));
} finally {
  server.kill();
}
