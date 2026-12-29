"use client";
import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";

interface DashboardData {
  stats: {
    totalCustomers: number;
    activeContracts: number;
    dueToday: number;
    dueTomorrow: number;
    dueThisWeek: number;
    overdueAccounts: number;
    totalOutstanding: string;
    todayCollection: string;
    monthCollection: string;
    activePtp: number;
    failedPayments: number;
    scheduledCalls: number;
  };
  charts: {
    collectionByDay: Array<{ date: string; total: string }>;
    emiBreakdown: Array<{ status: string; count: number }>;
  };
}

const statCards = [
  { key: "totalCustomers", label: "Total Customers", icon: "👥", color: "bg-blue-500" },
  { key: "activeContracts", label: "Active Contracts", icon: "📄", color: "bg-emerald-500" },
  { key: "dueToday", label: "EMI Due Today", icon: "📅", color: "bg-amber-500" },
  { key: "dueTomorrow", label: "Due Tomorrow", icon: "⏰", color: "bg-orange-500" },
  { key: "dueThisWeek", label: "Due This Week", icon: "📆", color: "bg-indigo-500" },
  { key: "overdueAccounts", label: "Overdue", icon: "🔴", color: "bg-red-500" },
  { key: "totalOutstanding", label: "Outstanding", icon: "💰", color: "bg-purple-500", currency: true },
  { key: "todayCollection", label: "Today Collection", icon: "💵", color: "bg-green-500", currency: true },
  { key: "monthCollection", label: "Month Collection", icon: "📊", color: "bg-teal-500", currency: true },
  { key: "activePtp", label: "Promise to Pay", icon: "🤝", color: "bg-cyan-500" },
  { key: "failedPayments", label: "Failed Payments", icon: "❌", color: "bg-rose-500" },
  { key: "scheduledCalls", label: "Scheduled Calls", icon: "📞", color: "bg-sky-500" },
];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-4 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-20 mb-2" />
              <div className="h-8 bg-slate-200 rounded w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data) return <div className="text-center py-10 text-slate-500">Failed to load dashboard</div>;

  const emiColors: Record<string, string> = {
    upcoming: "#3b82f6",
    paid: "#16a34a",
    overdue: "#dc2626",
    partially_paid: "#f59e0b",
    due_today: "#f97316",
    due_tomorrow: "#8b5cf6",
    waived: "#94a3b8",
    cancelled: "#6b7280",
  };

  const totalEmi = data.charts.emiBreakdown.reduce((sum, b) => sum + b.count, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
        <div className="flex gap-2">
          {["Today", "7 Days", "30 Days", "This Month"].map((f) => (
            <button key={f} className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition">
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {statCards.map((card) => {
          const value = (data.stats as any)[card.key];
          return (
            <div key={card.key} className="bg-white rounded-xl p-4 border border-slate-100 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <span className={`w-8 h-8 rounded-lg ${card.color} flex items-center justify-center text-sm`}>{card.icon}</span>
              </div>
              <p className="text-xl font-bold text-slate-800">
                {card.currency ? formatCurrency(value) : value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Collection by Day */}
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Collection by Day (Last 7 Days)</h3>
          <div className="space-y-2">
            {data.charts.collectionByDay.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">No collection data for this period</p>
            ) : (
              data.charts.collectionByDay.map((day) => {
                const maxVal = Math.max(...data.charts.collectionByDay.map(d => parseFloat(d.total || "0")));
                const pct = maxVal > 0 ? (parseFloat(day.total || "0") / maxVal) * 100 : 0;
                return (
                  <div key={day.date} className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 w-20 shrink-0">{new Date(day.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
                    <div className="flex-1 bg-slate-100 rounded-full h-6 overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full flex items-center justify-end pr-2" style={{ width: `${Math.max(pct, 5)}%` }}>
                        <span className="text-[10px] text-white font-medium">{formatCurrency(day.total)}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* EMI Breakdown */}
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">EMI Status Breakdown</h3>
          <div className="space-y-3">
            {data.charts.emiBreakdown.map((item) => {
              const pct = totalEmi > 0 ? (item.count / totalEmi) * 100 : 0;
              return (
                <div key={item.status} className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 w-28 shrink-0 capitalize">{item.status.replace("_", " ")}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(pct, 2)}%`,
                        backgroundColor: emiColors[item.status] || "#94a3b8",
                      }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600 w-16 text-right">{item.count} ({pct.toFixed(0)}%)</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
