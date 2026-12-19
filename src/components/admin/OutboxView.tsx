"use client";
import { useState, useTransition } from "react";
import { resendMessage } from "@/app/admin/integrations/actions";
type Row = { id: string; recipient: string; subject: string; status: string; createdAt: Date; attempts: number };
export default function OutboxView({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial), [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  return <section className="rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Email outbox</h2><p className="text-sm">Recent messages and delivery status.</p>
    <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Subject</th><th>Recipient</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(row => <tr key={row.id} className="border-t"><td className="py-2">{row.subject}</td><td>{row.recipient}</td><td>{row.status}</td><td>{row.status !== "SENT" && <button disabled={pending} className="underline" onClick={() => start(async () => { try { const status = await resendMessage(row.id); setRows(current => current.map(r => r.id === row.id ? { ...r, status } : r)); setMessage(`Delivery status ${status}.`); } catch (e) { setMessage(e instanceof Error ? e.message : "Delivery failed."); } })}>Send</button>}</td></tr>)}</tbody></table></div><p role="status">{message}</p>
  </section>;
}
