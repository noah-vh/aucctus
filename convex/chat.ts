import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

/**
 * Creates a new chat session with status "active".
 */
export const createSession = mutation({
  args: {
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const id = await ctx.db.insert("chat_sessions", {
      title: args.title ?? "New research",
      status: "active",
      created_at: now,
      updated_at: now,
    });
    return id;
  },
});

/**
 * Adds a message to a session and bumps the session's updated_at timestamp.
 */
export const addMessage = mutation({
  args: {
    session_id: v.id("chat_sessions"),
    role: v.string(),
    content: v.string(),
    agent: v.optional(v.string()),
    agent_events: v.optional(v.string()),
    idea_id: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const message_id = await ctx.db.insert("chat_messages", {
      session_id: args.session_id,
      role: args.role,
      content: args.content,
      timestamp: now,
      agent: args.agent,
      agent_events: args.agent_events,
      idea_id: args.idea_id,
    });

    await ctx.db.patch(args.session_id, { updated_at: now });

    return message_id;
  },
});

/**
 * Patches a message's content, agent_events, or idea_id. Only provided fields are updated.
 */
export const updateMessage = mutation({
  args: {
    id: v.id("chat_messages"),
    content: v.optional(v.string()),
    agent_events: v.optional(v.string()),
    idea_id: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<void> => {
    const { id, ...fields } = args;

    const updates: Record<string, string> = {};
    if (fields.content !== undefined) updates.content = fields.content;
    if (fields.agent_events !== undefined) updates.agent_events = fields.agent_events;
    if (fields.idea_id !== undefined) updates.idea_id = fields.idea_id;

    await ctx.db.patch(id, updates);
  },
});

/**
 * Deletes a session and all its messages.
 */
export const deleteSession = mutation({
  args: {
    id: v.id("chat_sessions"),
  },
  handler: async (ctx, args): Promise<void> => {
    const messages = await ctx.db
      .query("chat_messages")
      .withIndex("by_session", (q) => q.eq("session_id", args.id))
      .collect();

    await Promise.all(messages.map((m) => ctx.db.delete(m._id)));

    await ctx.db.delete(args.id);
  },
});

/**
 * Updates a session - can set title, idea_id, or status.
 */
export const updateSession = mutation({
  args: {
    id: v.id("chat_sessions"),
    title: v.optional(v.string()),
    idea_id: v.optional(v.id("ideas")),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<void> => {
    const { id, ...fields } = args;
    const updates: Record<string, any> = {};
    if (fields.title !== undefined) updates.title = fields.title;
    if (fields.idea_id !== undefined) updates.idea_id = fields.idea_id;
    if (fields.status !== undefined) updates.status = fields.status;
    updates.updated_at = Date.now();
    await ctx.db.patch(id, updates);
  },
});

/**
 * Archives a session by setting its status to "archived".
 */
export const archiveSession = mutation({
  args: {
    id: v.id("chat_sessions"),
  },
  handler: async (ctx, args): Promise<void> => {
    await ctx.db.patch(args.id, { status: "archived" });
  },
});

/**
 * Returns all active sessions ordered by updated_at descending. Limit 50.
 */
export const listSessions = query({
  args: {},
  handler: async (ctx) => {
    const sessions = await ctx.db
      .query("chat_sessions")
      .order("desc")
      .collect();

    return sessions
      .filter((s) => s.status === "active")
      .slice(0, 50);
  },
});

/**
 * Returns a single session by id.
 */
export const getSession = query({
  args: {
    id: v.id("chat_sessions"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Returns all messages for a session ordered by timestamp ascending.
 */
export const getMessages = query({
  args: {
    session_id: v.id("chat_sessions"),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("chat_messages")
      .withIndex("by_session", (q) => q.eq("session_id", args.session_id))
      .order("asc")
      .collect();
  },
});
