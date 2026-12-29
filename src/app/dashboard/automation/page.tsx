"use client";
import { useEffect, useState } from "react";

export default function AutomationPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", triggerType: "emi_due", triggerDays: -7, channel: "sms", description: "", maxRetries: 3 });
  const [saving, setSaving] = useState(false);

  const fetchRules = async () => {
    setLoading(true);
    const res = await fetch("/api/automation/rules");
    const data = await res.json();
    setRules(data.rules || []);
    setLoading(false);
  };

  useEffect(() => { fetchRules(); }, []);

  const toggleRule = async (id: string, isActive: boolean) => {
    await fetch(`/api/automation/rules/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    fetchRules();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/automation/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) { setShowForm(false); fetchRules(); }
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Automation Rules</h1>
          <p className="text-sm text-slate-500">Configure automated reminders and actions</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ New Rule</button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
        <strong>⚠️ Compliance Note:</strong> Automation rules respect customer DND/opt-out preferences. Customers marked as "Do Not Contact", "Blocked", or "Opted Out" will not receive automated communications.
      </div>

      <div className="space-y-4">
        {loading ? <p className="text-slate-400 text-center py-12">Loading...</p> :
          rules.length === 0 ? <p className="text-slate-400 text-center py-12">No automation rules configured</p> :
            rules.map((rule: any) => (
              <div key={rule.id} className="bg-white rounded-xl border border-slate-100 p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-slate-800">{rule.name}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${rule.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                        {rule.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">{rule.description}</p>
                    <div className="flex gap-4 mt-2 text-xs text-slate-500">
                      <span>Trigger: {rule.triggerType} (D{rule.triggerDays >= 0 ? "+" : ""}{rule.triggerDays})</span>
                      <span>Channel: {rule.channel}</span>
                      <span>Max Retries: {rule.maxRetries}</span>
                    </div>
                  </div>
                  <button onClick={() => toggleRule(rule.id, rule.isActive)} className={`px-3 py-1 rounded-lg text-xs font-medium transition ${rule.isActive ? "bg-red-100 text-red-700 hover:bg-red-200" : "bg-green-100 text-green-700 hover:bg-green-200"}`}>
                    {rule.isActive ? "Disable" : "Enable"}
                  </button>
                </div>
              </div>
            ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-semibold mb-4">New Automation Rule</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Trigger</label>
                  <select value={form.triggerType} onChange={(e) => setForm({ ...form, triggerType: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="emi_due">EMI Due</option>
                    <option value="emi_overdue">EMI Overdue</option>
                    <option value="ptp_due">PTP Due</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Days (- before, + after)</label>
                  <input type="number" value={form.triggerDays} onChange={(e) => setForm({ ...form, triggerDays: parseInt(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Channel</label>
                  <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
                    <option value="sms">SMS</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="call">Call</option>
                    <option value="email">Email</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Max Retries</label>
                  <input type="number" min="0" max="10" value={form.maxRetries} onChange={(e) => setForm({ ...form, maxRetries: parseInt(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" rows={2} />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">{saving ? "Creating..." : "Create Rule"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
