import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

/**
 * Get an idea by ID. Used by the research action to get the description.
 */
export const getIdea = internalQuery({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.idea_id);
  },
});

/**
 * Creates a new research_runs record and returns its id.
 * Called by the research action at the start of a pipeline run.
 */
export const createRun = internalMutation({
  args: {
    idea_id: v.id("ideas"),
    triggered_by: v.string(),
    started_at: v.number(),
  },
  handler: async (ctx, args): Promise<string> => {
    const id = await ctx.db.insert("research_runs", {
      idea_id: args.idea_id,
      status: "running",
      triggered_by: args.triggered_by,
      started_at: args.started_at,
      agents_completed: [],
    });
    return id;
  },
});

/**
 * Updates the status of a research run.
 * Used both on completion and on failure.
 */
export const updateRunStatus = internalMutation({
  args: {
    run_id: v.id("research_runs"),
    status: v.string(),
    completed_at: v.optional(v.number()),
    agents_completed: v.array(v.string()),
  },
  handler: async (ctx, args): Promise<void> => {
    await ctx.db.patch(args.run_id, {
      status: args.status,
      completed_at: args.completed_at,
      agents_completed: args.agents_completed,
    });
  },
});

/**
 * Writes a synthesized verdict record to the verdicts table.
 * Called after all agents have completed their analysis.
 */
export const writeVerdict = internalMutation({
  args: {
    run_id: v.id("research_runs"),
    idea_id: v.id("ideas"),
    recommendation: v.string(),
    previous_recommendation: v.optional(v.string()),
    recommendation_changed: v.boolean(),
    confidence: v.number(),
    summary: v.string(),
    delta_narrative: v.optional(v.string()),
    opportunity_score: v.number(),
    opportunity_factors: v.array(v.string()),
    risk_score: v.number(),
    risk_factors: v.array(v.string()),
    timing: v.string(),
    competitive_density: v.string(),
    funding_signal: v.string(),
    growth_signal: v.string(),
    key_question: v.string(),
    evidence_gaps: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("verdicts", {
      run_id: args.run_id,
      idea_id: args.idea_id,
      recommendation: args.recommendation,
      previous_recommendation: args.previous_recommendation,
      recommendation_changed: args.recommendation_changed,
      confidence: args.confidence,
      summary: args.summary,
      delta_narrative: args.delta_narrative,
      opportunity_score: args.opportunity_score,
      opportunity_factors: args.opportunity_factors,
      risk_score: args.risk_score,
      risk_factors: args.risk_factors,
      timing: args.timing,
      competitive_density: args.competitive_density,
      funding_signal: args.funding_signal,
      growth_signal: args.growth_signal,
      key_question: args.key_question,
      evidence_gaps: args.evidence_gaps,
    });
    return id;
  },
});

/**
 * Updates the parent idea after a research run completes.
 * Sets current_verdict, last_researched_at, and appends to score_history.
 */
export const updateIdeaAfterRun = internalMutation({
  args: {
    idea_id: v.id("ideas"),
    recommendation: v.string(),
    confidence: v.number(),
  },
  handler: async (ctx, args): Promise<void> => {
    const idea = await ctx.db.get(args.idea_id);
    if (!idea) {
      throw new Error(`Idea not found: ${args.idea_id}`);
    }

    const existing_history = idea.score_history ?? [];
    const new_entry = {
      date: Date.now(),
      recommendation: args.recommendation,
      confidence: args.confidence,
    };

    await ctx.db.patch(args.idea_id, {
      current_verdict: args.recommendation,
      last_researched_at: Date.now(),
      score_history: [...existing_history, new_entry],
    });
  },
});

/**
 * Writes an intelligence signal to the signals table.
 * Used by agents to surface notable events or anomalies detected during a run.
 */
export const writeIntelSignal = internalMutation({
  args: {
    idea_id: v.id("ideas"),
    run_id: v.optional(v.id("research_runs")),
    signal_type: v.string(),
    description: v.string(),
    severity: v.string(),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("signals", {
      idea_id: args.idea_id,
      run_id: args.run_id,
      signal_type: args.signal_type,
      description: args.description,
      severity: args.severity,
      detected_at: Date.now(),
    });
    return id;
  },
});
