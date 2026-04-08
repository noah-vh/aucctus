import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Upserts a market trend for an idea, deduplicating on idea_id + trend_type.
 * If a matching record exists it is replaced in full; otherwise a new record is inserted.
 * computed_at is always set to the current timestamp.
 */
export const upsert = mutation({
  args: {
    idea_id: v.id("ideas"),
    trend_type: v.string(),
    direction: v.string(),
    data_points: v.number(),
    confidence: v.number(),
    period: v.optional(v.string()),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("market_trends")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .filter((q) => q.eq(q.field("trend_type"), args.trend_type))
      .first();

    const payload = {
      idea_id: args.idea_id,
      trend_type: args.trend_type,
      direction: args.direction,
      data_points: args.data_points,
      confidence: args.confidence,
      period: args.period,
      description: args.description,
      computed_at: Date.now(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
      return existing._id;
    }

    return await ctx.db.insert("market_trends", payload);
  },
});

/**
 * Returns all market trends for a given idea.
 */
export const getByIdea = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("market_trends")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .collect();
  },
});

/**
 * Returns all market trends across every idea.
 */
export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("market_trends").order("desc").collect();
  },
});
