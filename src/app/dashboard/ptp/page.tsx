"use client";
import { useEffect, useState, useCallback } from "react";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function PTPPage() {
  const [promises, setPromises] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });

  const fetch_ = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString() });
    if (status) params.set("status", status);
    const res = await fetch(`/api/promise-to-pay?${params}`);
    const data = await res.json();
    setPromises(data.promises || []);
    setPagination(data.pagination || { total: 0, pages: 0 });
    setLoading(false);
  }, [page, status]);

  useEffect(() => { fetch_(); }, [fetch_]);

  const statusColors: Record<string, string> = {
    active: "bg-blue-100 text-blue-700", fulfilled: "bg-green-100 text-green-700",
    broken: "bg-red-100 text-red-700", cancelled: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Promise to Pay</h1>
      <div className="flex gap-3 bg-white p-4 rounded-xl border">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border rounded-lg">
          <option value="">All</option>
          {["active", "fulfilled", "broken", "cancelled"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b">
              <th className="px-4 py-3 text-left font-medium text-slate-600">Customer</th>
              <th className="px-4 py-3 text-right font-medium text-slate-600">Amount</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Date</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Notes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading...</td></tr>
            ) : promises.length === 0 ? (
              <tr><td colSpan={5} className="py-8 text-center text-slate-400">No promises found</td></tr>
            ) : promises.map((item: any) => (
              <tr key={item.promise.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{item.customerName}</td>
                <td className="px-4 py-3 text-right">{formatCurrency(item.promise.promisedAmount)}</td>
                <td className="px-4 py-3">{formatDate(item.promise.promiseDate)}</td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[item.promise.status] || ""}`}>{item.promise.status}</span></td>
                <td className="px-4 py-3 text-xs text-slate-500 truncate max-w-[200px]">{item.promise.notes || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
