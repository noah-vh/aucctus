"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { LayoutShell } from "@/components/layout-shell";
import { TrendIndicator } from "@/components/trend-indicator";
import { VerdictBadge } from "@/components/verdict-badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, BarChart3, Briefcase, Users } from "lucide-react";

export default function TrendsPage() {
  const ideas = useQuery(api.ideas.list);
  const allTrends = useQuery(api.trends.getAll);

  return (
    <LayoutShell
      title="Trends"
      description="Market trend analysis across tracked spaces"
    >
      {/* Trends by idea */}
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ideas === undefined ? (
            <p className="text-sm text-muted-foreground col-span-full">Loading...</p>
          ) : ideas.length === 0 ? (
            <Card className="col-span-full">
              <CardContent className="py-12 text-center">
                <TrendingUp className="h-10 w-10 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">
                  Research product spaces to see market trends
                </p>
              </CardContent>
            </Card>
          ) : (
            ideas.map((idea: any) => {
              const ideaTrends = allTrends?.filter(
                (t: any) => t.idea_id === idea._id
              ) || [];

              return (
                <Card key={idea._id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-sm leading-snug">
                        {idea.description}
                      </CardTitle>
                      {idea.current_verdict && (
                        <VerdictBadge verdict={idea.current_verdict} size="sm" />
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {ideaTrends.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No trend data yet - run research to generate
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {ideaTrends.map((trend: any, i: number) => (
                          <div
                            key={i}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-muted-foreground capitalize">
                              {trend.trend_type.replace(/_/g, " ")}
                            </span>
                            <TrendIndicator
                              direction={trend.direction}
                              confidence={trend.confidence}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Summary sections */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Briefcase className="h-4 w-4" />
                Funding Momentum
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Aggregate funding flow across tracked spaces. Populates after research runs detect funding events.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="h-4 w-4" />
                Hiring Velocity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Job posting trends across tracked companies. Populates when hiring search tool runs.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Demand Signals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Community sentiment from Reddit, HN, and forums. Populates when community search tool runs.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </LayoutShell>
  );
}
