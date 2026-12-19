import QRCode from "qrcode";
import { formatPaise } from "../money";

export function upiPaymentLink(input: { vpa: string; payee: string; amountPaise: number; orderNumber: string; useTransactionReference?: boolean }) {
  if (!/^[\w.-]+@[\w.-]+$/.test(input.vpa) || !input.payee.trim() || !Number.isSafeInteger(input.amountPaise) || input.amountPaise <= 0) throw new Error("Enter a valid UPI ID, payee and amount.");
  const fields: [string, string][] = [["pa", input.vpa], ["pn", input.payee], ["am", formatPaise(input.amountPaise)], ["cu", "INR"], ["tn", `Niaa order ${input.orderNumber}`]];
  if (input.useTransactionReference) fields.push(["tr", input.orderNumber]);
  return `upi://pay?${fields.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}`;
}

export async function upiQrDataUrl(link: string) {
  return QRCode.toDataURL(link, { errorCorrectionLevel: "M", margin: 2, width: 320 });
}

export function validUtr(value: string) {
  return /^\d{12}$/.test(value.trim());
}
