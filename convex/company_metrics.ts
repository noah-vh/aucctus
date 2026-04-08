import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Inserts a new metric data point for a company.
 * captured_at is set to the current timestamp at write time.
 */
export const insert = mutation({
  args: {
    company_id: v.id("companies"),
    idea_id: v.id("ideas"),
    metric_type: v.string(),
    value: v.number(),
    unit: v.optional(v.string()),
    date: v.string(),
    source_url: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("company_metrics", {
      company_id: args.company_id,
      idea_id: args.idea_id,
      metric_type: args.metric_type,
      value: args.value,
      unit: args.unit,
      date: args.date,
      source_url: args.source_url,
      captured_at: Date.now(),
    });
    return id;
  },
});

/**
 * Returns all metrics for a company ordered by date descending.
 */
export const getByCompany = query({
  args: {
    company_id: v.id("companies"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("company_metrics")
      .withIndex("by_company", (q) => q.eq("company_id", args.company_id))
      .order("desc")
      .collect();
  },
});

/**
 * Returns metrics of a specific type for a company, ordered by date descending.
 */
export const getByType = query({
  args: {
    metric_type: v.string(),
    company_id: v.id("companies"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("company_metrics")
      .withIndex("by_type_and_company", (q) =>
        q.eq("metric_type", args.metric_type).eq("company_id", args.company_id)
      )
      .order("desc")
      .collect();
  },
});
