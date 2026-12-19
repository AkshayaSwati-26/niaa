import { db } from "./db";
import { rz } from "./rz";
import { completePayment } from "./payments/complete";

export async function markPaid(rzpOrderId: string, paymentId: string) {
  const order = await db.order.findUnique({ where: { rzpOrderId }, select: { id: true, total: true } });
  if (!order) return null;
  const result = await completePayment({ orderId: order.id, provider: "razorpay", method: "online", reference: paymentId, amount: order.total });
  if (result.fresh) {
    try {
      const method = String((await rz().payments.fetch(paymentId)).method);
      await db.$transaction([
        db.order.update({ where: { id: order.id }, data: { paymentMethod: method } }),
        db.payment.updateMany({ where: { provider: "razorpay", reference: paymentId }, data: { method } }),
      ]);
    } catch { /* The provider method is optional. */ }
  }
  return result.order;
}
