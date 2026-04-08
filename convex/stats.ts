import { query } from "./_generated/server";

/**
 * Aggregate counts across all tables for the system overview page.
 */
export const getOverview = query({
  args: {},
  handler: async (ctx) => {
    const [ideas, companies, fundingEvents, researchRuns, verdicts, signals] =
      await Promise.all([
        ctx.db.query("ideas").collect(),
        ctx.db.query("companies").collect(),
        ctx.db.query("funding_events").collect(),
        ctx.db.query("research_runs").collect(),
        ctx.db.query("verdicts").collect(),
        ctx.db.query("signals").collect(),
      ]);

    return {
      ideas: ideas.length,
      companies: companies.length,
      fundingEvents: fundingEvents.length,
      researchRuns: researchRuns.length,
      verdicts: verdicts.length,
      signals: signals.length,
    };
  },
});
