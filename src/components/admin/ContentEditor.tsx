"use client";

import { useState, useTransition } from "react";
import { saveContent } from "@/app/admin/content/actions";
import type { CmsContent, CmsState } from "@/lib/cms";

const labels: Record<CmsContent["sections"][number]["id"], string> = { newArrivals: "New arrivals", bestSellers: "Best sellers", featured: "Featured edit", aari: "Aari artistry" };
const field = "rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2";
export default function ContentEditor({ initial }: { initial: CmsState }) {
  const [state, setState] = useState(initial);
  const [draft, setDraft] = useState(initial.draft);
  const [scheduled, setScheduled] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  function move(index: number, offset: number) {
    const sections = [...draft.sections], target = index + offset;
    if (target < 0 || target >= sections.length) return;
    [sections[index], sections[target]] = [sections[target], sections[index]]; setDraft({ ...draft, sections });
  }
  function save(mode: "draft" | "publish" | "schedule" | "revert") {
    start(async () => {
      try {
        const next = await saveContent(draft, mode, scheduled ? new Date(scheduled).toISOString() : undefined);
        setState(next); setDraft(next.draft); setMessage(mode === "schedule" ? "Publication scheduled." : mode === "publish" ? "Published." : mode === "revert" ? "Previous publication restored." : "Draft saved.");
      } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save content."); }
    });
  }
  return <section className="grid gap-5 rounded-2xl border border-[#4A1230]/15 bg-white p-5 md:p-8">
    <div><p className="text-xs uppercase tracking-widest text-[#865B28]">Website CMS</p><h1 className="font-serif text-4xl">Homepage editor</h1></div>
    <label className="grid gap-2">Hero supporting text<textarea value={draft.heroSub} maxLength={300} onChange={e => setDraft({ ...draft, heroSub: e.target.value })} className={field} /></label>
    <div><h2 className="font-serif text-2xl">Homepage sections</h2><div className="mt-3 grid gap-2">{draft.sections.map((section, i) => <div key={section.id} className="flex items-center gap-3 rounded-lg border border-[#4A1230]/15 p-3">
      <label className="mr-auto flex gap-2"><input type="checkbox" checked={section.enabled} onChange={e => setDraft({ ...draft, sections: draft.sections.map(s => s.id === section.id ? { ...s, enabled: e.target.checked } : s) })} />{labels[section.id]}</label>
      <button aria-label={`Move ${labels[section.id]} up`} disabled={!i} onClick={() => move(i, -1)}>↑</button><button aria-label={`Move ${labels[section.id]} down`} disabled={i === draft.sections.length - 1} onClick={() => move(i, 1)}>↓</button>
    </div>)}</div></div>
    <div className="flex flex-wrap gap-3"><button disabled={pending} className={field} onClick={() => save("draft")}>Save draft</button><button disabled={pending} className="rounded-lg bg-[#4A1230] px-4 py-2 text-white" onClick={() => save("publish")}>Publish</button><button disabled={pending || !state.previous} className={field} onClick={() => save("revert")}>Revert publication</button></div>
    <div className="flex flex-wrap items-end gap-3"><label className="grid gap-2">Publish at your local time<input type="datetime-local" value={scheduled} onChange={e => setScheduled(e.target.value)} className={field} /></label><button disabled={!scheduled || pending} className={field} onClick={() => save("schedule")}>Schedule</button></div>
    {state.scheduledAt && <p>Scheduled for {new Date(state.scheduledAt).toLocaleString()}.</p>}
    <p role="status">{message}</p>
  </section>;
}
