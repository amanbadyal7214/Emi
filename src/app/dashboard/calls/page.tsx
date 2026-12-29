"use client";
import { useEffect, useState, useCallback } from "react";
import { formatDateTime } from "@/lib/utils";

export default function CallsPage() {
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });

  const fetchCalls = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), limit: "20" });
    if (status) params.set("status", status);
    const res = await fetch(`/api/calls?${params}`);
    const data = await res.json();
    setCalls(data.calls || []);
    setPagination(data.pagination || { total: 0, pages: 0 });
    setLoading(false);
  }, [page, status]);

  useEffect(() => { fetchCalls(); }, [fetchCalls]);

  const formatDuration = (s: number) => s ? `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}` : "-";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Call History</h1>
      <div className="flex gap-3 bg-white p-4 rounded-xl border">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border rounded-lg">
          <option value="">All Status</option>
          {["scheduled", "completed", "connected", "no_answer", "busy", "failed", "cancelled"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b">
              <th className="px-4 py-3 text-left font-medium text-slate-600">Date</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Customer</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Phone</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Type</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Duration</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Loading...</td></tr>
            ) : calls.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No calls found</td></tr>
            ) : calls.map((item: any) => (
              <tr key={item.call.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-4 py-3 text-xs">{item.call.startTime ? formatDateTime(item.call.startTime) : "-"}</td>
                <td className="px-4 py-3 font-medium">{item.customerName}</td>
                <td className="px-4 py-3">{item.customerMobile}</td>
                <td className="px-4 py-3 text-xs">{item.call.callType}</td>
                <td className="px-4 py-3">{formatDuration(item.call.duration)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item.call.status === "completed" ? "bg-green-100 text-green-700" : item.call.status === "no_answer" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{item.call.status}</span>
                </td>
                <td className="px-4 py-3 text-xs capitalize">{item.call.outcome?.replace(/_/g, " ") || "-"}</td>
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
