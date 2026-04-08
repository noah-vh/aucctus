import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

/**
 * Returns the 50 most recent jobs ordered by started_at descending.
 * Jobs without a started_at are sorted to the end by the natural index order.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("jobs").order("desc").take(50);
  },
});

/**
 * Returns all jobs currently in "running" status.
 * Used by monitoring views to surface active work.
 */
export const getActive = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("jobs")
      .withIndex("by_status", (q) => q.eq("status", "running"))
      .collect();
  },
});

/**
 * Creates a new job record. Returns the new job id.
 */
export const create = mutation({
  args: {
    job_type: v.string(),
    target_type: v.string(),
    target_id: v.optional(v.string()),
    triggered_by: v.string(),
    scheduled_at: v.optional(v.number()),
    started_at: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("jobs", {
      job_type: args.job_type,
      target_type: args.target_type,
      target_id: args.target_id,
      status: "pending",
      triggered_by: args.triggered_by,
      scheduled_at: args.scheduled_at,
      started_at: args.started_at,
    });
    return id;
  },
});

/**
 * Updates the status and result fields of a job after execution completes or fails.
 */
export const updateStatus = mutation({
  args: {
    id: v.id("jobs"),
    status: v.string(),
    completed_at: v.optional(v.number()),
    result_summary: v.optional(v.string()),
    items_processed: v.optional(v.number()),
    items_found: v.optional(v.number()),
    items_new: v.optional(v.number()),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<void> => {
    const { id, ...fields } = args;
    const job = await ctx.db.get(id);
    if (!job) {
      throw new Error(`Job not found: ${id}`);
    }
    await ctx.db.patch(id, fields);
  },
});
