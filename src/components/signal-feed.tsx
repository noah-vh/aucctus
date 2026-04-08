"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  UserPlus,
  Building2,
  ArrowRightLeft,
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertCircle,
  Zap,
} from "lucide-react";

interface Signal {
  signal_type: string;
  description: string;
  severity: string;
  detected_at: number;
  idea_description?: string;
}

interface SignalFeedProps {
  signals: Signal[];
  className?: string;
}

const signalIcons: Record<string, React.ReactNode> = {
  new_entrant: <UserPlus className="h-4 w-4" />,
  acquisition: <Building2 className="h-4 w-4" />,
  pivot: <ArrowRightLeft className="h-4 w-4" />,
  funding_spike: <DollarSign className="h-4 w-4" />,
  funding_drought: <TrendingDown className="h-4 w-4" />,
  growth_acceleration: <TrendingUp className="h-4 w-4" />,
  growth_stall: <TrendingDown className="h-4 w-4" />,
  new_category_entrant: <Zap className="h-4 w-4" />,
};

const severityStyles: Record<string, string> = {
  high: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  medium: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  low: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
};

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function SignalFeed({ signals, className }: SignalFeedProps) {
  if (signals.length === 0) {
    return (
      <div className={cn("text-center py-8 text-muted-foreground", className)}>
        <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No signals detected yet</p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-1", className)}>
      {signals.map((signal, i) => (
        <div
          key={i}
          className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/50 transition-colors"
        >
          <div className="mt-0.5 shrink-0 text-muted-foreground">
            {signalIcons[signal.signal_type] || <AlertCircle className="h-4 w-4" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm leading-snug">{signal.description}</p>
            {signal.idea_description && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {signal.idea_description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] px-1.5 py-0 uppercase tracking-wider",
                severityStyles[signal.severity]
              )}
            >
              {signal.severity}
            </Badge>
            <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
              {formatTimeAgo(signal.detected_at)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
