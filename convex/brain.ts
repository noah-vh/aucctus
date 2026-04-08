import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

/**
 * Upsert a company for a given idea.
 * Matches on (name, idea_id). Updates last_seen and fields if found;
 * inserts with first_seen = last_seen = now if new.
 */
export const upsertCompany = mutation({
  args: {
    idea_id: v.id("ideas"),
    name: v.string(),
    url: v.optional(v.string()),
    description: v.optional(v.string()),
    product_names: v.array(v.string()),
    features: v.array(v.string()),
    pricing_model: v.optional(v.string()),
    target_segment: v.optional(v.string()),
    differentiator: v.optional(v.string()),
    weakness: v.optional(v.string()),
    employee_estimate: v.optional(v.number()),
    founded_year: v.optional(v.number()),
    headquarters: v.optional(v.string()),
    data_confidence: v.string(),
    source_urls: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const existing = await ctx.db
      .query("companies")
      .withIndex("by_name_and_idea", (q) =>
        q.eq("name", args.name).eq("idea_id", args.idea_id)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        url: args.url ?? existing.url,
        description: args.description ?? existing.description,
        product_names: args.product_names,
        features: args.features,
        pricing_model: args.pricing_model ?? existing.pricing_model,
        target_segment: args.target_segment ?? existing.target_segment,
        differentiator: args.differentiator ?? existing.differentiator,
        weakness: args.weakness ?? existing.weakness,
        employee_estimate: args.employee_estimate ?? existing.employee_estimate,
        founded_year: args.founded_year ?? existing.founded_year,
        headquarters: args.headquarters ?? existing.headquarters,
        data_confidence: args.data_confidence,
        source_urls: args.source_urls,
        last_seen: now,
      });
      return existing._id;
    }

    const id = await ctx.db.insert("companies", {
      idea_id: args.idea_id,
      name: args.name,
      url: args.url,
      description: args.description,
      product_names: args.product_names,
      features: args.features,
      pricing_model: args.pricing_model,
      target_segment: args.target_segment,
      differentiator: args.differentiator,
      weakness: args.weakness,
      employee_estimate: args.employee_estimate,
      founded_year: args.founded_year,
      headquarters: args.headquarters,
      data_confidence: args.data_confidence,
      source_urls: args.source_urls,
      first_seen: now,
      last_seen: now,
    });
    return id;
  },
});

/**
 * Insert a funding event, deduplicating on (company_name, round, date, idea_id).
 * Returns the existing or new id, or null if skipped due to duplicate.
 */
export const insertFunding = mutation({
  args: {
    idea_id: v.id("ideas"),
    company_id: v.optional(v.id("companies")),
    company_name: v.string(),
    round: v.string(),
    amount_usd: v.optional(v.number()),
    date: v.string(),
    lead_investor: v.optional(v.string()),
    co_investors: v.array(v.string()),
    source_url: v.string(),
    data_confidence: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Check for duplicate - same company, round, and date for this idea
    const existing = await ctx.db
      .query("funding_events")
      .withIndex("by_company", (q) =>
        q.eq("company_name", args.company_name).eq("idea_id", args.idea_id)
      )
      .filter((q) =>
        q.and(q.eq(q.field("round"), args.round), q.eq(q.field("date"), args.date))
      )
      .first();

    if (existing) {
      return null;
    }

    const id = await ctx.db.insert("funding_events", {
      idea_id: args.idea_id,
      company_id: args.company_id,
      company_name: args.company_name,
      round: args.round,
      amount_usd: args.amount_usd,
      date: args.date,
      lead_investor: args.lead_investor,
      co_investors: args.co_investors,
      source_url: args.source_url,
      data_confidence: args.data_confidence,
      first_seen: now,
    });
    return id;
  },
});

/**
 * Insert a market signal. No deduplication - each data point is recorded.
 */
export const insertSignal = mutation({
  args: {
    idea_id: v.id("ideas"),
    signal_type: v.string(),
    value: v.string(),
    unit: v.optional(v.string()),
    source_url: v.string(),
    source_credibility: v.string(),
    date: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("market_signals", {
      idea_id: args.idea_id,
      signal_type: args.signal_type,
      value: args.value,
      unit: args.unit,
      source_url: args.source_url,
      source_credibility: args.source_credibility,
      date: args.date,
      captured_at: Date.now(),
    });
    return id;
  },
});

/**
 * Create a new idea with default status "active".
 */
export const createIdea = mutation({
  args: {
    description: v.string(),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("ideas", {
      description: args.description,
      status: "active",
      tags: args.tags,
      created_at: Date.now(),
    });
    return id;
  },
});

/**
 * Update the current verdict on an idea and append a score history entry.
 */
export const updateIdeaVerdict = mutation({
  args: {
    idea_id: v.id("ideas"),
    recommendation: v.string(),
    confidence: v.number(),
  },
  handler: async (ctx, args) => {
    const idea = await ctx.db.get(args.idea_id);
    if (!idea) {
      throw new Error(`Idea not found: ${args.idea_id}`);
    }

    const existing_history = idea.score_history ?? [];
    const new_entry = {
      date: Date.now(),
      recommendation: args.recommendation,
      confidence: args.confidence,
    };

    await ctx.db.patch(args.idea_id, {
      current_verdict: args.recommendation,
      last_researched_at: Date.now(),
      score_history: [...existing_history, new_entry],
    });
  },
});

/**
 * Log an activity event for any entity.
 */
export const logActivity = mutation({
  args: {
    entity_type: v.string(),
    entity_id: v.string(),
    activity_type: v.string(),
    description: v.string(),
    source: v.string(),
    details: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("activity_log", {
      entity_type: args.entity_type,
      entity_id: args.entity_id,
      activity_type: args.activity_type,
      description: args.description,
      details: args.details,
      source: args.source,
      created_at: Date.now(),
    });
    return id;
  },
});

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/**
 * Return all ideas ordered by created_at descending.
 */
export const getIdeas = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("ideas").order("desc").collect();
  },
});

/**
 * Return a single idea by id.
 */
export const getIdea = query({
  args: {
    id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Return all companies for a given idea, ordered by last_seen descending.
 */
export const getCompaniesByIdea = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("companies")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .order("desc")
      .collect();
  },
});

/**
 * Return all funding events for a given idea, ordered by date descending.
 * Note: date is a string so ordering is done in application layer.
 */
export const getFundingByIdea = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    const events = await ctx.db
      .query("funding_events")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .collect();

    // Sort by date string descending - ISO date strings sort lexicographically
    return events.sort((a, b) => b.date.localeCompare(a.date));
  },
});

/**
 * Return all market signals for a given idea, ordered by captured_at descending.
 */
export const getSignalsByIdea = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("market_signals")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .order("desc")
      .collect();
  },
});

/**
 * Return the verdict for a specific research run.
 */
export const getVerdictByRun = query({
  args: {
    run_id: v.id("research_runs"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("verdicts")
      .withIndex("by_run", (q) => q.eq("run_id", args.run_id))
      .first();
  },
});

/**
 * Return the most recent verdict for a given idea.
 */
export const getLatestVerdict = query({
  args: {
    idea_id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("verdicts")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.idea_id))
      .order("desc")
      .first();
  },
});

/**
 * Return the last 50 activity log entries for an entity, ordered by created_at descending.
 */
export const getActivityByEntity = query({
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
 * Return the most recent 50 intel signals across all ideas, ordered by detected_at descending.
 */
export const getRecentSignals = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("signals").order("desc").take(50);
  },
});
