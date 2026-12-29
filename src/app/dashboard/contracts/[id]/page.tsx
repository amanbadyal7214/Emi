"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatDate, formatCurrency } from "@/lib/utils";

export default function ContractDetailPage() {
  const params = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [payModal, setPayModal] = useState<any>(null);
  const [payAmount, setPayAmount] = useState("");
  const [paying, setPaying] = useState(false);

  const fetchData = () => {
    fetch(`/api/contracts/${params.id}`)
      .then(r => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [params.id]);

  const handlePay = async () => {
    if (!payModal) return;
    setPaying(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: data.contract.customerId,
          contractId: data.contract.id,
          installmentId: payModal.id,
          amount: payAmount || payModal.remainingAmount,
          paymentMethod: "manual",
        }),
      });
      if (res.ok) {
        setPayModal(null);
        setPayAmount("");
        fetchData();
      }
    } finally { setPaying(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>;
  if (!data?.contract) return <div className="text-center py-10 text-slate-500">Contract not found</div>;

  const c = data.contract;
  const installments = data.installments || [];
  const paidCount = installments.filter((i: any) => i.status === "paid").length;
  const overdueCount = installments.filter((i: any) => i.status === "overdue").length;
  const totalPaid = installments.reduce((s: number, i: any) => s + parseFloat(i.paidAmount), 0);
  const totalRemaining = installments.reduce((s: number, i: any) => s + parseFloat(i.remainingAmount), 0);

  return (
    <div className="space-y-6">
      <Link href="/dashboard/contracts" className="text-sm text-blue-600">← Back to Contracts</Link>

      <div className="bg-white rounded-xl border p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">{c.contractId}</h1>
            <p className="text-sm text-slate-500 mt-1">Customer: <Link href={`/dashboard/customers/${c.customerId}`} className="text-blue-600">{data.customerName}</Link> ({data.customerId})</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${c.status === "active" ? "bg-green-100 text-green-700" : c.status === "completed" ? "bg-blue-100 text-blue-700" : c.status === "overdue" ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>{c.status}</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mt-6 pt-6 border-t">
          <div><p className="text-xs text-slate-500">Principal</p><p className="font-bold">{formatCurrency(c.principalAmount)}</p></div>
          <div><p className="text-xs text-slate-500">Down Payment</p><p className="font-bold">{formatCurrency(c.downPayment)}</p></div>
          <div><p className="text-xs text-slate-500">Financed</p><p className="font-bold">{formatCurrency(c.financedAmount)}</p></div>
          <div><p className="text-xs text-slate-500">EMI Amount</p><p className="font-bold text-blue-600">{formatCurrency(c.emiAmount)}</p></div>
          <div><p className="text-xs text-slate-500">Paid</p><p className="font-bold text-green-600">{formatCurrency(totalPaid)}</p></div>
          <div><p className="text-xs text-slate-500">Outstanding</p><p className="font-bold text-red-600">{formatCurrency(totalRemaining)}</p></div>
        </div>

        <div className="mt-4 bg-slate-50 rounded-lg p-3 flex gap-6 text-sm">
          <span>📅 {formatDate(c.startDate)} - {formatDate(c.endDate)}</span>
          <span>✅ {paidCount}/{installments.length} paid</span>
          {overdueCount > 0 && <span className="text-red-600">⚠️ {overdueCount} overdue</span>}
          <span>Interest: {c.interestType}</span>
        </div>
      </div>

      {/* Installments */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="px-6 py-4 border-b"><h3 className="font-semibold">EMI Schedule</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">#</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Due Date</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Amount</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Paid</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Remaining</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Status</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Action</th>
              </tr>
            </thead>
            <tbody>
              {installments.map((inst: any) => (
                <tr key={inst.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="px-4 py-3">{inst.installmentNumber}</td>
                  <td className="px-4 py-3">{formatDate(inst.dueDate)}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(inst.amount)}</td>
                  <td className="px-4 py-3 text-right text-green-600">{formatCurrency(inst.paidAmount)}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatCurrency(inst.remainingAmount)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${inst.status === "paid" ? "bg-green-100 text-green-700" : inst.status === "overdue" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{inst.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {inst.status !== "paid" && (
                      <button onClick={() => { setPayModal(inst); setPayAmount(inst.remainingAmount); }} className="text-xs text-blue-600 hover:text-blue-700 font-medium">Record Payment</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-semibold mb-4">Record Payment - EMI #{payModal.installmentNumber}</h3>
            <div className="space-y-3">
              <p className="text-sm text-slate-600">Due: {formatDate(payModal.dueDate)} · Outstanding: {formatCurrency(payModal.remainingAmount)}</p>
              <div>
                <label className="block text-sm font-medium mb-1">Amount</label>
                <input type="number" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button onClick={() => setPayModal(null)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button onClick={handlePay} disabled={paying} className="px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">{paying ? "Processing..." : "Record Payment"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
