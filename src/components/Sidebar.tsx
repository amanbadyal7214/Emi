"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useState } from "react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: "📊" },
  { name: "Customers", href: "/dashboard/customers", icon: "👥" },
  { name: "EMI Contracts", href: "/dashboard/contracts", icon: "📄" },
  { name: "EMI Calendar", href: "/dashboard/calendar", icon: "📅" },
  { name: "Collections", href: "/dashboard/collections", icon: "💰" },
  { name: "Call Center", href: "/dashboard/call-center", icon: "📞" },
  { name: "Call History", href: "/dashboard/calls", icon: "📋" },
  { name: "Payments", href: "/dashboard/payments", icon: "💳" },
  { name: "Promise to Pay", href: "/dashboard/ptp", icon: "🤝" },
  { name: "Automation", href: "/dashboard/automation", icon: "⚡" },
  { name: "Reports", href: "/dashboard/reports", icon: "📈" },
  { name: "Compliance", href: "/dashboard/compliance", icon: "🛡️" },
  { name: "Users", href: "/dashboard/users", icon: "👤" },
  { name: "Audit Logs", href: "/dashboard/audit", icon: "📝" },
  { name: "Settings", href: "/dashboard/settings", icon: "⚙️" },
];

export default function Sidebar({ user }: { user: { firstName: string; lastName: string; role: string; email: string } }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Mobile overlay */}
      <div className={cn("fixed inset-0 z-40 bg-black/50 lg:hidden", collapsed ? "hidden" : "hidden")} />

      <aside className={cn(
        "fixed left-0 top-0 z-50 h-screen bg-slate-900 text-white transition-all duration-200 flex flex-col",
        collapsed ? "w-16" : "w-64"
      )}>
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          {!collapsed && (
            <div>
              <h1 className="text-lg font-bold text-white">EMI Manager</h1>
              <p className="text-xs text-slate-400">Collection Platform</p>
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} className="text-slate-400 hover:text-white p-1">
            {collapsed ? "→" : "←"}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 text-sm transition-colors mx-2 rounded-lg mb-0.5",
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
                title={collapsed ? item.name : undefined}
              >
                <span className="text-base flex-shrink-0">{item.icon}</span>
                {!collapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        {!collapsed && (
          <div className="p-4 border-t border-slate-700">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold">
                {user.firstName[0]}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
                <p className="text-xs text-slate-400 capitalize">{user.role.replace("_", " ")}</p>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
