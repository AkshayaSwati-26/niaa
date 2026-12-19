import test from "node:test";
import assert from "node:assert/strict";
import { calculateCoupon, couponListSchema } from "../src/lib/coupons";

const coupon = { code: "NIAA10", kind: "percent" as const, value: 10, minimum: 1000, active: true, expires: "2027-01-31" };
test("coupon discounts use whole rupees and respect minimum and expiry", () => {
  assert.equal(calculateCoupon([coupon], " niaa10 ", 1555, "2027-01-01"), 155);
  assert.throws(() => calculateCoupon([coupon], coupon.code, 999, "2027-01-01"));
  assert.throws(() => calculateCoupon([coupon], coupon.code, 2000, "2027-02-01"));
  assert.equal(calculateCoupon([{ ...coupon, kind: "fixed", value: 5000 }], coupon.code, 2000, "2027-01-01"), 2000);
});
test("coupon catalog rejects duplicate codes and oversized percentages", () => {
  assert.equal(couponListSchema.safeParse([coupon, coupon]).success, false);
  assert.equal(couponListSchema.safeParse([{ ...coupon, value: 101 }]).success, false);
});
