import { NextResponse } from "next/server";
import { readPaymentSettings } from "@/lib/payment-settings";
import { razorpayConfigured } from "@/lib/payments/providers";
export const dynamic = "force-dynamic";
export async function GET() {
  const settings = await readPaymentSettings();
  return NextResponse.json({ upi: settings.upiEnabled && Boolean(settings.upiId && settings.payeeName), razorpay: settings.razorpayEnabled && razorpayConfigured(), cod: settings.codEnabled, store: settings.payAtStoreEnabled });
}
