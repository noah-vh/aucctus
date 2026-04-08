import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Bot, Search, TrendingUp, DollarSign, Brain } from "lucide-react";

interface AgentCardProps {
  agent: {
    name: string;
    role: string;
    description: string;
    tools: string[];
    color: string;
    icon: "orchestrator" | "incumbents" | "funding" | "growth";
    status?: "active" | "idle" | "running";
  };
  className?: string;
}

const agentIcons = {
  orchestrator: Brain,
  incumbents: Search,
  funding: DollarSign,
  growth: TrendingUp,
};

const agentIconColors = {
  orchestrator: { bg: "bg-purple-500/15", text: "text-purple-500" },
  incumbents: { bg: "bg-blue-500/15", text: "text-blue-500" },
  funding: { bg: "bg-emerald-500/15", text: "text-emerald-500" },
  growth: { bg: "bg-orange-500/15", text: "text-orange-500" },
};

const statusStyles = {
  active: "bg-emerald-500",
  idle: "bg-muted-foreground/30",
  running: "bg-amber-500 animate-pulse",
};

export function AgentCard({ agent, className }: AgentCardProps) {
  const Icon = agentIcons[agent.icon] || Bot;
  const iconColor = agentIconColors[agent.icon] || { bg: "bg-muted", text: "text-muted-foreground" };
  const status = agent.status || "idle";

  return (
    <Card className={cn(className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className={cn("rounded-lg p-1.5", iconColor.bg)}>
              <Icon className={cn("h-4 w-4", iconColor.text)} />
            </div>
            <div>
              <CardTitle className="text-sm">{agent.name}</CardTitle>
              <p className="text-[10px] text-muted-foreground">{agent.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={cn("h-1.5 w-1.5 rounded-full", statusStyles[status])}
            />
            <span className="text-[10px] text-muted-foreground capitalize">
              {status}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground leading-relaxed">
          {agent.description}
        </p>
        <div className="flex flex-wrap gap-1">
          {agent.tools.map((tool) => (
            <Badge key={tool} variant="secondary" className="text-[10px] font-normal font-mono">
              {tool}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Default agent definitions
export const AGENT_DEFINITIONS = [
  {
    name: "Orchestrator",
    role: "Strategic Advisor",
    description:
      "Coordinates research across all specialists. Reads their findings, compares against historical data, and produces the final verdict with confidence scoring and evidence gaps.",
    tools: ["research_incumbents", "research_funding", "research_growth", "query_brain"],
    color: "purple",
    icon: "orchestrator" as const,
  },
  {
    name: "Incumbents",
    role: "Competitive Intelligence",
    description:
      "Finds and characterizes companies in the product space. Extracts features, pricing models, and market positioning. Identifies gaps and whitespace opportunities.",
    tools: ["exa_search", "tavily_search", "web_fetch", "upsert_company", "query_brain"],
    color: "blue",
    icon: "incumbents" as const,
  },
  {
    name: "Funding",
    role: "Capital Markets Analyst",
    description:
      "Tracks funding events, investor patterns, and capital flow trends. Classifies space maturity and signals based on investment patterns.",
    tools: ["exa_search", "tavily_search", "web_fetch", "insert_funding", "query_brain"],
    color: "green",
    icon: "funding" as const,
  },
  {
    name: "Growth",
    role: "Market Analyst",
    description:
      "Triangulates market size and growth trajectory from TAM reports, hiring trends, search interest, and organic demand signals. Always reports ranges, never false precision.",
    tools: ["tavily_search", "exa_search", "web_fetch", "insert_signal", "query_brain"],
    color: "orange",
    icon: "growth" as const,
  },
];
