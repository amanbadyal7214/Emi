"use client";
import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function CallCenterPage() {
  const searchParams = useSearchParams();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [outcomeModal, setOutcomeModal] = useState<any>(null);
  const [outcome, setOutcome] = useState("no_answer");
  const [notes, setNotes] = useState("");
  const [promiseDate, setPromiseDate] = useState("");
  const [promiseAmount, setPromiseAmount] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/collections?status=pending&limit=50");
    const data = await res.json();
    setTasks(data.tasks || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const initiateCall = async (task: any) => {
    try {
      const res = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: task.task.customerId,
          contractId: task.task.contractId,
          callType: "EMI Reminder",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setOutcomeModal(data.call);
        setSelectedCustomer(task);
      } else {
        const data = await res.json();
        alert(data.error || "Failed to initiate call");
      }
    } catch { alert("Error initiating call"); }
  };

  const recordOutcome = async () => {
    if (!outcomeModal) return;
    setSaving(true);
    try {
      await fetch(`/api/calls/${outcomeModal.id}/outcome`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome,
          notes,
          duration: 120,
          startTime: new Date().toISOString(),
          endTime: new Date().toISOString(),
          promiseDate: outcome === "promise_to_pay" ? promiseDate : undefined,
          promiseAmount: outcome === "promise_to_pay" ? promiseAmount : undefined,
        }),
      });
      setOutcomeModal(null);
      setNotes("");
      setOutcome("no_answer");
      fetchTasks();
    } finally { setSaving(false); }
  };

  const outcomes = [
    "payment_received", "promise_to_pay", "callback_requested", "customer_dispute",
    "customer_unavailable", "wrong_number", "no_answer", "busy",
    "payment_link_requested", "financial_difficulty", "other",
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Call Center</h1>
          <p className="text-sm text-slate-500">Collection queue - pending tasks</p>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
        <strong>ℹ️ Telephony Integration Required:</strong> Calls are initiated through a configured telephony provider API (e.g., Exotel, Knowlarity). Configure the provider in Settings → Integrations before making live calls. Currently showing call scheduling and outcome recording.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 text-center py-12 text-slate-400">Loading collection queue...</div>
        ) : tasks.length === 0 ? (
          <div className="col-span-2 text-center py-12 text-slate-400">No pending tasks in queue</div>
        ) : tasks.map((task: any) => (
          <div key={task.task.id} className="bg-white rounded-xl border border-slate-100 p-5 hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-slate-800">{task.customerName}</h3>
                <p className="text-sm text-slate-500">{task.customerId} · {task.customerMobile}</p>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${task.task.priority === "critical" ? "bg-red-100 text-red-700" : task.task.priority === "high" ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"}`}>
                {task.task.priority}
              </span>
            </div>

            <div className="mt-3 flex gap-4 text-xs text-slate-500">
              <span>📋 {task.task.taskType.replace(/_/g, " ")}</span>
              {task.task.dueDate && <span>📅 Due: {formatDate(task.task.dueDate)}</span>}
            </div>

            {task.task.notes && <p className="mt-2 text-xs text-slate-600 bg-slate-50 rounded p-2">{task.task.notes}</p>}

            <div className="flex gap-2 mt-4">
              <button onClick={() => initiateCall(task)} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition flex-1">
                📞 Call
              </button>
              <button className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200 transition">
                💬 SMS
              </button>
              <button className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-200 transition">
                📱 WhatsApp
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Outcome Modal */}
      {outcomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Record Call Outcome</h3>
            {selectedCustomer && (
              <p className="text-sm text-slate-600 mb-4">Customer: {selectedCustomer.customerName}</p>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Outcome *</label>
                <select value={outcome} onChange={(e) => setOutcome(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                  {outcomes.map(o => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
                </select>
              </div>

              {outcome === "promise_to_pay" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Promise Date</label>
                    <input type="date" value={promiseDate} onChange={(e) => setPromiseDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Amount</label>
                    <input type="number" value={promiseAmount} onChange={(e) => setPromiseAmount(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full px-3 py-2 border rounded-lg text-sm" placeholder="Call notes..." />
              </div>

              <div className="flex gap-3 justify-end">
                <button onClick={() => setOutcomeModal(null)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button onClick={recordOutcome} disabled={saving} className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">{saving ? "Saving..." : "Save Outcome"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
