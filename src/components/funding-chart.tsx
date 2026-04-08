"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DollarSign } from "lucide-react";

interface FundingEvent {
  company: string;
  round: string;
  amount_usd?: number;
  date: string;
  lead_investor?: string;
}

interface FundingChartProps {
  events: FundingEvent[];
  className?: string;
}

const roundColors: Record<string, string> = {
  seed: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  pre_seed: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  "pre-seed": "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  a: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  "series a": "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  b: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30",
  "series b": "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30",
  c: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
  "series c": "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
  d: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  "series d": "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  e: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  "series e": "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  growth: "bg-muted text-muted-foreground border-muted-foreground/20",
  acquisition: "bg-zinc-800/80 text-zinc-100 border-zinc-700",
};

function resolveRoundColor(round: string): string {
  const key = round.toLowerCase();
  // Direct match
  if (roundColors[key]) return roundColors[key];
  // Series X pattern
  if (/series\s+[a-z]/i.test(key)) {
    const letter = key.replace(/series\s+/i, "").trim();
    const letterKey = `series ${letter}`;
    if (roundColors[letterKey]) return roundColors[letterKey];
    // D and above = red
    if (letter >= "d") return roundColors["d"];
  }
  return roundColors["growth"];
}

function formatAmount(amount_usd: number): string {
  if (amount_usd >= 1_000_000_000) {
    return `$${(amount_usd / 1_000_000_000).toFixed(1)}B`;
  }
  if (amount_usd >= 1_000_000) {
    return `$${(amount_usd / 1_000_000).toFixed(0)}M`;
  }
  if (amount_usd >= 1_000) {
    return `$${(amount_usd / 1_000).toFixed(0)}K`;
  }
  return `$${amount_usd}`;
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function FundingChart({ events, className }: FundingChartProps) {
  if (events.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center py-10 text-muted-foreground",
          className
        )}
      >
        <DollarSign className="h-8 w-8 mb-2 opacity-40" />
        <p className="text-sm">No funding events recorded</p>
      </div>
    );
  }

  const sorted = [...events].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap gap-2">
        {sorted.map((event, i) => (
          <div
            key={i}
            className="flex flex-col gap-1 rounded-lg border bg-card p-3 min-w-[140px] max-w-[200px] shrink-0"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] px-1.5 py-0 uppercase tracking-wider font-semibold",
                  resolveRoundColor(event.round)
                )}
              >
                {event.round}
              </Badge>
              <span className="text-[10px] text-muted-foreground tabular-nums">
                {formatDate(event.date)}
              </span>
            </div>

            <div>
              <p className="text-sm font-semibold leading-tight">{event.company}</p>
              {event.amount_usd != null && (
                <p className="font-mono text-base font-bold tabular-nums">
                  {formatAmount(event.amount_usd)}
                </p>
              )}
            </div>

            {event.lead_investor && (
              <p className="text-xs text-muted-foreground truncate">
                {event.lead_investor}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
