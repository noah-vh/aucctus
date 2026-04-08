"use node";
import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";

/**
 * Runs the full research pipeline for a given idea.
 * Creates a research_run record, calls the Next.js API route
 * which runs the real agent pipeline, then writes the verdict.
 */
export const runResearch = action({
  args: {
    idea_id: v.id("ideas"),
    triggered_by: v.string(),
  },
  handler: async (ctx, args): Promise<string> => {
    const now = Date.now();

    // Step 1 - create the run record in "running" state
    const run_id: string = await ctx.runMutation(
      internal.research_internal.createRun,
      {
        idea_id: args.idea_id,
        triggered_by: args.triggered_by,
        started_at: now,
      }
    );

    try {
      // Step 2 - get the idea description
      const idea = await ctx.runQuery(internal.research_internal.getIdea, {
        idea_id: args.idea_id,
      });

      if (!idea) {
        throw new Error(`Idea not found: ${args.idea_id}`);
      }

      // Step 3 - call the Next.js API route which runs the real agent pipeline
      const siteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

      const response = await fetch(`${appUrl}/api/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: idea.description,
          idea_id: args.idea_id,
          skip_idea_create: true, // idea already exists
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          `Research API returned ${response.status}: ${errorData.error || "Unknown error"}`
        );
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Research pipeline failed");
      }

      const verdict = result.verdict;

      // Step 4 - write the verdict to the database
      await ctx.runMutation(internal.research_internal.writeVerdict, {
        run_id: run_id as any,
        idea_id: args.idea_id,
        recommendation: verdict.recommendation || "watch",
        previous_recommendation: verdict.previous_recommendation,
        recommendation_changed: verdict.recommendation_changed || false,
        confidence: verdict.confidence || 0,
        summary: verdict.summary || "Research completed.",
        delta_narrative: verdict.delta_narrative,
        opportunity_score: verdict.opportunity_score || 0,
        opportunity_factors: verdict.opportunity_factors || [],
        risk_score: verdict.risk_score || 0,
        risk_factors: verdict.risk_factors || [],
        timing: verdict.timing || "uncertain",
        competitive_density: verdict.competitive_density || "unknown",
        funding_signal: verdict.funding_signal || "unknown",
        growth_signal: verdict.growth_signal || "uncertain",
        key_question: verdict.key_question || "Unable to determine.",
        evidence_gaps: verdict.evidence_gaps || [],
      });

      // Step 5 - update run to completed
      await ctx.runMutation(internal.research_internal.updateRunStatus, {
        run_id: run_id as any,
        status: "completed",
        completed_at: Date.now(),
        agents_completed: ["incumbents", "funding", "growth", "orchestrator"],
      });

      // Step 6 - update the idea's verdict summary
      await ctx.runMutation(internal.research_internal.updateIdeaAfterRun, {
        idea_id: args.idea_id,
        recommendation: verdict.recommendation || "watch",
        confidence: verdict.confidence || 0,
      });

      return run_id;
    } catch (err) {
      // Mark the run as failed
      await ctx.runMutation(internal.research_internal.updateRunStatus, {
        run_id: run_id as any,
        status: "failed",
        completed_at: Date.now(),
        agents_completed: [],
      });
      throw err;
    }
  },
});
