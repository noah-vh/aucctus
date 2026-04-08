"use client";

import { cn } from "@/lib/utils";
import {
  Search,
  DollarSign,
  Newspaper,
  ArrowRightLeft,
  Building2,
  Zap,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface ActivityEntry {
  activity_type: string;
  description: string;
  source: string;
  created_at: number;
  details?: string;
}

interface ActivityFeedProps {
  entries: ActivityEntry[];
  className?: string;
}

const activityIcons: Record<string, React.ReactNode> = {
  research_run: <Search className="h-3.5 w-3.5" />,
  funding_detected: <DollarSign className="h-3.5 w-3.5" />,
  news_alert: <Newspaper className="h-3.5 w-3.5" />,
  verdict_changed: <ArrowRightLeft className="h-3.5 w-3.5" />,
  company_updated: <Building2 className="h-3.5 w-3.5" />,
  signal_generated: <Zap className="h-3.5 w-3.5" />,
  job_completed: <CheckCircle2 className="h-3.5 w-3.5" />,
};

const sourceLabels: Record<string, string> = {
  full_rescan: "Full Rescan",
  funding_pulse: "Daily Pulse",
  news_monitor: "News Monitor",
  manual: "Manual",
  event: "Event Triggered",
};

function formatRelativeTime(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function ActivityFeed({ entries, className }: ActivityFeedProps) {
  if (entries.length === 0) {
    return (
      <div className={cn("text-center py-8 text-muted-foreground", className)}>
        <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No activity yet</p>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      {/* Timeline line */}
      <div className="absolute left-[17px] top-2 bottom-2 w-px bg-border" />

      <div className="space-y-0">
        {entries.map((entry, i) => (
          <div key={i} className="relative flex items-start gap-3 py-2.5 pl-1">
            {/* Timeline dot */}
            <div className="relative z-10 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-background border border-border">
              <span className="text-muted-foreground">
                {activityIcons[entry.activity_type] || (
                  <AlertCircle className="h-3.5 w-3.5" />
                )}
              </span>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pt-px">
              <p className="text-sm leading-snug">{entry.description}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground">
                  {formatRelativeTime(entry.created_at)}
                </span>
                <span className="text-xs text-muted-foreground/50">-</span>
                <span className="text-xs text-muted-foreground">
                  {sourceLabels[entry.source] || entry.source}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
