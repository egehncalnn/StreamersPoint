import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "dotenv";
import { newServer, validate } from "../scripts/server-config.mjs";
test("Independent server keys and mandatory settings", () => {
  const env = parse(newServer());
  assert.ok(validate(env).length > 0);
  assert.notEqual(env.SP_DB_OWNER, env.SP_DB_PASSWORD);
  assert.notEqual(
    env.BETTER_AUTH_SECRET,
    parse(newServer()).BETTER_AUTH_SECRET,
  );
  const ready = {
    ...env,
    SP_HOST: "beta.mysite.dev",
    MAIL_FROM: "team@mysite.dev",
    CONTACT_EMAIL: "info@mysite.dev",
    SP_PILOT_EMAILS: "a@mysite.dev,b@mysite.dev",
    SMTP_URL: "smtps://user:password@mail.mysite.dev:465",
    KICK_CLIENT_ID: "test",
    KICK_CLIENT_SECRET: "test",
  };
  assert.deepEqual(validate(ready), []);
  for (const [key, value] of Object.entries({
    SP_HOST: "127.0.0.1",
    SP_FINANCE_FREEZE: "bad",
    SMTP_URL: "smtp://notsecure",
    SP_PRIVATE_BETA: "0",
    SP_PILOT_EMAILS: "bad-address",
    KICK_CLIENT_ID: "",
    MAIL_FROM: "user@example.com",
  }))
    assert.ok(validate({ ...ready, [key]: value }).includes(key));
});
test("Only the HTTPS proxy publishes ports and only PostgreSQL holds the owner secret", () => {
  const { services: s, networks } = JSON.parse(
    readFileSync("compose.json", "utf8"),
  );
  assert.deepEqual(s.proxy.ports, ["80:80", "443:443"]);
  assert.ok(networks.storage.internal);
  for (const k of ["db", "app", "backup"]) assert.equal(s[k].ports, undefined);
  for (const k of ["app", "proxy", "backup"])
    assert.ok(!JSON.stringify(s[k]).includes("SP_DB_OWNER"));
  assert.equal(s.app.environment.SP_PRIVATE_BETA, "1");
  assert.equal(s.proxy.depends_on.app.condition, "service_healthy");
});
