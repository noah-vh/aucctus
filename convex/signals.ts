import { v } from "convex/values";
import { query } from "./_generated/server";

/**
 * Returns the last 100 intel signals across all ideas, ordered by detected_at descending.
 * Used for the global intelligence feed.
 */
export const getRecent = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("signals").order("desc").take(100);
  },
});

/**
 * Returns all signals for a specific idea, ordered by detected_at descending.
 */
export const getByIdea = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("signals")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .order("desc")
      .collect();
  },
});

/**
 * Returns signals filtered by severity level - "low" | "medium" | "high" | "critical".
 * Ordered by detected_at descending within that severity bucket.
 */
export const getBySeverity = query({
  args: {
    severity: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("signals")
      .withIndex("by_severity", (q) => q.eq("severity", args.severity))
      .order("desc")
      .collect();
  },
});
