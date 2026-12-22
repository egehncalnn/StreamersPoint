import test from "node:test";
import assert from "node:assert/strict";
import { cost, domainMatch, initial, validate } from "../src/lib/launch";
const ok = {
  ...initial,
  title: "Studio",
  goal: "Music",
  audience: "Music",
  total: "4.02",
  fee: "2,01",
  slots: "2",
  deadline: "2035-01-02",
  starts: "2035-01-04",
  ends: "2035-01-09",
  deliverables: "Logo",
  conditions: "Terms",
  reporting: "Links",
};
test("Budget validation uses exact cents and protects every slot", () => {
  assert.equal(cost("2,01"), 201);
  assert.equal(cost("1e4"), 0);
  assert.deepEqual(validate(ok, true), {});
  assert.ok(validate({ ...ok, total: "4.01" }, true).total);
  assert.ok(validate({ ...ok, slots: "2.2" }, false).slots);
});
test("Dates, secure links and unsuitable campaigns", () => {
  for (const [k, v] of Object.entries({
    deadline: "2020-02-01",
    starts: "2035-01-01",
    ends: "2035-01-03",
    assets: "http://example.test",
    goal: "KUMAR",
    reporting: "",
  })) {
    assert.ok(Object.keys(validate({ ...ok, [k]: v }, false)).includes(k));
  }
  assert.equal(
    domainMatch("abc@example.test", "https://www.example.test"),
    true,
  );
  assert.equal(
    domainMatch("abc@example.test", "https://notexample.test"),
    false,
  );
});
