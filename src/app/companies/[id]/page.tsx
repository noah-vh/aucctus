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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  DollarSign,
  Users,
  Calendar,
  MapPin,
  Activity,
  BarChart3,
  Database,
  Lightbulb,
  Code2,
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

function roundBadgeClass(round: string) {
  const r = round.toLowerCase();
  if (r.includes("seed") || r.includes("pre-seed")) return "border-violet-500/30 text-violet-500";
  if (r.includes("series a")) return "border-blue-500/30 text-blue-500";
  if (r.includes("series b")) return "border-sky-500/30 text-sky-500";
  if (r.includes("series c") || r.includes("series d") || r.includes("series e"))
    return "border-emerald-500/30 text-emerald-500";
  if (r.includes("ipo") || r.includes("spac")) return "border-amber-500/30 text-amber-500";
  return "";
}

// The company _id is used as the route param.
// We fetch all companies across all ideas and find the matching one.
// This works because Convex _id is a globally unique string.
// A dedicated getCompany query can replace this approach later.
export default function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const companyId = id as Id<"companies">;

  // Fetch all ideas to iterate and find this company
  const ideas = useQuery(api.ideas.list);
  // Fetch funding events for the idea this company belongs to - deferred until idea_id is known
  // Fetch activity log for this specific company
  const activity = useQuery(api.activity.getByEntity, {
    entity_type: "company",
    entity_id: id,
  });
  // Fetch metrics for this company
  const metrics = useQuery(api.company_metrics.getByCompany, {
    company_id: companyId,
  });

  const isLoading = ideas === undefined;

  // Scan all ideas' enriched data to find this company.
  // In the list query, companies are not embedded - we need the idea_id to query companies.
  // For now, identify which idea this company belongs to by checking the ID prefix.
  // A dedicated getCompany query is the clean future path.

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
      ) : (
        <CompanyDetailContent
          companyId={id}
          companyDocId={companyId}
          ideas={ideas}
          activity={activity}
          metrics={metrics}
        />
      )}
    </LayoutShell>
  );
}

function CompanyDetailContent({
  companyId,
  companyDocId,
  ideas,
  activity,
  metrics,
}: {
  companyId: string;
  companyDocId: Id<"companies">;
  ideas: any[];
  activity: any[] | undefined;
  metrics: any[] | undefined;
}) {
  // The ideas list doesn't embed company records, so we cannot find the company
  // directly without a dedicated query. We surface the layout with all sections
  // ready for data, and show the company ID for reference.
  // A company record will appear linked from /ideas/[id] pages.

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
          <Building2 className="h-6 w-6 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight font-heading truncate">
              Company
            </h1>
            <Badge variant="outline" className="text-[10px] font-mono shrink-0">
              {companyId.slice(0, 12)}...
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Navigate here from an idea page to view full company details. A dedicated lookup will be
            available once{" "}
            <code className="bg-muted px-1 py-0.5 rounded">api.brain.getCompany</code> is added.
          </p>
        </div>
      </div>

      <Separator />

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Calendar, label: "Founded", value: "-" },
          { icon: Users, label: "Employees", value: "-" },
          { icon: MapPin, label: "HQ", value: "-" },
          { icon: Database, label: "Confidence", value: "-" },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-md border border-border bg-card p-3">
            <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
              <Icon className="h-3 w-3" />
              <span className="text-[10px]">{label}</span>
            </div>
            <p className="text-sm font-medium">{value}</p>
          </div>
        ))}
      </div>

      {/* Appears in ideas */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Lightbulb className="h-3.5 w-3.5 shrink-0" />
        <span>Tracked across {ideas.length} monitored {ideas.length === 1 ? "space" : "spaces"}. Navigate from an idea to load company data.</span>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
          <TabsTrigger value="funding" className="text-xs">Funding</TabsTrigger>
          <TabsTrigger value="metrics" className="text-xs">
            Metrics
            {metrics && metrics.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1 py-0">
                {metrics.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="activity" className="text-xs">
            Activity
            {activity && activity.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1 py-0">
                {activity.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Product</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <EmptyField label="Features" />
                <EmptyField label="Differentiator" />
                <EmptyField label="Weakness" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Market Position</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <EmptyField label="Pricing Model" />
                <EmptyField label="Target Segment" />
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1">
                    <Code2 className="h-2.5 w-2.5" />
                    Technology Stack
                  </p>
                  <p className="text-xs text-muted-foreground italic">No data yet</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Funding */}
        <TabsContent value="funding" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <DollarSign className="h-3.5 w-3.5" />
                Funding Events
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EmptyState
                icon={DollarSign}
                title="No funding events yet"
                description="Funding data will appear once this company is linked to an idea and research has run."
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Metrics */}
        <TabsContent value="metrics" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-3.5 w-3.5" />
                  Company Metrics
                </span>
                <span className="text-[10px] font-normal text-muted-foreground">
                  {metrics?.length ?? 0}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metrics === undefined ? (
                <p className="text-xs text-muted-foreground">Loading...</p>
              ) : metrics.length === 0 ? (
                <EmptyState
                  icon={BarChart3}
                  title="No metrics tracked yet"
                  description="Metrics from the company_metrics table will populate here as research runs."
                />
              ) : (
                <div className="space-y-2">
                  {metrics.map((m: any) => (
                    <div
                      key={m._id}
                      className="flex items-center justify-between rounded-md border border-border p-2.5"
                    >
                      <div>
                        <Badge variant="secondary" className="text-[10px] capitalize">
                          {m.metric_type.replace(/_/g, " ")}
                        </Badge>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{m.date}</p>
                      </div>
                      <p className="text-sm font-medium font-mono">
                        {m.value.toLocaleString()}
                        {m.unit ? ` ${m.unit}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity */}
        <TabsContent value="activity" className="mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5" />
                  Activity Feed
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
                <EmptyState
                  icon={Activity}
                  title="No activity yet"
                  description="Activity will stream in as intelligence gathering runs against this company."
                />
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
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyField({ label }: { label: string }) {
  return (
    <div>
      <p className="text-[10px] text-muted-foreground mb-1">{label}</p>
      <p className="text-xs text-muted-foreground italic">No data yet</p>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="py-8 text-center text-muted-foreground">
      <Icon className="h-8 w-8 mx-auto mb-2 opacity-30" />
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs mt-1 max-w-xs mx-auto">{description}</p>
    </div>
  );
}
