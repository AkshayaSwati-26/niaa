"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import DataTableView from "@/components/admin/DataTableView";
import type { DataColumn } from "@/components/admin/DataTable";
import { permissionsByRole } from "@/lib/permissions";

type StaffRow = { id: string; name: string; email: string; role: string; active: boolean; lastLoginAt: string | null; createdAt: string };
const roles = ["OWNER", "MANAGER", "CASHIER", "CONTENT", "SUPPORT"];

async function update(id: string, body: Record<string, unknown>) {
  const response = await fetch(`/api/admin/staff/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) window.alert(data.error || "Could not update staff member.");
  return response.ok;
}

export default function StaffConsole() {
  const [message, setMessage] = useState("");
  const reload = useRef<() => void>(() => {});
  const onReload = useCallback((callback: () => void) => { reload.current = callback; }, []);
  const columns = useMemo<DataColumn<StaffRow>[]>(() => [
    { key: "name", label: "Name", sortable: true },
    { key: "email", label: "Email", sortable: true },
    { key: "role", label: "Role", sortable: true, render: (row) => <select aria-label={`Role for ${row.name}`} value={row.role} onChange={async (event) => { if (await update(row.id, { role: event.target.value })) reload.current(); }} className="rounded-lg border bg-white px-2 py-1">{roles.map((role) => <option key={role}>{role}</option>)}</select> },
    { key: "active", label: "Status", sortable: true, render: (row) => <button onClick={async () => { if (await update(row.id, { active: !row.active })) reload.current(); }} className="rounded-full border px-3 py-1">{row.active ? "Active · deactivate" : "Inactive · activate"}</button> },
    { key: "lastLoginAt", label: "Last sign in", sortable: true, render: (row) => row.lastLoginAt ? new Date(row.lastLoginAt).toLocaleString() : "Never" },
    { key: "actions", label: "Security", render: (row) => <button onClick={async () => { const password = window.prompt("Enter a new password with at least 12 characters. This ends the staff member’s existing sessions."); if (password && await update(row.id, { password })) reload.current(); }} className="underline underline-offset-4">Reset password</button> },
  ], []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch("/api/admin/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
    const data = await response.json();
    setMessage(response.ok ? `Created ${data.name} (${data.role}). Share their password securely.` : data.error || "Could not create staff member.");
    if (response.ok) { formElement.reset(); reload.current(); }
  }

  return <div className="grid gap-8">
    <div><p className="text-xs uppercase tracking-[.22em] text-[#9A6C3B]">Access control</p><h1 className="mt-2 font-serif text-4xl">Staff and roles</h1><p className="mt-2 max-w-3xl text-sm text-plum/70">Passwords are stored as one-way hashes. Role changes, password resets, and deactivation invalidate existing sign-in sessions.</p></div>
    <form onSubmit={create} className="grid gap-3 rounded-2xl border border-plum/10 bg-white/75 p-5 md:grid-cols-5">
      <input name="name" required minLength={2} maxLength={100} placeholder="Name" className="rounded-lg border bg-pearl px-3 py-2" />
      <input name="email" type="email" required placeholder="Email" className="rounded-lg border bg-pearl px-3 py-2" />
      <input name="password" type="password" minLength={12} required placeholder="Temporary password (12+ chars)" className="rounded-lg border bg-pearl px-3 py-2" />
      <select name="role" className="rounded-lg border bg-pearl px-3 py-2">{roles.map((role) => <option key={role}>{role}</option>)}</select>
      <button className="rounded-lg bg-[#4A1230] px-4 py-2 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orchid">Create staff member</button>
      {message && <p role="status" className="md:col-span-5 text-sm">{message}</p>}
    </form>
    <DataTableView<StaffRow> endpoint="/api/admin/staff" columns={columns} onReload={onReload} />
    <section><h2 className="mb-3 font-serif text-2xl">Permission matrix</h2><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{Object.entries(permissionsByRole).map(([role, permissions]) => <article key={role} className="rounded-xl border border-plum/10 bg-white/70 p-4"><h3 className="text-sm font-semibold tracking-wider">{role}</h3><p className="mt-2 text-xs leading-5 text-plum/70">{permissions.join(" · ")}</p></article>)}</div></section>
  </div>;
}
