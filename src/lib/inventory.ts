import type { Prisma } from "@prisma/client";

export class InsufficientStock extends Error {
  constructor(public readonly variantId: string) {
    super("There is insufficient stock for this variant.");
  }
}

/** Call inside a transaction so the balance and ledger are committed together. */
export async function moveStock(tx: Prisma.TransactionClient, input: {
  variantId: string; delta: number; reason: string; reference?: string; staffId?: string; expectedStock?: number;
}) {
  if (!Number.isSafeInteger(input.delta) || input.delta === 0) throw new Error("Stock change must be a nonzero integer.");
  const { expectedStock, ...movement } = input;
  const changed = await tx.variant.updateMany({
    where: { id: input.variantId, ...(expectedStock !== undefined ? { stock: expectedStock } : input.delta < 0 ? { stock: { gte: -input.delta } } : {}) },
    data: { stock: { increment: input.delta } },
  });
  if (!changed.count) throw new InsufficientStock(input.variantId);
  const variant = await tx.variant.findUniqueOrThrow({ where: { id: input.variantId }, select: { stock: true } });
  await tx.stockMovement.create({ data: { ...movement, balance: variant.stock } });
  return variant.stock;
}

export async function inventoryValuation(tx: Prisma.TransactionClient) {
  const variants = await tx.variant.findMany({ select: { stock: true, cost: true, product: { select: { madeToOrder: true } } } });
  return variants.reduce((sum, variant) => variant.product.madeToOrder ? sum : sum + variant.stock * variant.cost, 0);
}

export async function reserveStock(tx: Prisma.TransactionClient, orderId: string, lines: { variantId: string; qty: number }[], expiresAt: Date) {
  const quantities = new Map<string, number>();
  for (const line of lines) {
    if (!Number.isSafeInteger(line.qty) || line.qty <= 0) throw new Error("Invalid quantity.");
    quantities.set(line.variantId, (quantities.get(line.variantId) ?? 0) + line.qty);
  }
  for (const [variantId, qty] of [...quantities].sort(([a], [b]) => a.localeCompare(b))) {
    const variant = await tx.variant.findUniqueOrThrow({ where: { id: variantId }, include: { product: true } });
    if (variant.product.madeToOrder) continue;
    await moveStock(tx, { variantId, delta: -qty, reason: "HOLD", reference: orderId });
    await tx.stockReservation.create({ data: { orderId, variantId, qty, expiresAt } });
  }
}

export async function expireReservations() {
  const { db } = await import("./db");
  const expired = await db.stockReservation.findMany({ where: { status: "HELD", expiresAt: { lte: new Date() } }, select: { orderId: true }, distinct: ["orderId"] });
  let count = 0;
  for (const { orderId } of expired) {
    await db.$transaction(async tx => {
      const claimed = await tx.order.updateMany({ where: { id: orderId, status: { in: ["PENDING", "PENDING_PAYMENT", "AWAITING_COLLECTION"] } }, data: { status: "EXPIRED" } });
      if (!claimed.count) return;
      const holds = await tx.stockReservation.findMany({ where: { orderId, status: "HELD" } });
      for (const hold of holds) {
        await moveStock(tx, { variantId: hold.variantId, delta: hold.qty, reason: "RELEASE", reference: orderId });
        await tx.stockReservation.update({ where: { id: hold.id }, data: { status: "RELEASED" } });
      }
      count++;
    });
  }
  return count;
}
