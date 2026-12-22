import { ratings } from "../src/lib/ratings";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { sql } from "drizzle-orm";
import { connect } from "../src/lib/db";
import { rows } from "../src/lib/network";
import { report } from "../src/lib/series";
import { authorize, syncTwitch } from "../src/lib/twitch";
test("Twitch ownership, live, offline, failures and isolated accounts", async () => {
  Object.assign(process.env, {
    SP_TEST_DIR: mkdtempSync(".local/twitch-"),
    BETTER_AUTH_URL: "http://127.0.0.1:3149",
    DATABASE_URL: "",
    TWITCH_CLIENT_ID: "test",
    TWITCH_CLIENT_SECRET: "test",
  });
  const c = connect();
  Object.assign(globalThis, { spDatabase: c });
  try {
    await c.migrate();
    await rows(
      sql`insert into users(id,name,email) values('t','Tester','test@example.test')`,
    );
    await rows(
      sql`insert into profiles(user_id,handle,display,country,details) values('t','test','Tester','TR','{"channel":"https://www.twitch.tv/test"}'::jsonb)`,
    );
    let login = "wrong",
      id = "123456",
      live = true;
    const provider: typeof fetch = async (url) => {
      const path = String(url);
      if (path.endsWith("/token"))
        return Response.json({ access_token: "mock", expires_in: 600 });
      if (path.endsWith("/users"))
        return Response.json({ data: [{ login, id }] });
      assert.ok(path.includes("user_id=" + id));
      return Response.json({
        data: live
          ? [
              {
                user_id: id,
                user_login: login,
                viewer_count: 71,
                game_name: "Music",
                started_at: new Date().toISOString(),
              },
            ]
          : [],
      });
    };
    const link = () =>
      authorize("t", "code", "http://127.0.0.1:3149/api/twitch", provider);
    await assert.rejects(link(), /channel/);
    login = "test";
    await link();
    await rows(
      sql`insert into memberships(user_id,role) values ('t','creator')`,
    );
    const own = (await ratings({ owner: "t" })).get("test");
    assert.equal(own?.active, false, "Twitch-only profiles must not activate Kick beta ratings");
    assert.equal(own?.value, null);
    assert.equal((await ratings({ handles: ["test"] })).size, 0);
    assert.equal(await syncTwitch(provider), 0);
    assert.equal(Number((await report("t", 7, "Twitch")).summary.mean), 71);
    assert.equal((await report("t", 7)).summary.mean, null);
    const due = () =>
      rows(sql`update connections set sync_after=now()-interval '1 minute'`);
    await due();
    assert.equal(
      await syncTwitch(async () => new Response(null, { status: 503 })),
      0,
    );
    assert.equal((await rows(sql`select * from metrics`)).length, 1);
    await due();
    await rows(sql`update metrics set measured=now()-interval '5 minutes'`);
    live = false;
    assert.equal(await syncTwitch(provider), 1);
    assert.equal((await report("t", 7, "Twitch")).last.live, false);
    await rows(sql`delete from connections`);
    id = "555";
    await link();
    assert.equal((await report("t", 7, "Twitch")).summary.mean, null);
  } finally {
    await c.close();
  }
});
