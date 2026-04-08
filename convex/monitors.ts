"use node";
import { internalAction } from "./_generated/server";
import { internal, api } from "./_generated/api";

// ---------------------------------------------------------------------------
// Shared helper
// ---------------------------------------------------------------------------

function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

/**
 * Returns true when the idea's schedule override for a given job_type has
 * enabled=false, meaning the cron should skip this idea this run.
 */
async function isSkipped(
  ctx: any,
  jobType: string,
  ideaId: string
): Promise<boolean> {
  const override = await ctx.runQuery(internal.monitors_internal.getScheduleOverride, {
    job_type: jobType,
    idea_id: ideaId,
  });
  if (!override) return false; // no override - run normally
  if (!override.enabled) {
    console.info(`[${jobType}] Skipping idea ${ideaId} - schedule override disabled`);
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// fundingPulse
// Checks all active ideas for new funding events.
// ---------------------------------------------------------------------------

export const fundingPulse = internalAction({
  args: {},
  handler: async (ctx): Promise<void> => {
    const jobId = await ctx.runMutation(internal.monitors_internal.createJobRecord, {
      job_type: "funding_pulse",
      target_type: "ideas",
      triggered_by: "scheduler",
    });

    try {
      const ideas = await ctx.runQuery(internal.monitors_internal.getActiveIdeas);
      const appUrl = getAppUrl();

      console.info("[fundingPulse] Starting scan", { idea_count: ideas.length, app_url: appUrl });

      let totalNewEvents = 0;
      let processed = 0;

      for (const idea of ideas) {
        if (await isSkipped(ctx, "funding_pulse", idea._id)) continue;

        try {
          const response = await fetch(`${appUrl}/api/monitor/funding-pulse`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idea_id: idea._id, description: idea.description }),
          });

          if (!response.ok) {
            const body = await response.text().catch(() => "(no body)");
            console.error("[fundingPulse] API error for idea", {
              idea_id: idea._id,
              status: response.status,
              body,
            });
          } else {
            const result = await response.json();
            totalNewEvents += result.new_events ?? 0;
            console.info("[fundingPulse] Idea processed", {
              idea_id: idea._id,
              new_events: result.new_events ?? 0,
            });
          }
        } catch (ideaErr) {
          const msg = ideaErr instanceof Error ? ideaErr.message : String(ideaErr);
          console.error("[fundingPulse] Failed for idea", { idea_id: idea._id, error: msg });
        }

        processed++;
      }

      const summary = `Checked ${processed} idea${processed !== 1 ? "s" : ""}, found ${totalNewEvents} new funding event${totalNewEvents !== 1 ? "s" : ""}`;

      await ctx.runMutation(internal.monitors_internal.completeJobRecord, {
        id: jobId,
        result_summary: summary,
        items_processed: processed,
        items_found: totalNewEvents,
        items_new: totalNewEvents,
      });

      await ctx.runMutation(api.brain.logActivity, {
        entity_type: "monitor",
        entity_id: "funding_pulse",
        activity_type: "monitor_run",
        description: summary,
        source: "scheduler",
      });

      console.info("[fundingPulse] Complete", { ideas_checked: processed, new_events: totalNewEvents });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[fundingPulse] Failed", { error: message });
      await ctx.runMutation(internal.monitors_internal.failJobRecord, {
        id: jobId,
        error: message,
      });
    }
  },
});

// ---------------------------------------------------------------------------
// newsMonitor
// Scans all companies for significant recent news.
// ---------------------------------------------------------------------------

export const newsMonitor = internalAction({
  args: {},
  handler: async (ctx): Promise<void> => {
    const jobId = await ctx.runMutation(internal.monitors_internal.createJobRecord, {
      job_type: "news_monitor",
      target_type: "companies",
      triggered_by: "scheduler",
    });

    try {
      const allCompanies = await ctx.runQuery(internal.monitors_internal.getAllCompanies);
      const appUrl = getAppUrl();

      // Limit to 20 companies per run to avoid rate limits
      const companies = allCompanies.slice(0, 20);

      console.info("[newsMonitor] Starting scan", {
        total_companies: allCompanies.length,
        scanning: companies.length,
        app_url: appUrl,
      });

      let signalsCreated = 0;
      let processed = 0;

      for (const company of companies) {
        if (await isSkipped(ctx, "news_monitor", company.idea_id)) continue;

        try {
          const response = await fetch(`${appUrl}/api/monitor/news`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ company_name: company.name, idea_id: company.idea_id }),
          });

          if (!response.ok) {
            const body = await response.text().catch(() => "(no body)");
            console.error("[newsMonitor] API error for company", {
              company: company.name,
              idea_id: company.idea_id,
              status: response.status,
              body,
            });
          } else {
            const result = await response.json();
            signalsCreated += result.signals_created ?? 0;
            console.info("[newsMonitor] Company processed", {
              company: company.name,
              idea_id: company.idea_id,
              signals_created: result.signals_created ?? 0,
            });
          }
        } catch (companyErr) {
          const msg = companyErr instanceof Error ? companyErr.message : String(companyErr);
          console.error("[newsMonitor] Failed for company", {
            company: company.name,
            idea_id: company.idea_id,
            error: msg,
          });
        }

        processed++;
      }

      const summary = `Scanned ${processed} compan${processed !== 1 ? "ies" : "y"}, created ${signalsCreated} new signal${signalsCreated !== 1 ? "s" : ""}`;

      await ctx.runMutation(internal.monitors_internal.completeJobRecord, {
        id: jobId,
        result_summary: summary,
        items_processed: processed,
        items_found: signalsCreated,
        items_new: signalsCreated,
      });

      await ctx.runMutation(api.brain.logActivity, {
        entity_type: "monitor",
        entity_id: "news_monitor",
        activity_type: "monitor_run",
        description: summary,
        source: "scheduler",
      });

      console.info("[newsMonitor] Complete", { companies_checked: processed, signals_created: signalsCreated });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[newsMonitor] Failed", { error: message });
      await ctx.runMutation(internal.monitors_internal.failJobRecord, {
        id: jobId,
        error: message,
      });
    }
  },
});

// ---------------------------------------------------------------------------
// hiringVelocity
// Checks hiring trends for all active idea spaces.
// ---------------------------------------------------------------------------

export const hiringVelocity = internalAction({
  args: {},
  handler: async (ctx): Promise<void> => {
    const jobId = await ctx.runMutation(internal.monitors_internal.createJobRecord, {
      job_type: "hiring_velocity",
      target_type: "ideas",
      triggered_by: "scheduler",
    });

    try {
      const ideas = await ctx.runQuery(internal.monitors_internal.getActiveIdeas);
      const appUrl = getAppUrl();

      console.info("[hiringVelocity] Starting scan", { idea_count: ideas.length, app_url: appUrl });

      let signalsCreated = 0;
      let processed = 0;

      for (const idea of ideas) {
        if (await isSkipped(ctx, "hiring_velocity", idea._id)) continue;

        try {
          const response = await fetch(`${appUrl}/api/monitor/hiring`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ idea_id: idea._id, description: idea.description }),
          });

          if (!response.ok) {
            const body = await response.text().catch(() => "(no body)");
            console.error("[hiringVelocity] API error for idea", {
              idea_id: idea._id,
              status: response.status,
              body,
            });
          } else {
            const result = await response.json();
            signalsCreated += result.signals_created ?? 0;
            console.info("[hiringVelocity] Idea processed", {
              idea_id: idea._id,
              signals_created: result.signals_created ?? 0,
            });
          }
        } catch (ideaErr) {
          const msg = ideaErr instanceof Error ? ideaErr.message : String(ideaErr);
          console.error("[hiringVelocity] Failed for idea", { idea_id: idea._id, error: msg });
        }

        processed++;
      }

      const summary = `Checked hiring trends for ${processed} idea${processed !== 1 ? "s" : ""}, created ${signalsCreated} new signal${signalsCreated !== 1 ? "s" : ""}`;

      await ctx.runMutation(internal.monitors_internal.completeJobRecord, {
        id: jobId,
        result_summary: summary,
        items_processed: processed,
        items_found: signalsCreated,
        items_new: signalsCreated,
      });

      await ctx.runMutation(api.brain.logActivity, {
        entity_type: "monitor",
        entity_id: "hiring_velocity",
        activity_type: "monitor_run",
        description: summary,
        source: "scheduler",
      });

      console.info("[hiringVelocity] Complete", { ideas_checked: processed, signals_created: signalsCreated });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[hiringVelocity] Failed", { error: message });
      await ctx.runMutation(internal.monitors_internal.failJobRecord, {
        id: jobId,
        error: message,
      });
    }
  },
});

// ---------------------------------------------------------------------------
// staleCheck
// Finds companies that have not been seen in over 90 days and flags them.
// A company that goes dark may have pivoted, been acquired, or shut down.
// ---------------------------------------------------------------------------

export const staleCheck = internalAction({
  args: {},
  handler: async (ctx): Promise<void> => {
    const jobId = await ctx.runMutation(internal.monitors_internal.createJobRecord, {
      job_type: "stale_check",
      target_type: "companies",
      triggered_by: "scheduler",
    });

    try {
      const companies = await ctx.runQuery(internal.monitors_internal.getAllCompanies);
      const cutoff = Date.now() - 90 * 24 * 60 * 60 * 1000;

      console.info("[staleCheck] Starting scan", { company_count: companies.length });

      const stale = companies.filter((c) => c.last_seen < cutoff);
      let signals_created = 0;

      for (const company of stale) {
        const days_since = Math.floor((Date.now() - company.last_seen) / (24 * 60 * 60 * 1000));
        await ctx.runMutation(internal.research_internal.writeIntelSignal, {
          idea_id: company.idea_id,
          signal_type: "pivot",
          description: `${company.name} has not been seen in ${days_since} days - may have pivoted, been acquired, or shut down`,
          severity: "low",
        });
        signals_created++;
      }

      const summary = `Checked ${companies.length} compan${companies.length !== 1 ? "ies" : "y"}, flagged ${stale.length} stale (not seen in 90+ days)`;

      await ctx.runMutation(internal.monitors_internal.completeJobRecord, {
        id: jobId,
        result_summary: summary,
        items_processed: companies.length,
        items_found: stale.length,
        items_new: signals_created,
      });

      await ctx.runMutation(api.brain.logActivity, {
        entity_type: "monitor",
        entity_id: "stale_check",
        activity_type: "monitor_run",
        description: summary,
        source: "scheduler",
        details: stale.length > 0 ? `Stale companies: ${stale.map((c) => c.name).join(", ")}` : undefined,
      });

      console.info("[staleCheck] Complete", { checked: companies.length, stale: stale.length });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[staleCheck] Failed", { error: message });
      await ctx.runMutation(internal.monitors_internal.failJobRecord, {
        id: jobId,
        error: message,
      });
    }
  },
});

// ---------------------------------------------------------------------------
// signalDigest
// Summarizes all intel signals from the past 7 days grouped by idea.
// Full implementation would post a formatted digest to Slack via pi-mom.
// ---------------------------------------------------------------------------

export const signalDigest = internalAction({
  args: {},
  handler: async (ctx): Promise<void> => {
    const jobId = await ctx.runMutation(internal.monitors_internal.createJobRecord, {
      job_type: "signal_digest",
      target_type: "signals",
      triggered_by: "scheduler",
    });

    try {
      const signals = await ctx.runQuery(internal.monitors_internal.getRecentSignals, {
        days_back: 7,
      });

      console.info("[signalDigest] Building digest", { signal_count: signals.length });

      // Group signals by idea_id
      const by_idea = new Map<string, typeof signals>();
      for (const signal of signals) {
        const key = signal.idea_id as string;
        if (!by_idea.has(key)) by_idea.set(key, []);
        by_idea.get(key)!.push(signal);
      }

      const idea_count = by_idea.size;
      const high_severity = signals.filter(
        (s) => s.severity === "high" || s.severity === "critical"
      ).length;

      // Real implementation: format digest per idea and POST to Slack
      // via the pi-mom integration for Noah's weekly briefing
      const summary = `${signals.length} signal${signals.length !== 1 ? "s" : ""} across ${idea_count} idea${idea_count !== 1 ? "s" : ""}, ${high_severity} high/critical severity (past 7 days)`;

      await ctx.runMutation(internal.monitors_internal.completeJobRecord, {
        id: jobId,
        result_summary: summary,
        items_processed: signals.length,
        items_found: signals.length,
        items_new: 0,
      });

      await ctx.runMutation(api.brain.logActivity, {
        entity_type: "monitor",
        entity_id: "signal_digest",
        activity_type: "monitor_run",
        description: summary,
        source: "scheduler",
      });

      console.info("[signalDigest] Complete", {
        signals: signals.length,
        ideas: idea_count,
        high_severity,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[signalDigest] Failed", { error: message });
      await ctx.runMutation(internal.monitors_internal.failJobRecord, {
        id: jobId,
        error: message,
      });
    }
  },
});

// ---------------------------------------------------------------------------
// weeklyRescan
// Full re-analysis of all active ideas. Fires the research-stream API route
// per idea and lets it run asynchronously - research writes to Convex directly.
// ---------------------------------------------------------------------------

export const weeklyRescan = internalAction({
  args: {},
  handler: async (ctx): Promise<void> => {
    const jobId = await ctx.runMutation(internal.monitors_internal.createJobRecord, {
      job_type: "weekly_rescan",
      target_type: "ideas",
      triggered_by: "scheduler",
    });

    try {
      const ideas = await ctx.runQuery(internal.monitors_internal.getActiveIdeas);
      const appUrl = getAppUrl();

      console.info("[weeklyRescan] Starting weekly rescan", { idea_count: ideas.length, app_url: appUrl });

      let queued = 0;

      for (const idea of ideas) {
        if (await isSkipped(ctx, "full_rescan", idea._id)) continue;

        try {
          // Fire and do not await the full stream - the route writes results
          // back to Convex directly as it runs.
          fetch(`${appUrl}/api/research-stream`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ description: idea.description, skip_chat: true }),
          }).catch((fetchErr) => {
            console.error("[weeklyRescan] Fire-and-forget fetch error", {
              idea_id: idea._id,
              error: fetchErr instanceof Error ? fetchErr.message : String(fetchErr),
            });
          });

          console.info("[weeklyRescan] Queued rescan for idea", { idea_id: idea._id });
          queued++;
        } catch (ideaErr) {
          const msg = ideaErr instanceof Error ? ideaErr.message : String(ideaErr);
          console.error("[weeklyRescan] Failed to queue idea", { idea_id: idea._id, error: msg });
        }
      }

      const summary = `Weekly rescan queued for ${queued} active idea${queued !== 1 ? "s" : ""}`;

      await ctx.runMutation(internal.monitors_internal.completeJobRecord, {
        id: jobId,
        result_summary: summary,
        items_processed: ideas.length,
        items_found: 0,
        items_new: 0,
      });

      await ctx.runMutation(api.brain.logActivity, {
        entity_type: "monitor",
        entity_id: "weekly_rescan",
        activity_type: "monitor_run",
        description: summary,
        source: "scheduler",
      });

      console.info("[weeklyRescan] Complete", { ideas_queued: queued });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[weeklyRescan] Failed", { error: message });
      await ctx.runMutation(internal.monitors_internal.failJobRecord, {
        id: jobId,
        error: message,
      });
    }
  },
});
