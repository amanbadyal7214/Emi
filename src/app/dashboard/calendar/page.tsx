"use client";
import { useEffect, useState } from "react";
import { formatCurrency } from "@/lib/utils";

export default function CalendarPage() {
  const [installments, setInstallments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    setLoading(true);
    const fromDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const endDate = new Date(year, month + 1, 0);
    const toDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(endDate.getDate()).padStart(2, "0")}`;

    fetch(`/api/installments?fromDate=${fromDate}&toDate=${toDate}&limit=500`)
      .then(r => r.json())
      .then(data => setInstallments(data.installments || []))
      .finally(() => setLoading(false));
  }, [month, year]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const getForDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return installments.filter(i => i.installment.dueDate === dateStr);
  };

  const statusColors: Record<string, string> = {
    paid: "bg-green-200 text-green-800",
    overdue: "bg-red-200 text-red-800",
    upcoming: "bg-blue-200 text-blue-800",
    partially_paid: "bg-yellow-200 text-yellow-800",
    due_today: "bg-orange-200 text-orange-800",
  };

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">EMI Calendar</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); }} className="px-3 py-1 rounded border text-sm hover:bg-slate-50">←</button>
          <span className="font-medium text-sm min-w-[140px] text-center">{monthNames[month]} {year}</span>
          <button onClick={() => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); }} className="px-3 py-1 rounded border text-sm hover:bg-slate-50">→</button>
        </div>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="grid grid-cols-7">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
            <div key={d} className="px-2 py-3 text-center text-xs font-medium text-slate-500 bg-slate-50 border-b">{d}</div>
          ))}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[100px] border-b border-r border-slate-100" />
          ))}
          {days.map(day => {
            const dayItems = getForDay(day);
            const today = new Date();
            const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

            return (
              <div key={day} className={`min-h-[100px] border-b border-r border-slate-100 p-1 ${isToday ? "bg-blue-50" : ""}`}>
                <div className={`text-xs font-medium mb-1 ${isToday ? "text-blue-600" : "text-slate-500"}`}>{day}</div>
                <div className="space-y-0.5">
                  {dayItems.slice(0, 3).map((item: any, idx: number) => (
                    <div key={idx} className={`px-1 py-0.5 rounded text-[10px] truncate ${statusColors[item.installment.status] || "bg-slate-100"}`}>
                      {item.customerName?.split(" ")[0]} {formatCurrency(item.installment.amount)}
                    </div>
                  ))}
                  {dayItems.length > 3 && (
                    <div className="text-[10px] text-slate-400 px-1">+{dayItems.length - 3} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex gap-4 text-xs">
        {[["Upcoming", "bg-blue-200"], ["Paid", "bg-green-200"], ["Overdue", "bg-red-200"], ["Partial", "bg-yellow-200"]].map(([label, color]) => (
          <div key={label} className="flex items-center gap-1">
            <div className={`w-3 h-3 rounded ${color}`} />
            <span className="text-slate-500">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
