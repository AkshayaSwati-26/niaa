import test from "node:test";
import assert from "node:assert/strict";
import { applyCustomCollection, customDetails } from "../src/lib/custom-orders";

const order = customDetails.parse({ title: "Bridal blouse", stage: "QUOTED", quote: 12000, advance: 2000,
  due: "", artisan: "", measurements: "", reference: "", customerNote: "" });

test("collection updates balance and advances a quoted order", () => {
  const updated = applyCustomCollection(order, 4000);
  assert.equal(updated.advance, 6000);
  assert.equal(updated.stage, "ADVANCE_PAID");
  assert.equal(order.advance, 2000);
});

test("final collection preserves production stage", () => {
  const updated = applyCustomCollection({ ...order, stage: "READY" }, 10000);
  assert.equal(updated.advance, updated.quote);
  assert.equal(updated.stage, "READY");
});

test("collection rejects overpayment and invalid amounts", () => {
  for (const amount of [0, -1, 10001, 1.5, NaN]) assert.throws(() => applyCustomCollection(order, amount));
});
