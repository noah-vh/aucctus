"use client";

import { LayoutShell } from "@/components/layout-shell";
import { AgentCard, AGENT_DEFINITIONS } from "@/components/agent-card";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { BarChart3, Shield, Zap, Target } from "lucide-react";

const evalCategories = [
  {
    name: "Agent Output Quality",
    icon: Target,
    metrics: [
      "Coverage recall",
      "Feature accuracy",
      "Amount accuracy",
      "Source diversity",
      "Reasoning coherence",
    ],
  },
  {
    name: "System Behavior",
    icon: Shield,
    metrics: [
      "Consistency",
      "Delta accuracy",
      "Brain integrity",
      "Idempotency",
    ],
  },
  {
    name: "Meta-Evals",
    icon: BarChart3,
    metrics: [
      "Sensitivity",
      "Specificity",
      "Score distribution",
      "Human agreement",
    ],
  },
];

export default function AgentsPage() {
  return (
    <LayoutShell
      title="Agents"
      description="Research agent system overview"
    >
      {/* Agent cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 mb-8">
        {AGENT_DEFINITIONS.map((agent) => (
          <AgentCard key={agent.name} agent={agent} />
        ))}
      </div>

      <Separator className="my-8" />

      {/* Eval System Overview */}
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-semibold font-heading mb-1">
            Evaluation System
          </h2>
          <p className="text-xs text-muted-foreground">
            Quality metrics tracked across every research run
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {evalCategories.map((category) => (
            <Card key={category.name}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <category.icon className="h-3.5 w-3.5" />
                  {category.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {category.metrics.map((metric) => (
                    <div
                      key={metric}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-muted-foreground">{metric}</span>
                      <span className="text-[10px] font-mono text-muted-foreground/50">
                        --
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-[10px] text-muted-foreground/60">
                  Scores populate after research runs
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Eval Scorecard Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Zap className="h-3.5 w-3.5" />
              Latest Eval Scorecard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl bg-muted border border-white/[0.04] p-6 text-center">
              <p className="text-xs text-muted-foreground mb-2">
                No evaluations run yet
              </p>
              <p className="text-[10px] text-muted-foreground/60 max-w-md mx-auto">
                Research a product space to generate evaluation scores. Each run
                produces a full scorecard measuring coverage, accuracy, diversity,
                reasoning quality, and system integrity.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </LayoutShell>
  );
}
