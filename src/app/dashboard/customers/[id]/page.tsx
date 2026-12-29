"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { formatDate, formatCurrency, formatDateTime } from "@/lib/utils";
import Link from "next/link";

type TabType = "overview" | "emi" | "payments" | "calls" | "devices" | "notes";

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabType>("overview");
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});

  useEffect(() => {
    fetch(`/api/customers/${params.id}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setEditForm(d.customer); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [params.id]);

  const handleSave = async () => {
    const res = await fetch(`/api/customers/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: editForm.fullName,
        mobile: editForm.mobile,
        email: editForm.email,
        address: editForm.address,
        city: editForm.city,
        state: editForm.state,
        status: editForm.status,
        dndEnabled: editForm.dndEnabled,
        callsAllowed: editForm.callsAllowed,
        smsAllowed: editForm.smsAllowed,
      }),
    });
    if (res.ok) {
      const updated = await res.json();
      setData({ ...data, customer: updated.customer });
      setEditing(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="text-slate-400">Loading...</div></div>;
  if (!data?.customer) return <div className="text-center py-10 text-slate-500">Customer not found</div>;

  const c = data.customer;
  const contracts = data.contracts || [];
  const installments = data.installments || [];
  const pmts = data.payments || [];
  const calls = data.calls || [];
  const devs = data.devices || [];
  const promises = data.promises || [];

  const totalOutstanding = installments.filter((i: any) => ["upcoming", "overdue", "partially_paid"].includes(i.status)).reduce((sum: number, i: any) => sum + parseFloat(i.remainingAmount), 0);
  const totalPaid = pmts.filter((p: any) => p.status === "paid").reduce((sum: number, p: any) => sum + parseFloat(p.amount), 0);
  const overdueCount = installments.filter((i: any) => i.status === "overdue").length;

  const statusColors: Record<string, string> = {
    active: "bg-green-100 text-green-700 border-green-200",
    paid: "bg-blue-100 text-blue-700 border-blue-200",
    overdue: "bg-red-100 text-red-700 border-red-200",
    closed: "bg-slate-100 text-slate-600 border-slate-200",
    disputed: "bg-yellow-100 text-yellow-700 border-yellow-200",
    blocked: "bg-red-100 text-red-700 border-red-200",
    do_not_contact: "bg-purple-100 text-purple-700 border-purple-200",
  };

  const tabs: { id: TabType; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "emi", label: "EMI Schedule", count: installments.length },
    { id: "payments", label: "Payments", count: pmts.length },
    { id: "calls", label: "Calls", count: calls.length },
    { id: "devices", label: "Devices", count: devs.length },
    { id: "notes", label: "Notes & Actions" },
  ];

  return (
    <div className="space-y-6">
      {/* Back */}
      <Link href="/dashboard/customers" className="text-sm text-blue-600 hover:text-blue-700">← Back to Customers</Link>

      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-100 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-xl font-bold text-blue-600">
              {c.fullName.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">{c.fullName}</h1>
              <p className="text-sm text-slate-500">{c.customerId} · {c.mobile} · {c.city || "N/A"}</p>
              <div className="flex gap-2 mt-1">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[c.status] || "bg-slate-100 text-slate-600"}`}>{c.status}</span>
                {c.dndEnabled && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">DND</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setEditing(!editing)} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition">
              {editing ? "Cancel" : "✏️ Edit"}
            </button>
            <Link href={`/dashboard/call-center?customerId=${c.id}`} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition">
              📞 Call
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Outstanding</p>
            <p className="text-lg font-bold text-red-600">{formatCurrency(totalOutstanding)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Paid</p>
            <p className="text-lg font-bold text-green-600">{formatCurrency(totalPaid)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Contracts</p>
            <p className="text-lg font-bold text-slate-800">{contracts.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Overdue EMIs</p>
            <p className="text-lg font-bold text-amber-600">{overdueCount}</p>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      {editing && (
        <div className="bg-white rounded-xl border border-slate-100 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">Edit Customer</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Full Name</label>
              <input type="text" value={editForm.fullName || ""} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Mobile</label>
              <input type="text" value={editForm.mobile || ""} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Email</label>
              <input type="email" value={editForm.email || ""} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Status</label>
              <select value={editForm.status || ""} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg">
                {["active", "paid", "overdue", "closed", "disputed", "blocked", "do_not_contact"].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-4 pt-5">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editForm.dndEnabled || false} onChange={(e) => setEditForm({ ...editForm, dndEnabled: e.target.checked })} />
                DND
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editForm.callsAllowed !== false} onChange={(e) => setEditForm({ ...editForm, callsAllowed: e.target.checked })} />
                Calls OK
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editForm.smsAllowed !== false} onChange={(e) => setEditForm({ ...editForm, smsAllowed: e.target.checked })} />
                SMS OK
              </label>
            </div>
          </div>
          <div className="mt-4 flex gap-2 justify-end">
            <button onClick={() => setEditing(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
            <button onClick={handleSave} className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Save Changes</button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-slate-100">
        <div className="flex border-b border-slate-100 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition border-b-2 ${tab === t.id ? "text-blue-600 border-blue-600" : "text-slate-500 border-transparent hover:text-slate-700"}`}>
              {t.label} {t.count !== undefined && <span className="ml-1 text-xs text-slate-400">({t.count})</span>}
            </button>
          ))}
        </div>

        <div className="p-6">
          {tab === "overview" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium text-slate-700">Personal Info</h4>
                <div className="text-sm space-y-2">
                  <p><span className="text-slate-500 w-32 inline-block">Guardian:</span> {c.guardianName || "-"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">Email:</span> {c.email || "-"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">DOB:</span> {c.dateOfBirth || "-"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">Address:</span> {c.address || "-"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">Location:</span> {[c.city, c.state, c.pincode].filter(Boolean).join(", ") || "-"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">KYC:</span> {c.kycStatus}</p>
                </div>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium text-slate-700">Communication</h4>
                <div className="text-sm space-y-2">
                  <p><span className="text-slate-500 w-32 inline-block">Calls:</span> {c.callsAllowed ? "✅ Allowed" : "❌ Blocked"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">SMS:</span> {c.smsAllowed ? "✅ Allowed" : "❌ Blocked"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">WhatsApp:</span> {c.whatsappAllowed ? "✅ Allowed" : "❌ Blocked"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">Email:</span> {c.emailAllowed ? "✅ Allowed" : "❌ Blocked"}</p>
                  <p><span className="text-slate-500 w-32 inline-block">DND:</span> {c.dndEnabled ? "🔴 Active" : "🟢 Not Active"}</p>
                  {c.dndReason && <p><span className="text-slate-500 w-32 inline-block">DND Reason:</span> {c.dndReason}</p>}
                </div>
              </div>
              {promises.length > 0 && (
                <div className="md:col-span-2 space-y-3">
                  <h4 className="font-medium text-slate-700">Promise to Pay</h4>
                  <div className="space-y-2">
                    {promises.map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg text-sm">
                        <div>
                          <span className="font-medium">{formatCurrency(p.promisedAmount)}</span> by {formatDate(p.promiseDate)}
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.status === "fulfilled" ? "bg-green-100 text-green-700" : p.status === "broken" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{p.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "emi" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">#</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Due Date</th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">Amount</th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">Paid</th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">Remaining</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Status</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Paid Date</th>
                  </tr>
                </thead>
                <tbody>
                  {installments.map((inst: any) => (
                    <tr key={inst.id} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="px-3 py-2">{inst.installmentNumber}</td>
                      <td className="px-3 py-2">{formatDate(inst.dueDate)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(inst.amount)}</td>
                      <td className="px-3 py-2 text-right text-green-600">{formatCurrency(inst.paidAmount)}</td>
                      <td className="px-3 py-2 text-right text-red-600">{formatCurrency(inst.remainingAmount)}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${inst.status === "paid" ? "bg-green-100 text-green-700" : inst.status === "overdue" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{inst.status}</span>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">{inst.paidDate ? formatDate(inst.paidDate) : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "payments" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Transaction</th>
                    <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">Amount</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Method</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Status</th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {pmts.length === 0 ? (
                    <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-400">No payments</td></tr>
                  ) : pmts.map((p: any) => (
                    <tr key={p.id} className="border-b border-slate-50">
                      <td className="px-3 py-2 font-mono text-xs">{p.transactionId}</td>
                      <td className="px-3 py-2 text-right font-medium">{formatCurrency(p.amount)}</td>
                      <td className="px-3 py-2">{p.paymentMethod || "-"}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.status === "paid" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>{p.status}</span>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-500">{p.paidAt ? formatDateTime(p.paidAt) : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "calls" && (
            <div className="space-y-3">
              {calls.length === 0 ? (
                <p className="text-center py-8 text-slate-400">No call history</p>
              ) : calls.map((call: any) => (
                <div key={call.id} className="flex items-start gap-4 p-4 bg-slate-50 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">📞</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{call.callType}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${call.status === "completed" ? "bg-green-100 text-green-700" : call.status === "no_answer" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{call.status}</span>
                      {call.outcome && <span className="text-xs text-slate-500">→ {call.outcome.replace(/_/g, " ")}</span>}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {call.startTime ? formatDateTime(call.startTime) : "N/A"}
                      {call.duration ? ` · ${Math.floor(call.duration / 60)}:${(call.duration % 60).toString().padStart(2, "0")}` : ""}
                    </p>
                    {call.notes && <p className="text-xs text-slate-600 mt-1">{call.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "devices" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {devs.length === 0 ? (
                <p className="text-center py-8 text-slate-400 md:col-span-2">No devices</p>
              ) : devs.map((d: any) => (
                <div key={d.id} className="p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-2xl">📱</span>
                    <div>
                      <p className="font-medium">{d.brand} {d.model}</p>
                      <p className="text-xs text-slate-500">{d.variant} · {d.color}</p>
                    </div>
                  </div>
                  <div className="text-xs space-y-1 text-slate-600">
                    <p>IMEI: {d.imei1 || "N/A"}</p>
                    <p>Price: {formatCurrency(d.sellingPrice)}</p>
                    <p>Status: <span className="capitalize">{d.status}</span></p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "notes" && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">{c.notes || "No notes added yet."}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
