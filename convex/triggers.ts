/**
 * Event-Triggered Jobs
 *
 * These mutations are called after key events to schedule
 * follow-up work. They use ctx.scheduler.runAfter to queue
 * actions that execute asynchronously.
 *
 * Trigger points:
 * - New idea created -> immediate full research
 * - High-severity signal detected -> re-scan related idea
 * - Verdict changed -> log activity, could notify Slack
 */
import { v } from "convex/values";
import { mutation, internalMutation } from "./_generated/server";
import { api, internal } from "./_generated/api";

/**
 * Called after a new idea is created.
 * Schedules an immediate full research run so the user
 * doesn't have to wait for the weekly cron.
 */
export const onIdeaCreated = mutation({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    // Log the creation activity
    await ctx.db.insert("activity_log", {
      entity_type: "idea",
      entity_id: args.idea_id,
      activity_type: "research_run",
      description: "Idea created - initial research queued",
      source: "event",
      created_at: Date.now(),
    });

    // Schedule immediate research run
    // Uses runAfter(0, ...) to execute as soon as possible
    await ctx.scheduler.runAfter(0, api.research.runResearch, {
      idea_id: args.idea_id,
      triggered_by: "event",
    });
  },
});

/**
 * Called when a high-severity intel signal is detected.
 * Schedules a re-scan of the related idea to get fresh data.
 */
export const onHighSeveritySignal = internalMutation({
  args: {
    idea_id: v.id("ideas"),
    signal_description: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if there's already a running research for this idea
    const runningJobs = await ctx.db
      .query("jobs")
      .withIndex("by_status", (q) => q.eq("status", "running"))
      .collect();

    const alreadyRunning = runningJobs.some(
      (job) =>
        job.target_id === args.idea_id &&
        job.job_type === "full_rescan"
    );

    if (alreadyRunning) {
      // Don't pile up re-scans
      await ctx.db.insert("activity_log", {
        entity_type: "idea",
        entity_id: args.idea_id,
        activity_type: "signal_generated",
        description: `High-severity signal detected but re-scan already running: ${args.signal_description}`,
        source: "event",
        created_at: Date.now(),
      });
      return;
    }

    // Log and schedule
    await ctx.db.insert("activity_log", {
      entity_type: "idea",
      entity_id: args.idea_id,
      activity_type: "signal_generated",
      description: `High-severity signal triggered re-scan: ${args.signal_description}`,
      source: "event",
      created_at: Date.now(),
    });

    await ctx.scheduler.runAfter(0, api.research.runResearch, {
      idea_id: args.idea_id,
      triggered_by: "event",
    });
  },
});

/**
 * Called when a verdict changes from a previous recommendation.
 * Logs the change prominently and could notify Slack.
 */
export const onVerdictChanged = internalMutation({
  args: {
    idea_id: v.id("ideas"),
    old_recommendation: v.string(),
    new_recommendation: v.string(),
    confidence: v.number(),
  },
  handler: async (ctx, args) => {
    const idea = await ctx.db.get(args.idea_id);
    const ideaDesc = idea?.description ?? "Unknown idea";

    // Create a high-severity intel signal for verdict changes
    await ctx.db.insert("signals", {
      idea_id: args.idea_id,
      signal_type: "verdict_changed" as string,
      description: `Verdict changed from ${args.old_recommendation.toUpperCase()} to ${args.new_recommendation.toUpperCase()} (${Math.round(args.confidence)}% confidence) for "${ideaDesc}"`,
      severity: "high",
      detected_at: Date.now(),
    });

    // Log the activity
    await ctx.db.insert("activity_log", {
      entity_type: "idea",
      entity_id: args.idea_id,
      activity_type: "verdict_changed",
      description: `Verdict changed: ${args.old_recommendation} -> ${args.new_recommendation} (${Math.round(args.confidence)}% confidence)`,
      source: "full_rescan",
      created_at: Date.now(),
    });

    // TODO: Notify Slack via pi-mom when integrated
    // await ctx.scheduler.runAfter(0, internal.slack.notifyVerdictChange, { ... });
  },
});

/**
 * Called when a new company is first discovered.
 * Schedules a news check for that company.
 */
export const onNewCompanyDiscovered = internalMutation({
  args: {
    company_name: v.string(),
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("activity_log", {
      entity_type: "company",
      entity_id: args.company_name,
      activity_type: "company_updated",
      description: `New company discovered: ${args.company_name}`,
      source: "full_rescan",
      created_at: Date.now(),
    });

    // Could schedule an immediate news check for this company
    // For now just log it - the daily news monitor will pick it up
  },
});
