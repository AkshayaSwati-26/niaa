import { notFound, redirect } from "next/navigation";
import Frame from "@/components/Frame";
import UpiPayment from "@/components/UpiPayment";
import { userId } from "@/lib/auth";
import { db } from "@/lib/db";
import { upiPaymentLink, upiQrDataUrl } from "@/lib/payments/upi";
import type { UpiOrderInstructions } from "@/lib/upi-orders";
export const dynamic = "force-dynamic";
export default async function PayPage({ params }: { params: { orderNumber: string } }) {
  const customer = userId();
  if (!customer) redirect("/account");
  const order = await db.order.findFirst({ where: { number: params.orderNumber, userId: customer } });
  if (!order) notFound();
  const record = await db.setting.findUnique({ where: { key: `upi.order.${order.id}` } });
  if (!record) notFound();
  const info = JSON.parse(record.value) as UpiOrderInstructions;
  const link = upiPaymentLink({ vpa: info.vpa, payee: info.payee, amountPaise: order.total * 100, orderNumber: order.number, useTransactionReference: info.useTr });
  const qr = order.status === "PENDING_PAYMENT" && Date.parse(info.expiresAt) > Date.now() ? await upiQrDataUrl(link) : "";
  return <Frame><main className="mx-auto max-w-xl px-5 py-16"><UpiPayment orderNumber={order.number} total={order.total} status={order.status} expiresAt={info.expiresAt} link={link} qr={qr} /></main></Frame>;
}
