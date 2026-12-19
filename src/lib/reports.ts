import { db } from "./db";

export async function businessReport(from: Date, to: Date) {
  const createdAt = { gte: from, lt: to };
  const paid = { createdAt, OR: [{ status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } }, { status: "CANCELLED", refundedAmount: { gt: 0 } }] };
  const [orders, payments, status, lowStock, awaiting, recent, items] = await Promise.all([
    db.order.findMany({ where: paid, select: { id: true, channel: true, total: true, refundedAmount: true, createdAt: true, shiftId: true } }),
    db.payment.groupBy({ by: ["method"], where: { status: "VERIFIED", order: { createdAt } }, _sum: { amount: true } }),
    db.order.groupBy({ by: ["status"], where: { createdAt }, _count: { _all: true } }),
    db.variant.findMany({ where: { stock: { lte: 3 }, product: { active: true, madeToOrder: false } }, include: { product: { select: { title: true } } }, orderBy: { stock: "asc" }, take: 20 }),
    db.order.count({ where: { status: "PAYMENT_SUBMITTED" } }),
    db.order.findMany({ where: { createdAt }, orderBy: { createdAt: "desc" }, take: 15, select: { id: true, number: true, channel: true, status: true, total: true, createdAt: true } }),
    db.orderItem.findMany({ where: { order: paid }, select: { title: true, qty: true, price: true, discount: true } }),
  ]);
  const daily: Record<string, { orders: number; sales: number }> = {};
  const channels: Record<string, number> = {};
  const products: Record<string, { qty: number; sales: number }> = {};
  for (const order of orders) {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(order.createdAt);
    daily[day] ||= { orders: 0, sales: 0 }; daily[day].orders++; daily[day].sales += order.total;
    channels[order.channel] = (channels[order.channel] || 0) + order.total;
  }
  for (const item of items) {
    products[item.title] ||= { qty: 0, sales: 0 };
    products[item.title].qty += item.qty; products[item.title].sales += item.price * item.qty - item.discount;
  }
  return { orderCount: orders.length, gross: orders.reduce((s, o) => s + o.total, 0), refunds: orders.reduce((s, o) => s + o.refundedAmount, 0),
    channels, daily, products: Object.entries(products).sort((a, b) => b[1].qty - a[1].qty).slice(0, 20), payments, status,
    lowStock: lowStock.map(v => ({ id: v.id, title: v.product.title, sku: v.sku, stock: v.stock })), awaiting, recent };
}
