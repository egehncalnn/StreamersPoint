import test from "node:test";
import assert from "node:assert/strict";
import { invited, addresses } from "../src/lib/pilot";
import { ownLanding } from "../src/lib/launch";
test("Pilot allowlist uses exact email", () => {
  assert.ok(
    invited("demo@example.test", " A@example.test, DEMO@example.test "),
  );
  assert.ok(!invited("notdemo@example.test", "demo@example.test"));
  assert.ok(invited("a@example.test", "", false));
});
test("Landing URLs require the company origin", () => {
  assert.ok(ownLanding("https://example.test/offers", "https://example.test/"));
  for (const u of [
    "https://example.test.invalid/",
    "https://other.test/",
    "http://example.test",
    "https://example.test:456",
    "https://demo@example.test/",
  ])
    assert.ok(!ownLanding(u, "https://example.test"));
});

test("Closed beta requires an explicit address and ignores duplicates", () => {
  assert.equal(invited("a@example.test", "", true), false);
  assert.deepEqual(addresses(" A@example.test ;a@Example.test, "), [
    "a@example.test",
  ]);
});
