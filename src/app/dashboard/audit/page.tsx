"use client";
import { useEffect, useState, useCallback } from "react";
import { formatDateTime } from "@/lib/utils";

export default function AuditPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [entity, setEntity] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), limit: "50" });
    if (entity) params.set("entity", entity);
    const res = await fetch(`/api/audit-logs?${params}`);
    const data = await res.json();
    setLogs(data.logs || []);
    setPagination(data.pagination || { total: 0, pages: 0 });
    setLoading(false);
  }, [page, entity]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Audit Logs</h1>
      <div className="flex gap-3 bg-white p-4 rounded-xl border">
        <select value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border rounded-lg">
          <option value="">All Entities</option>
          {["customer", "contract", "payment", "call", "call_outcome", "device", "user", "automation_rule", "compliance_settings"].map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b">
              <th className="px-4 py-3 text-left font-medium text-slate-600">Timestamp</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">User</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Action</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Entity</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Details</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">No audit logs</td></tr>
            ) : logs.map((item: any) => (
              <tr key={item.log.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(item.log.createdAt)}</td>
                <td className="px-4 py-3">{item.userEmail || "System"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item.log.action === "create" ? "bg-green-100 text-green-700" : item.log.action === "update" ? "bg-blue-100 text-blue-700" : item.log.action === "soft_delete" ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>{item.log.action}</span>
                </td>
                <td className="px-4 py-3 text-xs capitalize">{item.log.entity.replace("_", " ")}</td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-[300px] truncate">{item.log.newValue ? JSON.stringify(item.log.newValue) : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t">
            <p className="text-xs text-slate-500">Page {page} of {pagination.pages}</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 text-xs rounded border disabled:opacity-50">Prev</button>
              <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="px-3 py-1 text-xs rounded border disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
