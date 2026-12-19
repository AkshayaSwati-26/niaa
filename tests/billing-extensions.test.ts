import test from "node:test";
import assert from "node:assert/strict";
import { quotePosReturn } from "../src/lib/pos-returns";
import { makeTaxInvoice, creditTaxSnapshot } from "../src/lib/tax-invoice";
import { makeUpiInstructions } from "../src/lib/upi-orders";
import { defaultPaymentSettings } from "../src/lib/payment-settings";
import { checkoutTotals } from "../src/lib/checkout-totals";

test("partial returns allocate discounts and final return includes shipping", () => {
  const order = { subtotal: 3000, discount: 300, total: 2799, refundedAmount: 0, items: [{ id: "a", price: 1000, qty: 2 }, { id: "b", price: 1000, qty: 1 }] };
  const first = quotePosReturn(order, [], [{ id: "a", qty: 1 }]);
  assert.equal(first.amount, 900);
  const history = [{ creditNote: "C", amount: 900, items: [{ id: "a", qty: 1 }], reason: "Fit", restock: true, staffId: "staff", createdAt: "" }];
  assert.throws(() => quotePosReturn({ ...order, refundedAmount: 900 }, history, [{ id: "a", qty: 2 }]));
  const last = quotePosReturn({ ...order, refundedAmount: 900 }, history, [{ id: "a", qty: 1 }, { id: "b", qty: 1 }]);
  assert.equal(last.amount, 1899); assert.equal(last.complete, true);
});
test("tax snapshots allocate discounts and split local and interstate tax", () => {
  const env = { BUSINESS_NAME: "Niaa", BUSINESS_ADDRESS: "Chennai", GSTIN: "33ABCDE1234F1Z5", BUSINESS_GST_STATE: "Tamil Nadu", GST_SHIPPING_RATE: "5", GST_SHIPPING_HSN: "9965" };
  const input = { items: [{ title: "Blouse", size: "M", qty: 2, price: 1050, hsn: "6206", rate: 5 }], subtotal: 2100, discount: 100, shipping: 105, issuedAt: new Date("2026-12-20T00:00:00Z") };
  const local = makeTaxInvoice({ ...input, supply: { code: "33", name: "Tamil Nadu" } }, env);
  assert.deepEqual(local.missing, []);
  assert.equal(local.lines.reduce((n, l) => n + l.gross, 0), 210500);
  assert.equal(local.lines.reduce((n, l) => n + l.taxable + l.cgst + l.sgst + l.igst, 0), 210500);
  assert.equal(local.lines[0].igst, 0);
  const interstate = makeTaxInvoice({ ...input, supply: { code: "29", name: "Karnataka" } }, env);
  assert.ok(interstate.lines[0].igst > 0); assert.equal(interstate.lines[0].cgst, 0);
  assert.ok(makeTaxInvoice(input, {}).missing.length);
});
test("UPI instructions retain the configured payment window", () => {
  const settings = { ...defaultPaymentSettings, upiEnabled: true, upiId: "shop@upi", payeeName: "Niaa", upiHoldMinutes: 15 };
  const info = makeUpiInstructions(settings, 1000, "NB123", new Date("2026-12-20T00:00:00Z"));
  assert.equal(info.expiresAt, "2026-12-20T00:15:00.000Z");
  assert.throws(() => makeUpiInstructions(defaultPaymentSettings, 1000, "NB123"));
});
test("credit notes retain original tax rates and balance to the refund", () => {
  const env = { BUSINESS_NAME: "Niaa", BUSINESS_ADDRESS: "Chennai", GSTIN: "33ABCDE1234F1Z5", BUSINESS_GST_STATE: "Tamil Nadu" };
  const original = makeTaxInvoice({ items: [{ id: "a", title: "Blouse", size: "M", qty: 2, price: 1050, hsn: "6206", rate: 5 }], subtotal: 2100, discount: 0, shipping: 0, supply: { code: "33", name: "Tamil Nadu" }, issuedAt: new Date() }, env);
  const credit = creditTaxSnapshot(original, [{ id: "a", qty: 1 }], false, 1050, new Date());
  assert.deepEqual(credit.missing, []);
  assert.equal(credit.lines[0].gross, 105000);
  assert.equal(credit.lines[0].taxable + credit.lines[0].cgst + credit.lines[0].sgst + credit.lines[0].igst, 105000);
});
test("checkout totals include delivery and collection fees", () => {
  const settings = { ...defaultPaymentSettings, codFee: 50, codMax: 3000 };
  const env = { FREE_SHIPPING_ABOVE: "5000", FLAT_SHIPPING: "99" };
  assert.equal(checkoutTotals(1000, 100, "cod", settings, env).total, 1049);
  assert.equal(checkoutTotals(1000, 100, "pay_at_store", settings, env).total, 900);
  assert.throws(() => checkoutTotals(4000, 0, "cod", settings, env));
});
