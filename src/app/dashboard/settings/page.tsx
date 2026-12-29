"use client";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Settings</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Business */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">🏢 Business Settings</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Business Name</label>
              <input type="text" defaultValue="EMI Finance Corp" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Support Phone</label>
              <input type="text" defaultValue="+91-1800-XXX-XXXX" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Support Email</label>
              <input type="email" defaultValue="support@example.com" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
        </div>

        {/* EMI Defaults */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">📋 EMI Defaults</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Default EMI Duration (months)</label>
              <input type="number" defaultValue="6" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Default Due Day</label>
              <input type="number" defaultValue="5" min="1" max="28" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Grace Period (days)</label>
              <input type="number" defaultValue="3" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
          </div>
        </div>

        {/* Integrations */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">🔗 Integrations</h3>
          <div className="space-y-4">
            {[
              { name: "Telephony Provider", status: "Not Configured", desc: "Exotel, Knowlarity, etc." },
              { name: "Payment Gateway", status: "Not Configured", desc: "Razorpay, Paytm, etc." },
              { name: "SMS Provider", status: "Not Configured", desc: "MSG91, Textlocal, etc." },
              { name: "WhatsApp Provider", status: "Not Configured", desc: "Gupshup, WATI, etc." },
              { name: "AI Provider", status: "Not Configured", desc: "OpenAI, Google, etc." },
              { name: "Object Storage", status: "Not Configured", desc: "AWS S3, MinIO, etc." },
            ].map((integration) => (
              <div key={integration.name} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{integration.name}</p>
                  <p className="text-xs text-slate-400">{integration.desc}</p>
                </div>
                <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                  {integration.status}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-3">Configure providers via environment variables. See documentation for details.</p>
        </div>

        {/* System Health */}
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-slate-800 mb-4">💚 System Health</h3>
          <div className="space-y-3">
            {[
              { name: "Database (PostgreSQL)", status: "connected" },
              { name: "Redis", status: "not_configured" },
              { name: "Object Storage", status: "not_configured" },
              { name: "Payment Gateway", status: "not_configured" },
              { name: "Telephony", status: "not_configured" },
              { name: "SMS Provider", status: "not_configured" },
            ].map((svc) => (
              <div key={svc.name} className="flex items-center justify-between">
                <span className="text-sm">{svc.name}</span>
                <span className={`flex items-center gap-1 text-xs font-medium ${svc.status === "connected" ? "text-green-600" : "text-yellow-600"}`}>
                  <span className={`w-2 h-2 rounded-full ${svc.status === "connected" ? "bg-green-500" : "bg-yellow-500"}`} />
                  {svc.status === "connected" ? "Connected" : "Not Configured"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
