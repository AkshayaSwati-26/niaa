"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import DataTable, { type DataColumn } from "@/components/admin/DataTable";

type Query = { page: number; pageSize: number; search: string; sort: string; direction: "asc" | "desc" };
export default function DataTableView<T extends { id: string }>({ endpoint, columns, renderToolbar, onReload }: {
  endpoint: string;
  columns: DataColumn<T>[];
  renderToolbar?: (reload: () => void) => ReactNode;
  onReload?: (reload: () => void) => void;
}) {
  const [query, setQuery] = useState<Query>({ page: 1, pageSize: 25, search: "", sort: "", direction: "desc" });
  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const load = useCallback(async (next = query) => {
    const params = new URLSearchParams({ page: String(next.page), pageSize: String(next.pageSize), search: next.search, sort: next.sort, direction: next.direction });
    try {
      const response = await fetch(`${endpoint}?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load these records.");
      setRows(data.rows || []); setTotal(data.total || 0); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load these records."); }
  }, [endpoint, query]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 120); return () => clearTimeout(timer); }, [load]);
  useEffect(() => { onReload?.(() => void load()); }, [onReload, load]);
  const changeQuery = (next: Query) => { setQuery(next); void load(next); };
  return <div className="grid gap-4">{renderToolbar?.(() => void load())}{error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</p>}<DataTable rows={rows} columns={columns} total={total} page={query.page} pageSize={query.pageSize} search={query.search} onQuery={changeQuery} /></div>;
}
