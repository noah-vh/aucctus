import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Upserts an investor record, deduplicating on name.
 * If a record with the same name exists it is patched; otherwise a new record is inserted.
 */
export const upsert = mutation({
  args: {
    name: v.string(),
    type: v.string(),
    thesis: v.optional(v.string()),
    check_size_min: v.optional(v.number()),
    check_size_max: v.optional(v.number()),
    focus_areas: v.optional(v.array(v.string())),
    portfolio_count: v.optional(v.number()),
    notable_portfolio: v.optional(v.array(v.string())),
    source_urls: v.array(v.string()),
    data_confidence: v.string(),
    first_seen: v.number(),
    last_seen: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("investors")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        type: args.type,
        thesis: args.thesis,
        check_size_min: args.check_size_min,
        check_size_max: args.check_size_max,
        focus_areas: args.focus_areas,
        portfolio_count: args.portfolio_count,
        notable_portfolio: args.notable_portfolio,
        source_urls: args.source_urls,
        data_confidence: args.data_confidence,
        last_seen: args.last_seen,
      });
      return existing._id;
    }

    const id = await ctx.db.insert("investors", {
      name: args.name,
      type: args.type,
      thesis: args.thesis,
      check_size_min: args.check_size_min,
      check_size_max: args.check_size_max,
      focus_areas: args.focus_areas,
      portfolio_count: args.portfolio_count,
      notable_portfolio: args.notable_portfolio,
      source_urls: args.source_urls,
      data_confidence: args.data_confidence,
      first_seen: args.first_seen,
      last_seen: args.last_seen,
    });
    return id;
  },
});

/**
 * Returns all investors ordered by insertion time descending.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("investors").order("desc").collect();
  },
});

/**
 * Returns a single investor by id.
 */
export const get = query({
  args: {
    id: v.id("investors"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Returns a single investor by name, or null if not found.
 */
export const getByName = query({
  args: {
    name: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("investors")
      .withIndex("by_name", (q) => q.eq("name", args.name))
      .first();
  },
});

/**
 * Returns all investor_company_links for the given investor,
 * each enriched with the corresponding company name.
 */
export const getPortfolio = query({
  args: {
    investor_id: v.id("investors"),
  },
  handler: async (ctx, args) => {
    const links = await ctx.db
      .query("investor_company_links")
      .withIndex("by_investor", (q) => q.eq("investor_id", args.investor_id))
      .collect();

    const enriched = await Promise.all(
      links.map(async (link) => {
        const company = await ctx.db.get(link.company_id);
        return {
          ...link,
          company_name: company?.name ?? null,
        };
      })
    );

    return enriched;
  },
});
