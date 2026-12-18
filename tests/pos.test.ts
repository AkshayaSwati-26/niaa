import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../src/lib/db";
import { moveStock } from "../src/lib/inventory";
import { openShift, createPosSale, closeShift } from "../src/lib/pos";

test("POS split sale completes once and reconciles shift cash", async () => {
  const key = randomUUID();
  const product = await db.product.create({ data: { slug: `pos-test-${key}`, title: "POS test", description: "Temporary fixture", category: "test", price: 100, variants: { create: { sku: key, size: "M" } } }, include: { variants: true } });
  const variantId = product.variants[0].id;
  const shift = await openShift(key, 100);
  try {
    await db.$transaction(tx => moveStock(tx, { variantId, delta: 2, reason: "OPENING" }));
    const input = { shiftId: shift.id, saleKey: key, lines: [{ variantId, qty: 1 }], tenders: [{ provider: "cash", method: "cash", amount: 60 }, { provider: "upi_qr", method: "upi", reference: key, amount: 40 }] };
    const [first, second] = await Promise.all([createPosSale(input), createPosSale(input)]);
    assert.equal(first.id, second.id);
    assert.ok(first.invoiceNumber);
    assert.equal(await db.payment.count({ where: { orderId: first.id } }), 2);
    assert.equal((await db.variant.findUniqueOrThrow({ where: { id: variantId } })).stock, 1);
    const report = await closeShift(shift.id, 160);
    assert.equal(report.expectedCash, 160);
    assert.equal(report.totals.upi, 40);
  } finally {
    const orders = await db.order.findMany({ where: { saleKey: key }, select: { id: true } });
    const ids = orders.map(o => o.id);
    await db.payment.deleteMany({ where: { orderId: { in: ids } } });
    await db.outbox.deleteMany({ where: { dedupeKey: { in: ids.map(id => `paid:${id}:owner`) } } });
    await db.order.deleteMany({ where: { id: { in: ids } } });
    await db.stockMovement.deleteMany({ where: { variantId } });
    await db.product.delete({ where: { id: product.id } });
    await db.posShift.delete({ where: { id: shift.id } });
    await db.$disconnect();
  }
});
