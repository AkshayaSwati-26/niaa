export type ReturnItem = { id: string; qty: number; price: number; discount?: number };
export type ReturnEntry = { creditNote: string; amount: number; items: { id: string; qty: number }[]; reason: string; restock: boolean; staffId: string; createdAt: string; method?: "cash" | "upi" | "card" | "other" };

/** Refund merchandise proportionally after discounts. Shipping is included on the final return. */
export function quotePosReturn(order: { subtotal: number; discount: number; total: number; refundedAmount: number; items: ReturnItem[] }, history: ReturnEntry[], requested: { id: string; qty: number }[]) {
  if (!requested.length || new Set(requested.map(i => i.id)).size !== requested.length) throw new Error("Select distinct items to return.");
  const returned = new Map<string, number>();
  for (const entry of history) for (const item of entry.items) returned.set(item.id, (returned.get(item.id) || 0) + item.qty);
  for (const item of requested) {
    const original = order.items.find(i => i.id === item.id);
    if (!original || !Number.isSafeInteger(item.qty) || item.qty < 1 || item.qty > original.qty - (returned.get(item.id) || 0)) throw new Error("Return quantity exceeds the available quantity.");
    returned.set(item.id, (returned.get(item.id) || 0) + item.qty);
  }
  const complete = order.items.every(item => (returned.get(item.id) || 0) === item.qty);
  const lineDiscounts = order.items.reduce((sum, item) => sum + (item.discount || 0), 0);
  const merchandiseBase = order.subtotal - lineDiscounts;
  const returnedBase = order.items.reduce((sum, item) =>
    sum + (item.price * item.qty - (item.discount || 0)) * (returned.get(item.id) || 0) / item.qty, 0);
  const target = complete ? order.total : merchandiseBase > 0
    ? Math.round(Math.max(0, order.subtotal - order.discount) * returnedBase / merchandiseBase) : 0;
  const amount = target - order.refundedAmount;
  if (!Number.isSafeInteger(amount) || amount <= 0 || target > order.total) throw new Error("This selection has no refundable value.");
  return { amount, complete, returned: Object.fromEntries(returned) };
}
