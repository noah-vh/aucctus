import { v } from "convex/values";
import { query } from "./_generated/server";

/**
 * Returns activity log entries for a specific entity, ordered by created_at descending.
 * Limit 50 - used for entity detail views (idea page, company page, etc.).
 */
export const getByEntity = query({
  args: {
    entity_type: v.string(),
    entity_id: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("activity_log")
      .withIndex("by_entity", (q) =>
        q.eq("entity_type", args.entity_type).eq("entity_id", args.entity_id)
      )
      .order("desc")
      .take(50);
  },
});

/**
 * Returns the 50 most recent activity log entries across all entities.
 * Used for the global activity feed on the dashboard.
 */
export const getRecent = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("activity_log").order("desc").take(50);
  },
});
