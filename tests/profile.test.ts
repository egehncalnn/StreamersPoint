import test from "node:test";
import assert from "node:assert/strict";
import { profileSchema, mayList } from "../src/lib/profile";
const creator = {
  role: "creator",
  display: "Creator",
  handle: "test_1",
  platform: "Kick",
  channel: "https://kick.com/example",
  country: "Türkiye",
  age: "adult",
  listed: "yes",
  languages: "TR",
  categories: "IRL",
  bio: "Test",
  available: "yes",
};
test("listing requires adult declaration & opt-in", () => {
  assert.ok(mayList(profileSchema.parse(creator)));
  for (const fields of [{ age: "minor" }, { listed: "no" }])
    assert.ok(!mayList(profileSchema.parse({ ...creator, ...fields })));
});
test("no admin signup or unknown roles", () => {
  for (const role of ["admin", "owner"])
    assert.equal(profileSchema.safeParse({ ...creator, role }).success, false);
});
test("channel must use HTTPS, supported host and platform", () => {
  for (const channel of [
    "https://kick.com.evil.example/a",
    "https://twitch.tv/name",
    "http://kick.com/a",
    "https://kick.com",
    "javascript:alert(1)",
    "%%%",
  ])
    assert.equal(
      profileSchema.safeParse({ ...creator, channel }).success,
      false,
    );
});
test("brand budget is a decimal string, no exponent or negative amounts", () => {
  const b = {
    role: "brand",
    display: "Brand",
    handle: "brand",
    country: "TR",
    website: "https://example.org",
    industry: "education",
    countries: "TR",
    contact: "Team",
    audience: "All",
    goals: "Awareness",
    budget: "100.25",
  };
  assert.ok(profileSchema.safeParse(b).success);
  for (const budget of ["-25", "2e6", "0.001", "NaN"])
    assert.ok(!profileSchema.safeParse({ ...b, budget }).success);
});
