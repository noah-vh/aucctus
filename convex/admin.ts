import { mutation } from "./_generated/server";

/**
 * Clear all data from the brain. Use for development/testing only.
 */
export const clearAll = mutation({
  args: {},
  handler: async (ctx) => {
    const tables = [
      "ideas",
      "companies",
      "funding_events",
      "market_signals",
      "research_runs",
      "verdicts",
      "signals",
      "jobs",
      "job_schedules",
      "activity_log",
      "agent_skills",
      "eval_scores",
    ] as const;

    let totalDeleted = 0;

    for (const table of tables) {
      const docs = await ctx.db.query(table).collect();
      for (const doc of docs) {
        await ctx.db.delete(doc._id);
        totalDeleted++;
      }
    }

    return { deleted: totalDeleted };
  },
});
