import { db } from "./db";

export async function deliverOutbox(id: string) {
  const row = await db.outbox.findUnique({ where: { id } });
  if (!row || row.status === "SENT") return;
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    if (process.env.NODE_ENV === "development") console.log("[outbox]", row.subject, row.html || row.text);
    return;
  }
  const claimed = await db.outbox.updateMany({ where: { id, status: { in: ["PENDING", "FAILED"] } }, data: { status: "SENDING", attempts: { increment: 1 } } });
  if (!claimed.count) return;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": id },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: row.recipient, subject: row.subject, ...(row.html ? { html: row.html } : { text: row.text }) }),
    });
    if (!response.ok) throw new Error("Email delivery failed.");
    await db.outbox.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
  } catch {
    await db.outbox.update({ where: { id }, data: { status: "FAILED" } });
  }
}
