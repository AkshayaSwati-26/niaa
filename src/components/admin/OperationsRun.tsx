"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { runOperationsNow } from "@/app/admin/integrations/actions";

export default function OperationsRun() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  return <section className="rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Scheduled operations</h2>
    <p className="mt-2 text-sm">Runs reservation expiry, order reminders, shipment updates and up to 50 pending email deliveries.</p>
    <button className="mt-3 rounded-lg bg-[#4A1230] px-4 py-2 text-white disabled:opacity-40" disabled={pending} onClick={() => {
      if (!window.confirm("Run operations now? Configured email and shipping services may be contacted.")) return;
      start(async () => { try { const r = await runOperationsNow(); setMessage(`Expired ${r.expired}, reminders ${r.reminded}, shipments updated ${r.synced}, outbox attempts ${r.attempted}.`); router.refresh(); }
        catch (error) { setMessage(error instanceof Error ? error.message : "Operations could not finish."); } });
    }}>Run now</button><p role="status" className="mt-2 text-sm">{message}</p>
  </section>;
}
