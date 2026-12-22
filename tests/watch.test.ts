import test from "node:test";
import assert from "node:assert/strict";
import { transition, probe } from "../scripts/watch.mjs";
test("Alert once after two failures and once on recovery", () => {
  let state = transition({}, "kick");
  assert.equal(state.notify, false);
  state = transition(state, "kick");
  assert.equal(state.notify, true);
  state = transition(state, "kick");
  assert.equal(state.notify, false);
  state = transition(state, "ok");
  assert.equal(state.notify, true);
  assert.equal(transition(state, "ok").notify, false);
});
test("Independent site and worker checks", async () => {
  const root = "https://example.test";
  const healthy = () =>
    Response.json({ service: "StreamersPoint", ready: true });
  assert.equal(await probe(root, async () => healthy()), "ok");
  assert.equal(
    await probe(root, async () => {
      throw Error();
    }),
    "site",
  );
  assert.equal(
    await probe(root, async (url) =>
      String(url).endsWith("kick")
        ? Response.json({ ready: false }, { status: 503 })
        : healthy(),
    ),
    "kick",
  );
});
