import { collector, coverage, heartbeat } from "../src/lib/collector";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { connect } from "../src/lib/db";
import { channel, record, ownChannel, sync } from "../src/lib/kick";
import { report, kickPeriods } from "../src/lib/series";
import { rows, stats } from "../src/lib/network";
test("Kick ownership, five minute leases, offline gaps, provider errors and history", async () => {
  Object.assign(process.env, {
    SP_TEST_DIR: mkdtempSync(".local/kick-"),
    BETTER_AUTH_URL: "http://127.0.0.1:3149",
    DATABASE_URL: "",
    KICK_CLIENT_ID: randomUUID(),
    KICK_CLIENT_SECRET: randomUUID(),
  });
  const c = connect();
  Object.assign(globalThis, { spDatabase: c });
  try {
    await c.migrate();
    await rows(
      sql`insert into users(id,name,email) values('u','Test','test@example.test')`,
    );
    await rows(
      sql`insert into profiles(user_id,handle,display,country,details) values('u','test','Test','TR','{"channel":"https://kick.com/Test/"}'::jsonb)`,
    );
    assert.equal(ownChannel("https://notkick.com/test", "test"), false);
    const input = channel.parse({
      broadcaster_user_id: 101,
      slug: "test",
      stream: {
        is_live: true,
        start_time: new Date().toISOString(),
        viewer_count: 12,
      },
      category: { name: "Music" },
    });
    await assert.rejects(record("u", { ...input, slug: "other" }, true));
    await record("u", input, true);
    await record("u", input, true);
    assert.equal((await rows(sql`select * from metrics`)).length, 1);
    const due = async () => {
      await rows(
        sql`update connections set sync_after=now()-interval '1 second'`,
      );
    };
    const sample: typeof fetch = async (url) =>
      String(url).includes("oauth/token")
        ? Response.json({ access_token: "test", expires_in: 300 })
        : Response.json({
            data: [{ ...input, stream: { ...input.stream, viewer_count: 36 } }],
          });
    assert.equal(await sync(sample), 0);
    await rows(sql`update metrics set measured=now()-interval '1 day'`);
    await due();
    assert.equal(await sync(sample), 1);
    await rows(sql`update metrics set measured=measured-interval '10 minutes'`);
    await due();
    assert.equal(
      await sync(async () =>
        Response.json({
          data: [{ ...input, stream: { is_live: false, viewer_count: 0 } }],
        }),
      ),
      1,
    );
    const result = await report("u", 7);
    assert.equal(result.days.length, 7);
    assert.equal(Number(result.summary.mean), 24);
    await heartbeat(1);
    assert.equal((await collector()).ready, true);
    assert.ok([2, 3].includes((await coverage("u")).slots));
    await rows(
      sql`update collector_status set heartbeat=now()-interval '4 minutes'`,
    );
    assert.equal((await collector()).ready, false);
    const [kit] = await rows(
      sql`select s.*,s.refreshed < (select max(measured) from metrics) as prior from (${stats}) s`,
    );
    assert.equal(kit.prior, true);
    assert.equal(kit.samples, 2);
    assert.equal(Number(kit.avgview), 24);
    assert.equal(kit.peak, 36);
    assert.equal(result.last.live, false);
    assert.equal(result.last.viewers, null);
    assert.equal(Number(result.summary.streams), 1);
    await due();
    assert.equal(
      await sync(async () =>
        Response.json({ data: [{ ...input, broadcaster_user_id: 202 }] }),
      ),
      0,
    );
    await rows(
      sql`insert into users(id,name,email) select 'batch'||n,'test','batch'||n||'@example.test' from generate_series(1,51)n`,
    );
    await rows(
      sql`insert into profiles(user_id,handle,display,country,details) select 'batch'||n,'batch'||n,'Test','TR',jsonb_build_object('channel','https://kick.com/batch'||n) from generate_series(1,51)n`,
    );
    await rows(
      sql`insert into connections(uid,provider,external,slug,sync_after) select 'batch'||n,'Kick',n::text,'batch'||n,now()-interval '1 minute' from generate_series(1,51)n`,
    );
    const sizes: number[] = [];
    const pulled = await sync(async (u) => {
      const ids = new URL(String(u)).searchParams.getAll("broadcaster_user_id");
      sizes.push(ids.length);
      return Response.json({
        data: ids.map((key) => ({
          ...input,
          broadcaster_user_id: Number(key),
          slug: "batch" + key,
        })),
      });
    });
    assert.deepEqual(sizes, [50, 1]);
    assert.equal(pulled, 51);
    assert.equal(await sync(sample), 0);
    await rows(sql`delete from users where id like 'batch%'`);
    await due();
    assert.equal(
      await sync(async () => new Response(null, { status: 429 })),
      0,
    );
    assert.equal(
      (await rows(sql`select last_error from connections`))[0].last_error,
      "provider",
    );
    assert.equal((await rows(sql`select * from metrics`)).length, 3);
    await rows(
      sql`update connections set last_error=null,updated=now()-interval '25 hours'`,
    );
    assert.equal((await rows(stats)).length, 0);
    await rows(
      sql`insert into metrics(uid,provider,external,slug,viewers,live,measured) select 'u','Kick','101','test',n,true,now()-n*interval '1 day' from unnest(array[10,50,100])n`,
    );
    const comparison = await kickPeriods("u");
    assert.deepEqual(
      comparison.map((r) => [r.days, r.samples, r.peak]),
      [
        [7, 2, 36],
        [30, 3, 36],
        [90, 4, 50],
      ],
    );
    for (const r of comparison) {
      const single = await report("u", r.days);
      assert.equal(single.days.length, r.days);
      assert.equal(Number(single.summary.samples), r.samples);
    }
  } finally {
    await c.close();
  }
});
