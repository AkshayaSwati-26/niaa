"use client";

import DataTableView from "@/components/admin/DataTableView";
import type { DataColumn } from "@/components/admin/DataTable";

type Entry = { id: string; action: string; entity: string; entityId: string | null; staff: { name: string; email: string } | null; ip: string | null; createdAt: string; before: unknown; after: unknown };
const columns: DataColumn<Entry>[] = [
  { key: "createdAt", label: "Time", sortable: true, render: (row) => new Date(row.createdAt).toLocaleString() },
  { key: "staff", label: "Staff", sortable: false, render: (row) => row.staff ? <span>{row.staff.name}<small className="block text-plum/60">{row.staff.email}</small></span> : "Former staff" },
  { key: "action", label: "Action", sortable: true },
  { key: "entity", label: "Record", sortable: true, render: (row) => <span>{row.entity}{row.entityId ? <small className="block text-plum/60">{row.entityId}</small> : null}</span> },
  { key: "after", label: "Changed fields", sortable: false, render: (row) => Array.isArray((row.after as any)?.changedFields) ? (row.after as any).changedFields.join(", ") || "—" : "—" },
  { key: "ip", label: "IP", sortable: false },
];

export default function AuditViewer() {
  return <div className="grid gap-6"><header><p className="text-xs uppercase tracking-[.22em] text-[#9A6C3B]">Security history</p><h1 className="mt-2 font-serif text-4xl">Audit log</h1><p className="mt-2 text-sm text-plum/70">Read-only history of staff sign-ins and successful admin changes.</p></header><DataTableView<Entry> endpoint="/api/admin/audit" columns={columns} /></div>;
}
