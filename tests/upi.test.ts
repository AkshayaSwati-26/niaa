import test from "node:test";
import assert from "node:assert/strict";
import { upiPaymentLink, validUtr } from "../src/lib/payments/upi";

test("UPI links encode names, format amounts and optionally include a reference", () => {
  const input = { vpa: "niaa@bank", payee: "Niaa Boutique", amountPaise: 123450, orderNumber: "NB123" };
  const link = upiPaymentLink(input);
  assert.match(link, /pn=Niaa%20Boutique/);
  assert.match(link, /am=1234\.50/);
  assert.doesNotMatch(link, /[?&]tr=/);
  assert.match(upiPaymentLink({ ...input, useTransactionReference: true }), /tr=NB123/);
  assert.throws(() => upiPaymentLink({ ...input, amountPaise: 0 }));
  assert.equal(validUtr("123456789012"), true);
  assert.equal(validUtr("12345678901"), false);
});
