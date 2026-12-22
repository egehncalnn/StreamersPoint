import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "dotenv";
import { settings, configure } from "../scripts/mail-settings.mjs";
test("SMTP setup saves only after verification and acceptance", async () => {
  const dir = await mkdtemp(join(tmpdir(), "sp-smtp-"));
  const file = join(dir, ".env.local"),
    before = "KICK_CLIENT_ID=keep\nMAIL_FROM=old@example.test\nSMTP_URL=old\n";
  await writeFile(file, before);
  const v = settings(
    "smtp.example.test",
    "me@example.test",
    "example$#@ /?",
    "me@example.test",
  );
  assert.equal(
    decodeURIComponent(new URL(v.SMTP_URL).password),
    "example$#@ /?",
  );
  assert.throws(() =>
    settings("smtp.example.test/bad", "user", "secret", "a@example.test"),
  );
  for (const phase of ["verify", "reject", "ok"]) {
    let closed = false;
    const attempt = configure(file, v, () => ({
      verify: async () => {
        if (phase === "verify") throw Error("failed");
      },
      sendMail: async ({ to }: { to: string }) => {
        assert.equal(to, v.MAIL_FROM);
        return { accepted: phase === "ok" ? [to] : [] };
      },
      close: () => {
        closed = true;
      },
    }));
    if (phase !== "ok") {
      await assert.rejects(attempt);
      assert.equal(await readFile(file, "utf8"), before);
    } else {
      await attempt;
      assert.deepEqual(parse(await readFile(file)), {
        KICK_CLIENT_ID: "keep",
        ...v,
      });
    }
    assert.ok(closed);
  }
});
