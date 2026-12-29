"use client";
import { useEffect, useState } from "react";

export default function CompliancePage() {
  const [settings, setSettings] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [edited, setEdited] = useState<any>({});

  useEffect(() => {
    fetch("/api/compliance").then(r => r.json()).then(data => {
      setSettings(data.settings || {});
      setEdited(data.settings || {});
    }).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch("/api/compliance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edited),
      });
      setSettings(edited);
      alert("Settings saved");
    } finally { setSaving(false); }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Loading...</div>;

  const callingHours = edited.calling_hours || { start: "09:00", end: "18:00", timezone: "Asia/Kolkata" };
  const maxCalls = edited.max_calls_per_day || { limit: 3 };
  const maxRetries = edited.max_retries || { limit: 5 };
  const recording = edited.recording_enabled || { enabled: true, disclosure: true, retention_days: 90 };
  const channels = edited.communication_channels || { sms: true, whatsapp: true, call: true, email: true };
  const optOut = edited.opt_out_behavior || { stop_all: true, allow_critical: false };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Compliance Center</h1>
          <p className="text-sm text-slate-500">Configure communication rules and compliance settings</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calling Hours */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">📞 Calling Rules</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Start Time</label>
                <input type="time" value={callingHours.start} onChange={(e) => setEdited({ ...edited, calling_hours: { ...callingHours, start: e.target.value } })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">End Time</label>
                <input type="time" value={callingHours.end} onChange={(e) => setEdited({ ...edited, calling_hours: { ...callingHours, end: e.target.value } })} className="w-full px-3 py-2 border rounded-lg text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Max Calls Per Customer Per Day</label>
              <input type="number" min="1" max="10" value={maxCalls.limit} onChange={(e) => setEdited({ ...edited, max_calls_per_day: { limit: parseInt(e.target.value) } })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Maximum Retries</label>
              <input type="number" min="1" max="20" value={maxRetries.limit} onChange={(e) => setEdited({ ...edited, max_retries: { limit: parseInt(e.target.value) } })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>
        </div>

        {/* Recording */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">🎙️ Recording Policy</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={recording.enabled} onChange={(e) => setEdited({ ...edited, recording_enabled: { ...recording, enabled: e.target.checked } })} />
              Call recording enabled
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={recording.disclosure} onChange={(e) => setEdited({ ...edited, recording_enabled: { ...recording, disclosure: e.target.checked } })} />
              Recording disclosure required
            </label>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Retention Period (days)</label>
              <input type="number" min="30" max="365" value={recording.retention_days} onChange={(e) => setEdited({ ...edited, recording_enabled: { ...recording, retention_days: parseInt(e.target.value) } })} className="w-full px-3 py-2 border rounded-lg text-sm" />
            </div>
          </div>
        </div>

        {/* Communication Channels */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">📬 Communication Channels</h3>
          <div className="space-y-3">
            {[["SMS", "sms"], ["WhatsApp", "whatsapp"], ["Phone Call", "call"], ["Email", "email"]].map(([label, key]) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={(channels as any)[key]} onChange={(e) => setEdited({ ...edited, communication_channels: { ...channels, [key]: e.target.checked } })} />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Opt-out */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">🚫 Opt-Out Behavior</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={optOut.stop_all} onChange={(e) => setEdited({ ...edited, opt_out_behavior: { ...optOut, stop_all: e.target.checked } })} />
              Stop all automated communications on opt-out
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={optOut.allow_critical} onChange={(e) => setEdited({ ...edited, opt_out_behavior: { ...optOut, allow_critical: e.target.checked } })} />
              Allow critical compliance notifications
            </label>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <strong>ℹ️ Legal Note:</strong> These settings should be configured based on applicable Indian telecom regulations (TRAI), privacy laws, consumer protection rules, and lending/recovery guidelines. Consult legal counsel before finalizing compliance settings.
      </div>
    </div>
  );
}
