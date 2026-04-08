"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { LayoutShell } from "@/components/layout-shell";
import { Badge } from "@/components/ui/badge";
import {
  Brain,
  Search,
  DollarSign,
  TrendingUp,
  MessageSquare,
  Lightbulb,
  LayoutDashboard,
  Activity,
  Bot,
  Target,
  ArrowDown,
  Zap,
  Database,
  Building2,
  Shield,
  FileText,
  ChevronDown,
} from "lucide-react";

const SECTIONS = [
  { id: "architecture", label: "Architecture" },
  { id: "features", label: "Features" },
  { id: "data-model", label: "Data Model" },
  { id: "stats", label: "Live Stats" },
];

function StatPill({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="rounded-xl bg-muted border border-white/[0.04] px-4 py-2.5 text-center min-w-[100px]">
      <p className="text-lg font-semibold font-heading tabular-nums">
        {value !== undefined ? value.toLocaleString() : "--"}
      </p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

function AgentNode({
  icon: Icon,
  name,
  description,
  outputs,
  color,
  bgColor,
}: {
  icon: React.ElementType;
  name: string;
  description: string;
  outputs: string[];
  color: string;
  bgColor: string;
}) {
  return (
    <div className="rounded-xl bg-muted border border-white/[0.04] p-4 space-y-2">
      <div className="flex items-center gap-2.5">
        <div className={`rounded-lg p-1.5 ${bgColor}`}>
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
        <div>
          <p className="text-xs font-medium">{name}</p>
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground leading-relaxed">{description}</p>
      <div className="flex flex-wrap gap-1">
        {outputs.map((o) => (
          <Badge key={o} variant="secondary" className="text-[10px] font-normal">
            {o}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function FlowArrow({ className }: { className?: string }) {
  return (
    <div className={`flex justify-center ${className || ""}`}>
      <ChevronDown className="h-5 w-5 text-muted-foreground/30" />
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
  capabilities,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  capabilities: string[];
}) {
  return (
    <div className="rounded-xl bg-muted border border-white/[0.04] p-5 space-y-3">
      <div className="flex items-center gap-2.5">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-medium">{title}</h3>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      <div className="flex flex-wrap gap-1">
        {capabilities.map((c) => (
          <Badge key={c} variant="outline" className="text-[10px] font-normal">
            {c}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function EntityNode({
  name,
  fields,
  color,
}: {
  name: string;
  fields: string[];
  color: string;
}) {
  return (
    <div className="rounded-xl bg-muted border border-white/[0.04] p-3 space-y-1.5">
      <p className={`text-xs font-medium ${color}`}>{name}</p>
      <div className="space-y-0.5">
        {fields.map((f) => (
          <p key={f} className="text-[10px] text-muted-foreground font-mono">{f}</p>
        ))}
      </div>
    </div>
  );
}

export default function SystemPage() {
  const statsData = useQuery(api.stats.getOverview);

  return (
    <LayoutShell fullBleed>
      <div className="flex-1 overflow-y-auto">
        {/* Sticky mini-nav */}
        <nav className="sticky top-0 z-10 bg-card/80 backdrop-blur-xl border-b border-white/[0.04] px-8 py-3">
          <div className="flex items-center gap-6">
            <span className="text-xs font-medium mr-2">System Overview</span>
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
              >
                {s.label}
              </a>
            ))}
          </div>
        </nav>

        <div className="max-w-5xl mx-auto px-8">
          {/* ── Hero ── */}
          <section className="py-16 text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-xl bg-muted border border-white/[0.04] px-3 py-1.5 text-[10px] text-muted-foreground mb-2">
              <Zap className="h-3 w-3" />
              Internal System Reference
            </div>
            <h1 className="text-3xl font-bold tracking-tight font-heading">
              Aucctus Intelligence System
            </h1>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
              An AI-powered market research platform that orchestrates specialized agents to
              analyze product spaces, track competitors, monitor funding, and deliver
              actionable verdicts on whether to pursue, watch, or avoid a market.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <StatPill label="Ideas Tracked" value={statsData?.ideas} />
              <StatPill label="Companies" value={statsData?.companies} />
              <StatPill label="Funding Events" value={statsData?.fundingEvents} />
              <StatPill label="Research Runs" value={statsData?.researchRuns} />
              <StatPill label="Verdicts" value={statsData?.verdicts} />
              <StatPill label="Signals" value={statsData?.signals} />
            </div>
          </section>

          {/* ── Architecture ── */}
          <section id="architecture" className="py-16 space-y-8">
            <div>
              <h2 className="text-xl font-semibold font-heading mb-2">Agent Architecture</h2>
              <p className="text-xs text-muted-foreground max-w-2xl">
                When a user describes a product space, the orchestrator coordinates three
                specialist agents in parallel. Each agent produces structured data that feeds
                into a final synthesis verdict.
              </p>
            </div>

            {/* Flow diagram */}
            <div className="space-y-2">
              {/* Input */}
              <div className="rounded-xl bg-muted border border-white/[0.04] p-4 max-w-sm mx-auto text-center">
                <p className="text-[10px] text-muted-foreground mb-1">Input</p>
                <p className="text-xs font-medium">&quot;Describe a product space to research&quot;</p>
              </div>

              <FlowArrow />

              {/* Orchestrator */}
              <div className="max-w-md mx-auto">
                <AgentNode
                  icon={Brain}
                  name="Orchestrator"
                  description="Coordinates all specialist agents, synthesizes findings, and produces the final verdict with confidence scoring."
                  outputs={["Verdict", "Confidence", "Risk/Opportunity"]}
                  color="text-purple-400"
                  bgColor="bg-purple-500/15"
                />
              </div>

              <FlowArrow />

              {/* Three agents */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <AgentNode
                  icon={Search}
                  name="Incumbents Agent"
                  description="Finds competing companies, extracts features, pricing models, market positioning, and identifies whitespace opportunities."
                  outputs={["Companies", "Features", "Pricing", "Gaps"]}
                  color="text-blue-400"
                  bgColor="bg-blue-500/15"
                />
                <AgentNode
                  icon={DollarSign}
                  name="Funding Agent"
                  description="Tracks funding rounds, investor patterns, capital flow trends. Classifies space maturity based on investment patterns."
                  outputs={["Rounds", "Investors", "Amounts", "Trends"]}
                  color="text-emerald-400"
                  bgColor="bg-emerald-500/15"
                />
                <AgentNode
                  icon={TrendingUp}
                  name="Growth Agent"
                  description="Triangulates market size from TAM reports, hiring trends, search interest, and organic demand signals."
                  outputs={["TAM", "CAGR", "Hiring", "Search Volume"]}
                  color="text-orange-400"
                  bgColor="bg-orange-500/15"
                />
              </div>

              <FlowArrow />

              {/* Output */}
              <div className="rounded-xl bg-muted border border-white/[0.04] p-4 max-w-lg mx-auto">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="rounded-lg p-1.5 bg-primary/15">
                    <Target className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-xs font-medium">Verdict Output</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 py-2">
                    <p className="text-[10px] font-medium text-emerald-400">Pursue</p>
                  </div>
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 py-2">
                    <p className="text-[10px] font-medium text-amber-400">Watch</p>
                  </div>
                  <div className="rounded-lg bg-red-500/10 border border-red-500/20 py-2">
                    <p className="text-[10px] font-medium text-red-400">Avoid</p>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">
                  + confidence score, opportunity/risk factors, timing, key question, evidence gaps
                </p>
              </div>
            </div>
          </section>

          {/* ── Features ── */}
          <section id="features" className="py-16 space-y-8">
            <div>
              <h2 className="text-xl font-semibold font-heading mb-2">Features</h2>
              <p className="text-xs text-muted-foreground max-w-2xl">
                The platform surfaces research through multiple views, each designed for a
                different part of the workflow.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FeatureCard
                icon={MessageSquare}
                title="Chat"
                description="Natural language research interface. Describe a product space and watch agents work in real-time with streaming responses. Verdicts link directly to structured data."
                capabilities={["Streaming agents", "Session history", "Verdict delivery"]}
              />
              <FeatureCard
                icon={Lightbulb}
                title="Ideas"
                description="Portfolio view of all tracked product spaces. See verdict status, confidence trends, and quickly scan which ideas changed since last research."
                capabilities={["Score sparklines", "Status management", "Changed indicators"]}
              />
              <FeatureCard
                icon={FileText}
                title="Idea Detail"
                description="Full drill-down into a single idea. View competitors, funding events, market signals, intelligence alerts, verdict history, and research runs."
                capabilities={["6 data sections", "Expandable lists", "Status toggle"]}
              />
              <FeatureCard
                icon={LayoutDashboard}
                title="Dashboard"
                description="Quick research entry point with tracked ideas overview, real-time signal feed, and active job monitoring. The daily driver view."
                capabilities={["Quick research", "Signal feed", "Active jobs"]}
              />
              <FeatureCard
                icon={Activity}
                title="Monitoring"
                description="Background intelligence gathering. Track active and completed jobs, view scheduled research cadences, and monitor system health."
                capabilities={["Job tracking", "Scheduled intel", "Error visibility"]}
              />
              <FeatureCard
                icon={Bot}
                title="Agents"
                description="System overview of the four research agents. See their roles, available tools, status, and evaluation metrics for output quality."
                capabilities={["Agent cards", "Eval metrics", "Tool registry"]}
              />
            </div>
          </section>

          {/* ── Data Model ── */}
          <section id="data-model" className="py-16 space-y-8">
            <div>
              <h2 className="text-xl font-semibold font-heading mb-2">Data Model</h2>
              <p className="text-xs text-muted-foreground max-w-2xl">
                All research data flows through Convex. Ideas are the root entity — everything
                else links back via <code className="text-[10px] bg-muted px-1 py-0.5 rounded">idea_id</code>.
              </p>
            </div>

            <div className="space-y-3">
              {/* Center: Ideas */}
              <div className="max-w-xs mx-auto">
                <div className="rounded-xl bg-primary/10 border border-primary/20 p-4 text-center space-y-1">
                  <p className="text-sm font-medium text-primary">Ideas</p>
                  <p className="text-[10px] text-muted-foreground font-mono">description, status, current_verdict, score_history</p>
                </div>
              </div>

              <div className="flex justify-center">
                <ArrowDown className="h-4 w-4 text-muted-foreground/30" />
              </div>

              {/* Connected entities */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <EntityNode
                  name="Companies"
                  fields={["name, url", "features, pricing", "differentiator", "data_confidence"]}
                  color="text-blue-400"
                />
                <EntityNode
                  name="Funding Events"
                  fields={["company_name, round", "amount_usd", "lead_investor", "date"]}
                  color="text-emerald-400"
                />
                <EntityNode
                  name="Market Signals"
                  fields={["signal_type, value", "unit", "source_credibility", "captured_at"]}
                  color="text-orange-400"
                />
                <EntityNode
                  name="Verdicts"
                  fields={["recommendation", "confidence", "opportunity/risk", "key_question"]}
                  color="text-purple-400"
                />
                <EntityNode
                  name="Intel Signals"
                  fields={["signal_type", "description", "severity", "detected_at"]}
                  color="text-red-400"
                />
                <EntityNode
                  name="Research Runs"
                  fields={["status", "triggered_by", "agents_completed", "token_usage"]}
                  color="text-muted-foreground"
                />
              </div>
            </div>
          </section>

          {/* ── Live Stats ── */}
          <section id="stats" className="py-16 space-y-8">
            <div>
              <h2 className="text-xl font-semibold font-heading mb-2">Live System Stats</h2>
              <p className="text-xs text-muted-foreground max-w-2xl">
                Real-time counts from the Convex database. Updates automatically as research
                runs complete and new data flows in.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <StatPill label="Ideas" value={statsData?.ideas} />
              <StatPill label="Companies" value={statsData?.companies} />
              <StatPill label="Funding Events" value={statsData?.fundingEvents} />
              <StatPill label="Research Runs" value={statsData?.researchRuns} />
              <StatPill label="Verdicts" value={statsData?.verdicts} />
              <StatPill label="Intel Signals" value={statsData?.signals} />
            </div>

            <div className="rounded-xl bg-muted border border-white/[0.04] p-6 text-center">
              <p className="text-xs text-muted-foreground">
                Powered by Convex (real-time database) + Claude (agent orchestration) + Tavily &amp; Exa (web research)
              </p>
            </div>
          </section>

          {/* Bottom spacer */}
          <div className="h-8" />
        </div>
      </div>
    </LayoutShell>
  );
}
