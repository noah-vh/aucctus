import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

/**
 * Returns all ideas with status "active".
 * Used by monitors to determine which spaces to scan.
 */
export const getActiveIdeas = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("ideas")
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();
  },
});

/**
 * Returns all companies across all ideas.
 * Used by monitors that check company-level signals.
 */
export const getAllCompanies = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("companies").collect();
  },
});

/**
 * Returns all intel signals detected within the last N days.
 * Used by the signal digest to summarize recent activity.
 */
export const getRecentSignals = internalQuery({
  args: {
    days_back: v.number(),
  },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - args.days_back * 24 * 60 * 60 * 1000;
    return await ctx.db
      .query("signals")
      .filter((q) => q.gte(q.field("detected_at"), cutoff))
      .collect();
  },
});

/**
 * Creates a job record with status "running" and returns its id.
 * Called at the start of each monitor run.
 */
export const createJobRecord = internalMutation({
  args: {
    job_type: v.string(),
    target_type: v.string(),
    triggered_by: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const id = await ctx.db.insert("jobs", {
      job_type: args.job_type,
      target_type: args.target_type,
      status: "running",
      triggered_by: args.triggered_by,
      started_at: now,
      scheduled_at: now,
    });
    return id;
  },
});

/**
 * Marks a job as completed with a result summary and counts.
 * Called at the end of a successful monitor run.
 */
export const completeJobRecord = internalMutation({
  args: {
    id: v.id("jobs"),
    result_summary: v.string(),
    items_processed: v.optional(v.number()),
    items_found: v.optional(v.number()),
    items_new: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { id, ...fields } = args;
    await ctx.db.patch(id, {
      status: "completed",
      completed_at: Date.now(),
      ...fields,
    });
  },
});

/**
 * Returns the schedule override record for a given job_type + target_id pair.
 * Returns null when no override exists (callers should fall back to defaults).
 */
export const getScheduleOverride = internalQuery({
  args: {
    job_type: v.string(),
    idea_id: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("job_schedules")
      .filter((q) =>
        q.and(
          q.eq(q.field("job_type"), args.job_type),
          q.eq(q.field("target_id"), args.idea_id)
        )
      )
      .first();
  },
});

/**
 * Marks a job as failed with an error message.
 * Called in the catch block of each monitor.
 */
export const failJobRecord = internalMutation({
  args: {
    id: v.id("jobs"),
    error: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "failed",
      completed_at: Date.now(),
      error: args.error,
    });
  },
});
