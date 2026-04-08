"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { LayoutShell } from "@/components/layout-shell";
import { VerdictBadge } from "@/components/verdict-badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Building2,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Activity,
  FileText,
  Shield,
  Target,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import Link from "next/link";

const PREVIEW_COUNT = 3;

function formatMoney(n: number | undefined): string {
  if (!n) return "—";
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function confidenceBadge(level: string) {
  const map: Record<string, string> = {
    high: "border-emerald-500/30 text-emerald-500",
    medium: "border-amber-500/30 text-amber-500",
    low: "border-red-500/30 text-red-500",
  };
  return map[level] || "";
}

function SectionHeader({
  icon: Icon,
  title,
  count,
  total,
  expanded,
  onToggle,
}: {
  icon: React.ElementType;
  title: string;
  count?: number;
  total?: number;
  expanded?: boolean;
  onToggle?: () => void;
}) {
  return (
    <CardHeader className="pb-2">
      <CardTitle className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
          {title}
          {count !== undefined && (
            <span className="text-[10px] font-normal text-muted-foreground">{count}</span>
          )}
        </span>
        {total !== undefined && total > PREVIEW_COUNT && onToggle && (
          <button
            onClick={onToggle}
            className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {expanded ? "Show less" : `View all ${total}`}
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        )}
      </CardTitle>
    </CardHeader>
  );
}

export default function IdeaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const ideaId = id as Id<"ideas">;

  const ideaWithVerdicts = useQuery(api.ideas.getWithVerdicts, { id: ideaId });
  const updateStatus = useMutation(api.ideas.updateStatus);
  const companies = useQuery(api.brain.getCompaniesByIdea, { idea_id: ideaId });
  const funding = useQuery(api.brain.getFundingByIdea, { idea_id: ideaId });
  const marketSignals = useQuery(api.brain.getSignalsByIdea, { idea_id: ideaId });
  const intelSignals = useQuery(api.signals.getByIdea, { idea_id: ideaId });
  const researchRuns = useQuery(api.research_runs.getByIdea, { idea_id: ideaId });

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggle = (key: string) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  const isExpanded = (key: string) => expanded[key] ?? false;

  if (ideaWithVerdicts === undefined) {
    return (
      <LayoutShell>
        <div className="py-16 text-center text-muted-foreground text-xs">Loading...</div>
      </LayoutShell>
    );
  }

  if (!ideaWithVerdicts) {
    return (
      <LayoutShell>
        <div className="py-16 text-center text-xs text-muted-foreground">Idea not found</div>
      </LayoutShell>
    );
  }

  const idea = ideaWithVerdicts;
  const latestVerdict = idea.verdicts?.[0] ?? null;

  const visibleCompanies = isExpanded("companies") ? companies : companies?.slice(0, PREVIEW_COUNT);
  const visibleFunding = isExpanded("funding") ? funding : funding?.slice(0, PREVIEW_COUNT);
  const visibleMarket = isExpanded("market") ? marketSignals : marketSignals?.slice(0, PREVIEW_COUNT);
  const visibleIntel = isExpanded("intel") ? intelSignals : intelSignals?.slice(0, PREVIEW_COUNT);
  const visibleVerdicts = isExpanded("verdicts") ? idea.verdicts : idea.verdicts?.slice(0, PREVIEW_COUNT);
  const visibleRuns = isExpanded("runs") ? researchRuns : researchRuns?.slice(0, PREVIEW_COUNT);

  return (
    <LayoutShell
      title={idea.description}
      actions={
        <Link href="/ideas">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" />
            Back
          </Button>
        </Link>
      }
    >
      {/* Status bar */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center gap-0.5 rounded-xl bg-foreground/[0.04] border border-white/[0.04] p-1">
          {(["active", "paused", "archived"] as const).map((s) => (
            <button
              key={s}
              onClick={() => updateStatus({ id: ideaId, status: s })}
              className={cn(
                "rounded-lg px-3 py-1 text-[11px] font-medium capitalize transition-all",
                idea.status === s
                  ? "bg-foreground/[0.08] text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {s}
            </button>
          ))}
        </div>
        {idea.last_researched_at && (
          <span className="text-[10px] text-muted-foreground">
            Last researched {formatDate(idea.last_researched_at)}
          </span>
        )}
        {latestVerdict && (
          <VerdictBadge verdict={latestVerdict.recommendation} size="sm" />
        )}
      </div>

      {/* Latest verdict — always visible, compact */}
      {latestVerdict && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Target className="h-3.5 w-3.5" />
              Latest Verdict
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs leading-relaxed">{latestVerdict.summary}</p>

            {latestVerdict.delta_narrative && (
              <div className="rounded-xl bg-muted border border-white/[0.04] px-3 py-2.5">
                <p className="text-[10px] font-medium text-muted-foreground mb-0.5">What changed</p>
                <p className="text-xs">{latestVerdict.delta_narrative}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Timing", value: latestVerdict.timing },
                { label: "Competition", value: latestVerdict.competitive_density },
                { label: "Funding", value: latestVerdict.funding_signal },
                { label: "Growth", value: latestVerdict.growth_signal },
              ].map((s) => (
                <div key={s.label} className="rounded-xl bg-muted border border-white/[0.04] px-3 py-2">
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  <p className="text-xs font-medium capitalize">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-medium text-muted-foreground mb-1">
                  Opportunity ({latestVerdict.opportunity_score}/10)
                </p>
                <ul className="space-y-0.5">
                  {latestVerdict.opportunity_factors.slice(0, 3).map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[10px]">
                      <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500 mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                  {latestVerdict.opportunity_factors.length > 3 && (
                    <li className="text-[10px] text-muted-foreground pl-4">
                      +{latestVerdict.opportunity_factors.length - 3} more
                    </li>
                  )}
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground mb-1">
                  Risk ({latestVerdict.risk_score}/10)
                </p>
                <ul className="space-y-0.5">
                  {latestVerdict.risk_factors.slice(0, 3).map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[10px]">
                      <AlertTriangle className="h-2.5 w-2.5 text-amber-500 mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                  {latestVerdict.risk_factors.length > 3 && (
                    <li className="text-[10px] text-muted-foreground pl-4">
                      +{latestVerdict.risk_factors.length - 3} more
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="rounded-xl bg-muted border border-white/[0.04] px-3 py-2">
              <p className="text-[10px] font-medium text-muted-foreground mb-0.5">Key question</p>
              <p className="text-xs">{latestVerdict.key_question}</p>
            </div>

            {latestVerdict.evidence_gaps.length > 0 && (
              <div className="flex flex-wrap gap-1">
                <span className="text-[10px] text-muted-foreground mr-1">Gaps:</span>
                {latestVerdict.evidence_gaps.map((g, i) => (
                  <Badge key={i} variant="outline" className="text-[10px]">{g}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Data grid — each section is preview + expand */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Competitors */}
        <Card>
          <SectionHeader icon={Building2} title="Competitors" count={companies?.length ?? 0} total={companies?.length} expanded={isExpanded("companies")} onToggle={() => toggle("companies")} />
          <CardContent>
            {companies === undefined ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : companies.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">None found yet</p>
            ) : (
              <div className="space-y-2">
                {visibleCompanies!.map((c) => (
                  <div key={c._id} onClick={() => router.push(`/companies/${c._id}`)} className="rounded-xl bg-muted border border-white/[0.04] p-3 space-y-2 cursor-pointer hover:border-white/[0.08] transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-xs font-medium truncate">{c.name}</p>
                        {c.url && (
                          <a href={c.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-muted-foreground hover:text-foreground shrink-0">
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                      <Badge variant="outline" className={`text-[10px] shrink-0 ${confidenceBadge(c.data_confidence)}`}>
                        {c.data_confidence}
                      </Badge>
                    </div>
                    {c.description && (
                      <p className="text-[10px] text-muted-foreground line-clamp-1">{c.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {c.features.slice(0, 3).map((f, i) => (
                        <Badge key={i} variant="secondary" className="text-[10px] font-normal">{f}</Badge>
                      ))}
                      {c.features.length > 3 && (
                        <Badge variant="secondary" className="text-[10px] font-normal">+{c.features.length - 3}</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
                      {c.pricing_model && <span>{c.pricing_model}</span>}
                      {c.employee_estimate && <span>~{c.employee_estimate} emp</span>}
                      {c.founded_year && <span>Est. {c.founded_year}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Funding */}
        <Card>
          <SectionHeader icon={DollarSign} title="Funding" count={funding?.length ?? 0} total={funding?.length} expanded={isExpanded("funding")} onToggle={() => toggle("funding")} />
          <CardContent>
            {funding === undefined ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : funding.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">None tracked yet</p>
            ) : (
              <div className="space-y-2">
                {visibleFunding!.map((e) => (
                  <div key={e._id} className="flex items-center justify-between gap-2 rounded-xl bg-muted border border-white/[0.04] p-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium truncate">{e.company_name}</p>
                        <Badge variant="secondary" className="text-[10px] shrink-0">{e.round}</Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {e.date}{e.lead_investor ? ` · ${e.lead_investor}` : ""}
                      </p>
                    </div>
                    <p className="text-xs font-medium font-mono shrink-0">{formatMoney(e.amount_usd)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Market Signals */}
        <Card>
          <SectionHeader icon={TrendingUp} title="Market Signals" count={marketSignals?.length ?? 0} total={marketSignals?.length} expanded={isExpanded("market")} onToggle={() => toggle("market")} />
          <CardContent>
            {marketSignals === undefined ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : marketSignals.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">None captured yet</p>
            ) : (
              <div className="space-y-2">
                {visibleMarket!.map((sig) => (
                  <div key={sig._id} className="flex items-center justify-between gap-2 rounded-xl bg-muted border border-white/[0.04] p-3">
                    <div className="min-w-0">
                      <Badge variant="secondary" className="text-[10px] capitalize">{sig.signal_type.replace(/_/g, " ")}</Badge>
                      <p className="text-xs font-medium font-mono mt-0.5">{sig.value}{sig.unit ? ` ${sig.unit}` : ""}</p>
                    </div>
                    <Badge variant="outline" className={`text-[10px] shrink-0 ${confidenceBadge(sig.source_credibility)}`}>
                      {sig.source_credibility}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Intel Alerts */}
        <Card>
          <SectionHeader icon={Shield} title="Alerts" count={intelSignals?.length ?? 0} total={intelSignals?.length} expanded={isExpanded("intel")} onToggle={() => toggle("intel")} />
          <CardContent>
            {intelSignals === undefined ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : intelSignals.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">None yet</p>
            ) : (
              <div className="space-y-2">
                {visibleIntel!.map((sig) => {
                  const sevColors: Record<string, string> = {
                    critical: "border-red-500/30 text-red-500",
                    high: "border-red-500/30 text-red-400",
                    medium: "border-amber-500/30 text-amber-500",
                    low: "border-blue-500/30 text-blue-400",
                  };
                  return (
                    <div key={sig._id} className="flex items-start gap-2 rounded-xl bg-muted border border-white/[0.04] p-3">
                      <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] leading-relaxed line-clamp-2">{sig.description}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Badge variant="outline" className={`text-[10px] capitalize ${sevColors[sig.severity] || ""}`}>
                            {sig.severity}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">{formatDate(sig.detected_at)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Verdict History */}
        <Card>
          <SectionHeader icon={FileText} title="Verdict History" count={idea.verdicts?.length ?? 0} total={idea.verdicts?.length} expanded={isExpanded("verdicts")} onToggle={() => toggle("verdicts")} />
          <CardContent>
            {!idea.verdicts || idea.verdicts.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">No verdicts yet</p>
            ) : (
              <div className="space-y-2">
                {visibleVerdicts!.map((v) => (
                  <div key={v._id} className="rounded-xl bg-muted border border-white/[0.04] p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <VerdictBadge verdict={v.recommendation} size="sm" />
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {Math.round(v.confidence * 100)}%
                        </span>
                      </div>
                      {v.recommendation_changed && (
                        <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-500">Changed</Badge>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground line-clamp-1">{v.summary}</p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span>Opp {v.opportunity_score}/10</span>
                      <span>·</span>
                      <span>Risk {v.risk_score}/10</span>
                      <span>·</span>
                      <span className="capitalize">{v.timing}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Research Runs */}
        <Card>
          <SectionHeader icon={Activity} title="Research Runs" count={researchRuns?.length ?? 0} total={researchRuns?.length} expanded={isExpanded("runs")} onToggle={() => toggle("runs")} />
          <CardContent>
            {researchRuns === undefined ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : researchRuns.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">No runs yet</p>
            ) : (
              <div className="space-y-2">
                {visibleRuns!.map((run) => {
                  const statusIcon =
                    run.status === "completed" ? <CheckCircle2 className="h-3 w-3 text-emerald-500" /> :
                    run.status === "failed" ? <XCircle className="h-3 w-3 text-red-500" /> :
                    run.status === "running" ? <Clock className="h-3 w-3 text-amber-500 animate-pulse" /> :
                    <Clock className="h-3 w-3 text-muted-foreground" />;

                  const duration = run.completed_at && run.started_at
                    ? `${Math.round((run.completed_at - run.started_at) / 1000)}s`
                    : null;

                  return (
                    <div key={run._id} className="flex items-center gap-2.5 rounded-xl bg-muted border border-white/[0.04] p-3">
                      {statusIcon}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium capitalize">{run.status}</span>
                          <Badge variant="secondary" className="text-[10px]">{run.triggered_by}</Badge>
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          {formatDate(run.started_at)}{duration ? ` · ${duration}` : ""}
                          {run.agents_completed.length > 0 ? ` · ${run.agents_completed.join(", ")}` : ""}
                        </p>
                      </div>
                      {run.token_usage && (
                        <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                          {run.token_usage.toLocaleString()} tok
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </LayoutShell>
  );
}
