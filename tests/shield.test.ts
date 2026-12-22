import test from "node:test";
import assert from "node:assert/strict";
import {
  Budget,
  networkKey,
  gate,
  restriction,
  strictMode,
  financial,
} from "../src/lib/shield";
test("Limits are bounded and recover without resetting every minute", () => {
  const b = new Budget(1);
  assert.equal(b.take("a", 2, 2, 0), 0);
  assert.equal(b.take("a", 2, 2, 0), 0);
  assert.equal(b.take("a", 2, 2, 0), 30);
  assert.equal(b.take("a", 2, 2, 30000), 0);
  assert.equal(b.take("b", 2, 2, 30000), 30);
  assert.equal(b.take("b", 2, 2, 150001), 0);
});
test("Shared IPv6 network and mapped IPv4 share budgets", () => {
  assert.equal(networkKey("::ffff:192.0.2.1"), "192.0.2.1");
  assert.equal(networkKey("2001:db8::1"), networkKey("2001:db8:0:0:1::2"));
  assert.equal(networkKey("unknown"), "unknown");
  const b = new Budget();
  for (let i = 0; i < 3; i++)
    assert.equal(gate("/api/export", "GET", "2001:db8::1", b), 0);
  assert.ok(gate("/api/export", "GET", "2001:db8::2", b) > 0);
  assert.equal(gate("/api/export", "GET", "192.0.2.1", b), 0);
  assert.equal(gate("/", "GET", "2001:db8::2", b), 0);
});
test("Production financial controls fail closed; staff access can be recovered during freeze", () => {
  assert.ok(strictMode(""));
  assert.ok(strictMode("https://example.test"));
  assert.equal(strictMode("http://127.0.0.1:3000"), false);
  for (const op of financial) {
    assert.equal(restriction(op, true, 100, true, true, 100), "freeze");
    assert.equal(restriction(op, false, 100, true, false, 100), "mfa");
    assert.equal(restriction(op, true, 100, true, false, 900100), "login");
    assert.equal(restriction(op, true, NaN, true, false, 100), "login");
    assert.equal(restriction(op, true, 100, true, false, 101), null);
  }
  assert.equal(restriction("staffRole", false, 100, true, true, 101), "mfa");
  assert.equal(restriction("staffRole", true, 100, true, true, 101), null);
  assert.equal(restriction("dispute", false, 100, true, true, 101), null);
});
