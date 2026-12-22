import test from "node:test";
import assert from "node:assert/strict";
import { mailView } from "../src/lib/mail-view";
const origin = "https://sp.example.test";
test("Mail actions stay on the configured origin and escape user-visible text", () => {
  assert.throws(() =>
    mailView("Verify email", "https://example.test/verify", origin),
  );
  assert.throws(() => mailView("Verify email", "javascript:alert(1)", origin));
  const html = mailView(
    "Verify email <test>",
    origin + "/verify?x=1&y=2",
    origin,
  );
  assert.ok(html.includes("x=1&amp;y=2") && !html.includes("<test>"));
  assert.ok(
    mailView("Confirm permanent deletion", origin + "/delete", origin).includes(
      "permanently deletes",
    ),
  );
});
