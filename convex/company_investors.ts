import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Link an investor to a company for a specific funding round.
 * Takes names and resolves to IDs internally.
 */
export const link = mutation({
  args: {
    investor_name: v.string(),
    company_name: v.string(),
    idea_id: v.string(),
    round: v.optional(v.string()),
    role: v.string(),
  },
  handler: async (ctx, args) => {
    // Find investor by name
    const investor = await ctx.db
      .query("investors")
      .withIndex("by_name", (q) => q.eq("name", args.investor_name))
      .first();

    if (!investor) {
      return null; // Investor not found - skip silently
    }

    // Find company by name in this idea
    const company = await ctx.db
      .query("companies")
      .withIndex("by_name_and_idea", (q) =>
        q.eq("name", args.company_name).eq("idea_id", args.idea_id as any)
      )
      .first();

    if (!company) {
      return null; // Company not found - skip silently
    }

    // Check for existing link
    const existing = await ctx.db
      .query("investor_company_links")
      .withIndex("by_investor", (q) => q.eq("investor_id", investor._id))
      .filter((q) => q.eq(q.field("company_id"), company._id))
      .first();

    if (existing) {
      return existing._id; // Already linked
    }

    const id = await ctx.db.insert("investor_company_links", {
      investor_id: investor._id,
      company_id: company._id,
      idea_id: args.idea_id as any,
      round: args.round,
      role: args.role,
    });

    return id;
  },
});

/**
 * Get all investor-company links for a specific company.
 */
export const getByCompany = query({
  args: {
    company_id: v.id("companies"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("investor_company_links")
      .withIndex("by_company", (q) => q.eq("company_id", args.company_id))
      .collect();
  },
});
