"use client";
import { useEffect, useState } from "react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ReportsPage() {
  const [reportType, setReportType] = useState("collection");
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0]);
  const [to, setTo] = useState(new Date().toISOString().split("T")[0]);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    const res = await fetch(`/api/reports?type=${reportType}&from=${from}&to=${to}`);
    const result = await res.json();
    setData(result.report);
    setLoading(false);
  };

  useEffect(() => { fetchReport(); }, [reportType, from, to]);

  const exportCSV = () => {
    if (!data) return;
    let csv = "";
    if (reportType === "collection") {
      csv = "Metric,Value\n";
      csv += `Total Due,${data.totalDue}\nTotal Collected,${data.totalCollected}\nTotal Outstanding,${data.totalOutstanding}\nCollection %,${data.collectionPercentage}%`;
    } else if (Array.isArray(data)) {
      const keys = Object.keys(data[0] || {});
      csv = keys.join(",") + "\n";
      data.forEach((row: any) => {
        csv += keys.map(k => {
          const val = typeof row[k] === "object" ? JSON.stringify(row[k]) : row[k];
          return `"${val}"`;
        }).join(",") + "\n";
      });
    }
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType}-report.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Reports</h1>
        <button onClick={exportCSV} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">📥 Export CSV</button>
      </div>

      <div className="flex flex-wrap gap-3 bg-white p-4 rounded-xl border">
        <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="px-3 py-2 text-sm border rounded-lg">
          <option value="collection">Collection Report</option>
          <option value="overdue">Overdue Report</option>
          <option value="agent">Agent Performance</option>
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-3 py-2 text-sm border rounded-lg" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-3 py-2 text-sm border rounded-lg" />
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">Generating report...</div>
      ) : !data ? (
        <div className="text-center py-12 text-slate-400">No data</div>
      ) : reportType === "collection" ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border p-6 text-center">
            <p className="text-xs text-slate-500 mb-1">Total Due</p>
            <p className="text-2xl font-bold text-slate-800">{formatCurrency(data.totalDue)}</p>
          </div>
          <div className="bg-white rounded-xl border p-6 text-center">
            <p className="text-xs text-slate-500 mb-1">Total Collected</p>
            <p className="text-2xl font-bold text-green-600">{formatCurrency(data.totalCollected)}</p>
          </div>
          <div className="bg-white rounded-xl border p-6 text-center">
            <p className="text-xs text-slate-500 mb-1">Outstanding</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(data.totalOutstanding)}</p>
          </div>
          <div className="bg-white rounded-xl border p-6 text-center">
            <p className="text-xs text-slate-500 mb-1">Collection Rate</p>
            <p className="text-2xl font-bold text-blue-600">{data.collectionPercentage}%</p>
          </div>
        </div>
      ) : Array.isArray(data) ? (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b">
                {data[0] && Object.keys(typeof data[0] === "object" && data[0].installment ? data[0].installment : data[0]).map(key => (
                  <th key={key} className="px-4 py-3 text-left font-medium text-slate-600 capitalize">{key.replace(/_/g, " ")}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row: any, i: number) => {
                const obj = row.installment || row;
                return (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                    {Object.values(obj).map((val: any, j: number) => (
                      <td key={j} className="px-4 py-3 text-xs">{typeof val === "object" ? JSON.stringify(val) : String(val)}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
