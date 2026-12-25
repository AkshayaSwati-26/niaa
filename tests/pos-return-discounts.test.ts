import test from "node:test";
import assert from "node:assert/strict";
import { quotePosReturn } from "../src/lib/pos-returns";

test("returns respect individual line discounts and shared bill discounts", () => {
  const order = { subtotal: 2000, discount: 650, total: 1350, refundedAmount: 0,
    items: [{ id: "a", qty: 1, price: 1000, discount: 500 }, { id: "b", qty: 1, price: 1000, discount: 0 }] };
  assert.equal(quotePosReturn(order, [], [{ id: "a", qty: 1 }]).amount, 450);
  assert.equal(quotePosReturn(order, [], [{ id: "b", qty: 1 }]).amount, 900);
});
