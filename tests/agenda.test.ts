import { test } from "node:test";
import assert from "node:assert/strict";
import { agenda, calendar, formatTime, difference } from "../src/lib/agenda";
import { normalizeTag, match, type Brief } from "../src/lib/network";
import type { Campaign, Deal } from "../src/app/hub/queries";
const deal = {
  id: "one",
  accepted: "2026-12-20",
  snapshot: { starts: "2026-12-29", ends: "2026-12-31" },
  state: "accepted",
  title: "Yayın, müzik;\r\nX-FAKE: 1" + "ü".repeat(90),
  name: "Company",
  handle: "creator",
} as Deal;
const base: Campaign = {
  id: "open",
  brand: "example",
  title: "Ad",
  deadline: "2026-12-24",
  starts: "2026-12-29",
  ends: "2026-12-31",
  brief: {} as Brief,
  total: "10000",
  fee: "10000",
  slots: 1,
  state: "published",
  held: false,
  open: true,
  revision: 1,
  name: "Example",
};
const cs: Campaign[] = [
  base,
  { ...base, id: "held", deadline: "2026-12-22", held: true, open: true },
];
test("Calendar respects roles, cancellations, closed cases and submissions", () => {
  const date = "2026-12-21";
  assert.deepEqual(
    agenda(cs, [deal], true, date).map((e) => e.kind),
    ["deadline", "start", "delivery"],
  );
  assert.deepEqual(
    agenda(cs, [deal], false, date).map((e) => e.kind),
    ["start", "delivery"],
  );
  assert.deepEqual(
    agenda(
      cs,
      [{ ...deal, state: "submitted", submitted: date }],
      false,
      date,
    ).map((e) => e.kind),
    ["review"],
  );
  for (const change of [
    { claim: 4 },
    { approved: date },
    { voided: date },
    { refunded: date },
    { paid: date },
    { state: "cancelled" },
  ])
    assert.equal(agenda([], [{ ...deal, ...change }], false, date).length, 0);
});
test("ICS folds multi-byte text, escapes title, handles year end and reminds once per event", () => {
  const items = agenda([], [deal], false, "2026-12-30");
  const ics = calendar(items, {
    start: "Start",
    deadline: "Deadline",
    review: "Review",
    delivery: "Delivery",
  });
  assert.match(ics, /DTEND;VALUE=DATE:20270101/);
  assert.match(ics, /TRIGGER:-P1D/);
  assert.equal(ics.split("BEGIN:VALARM").length, 2);
  assert.ok(!ics.includes("\r\nX-FAKE"));
  assert.ok(ics.split("\r\n").every((s) => Buffer.byteLength(s) <= 75));
});
test("UTC fallback and daylight saving dates", () => {
  assert.match(
    formatTime("2026-07-01T10:00:00Z", false, "Europe/Berlin"),
    /12:00/,
  );
  assert.match(
    formatTime("2026-01-01T10:00:00Z", false, "Europe/Berlin"),
    /11:00/,
  );
  assert.match(
    formatTime("2026-07-01T10:00:00Z", true, "Bad/Zone"),
    /10:00 UTC/,
  );
});
test("Growth never treats missing samples as zero", () => {
  assert.equal(difference(undefined, 8), null);
  assert.equal(difference(20, undefined), null);
  assert.equal(difference(0, 5), null);
  assert.equal(difference(20, 0), -100);
  assert.equal(difference(80, 100), 25);
});
test("Multilingual campaign tags and sector preferences do not override channel eligibility", () => {
  assert.equal(normalizeTag("İNGİLİZCE"), "en");
  const brief = {
    platform: "Kick",
    country: "TR",
    language: "TR",
    category: "Music",
    minimum: 0,
  } as Brief;
  const p = {
    platform: "Kick",
    country: "Türkiye",
    languages: "Türkçe",
    categories: "Müzik",
    available: "yes",
    industries: "Teknoloji",
  };
  const fit = match(brief, p, p.country, null, {
    industry: "technology",
    fee: "2000",
  });
  assert.equal(fit.score, 100);
  assert.ok(fit.reasons.includes("Industry"));
  assert.equal(
    match(brief, { ...p, platform: "Twitch" }, p.country, null).eligible,
    false,
  );
  assert.equal(
    match(brief, { ...p, industries: "Eğitim" }, p.country, null, {
      industry: "technology",
      fee: "2000",
    }).score < 100,
    true,
  );
});
