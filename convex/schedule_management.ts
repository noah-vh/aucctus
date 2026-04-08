import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// ---------------------------------------------------------------------------
// Default schedule config
// Active ideas are scanned more frequently than ideas in "watch" mode.
// ---------------------------------------------------------------------------

const DEFAULT_SCHEDULES = {
  active: {
    funding_pulse: "daily",
    news_monitor: "daily",
    hiring_velocity: "weekly",
    full_rescan: "weekly",
  },
  watching: {
    funding_pulse: "weekly",
    news_monitor: "weekly",
    hiring_velocity: "monthly",
    full_rescan: "monthly",
  },
} as const;

// ---------------------------------------------------------------------------
// setSchedule
// Upserts a schedule override for an idea + job_type pair.
// ---------------------------------------------------------------------------

export const setSchedule = mutation({
  args: {
    idea_id: v.string(),
    job_type: v.string(),
    cadence: v.string(),
    enabled: v.boolean(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("job_schedules")
      .filter((q) =>
        q.and(
          q.eq(q.field("job_type"), args.job_type),
          q.eq(q.field("target_id"), args.idea_id)
        )
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        cadence: args.cadence,
        enabled: args.enabled,
      });
      console.info("[setSchedule] Updated schedule override", {
        idea_id: args.idea_id,
        job_type: args.job_type,
        cadence: args.cadence,
        enabled: args.enabled,
        record_id: existing._id,
      });
      return existing._id;
    }

    const id = await ctx.db.insert("job_schedules", {
      job_type: args.job_type,
      cadence: args.cadence,
      target_type: "idea",
      target_id: args.idea_id,
      enabled: args.enabled,
    });

    console.info("[setSchedule] Created schedule override", {
      idea_id: args.idea_id,
      job_type: args.job_type,
      cadence: args.cadence,
      enabled: args.enabled,
      record_id: id,
    });

    return id;
  },
});

// ---------------------------------------------------------------------------
// getSchedulesForIdea
// Returns all schedule overrides for a given idea.
// ---------------------------------------------------------------------------

export const getSchedulesForIdea = query({
  args: {
    idea_id: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("job_schedules")
      .filter((q) => q.eq(q.field("target_id"), args.idea_id))
      .collect();
  },
});

// ---------------------------------------------------------------------------
// getDefaultSchedule
// Returns the hardcoded default schedule config.
// Used by the UI and agent tools to show what runs when no override exists.
// ---------------------------------------------------------------------------

export const getDefaultSchedule = query({
  args: {},
  handler: async (_ctx) => {
    return DEFAULT_SCHEDULES;
  },
});
