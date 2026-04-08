import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";

const convex = new ConvexHttpClient(
  process.env.NEXT_PUBLIC_CONVEX_URL || ""
);

/**
 * Check the status of a research run for an idea.
 * Returns the latest verdict if research has completed.
 */
export async function GET(request: NextRequest) {
  const ideaId = request.nextUrl.searchParams.get("idea_id");

  if (!ideaId) {
    return NextResponse.json({ error: "idea_id required" }, { status: 400 });
  }

  try {
    const idea = await convex.query(api.ideas.get, { id: ideaId as any });

    if (!idea) {
      return NextResponse.json({ error: "Idea not found" }, { status: 404 });
    }

    const verdict = await convex.query(api.brain.getLatestVerdict, {
      idea_id: ideaId as any,
    });

    return NextResponse.json({
      idea_id: ideaId,
      status: idea.current_verdict ? "completed" : "pending",
      current_verdict: idea.current_verdict,
      last_researched_at: idea.last_researched_at,
      verdict: verdict || null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
