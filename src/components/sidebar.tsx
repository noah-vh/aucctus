"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  MessageSquare,
  Lightbulb,
  Activity,
  Bot,
  Radar,
  BarChart3,
  ArrowLeftRight,
  Info,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Chat", href: "/chat", icon: MessageSquare },
  { label: "Ideas", href: "/ideas", icon: Lightbulb },
  { label: "Monitoring", href: "/monitoring", icon: Activity },
  { label: "Agents", href: "/agents", icon: Bot },
  { label: "Trends", href: "/trends", icon: BarChart3 },
  { label: "Compare", href: "/compare", icon: ArrowLeftRight },
  { label: "System", href: "/system", icon: Info },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-52 flex-col bg-transparent py-5 px-3">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-3 mb-6">
        <Radar className="h-5 w-5 text-primary" />
        <span className="text-base font-semibold tracking-tight font-heading">
          Aucctus
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all",
                isActive
                  ? "bg-foreground/[0.08] text-foreground"
                  : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_2px] shadow-emerald-500/30" />
          <span className="text-[11px] text-muted-foreground">System healthy</span>
        </div>
      </div>
    </aside>
  );
}
