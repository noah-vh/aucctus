"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { VerdictBadge } from "./verdict-badge";
import { ConfidenceMeter } from "./confidence-meter";
import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  AlertTriangle,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  Clock,
} from "lucide-react";

interface VerdictCardProps {
  verdict: {
    recommendation: string;
    previous_recommendation?: string;
    recommendation_changed: boolean;
    confidence: number;
    summary: string;
    delta_narrative?: string;
    opportunity_score: number;
    opportunity_factors: string[];
    risk_score: number;
    risk_factors: string[];
    timing: string;
    competitive_density: string;
    funding_signal: string;
    growth_signal: string;
    key_question: string;
    evidence_gaps: string[];
  };
  className?: string;
}

const trendIcons: Record<string, React.ReactNode> = {
  accelerating: <TrendingUp className="h-4 w-4 text-emerald-500" />,
  hot: <TrendingUp className="h-4 w-4 text-emerald-500" />,
  warming: <ArrowUpRight className="h-4 w-4 text-amber-500" />,
  steady: <Minus className="h-4 w-4 text-muted-foreground" />,
  stable: <Minus className="h-4 w-4 text-muted-foreground" />,
  decelerating: <TrendingDown className="h-4 w-4 text-red-500" />,
  cooling: <ArrowDownRight className="h-4 w-4 text-red-500" />,
  uncertain: <HelpCircle className="h-4 w-4 text-muted-foreground" />,
};

const timingLabels: Record<string, string> = {
  too_early: "Too Early",
  early: "Early Mover Window",
  right_time: "Right Time",
  late: "Late Entry",
};

export function VerdictCard({ verdict, className }: VerdictCardProps) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      {/* Header with verdict badge and confidence */}
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <VerdictBadge verdict={verdict.recommendation} size="lg" />
              {verdict.recommendation_changed && verdict.previous_recommendation && (
                <span className="text-xs text-muted-foreground">
                  Changed from{" "}
                  <VerdictBadge
                    verdict={verdict.previous_recommendation}
                    size="sm"
                  />
                </span>
              )}
            </div>
            <CardTitle className="text-xl">Market Verdict</CardTitle>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-3xl font-bold tabular-nums">
              {verdict.confidence}
              <span className="text-lg text-muted-foreground">%</span>
            </div>
            <p className="text-xs text-muted-foreground">Confidence</p>
          </div>
        </div>
        <ConfidenceMeter value={verdict.confidence} size="lg" showLabel={false} />
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Summary */}
        <p className="text-base leading-relaxed text-foreground/90">
          {verdict.summary}
        </p>

        {/* Delta narrative - only shown on re-runs */}
        {verdict.delta_narrative && (
          <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-4">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-1">
              What Changed
            </p>
            <p className="text-sm text-amber-900/80 dark:text-amber-200/80">
              {verdict.delta_narrative}
            </p>
          </div>
        )}

        <Separator />

        {/* Signal indicators grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SignalIndicator
            label="Timing"
            value={timingLabels[verdict.timing] || verdict.timing}
            icon={<Clock className="h-4 w-4" />}
          />
          <SignalIndicator
            label="Competition"
            value={verdict.competitive_density}
            icon={trendIcons[verdict.competitive_density] || null}
          />
          <SignalIndicator
            label="Funding"
            value={verdict.funding_signal}
            icon={trendIcons[verdict.funding_signal] || null}
          />
          <SignalIndicator
            label="Growth"
            value={verdict.growth_signal}
            icon={trendIcons[verdict.growth_signal] || null}
          />
        </div>

        <Separator />

        {/* Opportunity vs Risk */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">Opportunity</h4>
              <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {verdict.opportunity_score}/100
              </span>
            </div>
            <ul className="space-y-1.5">
              {verdict.opportunity_factors.map((factor, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <ArrowUpRight className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                  {factor}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">Risk</h4>
              <span className="font-mono text-sm font-semibold text-red-600 dark:text-red-400">
                {verdict.risk_score}/100
              </span>
            </div>
            <ul className="space-y-1.5">
              {verdict.risk_factors.map((factor, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-red-500 shrink-0" />
                  {factor}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator />

        {/* Key question */}
        <div className="rounded-lg bg-primary/5 border border-primary/10 p-4">
          <p className="text-sm font-medium text-primary mb-1">
            Key Question to Answer Next
          </p>
          <p className="text-sm">{verdict.key_question}</p>
        </div>

        {/* Evidence gaps */}
        {verdict.evidence_gaps.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground">
              Evidence Gaps
            </h4>
            <div className="flex flex-wrap gap-2">
              {verdict.evidence_gaps.map((gap, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {gap}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SignalIndicator({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-sm font-medium capitalize">{value}</span>
      </div>
    </div>
  );
}
