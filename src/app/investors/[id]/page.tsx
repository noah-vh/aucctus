"use client";

import { use } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { LayoutShell } from "@/components/layout-shell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Building2,
  DollarSign,
  TrendingUp,
  Users,
  Activity,
  Briefcase,
  Target,
  ExternalLink,
  Database,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

function formatMoney(n: number | undefined): string {
  if (!n) return "-";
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

function confidenceClass(level: string) {
  const map: Record<string, string> = {
    high: "border-emerald-500/30 text-emerald-500",
    medium: "border-amber-500/30 text-amber-500",
    low: "border-red-500/30 text-red-500",
  };
  return map[level] || "";
}

const investorTypeClass: Record<string, string> = {
  vc: "border-violet-500/30 text-violet-500",
  angel: "border-amber-500/30 text-amber-500",
  corporate: "border-blue-500/30 text-blue-500",
  family_office: "border-emerald-500/30 text-emerald-500",
  accelerator: "border-sky-500/30 text-sky-500",
};

export default function InvestorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const investorId = id as Id<"investors">;

  const investor = useQuery(api.investors.get, { id: investorId });
  const portfolio = useQuery(api.investors.getPortfolio, { investor_id: investorId });
  const activity = useQuery(api.activity.getByEntity, {
    entity_type: "investor",
    entity_id: id,
  });

  const isLoading = investor === undefined;

  return (
    <LayoutShell
      actions={
        <Link href="/ideas">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" />
            Back to Ideas
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">Loading...</div>
      ) : !investor ? (
        <div className="py-16 text-center">
          <Briefcase className="h-8 w-8 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-sm font-medium">Investor not found</p>
          <p className="text-xs text-muted-foreground mt-1">
            This investor may have been removed or the ID is incorrect.
          </p>
          <Link href="/ideas">
            <Button variant="outline" size="sm" className="mt-4">
              Back to Ideas
            </Button>
          </Link>
        </div>
      ) : (
        <InvestorDetailContent
          investor={investor}
          portfolio={portfolio}
          activity={activity}
        />
      )}
    </LayoutShell>
  );
}

function InvestorDetailContent({
  investor,
  portfolio,
  activity,
}: {
  investor: any;
  portfolio: any[] | undefined;
  activity: any[] | undefined;
}) {
  const checkRange =
    investor.check_size_min || investor.check_size_max
      ? `${formatMoney(investor.check_size_min)} - ${formatMoney(investor.check_size_max)}`
      : "-";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
          <Briefcase className="h-6 w-6 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight font-heading truncate">
              {investor.name}
            </h1>
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] capitalize shrink-0",
                investorTypeClass[investor.type] || ""
              )}
            >
              {investor.type.replace(/_/g, " ")}
            </Badge>
            <Badge
              variant="outline"
              className={cn("text-[10px] shrink-0", confidenceClass(investor.data_confidence))}
            >
              {investor.data_confidence} confidence
            </Badge>
          </div>
          {investor.thesis && (
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              {investor.thesis}
            </p>
          )}
        </div>
      </div>

      <Separator />

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-md border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
            <DollarSign className="h-3 w-3" />
            <span className="text-[10px]">Check Size</span>
          </div>
          <p className="text-sm font-medium font-mono">{checkRange}</p>
        </div>

        <div className="rounded-md border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
            <Building2 className="h-3 w-3" />
            <span className="text-[10px]">Portfolio</span>
          </div>
          <p className="text-sm font-medium">{investor.portfolio_count ?? "-"}</p>
        </div>

        <div className="rounded-md border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
            <Target className="h-3 w-3" />
            <span className="text-[10px]">Focus Areas</span>
          </div>
          <p className="text-sm font-medium">{investor.focus_areas?.length ?? 0}</p>
        </div>

        <div className="rounded-md border border-border bg-card p-3">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
            <Database className="h-3 w-3" />
            <span className="text-[10px]">First Seen</span>
          </div>
          <p className="text-sm font-medium">
            {investor.first_seen ? formatDate(investor.first_seen) : "-"}
          </p>
        </div>
      </div>

      {/* Focus areas */}
      {investor.focus_areas && investor.focus_areas.length > 0 && (
        <div>
          <p className="text-[10px] text-muted-foreground mb-2">Focus Areas</p>
          <div className="flex flex-wrap gap-1.5">
            {investor.focus_areas.map((area: string, i: number) => (
              <Badge key={i} variant="secondary" className="text-[10px]">
                {area}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Portfolio companies */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5" />
                Portfolio Companies
              </span>
              <span className="text-[10px] font-normal text-muted-foreground">
                {portfolio?.length ?? 0}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {portfolio === undefined ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : portfolio.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <Building2 className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">No portfolio data yet</p>
                <p className="text-xs mt-1">
                  Companies will appear as investor-company links are tracked.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {portfolio.map((link: any) => (
                  <div
                    key={link._id}
                    className="flex items-center justify-between rounded-md border border-border p-2.5"
                  >
                    <div className="min-w-0">
                      <Link href={`/companies/${link.company_id}`}>
                        <p className="text-xs font-medium hover:underline cursor-pointer truncate">
                          {link.company_name ?? link.company_id}
                        </p>
                      </Link>
                      {link.round && (
                        <p className="text-[10px] text-muted-foreground capitalize">
                          {link.round}
                          {link.date ? ` - ${link.date}` : ""}
                        </p>
                      )}
                    </div>
                    {link.amount_usd && (
                      <p className="text-xs font-medium font-mono shrink-0">
                        {formatMoney(link.amount_usd)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notable portfolio */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-3.5 w-3.5" />
              Notable Portfolio
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!investor.notable_portfolio || investor.notable_portfolio.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <TrendingUp className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">No notable companies listed</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {investor.notable_portfolio.map((name: string, i: number) => (
                  <Badge key={i} variant="secondary" className="text-xs">
                    {name}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Activity feed */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5" />
                Activity
              </span>
              <span className="text-[10px] font-normal text-muted-foreground">
                {activity?.length ?? 0}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activity === undefined ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : activity.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">No activity yet</p>
                <p className="text-xs mt-1">
                  Activity will stream in as this investor appears in monitored spaces.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {activity.map((entry: any) => (
                  <div
                    key={entry._id}
                    className="flex items-start gap-3 rounded-md border border-border p-2.5"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs">{entry.description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {entry.activity_type.replace(/_/g, " ")}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDate(entry.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Source URLs */}
      {investor.source_urls && investor.source_urls.length > 0 && (
        <div>
          <p className="text-[10px] text-muted-foreground mb-2">Sources</p>
          <div className="flex flex-wrap gap-2">
            {investor.source_urls.map((url: string, i: number) => (
              <a
                key={i}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
              >
                <ExternalLink className="h-2.5 w-2.5" />
                {new URL(url).hostname}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
