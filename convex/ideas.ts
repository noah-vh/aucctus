import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

/**
 * Returns all ideas ordered by created_at descending.
 * Enriches each idea with its latest verdict if one exists.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const ideas = await ctx.db.query("ideas").order("desc").collect();

    // Attach the latest verdict to each idea for the list view
    const enriched = await Promise.all(
      ideas.map(async (idea) => {
        const latest_verdict = await ctx.db
          .query("verdicts")
          .withIndex("by_idea", (q) => q.eq("idea_id", idea._id))
          .order("desc")
          .first();
        return { ...idea, latest_verdict: latest_verdict ?? null };
      })
    );

    return enriched;
  },
});

/**
 * Returns a single idea by id.
 */
export const get = query({
  args: {
    id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Creates a new idea with status "active".
 */
export const create = mutation({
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
 * Updates the status of an idea - valid values are "active", "watching", "archived".
 */
export const updateStatus = mutation({
  args: {
    id: v.id("ideas"),
    status: v.string(),
  },
  handler: async (ctx, args): Promise<void> => {
    const idea = await ctx.db.get(args.id);
    if (!idea) {
      throw new Error(`Idea not found: ${args.id}`);
    }
    await ctx.db.patch(args.id, { status: args.status });
  },
});

/**
 * Returns a single idea along with all its verdicts ordered by creation time descending.
 * Useful for the idea detail view where verdict history is displayed.
 */
export const getWithVerdicts = query({
  args: {
    id: v.id("ideas"),
  },
  handler: async (ctx, args) => {
    const idea = await ctx.db.get(args.id);
    if (!idea) {
      return null;
    }

    const verdicts = await ctx.db
      .query("verdicts")
      .withIndex("by_idea", (q) => q.eq("idea_id", args.id))
      .order("desc")
      .collect();

    return { ...idea, verdicts };
  },
});
