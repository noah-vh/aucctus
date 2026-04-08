"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  Brain,
  Search,
  DollarSign,
  TrendingUp,
  ChevronDown,
  ChevronRight,
  Loader2,
  CheckCircle2,
  XCircle,
  SkipForward,
  Wrench,
  Settings,
  ArrowRight,
} from "lucide-react";

export interface AgentEvent {
  type:
    | "status"
    | "agent_start"
    | "agent_end"
    | "tool_call"
    | "tool_result"
    | "verdict"
    | "error"
    | "done";
  agent: string;
  message?: string;
  tool?: string;
  args?: any;
  data?: any;
  timestamp: number;
}

export const agentMeta: Record<
  string,
  { label: string; icon: React.ElementType; color: string; bgColor: string }
> = {
  system: {
    label: "System",
    icon: Settings,
    color: "text-muted-foreground",
    bgColor: "bg-muted",
  },
  orchestrator: {
    label: "Orchestrator",
    icon: Brain,
    color: "text-purple-400",
    bgColor: "bg-purple-500/15",
  },
  incumbents: {
    label: "Incumbents",
    icon: Search,
    color: "text-blue-400",
    bgColor: "bg-blue-500/15",
  },
  funding: {
    label: "Funding",
    icon: DollarSign,
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/15",
  },
  growth: {
    label: "Growth",
    icon: TrendingUp,
    color: "text-orange-400",
    bgColor: "bg-orange-500/15",
  },
};

interface AgentThreadProps {
  events: AgentEvent[];
  className?: string;
}

/** Pair each tool_call with its following tool_result using a queue per tool name */
interface ToolPair {
  call: AgentEvent;
  result?: AgentEvent;
}

function pairToolCalls(events: AgentEvent[]): ToolPair[] {
  const pairs: ToolPair[] = [];
  const pendingQueues = new Map<string, ToolPair[]>(); // tool name -> queue of unpaired calls

  for (const e of events) {
    if (e.type === "tool_call" && e.tool) {
      const pair: ToolPair = { call: e };
      pairs.push(pair);
      if (!pendingQueues.has(e.tool)) pendingQueues.set(e.tool, []);
      pendingQueues.get(e.tool)!.push(pair);
    } else if (e.type === "tool_result" && e.tool) {
      const queue = pendingQueues.get(e.tool);
      if (queue && queue.length > 0) {
        const oldest = queue.shift()!;
        oldest.result = e;
      }
    }
  }

  return pairs;
}

function ToolPairLine({ pair }: { pair: ToolPair }) {
  const { call, result } = pair;
  const msg = result?.message || "";
  const isError = msg.startsWith("Error") || msg === "Error";
  const isSkipped = msg.includes("Duplicate skipped") || msg.includes("already exists");

  let icon;
  let textClass = "text-muted-foreground/70";
  let resultClass = "text-muted-foreground/50";

  if (!result) {
    icon = <Loader2 className="h-2.5 w-2.5 mt-0.5 text-muted-foreground/50 shrink-0 animate-spin" />;
  } else if (isSkipped) {
    icon = <SkipForward className="h-2.5 w-2.5 mt-0.5 text-amber-500/50 shrink-0" />;
    textClass = "text-muted-foreground/50";
    resultClass = "text-amber-500/40";
  } else if (isError) {
    icon = <XCircle className="h-2.5 w-2.5 mt-0.5 text-red-500/60 shrink-0" />;
    textClass = "text-red-400/60";
    resultClass = "text-red-400/50";
  } else {
    icon = <CheckCircle2 className="h-2.5 w-2.5 mt-0.5 text-emerald-500/50 shrink-0" />;
  }

  return (
    <div className="flex items-start gap-1.5">
      {icon}
      <div className="min-w-0">
        <span className={cn(textClass)}>
          <span className="font-mono">{call.tool}</span>
          {call.args?.query && (
            <span className="ml-1 text-muted-foreground/40 italic">
              &quot;{String(call.args.query).slice(0, 50)}&quot;
            </span>
          )}
        </span>
        {result && msg && (
          <span className={cn(resultClass)}>
            <ArrowRight className="h-2 w-2 inline mx-1 -mt-px" />
            <span>{msg}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export function AgentThread({ events, className }: AgentThreadProps) {
  const [expanded, setExpanded] = useState(false);

  if (events.length === 0) return null;

  const pairs = pairToolCalls(events);
  const endEvent = events.find((e) => e.type === "agent_end");
  const isDone = !!endEvent || events.some((e) => e.type === "error");
  const isRunning = !isDone && events.some((e) => e.type === "agent_start" || e.type === "tool_call");

  // Show last 3 pairs when collapsed, all when expanded
  const visiblePairs = expanded ? pairs : pairs.slice(-3);
  const hiddenCount = expanded ? 0 : Math.max(0, pairs.length - 3);

  return (
    <div className={cn("text-xs", className)}>
      {/* Tool call pairs */}
      {visiblePairs.length > 0 && (
        <div className="space-y-0.5 border-l border-border/30 pl-2">
          {visiblePairs.map((pair, i) => (
            <ToolPairLine key={i} pair={pair} />
          ))}
        </div>
      )}

      {/* Expand/collapse */}
      {hiddenCount > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="flex items-center gap-1 mt-1 ml-2 text-muted-foreground/40 hover:text-muted-foreground/60 transition-colors"
        >
          <ChevronRight className="h-2.5 w-2.5" />
          <span>{hiddenCount} more</span>
        </button>
      )}
      {expanded && pairs.length > 3 && (
        <button
          onClick={() => setExpanded(false)}
          className="flex items-center gap-1 mt-1 ml-2 text-muted-foreground/40 hover:text-muted-foreground/60 transition-colors"
        >
          <ChevronDown className="h-2.5 w-2.5" />
          <span>show less</span>
        </button>
      )}

      {/* Summary */}
      {endEvent && (
        <div className="flex items-center gap-1.5 mt-1.5 text-foreground/70 font-medium">
          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
          <span>{endEvent.message}</span>
        </div>
      )}

      {/* Running */}
      {isRunning && !endEvent && (
        <div className="flex items-center gap-1.5 mt-1.5 text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>Working...</span>
        </div>
      )}
    </div>
  );
}
