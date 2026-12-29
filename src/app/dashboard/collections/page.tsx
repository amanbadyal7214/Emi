"use client";
import { useEffect, useState, useCallback } from "react";
import { formatDate } from "@/lib/utils";

export default function CollectionsPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), limit: "20" });
    if (status) params.set("status", status);
    const res = await fetch(`/api/collections?${params}`);
    const data = await res.json();
    setTasks(data.tasks || []);
    setPagination(data.pagination || { total: 0, pages: 0 });
    setLoading(false);
  }, [page, status]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const priorityColors: Record<string, string> = {
    critical: "bg-red-100 text-red-700",
    high: "bg-orange-100 text-orange-700",
    medium: "bg-blue-100 text-blue-700",
    low: "bg-slate-100 text-slate-600",
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-blue-100 text-blue-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-slate-100 text-slate-600",
    escalated: "bg-red-100 text-red-700",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Collection Tasks</h1>
      <div className="flex gap-3 bg-white p-4 rounded-xl border">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border rounded-lg">
          <option value="">All Status</option>
          {["pending", "in_progress", "completed", "cancelled", "escalated"].map(s => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b">
              <th className="px-4 py-3 text-left font-medium text-slate-600">Customer</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Task Type</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Priority</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Due Date</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Notes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading...</td></tr>
            ) : tasks.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No tasks found</td></tr>
            ) : tasks.map((item: any) => (
              <tr key={item.task.id} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{item.customerName}</td>
                <td className="px-4 py-3 capitalize text-xs">{item.task.taskType.replace(/_/g, " ")}</td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priorityColors[item.task.priority] || ""}`}>{item.task.priority}</span></td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[item.task.status] || ""}`}>{item.task.status.replace("_", " ")}</span></td>
                <td className="px-4 py-3 text-xs text-slate-500">{item.task.dueDate ? formatDate(item.task.dueDate) : "-"}</td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-[200px] truncate">{item.task.notes || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
