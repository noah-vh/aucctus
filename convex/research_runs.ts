import { v } from "convex/values";
import { query } from "./_generated/server";

/**
 * Return all research runs for an idea, ordered by started_at descending.
 */
export const getByIdea = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("research_runs")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .order("desc")
      .collect();
  },
});
