import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../src/lib/db";
import { moveStock, reserveStock } from "../src/lib/inventory";
import { completePayment } from "../src/lib/payments/complete";
import { canTransition } from "../src/lib/orderState";

test("order transitions keep verification and fulfilment in order", () => {
  assert.equal(canTransition("PAYMENT_SUBMITTED", "EXPIRED"), false);
  assert.equal(canTransition("PAID", "PROCESSING"), true);
  assert.equal(canTransition("PENDING_PAYMENT", "DELIVERED"), false);
});

test("parallel payment completion creates one invoice, payment and message", async () => {
  const key = randomUUID();
  const oldKey = process.env.RESEND_API_KEY, oldOwner = process.env.OWNER_EMAIL;
  delete process.env.RESEND_API_KEY; delete process.env.OWNER_EMAIL;
  const product = await db.product.create({ data: { slug: `payment-test-${key}`, title: "Payment test", description: "Temporary fixture", category: "test", price: 100, variants: { create: { sku: key, size: "M" } } }, include: { variants: true } });
  const variantId = product.variants[0].id;
  let orderId: string | undefined;
  try {
    orderId = await db.$transaction(async tx => {
      await moveStock(tx, { variantId, delta: 1, reason: "OPENING", reference: key });
      const order = await tx.order.create({ data: { number: key, customer: "Test", phone: "0000000000", email: "test@example.invalid", address: "Test", subtotal: 100, total: 100, status: "PENDING_PAYMENT", items: { create: { variantId, title: "Payment test", size: "M", price: 100, qty: 1 } } } });
      await reserveStock(tx, order.id, [{ variantId, qty: 1 }], new Date(Date.now() + 60000));
      return order.id;
    });
    const results = await Promise.all(Array.from({ length: 4 }, () => completePayment({ orderId: orderId!, provider: "upi_qr", method: "upi", reference: key, amount: 100 })));
    assert.equal(results.filter(r => r.fresh).length, 1);
    const order = await db.order.findUniqueOrThrow({ where: { id: orderId } });
    assert.ok(order.invoiceNumber);
    assert.equal(await db.payment.count({ where: { orderId } }), 1);
    assert.equal(await db.outbox.count({ where: { dedupeKey: `paid:${orderId}:customer` } }), 1);
    assert.equal((await db.variant.findUniqueOrThrow({ where: { id: variantId } })).stock, 0);
  } finally {
    if (orderId) {
      await db.payment.deleteMany({ where: { orderId } });
      await db.outbox.deleteMany({ where: { dedupeKey: `paid:${orderId}:customer` } });
      await db.order.delete({ where: { id: orderId } });
    }
    await db.stockMovement.deleteMany({ where: { variantId } });
    await db.product.delete({ where: { id: product.id } });
    if (oldKey === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = oldKey;
    if (oldOwner === undefined) delete process.env.OWNER_EMAIL; else process.env.OWNER_EMAIL = oldOwner;
    await db.$disconnect();
  }
});
