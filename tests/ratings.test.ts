import test from "node:test";
import assert from "node:assert/strict";
import { rate } from "../src/lib/ratings";
import { match, brief } from "../src/lib/network";
const e = {
  handle: "tester",
  days: 8,
  sessions: 8,
  samples: 40,
  mean: 4,
  spread: 0,
  active: true,
  finished: 0,
  due: 0,
};
test("No score without a connection, positive audience and adequate observations", () => {
  for (const missing of [
    { days: 2 },
    { samples: 11 },
    { sessions: 2 },
    { mean: 0 },
    { active: false },
  ])
    assert.equal(rate({ ...e, ...missing }).value, null);
});
test("Size independent provisional score and missing contracts", () => {
  assert.equal(rate(e).value, 100);
  assert.equal(rate({ ...e, mean: 500 }).value, 100);
  assert.equal(rate(e).coverage, 50);
  assert.equal(rate({ ...e, due: 2, finished: 1 }).value, 88);
  assert.equal(rate({ ...e, spread: 8 }).stability, 0);
});
test("Matching respects budget preferences and measured platform", () => {
  const b = brief.parse({
    goal: "test",
    platform: "Kick",
    category: "Games",
    language: "tr",
    country: "*",
    audience: "Music",
    format: "Logo",
    deliverables: "ok",
    conditions: "ok",
    minimum: 2,
    assets: "",
  });
  const p = {
    available: "yes",
    channel: "https://kick.com/test",
    platform: "Kick + Twitch",
    categories: "games",
    languages: "TR",
    minFee: "50.01",
    audienceTags: "Art,Music",
  };
  assert.equal(match(b, p, "TR", 2, { fee: "5000" }).preferred, false);
  assert.equal(match(b, p, "TR", 2, { fee: "5001" }).score, 100);
  assert.equal(
    match(b, { ...p, channel: "https://twitch.tv/test" }, "TR", 2).eligible,
    false,
  );
});
