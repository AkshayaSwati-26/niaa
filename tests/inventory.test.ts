import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../src/lib/db";
import { InsufficientStock, moveStock, reserveStock } from "../src/lib/inventory";

test("parallel reservations cannot oversell a variant", async () => {
  const key = randomUUID();
  const product = await db.product.create({ data: {
    slug: `inventory-test-${key}`, title: "Inventory test", description: "Temporary test fixture", category: "test", price: 1,
    variants: { create: { sku: `test-${key}`, size: "M", stock: 0 } },
  }, include: { variants: true } });
  const variantId = product.variants[0].id;
  const orderIds: string[] = [];
  try {
    await db.$transaction(tx => moveStock(tx, { variantId, delta: 7, reason: "OPENING", reference: key }));
    const settled = await Promise.allSettled(Array.from({ length: 20 }, async (_, index) => {
      try {
        const id = await db.$transaction(async tx => {
          const order = await tx.order.create({ data: { number: `${key}-${index}`, customer: "Test", phone: "0000000000", address: "Test address", subtotal: 1, total: 1 } });
          await reserveStock(tx, order.id, [{ variantId, qty: 1 }], new Date(Date.now() + 60000));
          return order.id;
        }, { maxWait: 30000, timeout: 30000 });
        orderIds.push(id);
        return true;
      } catch (error) {
        if (error instanceof InsufficientStock) return false;
        throw error;
      }
    }));
    const failed = settled.find(result => result.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
    assert.equal(settled.filter(result => result.status === "fulfilled" && result.value).length, 7);
    assert.equal((await db.variant.findUniqueOrThrow({ where: { id: variantId } })).stock, 0);
    assert.equal(await db.stockReservation.count({ where: { variantId, status: "HELD" } }), 7);
    const ledger = await db.stockMovement.aggregate({ where: { variantId }, _sum: { delta: true } });
    assert.equal(ledger._sum.delta, 0);
  } finally {
    await db.stockReservation.deleteMany({ where: { variantId } });
    await db.order.deleteMany({ where: { id: { in: orderIds } } });
    await db.stockMovement.deleteMany({ where: { variantId } });
    await db.product.delete({ where: { id: product.id } });
    await db.$disconnect();
  }
});
