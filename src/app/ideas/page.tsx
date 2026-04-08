"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "../../../convex/_generated/api";
import { LayoutShell } from "@/components/layout-shell";
import { VerdictBadge } from "@/components/verdict-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Plus,
  Lightbulb,
  Clock,
  ChevronRight,
  TrendingUp,
  ArrowUpDown,
} from "lucide-react";

export default function IdeasPage() {
  const router = useRouter();
  const [showInput, setShowInput] = useState(false);
  const [newIdea, setNewIdea] = useState("");
  const ideas = useQuery(api.ideas.list);
  const createIdea = useMutation(api.ideas.create);

  async function handleCreate() {
    if (!newIdea.trim()) return;
    await createIdea({ description: newIdea.trim() });
    setNewIdea("");
    setShowInput(false);
  }

  return (
    <LayoutShell
      title="Ideas"
      description="Product spaces being tracked"
      actions={
        <Button onClick={() => setShowInput(!showInput)} size="sm">
          <Plus className="h-3.5 w-3.5 mr-1" />
          New Idea
        </Button>
      }
    >
      {/* Inline new idea input */}
      {showInput && (
        <div className="mb-6 flex gap-2">
          <Input
            placeholder="Describe a product space to track..."
            value={newIdea}
            onChange={(e) => setNewIdea(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            className="flex-1"
            autoFocus
          />
          <Button onClick={handleCreate} disabled={!newIdea.trim()} size="sm">
            Add
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowInput(false)}>
            Cancel
          </Button>
        </div>
      )}

      {/* Ideas list */}
      {ideas === undefined ? (
        <div className="py-16 text-center text-xs text-muted-foreground">Loading...</div>
      ) : ideas.length === 0 ? (
        <div className="py-16 text-center">
          <Lightbulb className="h-8 w-8 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-xs font-medium mb-1">No ideas tracked yet</p>
          <p className="text-[10px] text-muted-foreground mb-4">
            Start by adding a product space to research
          </p>
          <Button onClick={() => setShowInput(true)} size="sm">
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Your First Idea
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {ideas.map((idea: any) => {
            const verdict = idea.latest_verdict;
            const hasHistory = idea.score_history && idea.score_history.length > 0;

            return (
              <div
                key={idea._id}
                onClick={() => router.push(`/ideas/${idea._id}`)}
                className="group flex items-center gap-4 rounded-2xl bg-card/40 backdrop-blur-xl border border-white/[0.04] p-4 cursor-pointer transition-all hover:bg-card/60 hover:border-white/[0.07]"
              >
                {/* Verdict indicator */}
                <div className="shrink-0">
                  {idea.current_verdict ? (
                    <VerdictBadge verdict={idea.current_verdict} size="sm" />
                  ) : (
                    <Badge variant="outline" className="text-[10px] text-muted-foreground">
                      Pending
                    </Badge>
                  )}
                </div>

                {/* Changed indicator */}
                {verdict?.recommendation_changed && (
                  <div className="shrink-0" title="Verdict changed since last run">
                    <div className="flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5">
                      <ArrowUpDown className="h-2.5 w-2.5 text-amber-500" />
                      <span className="text-[10px] font-medium text-amber-500">Changed</span>
                    </div>
                  </div>
                )}

                {/* Main content */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{idea.description}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <Badge variant="secondary" className="text-[10px] capitalize">
                      {idea.status}
                    </Badge>
                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Clock className="h-2.5 w-2.5" />
                      {idea.last_researched_at
                        ? new Date(idea.last_researched_at).toLocaleDateString()
                        : "Not researched"}
                    </span>
                    {verdict && (
                      <>
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <TrendingUp className="h-2.5 w-2.5" />
                          {Math.round(verdict.confidence * 100)}% confidence
                        </span>
                        <span className="text-[10px] text-muted-foreground capitalize">
                          {verdict.competitive_density} competition
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Confidence bar + sparkline */}
                <div className="hidden sm:flex items-center gap-3 shrink-0">
                  {verdict && (
                    <div className="w-16 flex items-center gap-1.5" title={`${Math.round(verdict.confidence * 100)}% confidence`}>
                      <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            verdict.confidence >= 0.75
                              ? "bg-emerald-500"
                              : verdict.confidence >= 0.5
                                ? "bg-amber-500"
                                : "bg-red-500",
                          )}
                          style={{ width: `${Math.round(verdict.confidence * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {hasHistory && (
                    <div className="flex items-end gap-0.5 h-4">
                      {idea.score_history.slice(-7).map((entry: any, i: number) => (
                        <div
                          key={i}
                          className={cn(
                            "w-1 rounded-full",
                            entry.recommendation === "pursue"
                              ? "bg-emerald-500"
                              : entry.recommendation === "watch"
                                ? "bg-amber-500"
                                : "bg-red-500",
                          )}
                          style={{
                            height: `${Math.max(25, entry.confidence)}%`,
                            opacity: 0.35 + (i / 7) * 0.65,
                          }}
                          title={`${entry.recommendation} (${entry.confidence}%)`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Arrow */}
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-foreground transition-colors shrink-0" />
              </div>
            );
          })}
        </div>
      )}
    </LayoutShell>
  );
}
