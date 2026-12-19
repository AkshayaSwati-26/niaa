import { upiPaymentLink, upiQrDataUrl } from "./upi";
import { rz } from "../rz";

export type PaymentSettings = {
  upiEnabled: boolean; upiId: string; payeeName: string; upiHoldMinutes: number; upiUseTr: boolean;
  codEnabled: boolean; codFee: number; codMax: number; payAtStoreEnabled: boolean; razorpayEnabled: boolean;
};
export type PaymentOrder = { number: string; total: number };
export type PaymentInstructions = { kind: "upi"; link: string; qr: string; expiresAt: Date } | { kind: "manual"; label: string } | { kind: "gateway"; orderId: string; amount: number; currency: string };
export interface PaymentProvider {
  id: string;
  label: string;
  supportsAutoConfirm: boolean;
  isEnabled(settings: PaymentSettings): boolean;
  createPayment(order: PaymentOrder, settings: PaymentSettings): Promise<PaymentInstructions>;
}

export function razorpayConfigured(env: NodeJS.ProcessEnv = process.env) {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET);
}

export const paymentProviders: PaymentProvider[] = [
  {
    id: "upi_qr", label: "UPI QR", supportsAutoConfirm: false,
    isEnabled: s => s.upiEnabled && Boolean(s.upiId && s.payeeName),
    async createPayment(order, s) {
      const link = upiPaymentLink({ vpa: s.upiId, payee: s.payeeName, amountPaise: order.total * 100, orderNumber: order.number, useTransactionReference: s.upiUseTr });
      return { kind: "upi", link, qr: await upiQrDataUrl(link), expiresAt: new Date(Date.now() + s.upiHoldMinutes * 60000) };
    },
  },
  {
    id: "cod", label: "Cash on delivery", supportsAutoConfirm: false,
    isEnabled: s => s.codEnabled,
    async createPayment(order, s) {
      if (s.codMax > 0 && order.total > s.codMax) throw new Error("Order exceeds the cash on delivery limit.");
      return { kind: "manual", label: "Cash on delivery" };
    },
  },
  {
    id: "pay_at_store", label: "Pay at store", supportsAutoConfirm: false,
    isEnabled: s => s.payAtStoreEnabled,
    async createPayment() { return { kind: "manual", label: "Pay at store" }; },
  },
  {
    id: "razorpay", label: "Pay online (cards, UPI, netbanking)", supportsAutoConfirm: true,
    isEnabled: s => s.razorpayEnabled && razorpayConfigured(),
    async createPayment(order) {
      if (!razorpayConfigured()) throw new Error("Razorpay is not configured.");
      const created = await rz().orders.create({ amount: order.total * 100, currency: "INR" });
      return { kind: "gateway", orderId: created.id, amount: order.total * 100, currency: "INR" };
    },
  },
];

export function enabledPaymentProviders(settings: PaymentSettings) {
  return paymentProviders.filter(provider => provider.isEnabled(settings));
}
