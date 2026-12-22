import test from "node:test";
import assert from "node:assert/strict";
import { activity } from "../src/lib/activity";
const sample = {
  active: true,
  value: 89,
  finished: 6,
  completion: 98,
  weekCounts: Array(8).fill(1),
};
test("Levels depend on activity, performance and delivery", () => {
  assert.equal(activity({ ...sample, active: false }).tier, -1);
  assert.equal(activity({ ...sample, weekCounts: [] }).tier, -1);
  assert.equal(activity({ ...sample, weekCounts: [99] }).tier, 0);
  assert.equal(activity({ ...sample, value: null }).tier, 0);
  assert.equal(activity({ ...sample, finished: 0 }).tier, 1);
  assert.equal(activity({ ...sample, completion: 74 }).tier, 2);
  assert.equal(activity({ ...sample, value: 81 }).tier, 3);
  assert.equal(activity(sample).tier, 4);
});
