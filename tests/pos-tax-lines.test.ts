import test from "node:test";
import assert from "node:assert/strict";
import { makeTaxInvoice } from "../src/lib/tax-invoice";

const env = { BUSINESS_NAME: "Niaa", BUSINESS_ADDRESS: "Chennai", GSTIN: "33ABCDE1234F1Z5", BUSINESS_GST_STATE: "Tamil Nadu" };
const items = [
  { title: "Blouse", size: "M", qty: 1, price: 1050, discount: 105, hsn: "6206", rate: 5 },
  { title: "Saree", size: "", qty: 1, price: 1120, discount: 0, hsn: "5007", rate: 12 },
];

test("line discounts precede proportional bill discounts and GST", () => {
  const snapshot = makeTaxInvoice({ items, subtotal: 2170, discount: 205, shipping: 0,
    supply: { code: "33", name: "Tamil Nadu" }, issuedAt: new Date() }, env);
  assert.deepEqual(snapshot.missing, []);
  assert.equal(snapshot.lines.reduce((n, l) => n + l.gross, 0), 196500);
  assert.ok(snapshot.lines[0].gross < 94500);
  for (const line of snapshot.lines) assert.equal(line.taxable + line.cgst + line.sgst + line.igst, line.gross);
  assert.ok(snapshot.lines.every(l => l.igst === 0));
});

test("interstate line tax and invalid discount totals", () => {
  const input = { items, subtotal: 2170, discount: 105, shipping: 0,
    supply: { code: "29", name: "Karnataka" }, issuedAt: new Date() };
  const snapshot = makeTaxInvoice(input, env);
  assert.ok(snapshot.lines.every(l => l.igst > 0 && l.cgst === 0 && l.sgst === 0));
  assert.throws(() => makeTaxInvoice({ ...input, discount: 100 }, env));
});
