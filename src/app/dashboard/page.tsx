"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "../../../convex/_generated/api";
import { LayoutShell } from "@/components/layout-shell";
import { VerdictBadge } from "@/components/verdict-badge";
import { SignalFeed } from "@/components/signal-feed";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Search, Lightbulb, Activity, Zap } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [ideaInput, setIdeaInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const ideas = useQuery(api.ideas.list);
  const signals = useQuery(api.signals.getRecent);
  const activeJobs = useQuery(api.jobs.getActive);
  const createIdea = useMutation(api.ideas.create);

  async function handleResearch() {
    if (!ideaInput.trim()) return;
    setIsSubmitting(true);
    try {
      const id = await createIdea({ description: ideaInput.trim() });
      setIdeaInput("");
      router.push(`/ideas`);
    } catch (e) {
      console.error("Failed to create idea:", e);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <LayoutShell title="Dashboard" description="Market intelligence overview">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column - wider */}
        <div className="space-y-6 lg:col-span-2">
          {/* Quick Research */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Quick Research
              </CardTitle>
              <CardDescription>
                Describe a product space to research
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Textarea
                  placeholder="e.g., autonomous delivery robots, AI code generation tools, electric vehicle charging infrastructure..."
                  value={ideaInput}
                  onChange={(e) => setIdeaInput(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
                <Button
                  onClick={handleResearch}
                  disabled={!ideaInput.trim() || isSubmitting}
                >
                  {isSubmitting ? "Creating..." : "Research This Space"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Ideas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5" />
                Tracked Ideas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ideas === undefined ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Loading...
                </div>
              ) : ideas.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No ideas tracked yet. Start by researching a product space above.
                </div>
              ) : (
                <div className="space-y-2">
                  {ideas.map((idea: any) => (
                    <div
                      key={idea._id}
                      onClick={() => router.push(`/ideas/${idea._id}`)}
                      className="flex items-center justify-between gap-4 py-2.5 px-3 cursor-pointer rounded-xl bg-muted border border-white/[0.04] hover:border-white/[0.07] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          {idea.description}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {idea.last_researched_at
                            ? `Researched ${new Date(idea.last_researched_at).toLocaleDateString()}`
                            : "Not yet researched"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {idea.current_verdict && (
                          <VerdictBadge
                            verdict={idea.current_verdict}
                            size="sm"
                          />
                        )}
                        <Badge variant="outline" className="text-xs capitalize">
                          {idea.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Signal Feed */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Signal Feed
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2">
              <SignalFeed signals={signals ?? []} />
            </CardContent>
          </Card>

          {/* Active Jobs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Active Jobs
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeJobs === undefined ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : activeJobs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No jobs running</p>
              ) : (
                <div className="space-y-2">
                  {activeJobs.map((job: any) => (
                    <div
                      key={job._id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                      <span className="capitalize">
                        {job.job_type.replace(/_/g, " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </LayoutShell>
  );
}
