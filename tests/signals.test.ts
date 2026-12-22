import test from "node:test";
import assert from "node:assert/strict";
import { inspect, parseSignal } from "../src/lib/signals";
import { record } from "../src/lib/kick";
import { connect } from "../src/lib/db";
import { rows } from "../src/lib/network";
import { sql } from "drizzle-orm";
import { mkdtempSync } from "node:fs";
const series = (values: number[]) =>
  values.map((count, i) => ({ count, time: i * 300000 }));
test("spikes require continuous measurements and a meaningful absolute increase", () => {
  const six = [10, 12, 11, 12, 10, 12];
  assert.equal(inspect(series([...six, 150])), null);
  assert.equal(inspect(series([...six, 10, 54])), null);
  assert.equal(inspect(series([...six, 10, 200]))?.pattern, "jump");
  assert.equal(inspect(series([...six, 180, 200]))?.pattern, "surge");
  assert.equal(inspect(series([...six, 180, 12]))?.pattern, "return");
  assert.equal(
    inspect([...series([...six, 12]), { count: 500, time: 9999999 }]),
    null,
  );
  assert.equal(parseSignal("legacy"), undefined);
});
test("one review per stream, independent of channel score or access", async () => {
  Object.assign(process.env, {
    SP_TEST_DIR: mkdtempSync(".local/signal-"),
    BETTER_AUTH_URL: "http://127.0.0.1:3149",
    DATABASE_URL: "",
  });
  const db = connect();
  Object.assign(globalThis, { spDatabase: db });
  try {
    await db.migrate();
    await rows(
      sql`insert into users(id,name,email) values('u','Test','test@example.test')`,
    );
    await rows(
      sql`insert into profiles(user_id,handle,display,country,details) values('u','test','Test','TR','{"channel":"https://kick.com/test"}'::jsonb)`,
    );
    const start = new Date(Date.now() - 3600000).toISOString();
    const add = async (count: number, started = start) => {
      await rows(
        sql`update metrics set measured=measured-interval '5 minutes'`,
      );
      await record(
        "u",
        {
          slug: "test",
          broadcaster_user_id: 123,
          stream: { is_live: true, start_time: started, viewer_count: count },
        },
        true,
      );
    };
    for (const v of [10, 12, 11, 12, 10, 12, 10, 200, 210]) await add(v);
    const list = () => rows(sql`select body from reviews where kind='signal'`);
    assert.equal((await list()).length, 1);
    assert.equal(parseSignal(String((await list())[0].body))?.pattern, "surge");
    await rows(sql`update reviews set decision='checked'`);
    await add(10);
    await add(800, new Date().toISOString());
    assert.equal((await list()).length, 1);
    assert.equal((await rows(sql`select * from connections`)).length, 1);
    assert.equal((await rows(sql`select * from metrics`)).length, 11);
  } finally {
    await db.close();
  }
});

test("three isolated peaks require a continuous window", () => {
  const v = series([20, 19, 20, 18, 21, 20, 180, 20, 190, 20, 180, 20]);
  assert.equal(inspect(v)?.pattern, "cycles");
  assert.notEqual(inspect(v.slice(0, 10))?.pattern, "cycles");
  v.at(-1)!.time += 900000;
  assert.equal(inspect(v), null);
});

test("sustained step and drop only with enough history", () => {
  const plateau = [11, 13, 10, 14, 15, 11, 200, 201, 202, 200, 12];
  assert.equal(inspect(series(plateau))?.pattern, "plateau");
  assert.notEqual(inspect(series(plateau.slice(1)))?.pattern, "plateau");
  assert.notEqual(
    inspect(series([...plateau.slice(0, -1), 190]))?.pattern,
    "plateau",
  );
});
