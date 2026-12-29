"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function ContractsPage() {
  const [contracts, setContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 0 });
  const [showForm, setShowForm] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [form, setForm] = useState({
    customerId: "", principalAmount: "", downPayment: "0", numberOfInstallments: "6",
    interestType: "zero", interestRate: "0", processingFee: "0", startDate: new Date().toISOString().split("T")[0], dueDay: "5",
  });
  const [saving, setSaving] = useState(false);

  const fetchContracts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: "20" });
      if (status) params.set("status", status);
      const res = await fetch(`/api/contracts?${params}`);
      const data = await res.json();
      setContracts(data.contracts || []);
      setPagination(data.pagination || { total: 0, pages: 0 });
    } catch { } finally { setLoading(false); }
  }, [page, status]);

  useEffect(() => { fetchContracts(); }, [fetchContracts]);

  const fetchCustomers = async () => {
    const res = await fetch("/api/customers?limit=100");
    const data = await res.json();
    setCustomers(data.customers || []);
  };

  const handleOpenForm = () => {
    fetchCustomers();
    setShowForm(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowForm(false);
        fetchContracts();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to create");
      }
    } finally { setSaving(false); }
  };

  const statusColors: Record<string, string> = {
    draft: "bg-slate-100 text-slate-600", active: "bg-green-100 text-green-700",
    completed: "bg-blue-100 text-blue-700", overdue: "bg-red-100 text-red-700",
    defaulted: "bg-red-200 text-red-800", cancelled: "bg-slate-200 text-slate-600",
  };

  // Compute preview
  const principal = parseFloat(form.principalAmount || "0");
  const down = parseFloat(form.downPayment || "0");
  const financed = principal - down;
  const tenure = parseInt(form.numberOfInstallments || "1");
  const emi = tenure > 0 ? Math.ceil(financed / tenure) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">EMI Contracts</h1>
          <p className="text-sm text-slate-500">{pagination.total} contracts</p>
        </div>
        <button onClick={handleOpenForm} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ New Contract</button>
      </div>

      <div className="flex gap-3 bg-white p-4 rounded-xl border border-slate-100">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg">
          <option value="">All Statuses</option>
          {["draft", "active", "completed", "overdue", "defaulted", "cancelled"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-4 py-3 text-left font-medium text-slate-600">Contract ID</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Customer</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">Principal</th>
                <th className="px-4 py-3 text-right font-medium text-slate-600">EMI</th>
                <th className="px-4 py-3 text-center font-medium text-slate-600">Tenure</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Start</th>
                <th className="px-4 py-3 text-left font-medium text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={8} className="px-4 py-4"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td></tr>
                ))
              ) : contracts.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-400">No contracts found</td></tr>
              ) : contracts.map((item: any) => (
                <tr key={item.contract.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-blue-600">{item.contract.contractId}</td>
                  <td className="px-4 py-3 font-medium">{item.customerName}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(item.contract.principalAmount)}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(item.contract.emiAmount)}</td>
                  <td className="px-4 py-3 text-center">{item.contract.numberOfInstallments} mo</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[item.contract.status] || ""}`}>{item.contract.status}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(item.contract.startDate)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/contracts/${item.contract.id}`} className="text-blue-600 hover:text-blue-700 text-xs font-medium">View →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">Page {page} of {pagination.pages}</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="px-3 py-1 text-xs rounded border hover:bg-slate-50 disabled:opacity-50">Prev</button>
              <button onClick={() => setPage(Math.min(pagination.pages, page + 1))} disabled={page === pagination.pages} className="px-3 py-1 text-xs rounded border hover:bg-slate-50 disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100"><h2 className="text-lg font-semibold">New EMI Contract</h2></div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Customer *</label>
                <select required value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg">
                  <option value="">Select customer</option>
                  {customers.map((c: any) => <option key={c.id} value={c.id}>{c.fullName} ({c.customerId})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Principal Amount *</label>
                  <input type="number" required value={form.principalAmount} onChange={(e) => setForm({ ...form, principalAmount: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Down Payment</label>
                  <input type="number" value={form.downPayment} onChange={(e) => setForm({ ...form, downPayment: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Installments *</label>
                  <input type="number" min="1" max="60" required value={form.numberOfInstallments} onChange={(e) => setForm({ ...form, numberOfInstallments: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Interest Type</label>
                  <select value={form.interestType} onChange={(e) => setForm({ ...form, interestType: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg">
                    <option value="zero">Zero Interest</option>
                    <option value="flat">Flat</option>
                    <option value="reducing">Reducing Balance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Start Date *</label>
                  <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Due Day</label>
                  <input type="number" min="1" max="28" value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
              </div>

              {principal > 0 && (
                <div className="bg-blue-50 rounded-lg p-4 text-sm space-y-1">
                  <p className="font-medium text-blue-700">EMI Preview</p>
                  <p>Financed: {formatCurrency(financed)}</p>
                  <p>EMI: {formatCurrency(emi)}</p>
                  <p>Tenure: {tenure} months</p>
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">{saving ? "Creating..." : "Create Contract"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
