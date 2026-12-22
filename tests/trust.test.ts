import test from "node:test";
import assert from "node:assert/strict";
import { score } from "../src/lib/trust";
import { cents, match, brief } from "../src/lib/network";
test("incomplete SP data has no score", () => {
  const p = {
    engagement: 100,
    consistency: 100,
    stability: 100,
    completion: 100,
    growth: 100,
    verification: 100,
  };
  assert.equal(score({ ...p, growth: null }), null);
  assert.equal(score(p), 100);
  assert.equal(score({ ...p, engagement: 0 }), 75);
});

test("exact cents and a small channel can match", () => {
  assert.equal(cents.parse("19.99"), 1999n);
  const b = brief.parse({
    goal: "Learning",
    platform: "Kick",
    category: "Art",
    country: "*",
    language: "TR",
    audience: "All",
    format: "Logo",
    minimum: "0",
    assets: "",
    deliverables: "Demo",
    conditions: "Test",
  });
  const p = {
    platform: "Kick",
    categories: "Art",
    languages: "TR",
    available: "yes",
  };
  assert.equal(match(b, p, "TR", 1).score, 100);
  assert.equal(match({ ...b, minimum: 10 }, p, "TR", null).eligible, false);
});
