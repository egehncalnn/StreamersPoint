import assert from "node:assert/strict";
import test from "node:test";
import { trust } from "../src/lib/indicators";
test("Ratings require three independent brands and valid values", () => {
  assert.equal(trust(5, 2, 20), null);
  assert.equal(trust(4.5, 3, 3), 90);
  assert.equal(trust(6, 4, 5), null);
  assert.equal(trust(NaN, 4, 5), null);
});
