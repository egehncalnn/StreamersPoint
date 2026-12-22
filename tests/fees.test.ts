import test from "node:test";
import assert from "node:assert/strict";
import { splitUSD } from "../src/lib/fees";
test("Basis points preserve gross and never round the fee up", () => {
  assert.deepEqual(splitUSD("12015", 1000), {
    gross: 12015n,
    fee: 1201n,
    net: 10814n,
  });
  for (const v of [1n, 99n, 99999999999n])
    for (const r of [0, 1, 750, 9999, 10000]) {
      const s = splitUSD(v, r);
      assert.equal(s.net + s.fee, v);
      assert.ok(s.net >= 0n);
    }
  for (const r of [-1, 10001, 1.5]) assert.throws(() => splitUSD(100, r));
});
