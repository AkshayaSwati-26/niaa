const transitions: Record<string, readonly string[]> = {
  PENDING: ["PAID", "CANCELLED", "EXPIRED"],
  PENDING_PAYMENT: ["PAYMENT_SUBMITTED", "PAID", "CANCELLED", "EXPIRED"],
  PAYMENT_SUBMITTED: ["PAID", "PENDING_PAYMENT", "CANCELLED"],
  EXPIRED: ["PAID", "CANCELLED"],
  PAID: ["PROCESSING", "REFUNDED"],
  PROCESSING: ["SHIPPED", "REFUNDED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [], REFUNDED: [],
};

export function canTransition(from: string, to: string) {
  return transitions[from]?.includes(to) ?? false;
}
