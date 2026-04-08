import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Writes a new research quality record for an idea.
 * computed_at is always set to the current timestamp.
 */
export const write = mutation({
  args: {
    run_id: v.optional(v.id("research_runs")),
    idea_id: v.id("ideas"),
    overall_score: v.number(),
    coverage_score: v.number(),
    recency_score: v.number(),
    diversity_score: v.number(),
    confidence_score: v.number(),
    gaps: v.array(v.string()),
    recommendations: v.array(v.string()),
    stale_items: v.number(),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("research_quality", {
      run_id: args.run_id,
      idea_id: args.idea_id,
      overall_score: args.overall_score,
      coverage_score: args.coverage_score,
      recency_score: args.recency_score,
      diversity_score: args.diversity_score,
      confidence_score: args.confidence_score,
      gaps: args.gaps,
      recommendations: args.recommendations,
      stale_items: args.stale_items,
      computed_at: Date.now(),
    });
    return id;
  },
});

/**
 * Returns the most recent research quality record for a given idea.
 */
export const getByIdea = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("research_quality")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .order("desc")
      .first();
  },
});

/**
 * Returns all research quality records across every idea, ordered by computed_at descending.
 */
export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("research_quality").order("desc").collect();
  },
});
