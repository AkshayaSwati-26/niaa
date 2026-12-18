import test from "node:test";
import assert from "node:assert/strict";
import { toPaise, formatPaise, divideRounded } from "../src/lib/money";
import { financialYear, inclusiveGst } from "../src/lib/gst";

test("money converts decimal amounts without floating point rounding", () => {
  assert.equal(toPaise("123.45"), 12345);
  assert.equal(toPaise("-0.05"), -5);
  assert.equal(formatPaise(12345), "123.45");
  assert.equal(divideRounded(5, 2), 3);
  assert.throws(() => toPaise("1.234"));
});

test("inclusive GST preserves the total and uses the place of supply", () => {
  assert.deepEqual(inclusiveGst(11800, "18", "TN", "TN"), { taxable: 10000, cgst: 900, sgst: 900, igst: 0, total: 11800 });
  assert.deepEqual(inclusiveGst(11800, "18", "TN", "KA"), { taxable: 10000, cgst: 0, sgst: 0, igst: 1800, total: 11800 });
  const odd = inclusiveGst(101, "5", "TN", "TN");
  assert.equal(odd.taxable + odd.cgst + odd.sgst, 101);
});

test("Indian financial year changes at midnight in Kolkata", () => {
  assert.equal(financialYear(new Date("2026-03-31T18:29:59Z")), "2025-26");
  assert.equal(financialYear(new Date("2026-03-31T18:30:00Z")), "2026-27");
});
