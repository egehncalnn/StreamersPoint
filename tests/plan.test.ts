import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "../src/lib/plan";
test("Planner matches campaign constraints", () => {
  assert.equal(plan("100", "0.99", "1"), null);
  assert.equal(plan("1000", "1", "501"), null);
  assert.equal(plan("10000", "1", "500")?.capacity, 500);
  assert.equal(plan("10", "1,25", "3")?.capacity, 8);
  assert.equal(plan("10", "2", "0"), null);
});
