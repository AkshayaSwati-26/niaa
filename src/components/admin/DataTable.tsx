"use client";

import { useEffect, useMemo, useState } from "react";

export type DataColumn<T> = { key: string; label: string; sortable?: boolean; render?: (row: T) => React.ReactNode };
type Props<T extends { id: string }> = {
  rows: T[];
  columns: DataColumn<T>[];
  total: number;
  page: number;
  pageSize: number;
  search: string;
  onQuery: (query: { page: number; pageSize: number; search: string; sort: string; direction: "asc" | "desc" }) => void;
  bulkActions?: { label: string; run: (ids: string[]) => void }[];
};

export default function DataTable<T extends { id: string }>({ rows, columns, total, page, pageSize, search, onQuery, bulkActions = [] }: Props<T>) {
  const [selected, setSelected] = useState<string[]>([]);
  const [visible, setVisible] = useState(columns.map((column) => column.key));
  const [sort, setSort] = useState("");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [savedView, setSavedView] = useState("");
  const pages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    try {
      const stored = localStorage.getItem("niaa-admin-table-view");
      if (stored) setVisible(JSON.parse(stored));
    } catch { /* saved view is optional */ }
  }, []);

  const activeColumns = useMemo(() => columns.filter((column) => visible.includes(column.key)), [columns, visible]);
  function updateSort(key: string) {
    const nextDirection = sort === key && direction === "asc" ? "desc" : "asc";
    setSort(key); setDirection(nextDirection);
    onQuery({ page: 1, pageSize, search, sort: key, direction: nextDirection });
  }
  function saveView() {
    try { localStorage.setItem("niaa-admin-table-view", JSON.stringify(visible)); setSavedView("View saved on this device."); }
    catch { setSavedView("Could not save this view."); }
  }
  function exportCsv() {
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const lines = [activeColumns.map((column) => escape(column.label)).join(","), ...rows.map((row) => activeColumns.map((column) => escape((row as any)[column.key])).join(","))];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    link.download = "niaa-admin-export.csv"; link.click(); URL.revokeObjectURL(link.href);
  }

  return <section className="overflow-hidden rounded-2xl border border-plum/15 bg-white/75 shadow-sm">
    <div className="flex flex-wrap items-end gap-3 border-b border-plum/10 p-4">
      <label className="grid min-w-48 flex-1 gap-1 text-xs font-medium text-plum/70">Search
        <input value={search} onChange={(event) => onQuery({ page: 1, pageSize, search: event.target.value, sort, direction })} className="rounded-lg border border-plum/20 bg-pearl px-3 py-2 text-sm text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid" />
      </label>
      <label className="grid gap-1 text-xs font-medium text-plum/70">Rows
        <select value={pageSize} onChange={(event) => onQuery({ page: 1, pageSize: Number(event.target.value), search, sort, direction })} className="rounded-lg border border-plum/20 bg-pearl px-3 py-2 text-sm text-plum"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option></select>
      </label>
      <details className="relative text-sm"><summary className="cursor-pointer rounded-lg border border-plum/20 px-3 py-2">Columns</summary><div className="absolute right-0 z-10 mt-1 grid min-w-44 gap-2 rounded-xl border bg-white p-3 shadow-xl">{columns.map((column) => <label key={column.key} className="flex gap-2"><input type="checkbox" checked={visible.includes(column.key)} onChange={() => setVisible((current) => current.includes(column.key) ? current.filter((key) => key !== column.key) : [...current, column.key])} />{column.label}</label>)}<button onClick={saveView} className="text-left text-orchid">Save view</button>{savedView && <span role="status" className="text-xs">{savedView}</span>}</div></details>
      <button onClick={exportCsv} className="rounded-lg border border-plum/20 px-3 py-2 text-sm">Export page CSV</button>
      {selected.length > 0 && bulkActions.map((action) => <button key={action.label} onClick={() => action.run(selected)} className="rounded-lg border border-orchid/40 px-3 py-2 text-sm">{action.label} ({selected.length})</button>)}
    </div>
    <div className="overflow-x-auto"><table className="w-full min-w-[640px] border-collapse text-left text-sm">
      <thead className="bg-pearl/80 text-xs uppercase tracking-wider text-plum/70"><tr><th className="w-10 p-3"><input aria-label="Select all rows" type="checkbox" checked={rows.length > 0 && rows.every((row) => selected.includes(row.id))} onChange={(event) => setSelected(event.target.checked ? [...new Set([...selected, ...rows.map((row) => row.id)])] : selected.filter((id) => !rows.some((row) => row.id === id)))} /></th>{activeColumns.map((column) => <th key={column.key} className="p-3">{column.sortable ? <button onClick={() => updateSort(column.key)} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">{column.label}{sort === column.key ? direction === "asc" ? " ↑" : " ↓" : ""}</button> : column.label}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id} className="border-t border-plum/10 align-top hover:bg-pearl/50"><td className="p-3"><input aria-label={`Select row ${row.id}`} type="checkbox" checked={selected.includes(row.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, row.id] : current.filter((id) => id !== row.id))} /></td>{activeColumns.map((column) => <td key={column.key} className="p-3">{column.render ? column.render(row) : String((row as any)[column.key] ?? "—")}</td>)}</tr>)}
      {rows.length === 0 && <tr><td colSpan={activeColumns.length + 1} className="p-10 text-center text-plum/60">No records found.</td></tr>}</tbody>
    </table></div>
    <div className="flex items-center justify-between gap-3 border-t border-plum/10 p-4 text-sm"><span>{total} records · Page {page} of {pages}</span><div className="flex gap-2"><button disabled={page <= 1} onClick={() => onQuery({ page: page - 1, pageSize, search, sort, direction })} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button><button disabled={page >= pages} onClick={() => onQuery({ page: page + 1, pageSize, search, sort, direction })} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button></div></div>
  </section>;
}
