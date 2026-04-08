import { NextRequest, NextResponse } from "next/server";
import { runResearch } from "@/agents/index";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";

// Allow long-running research (up to 5 minutes)
export const maxDuration = 300;

function getConvex() {
  return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL || "");
}

// Track running research to prevent duplicates and allow status checks
const runningResearch = new Map<
  string,
  { promise: Promise<any>; startedAt: number }
>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { description, idea_id, skip_idea_create } = body;

    if (!description || typeof description !== "string") {
      return NextResponse.json(
        { error: "description is required" },
        { status: 400 }
      );
    }

    // Check API keys
    const missing: string[] = [];
    if (!process.env.OPENROUTER_API_KEY) missing.push("OPENROUTER_API_KEY");
    if (!process.env.EXA_API_KEY) missing.push("EXA_API_KEY");

    if (missing.length > 0) {
      return NextResponse.json(
        { error: `Missing API keys: ${missing.join(", ")}` },
        { status: 500 }
      );
    }

    // Find or create idea (dedup by description)
    let ideaId = idea_id;
    if (!skip_idea_create && !ideaId) {
      const existingIdeas = await getConvex().query(api.ideas.list);
      const existing = existingIdeas?.find(
        (i: any) =>
          i.description.toLowerCase().trim() ===
          description.toLowerCase().trim()
      );

      if (existing) {
        ideaId = existing._id;
        console.log("[research] Found existing idea:", ideaId);
      } else {
        ideaId = await getConvex().mutation(api.ideas.create, {
          description: description.trim(),
        });
        console.log("[research] Created new idea:", ideaId);
      }
    }

    // Check if research is already running for this idea
    if (runningResearch.has(ideaId)) {
      return NextResponse.json({
        idea_id: ideaId,
        status: "already_running",
        message: "Research is already in progress for this idea.",
      });
    }

    // Fire off research in the background - don't await it
    // This means the response returns immediately and the client polls for results
    const researchPromise = (async () => {
      try {
        console.log("[research] Starting for:", description.trim(), "ideaId:", ideaId);
        const result = await runResearch(description.trim(), ideaId);
        console.log("[research] Completed:", JSON.stringify({
          success: result.success,
          error: result.error,
          duration_ms: result.duration_ms,
          recommendation: result.verdict?.recommendation,
          confidence: result.verdict?.confidence,
        }));

        // Write verdict to Convex on success
        if (result.success && result.verdict && result.verdict.confidence > 0) {
          await getConvex().mutation(api.brain.updateIdeaVerdict, {
            idea_id: ideaId as any,
            recommendation: result.verdict.recommendation,
            confidence: result.verdict.confidence,
          });
        }

        return result;
      } catch (err) {
        console.error("[research] Failed:", err);
        throw err;
      } finally {
        runningResearch.delete(ideaId);
      }
    })();

    runningResearch.set(ideaId, {
      promise: researchPromise,
      startedAt: Date.now(),
    });

    // Return immediately with the idea_id so client can poll
    return NextResponse.json({
      idea_id: ideaId,
      status: "started",
      message: "Research started. Poll /api/research-status?idea_id=" + ideaId + " for results.",
    });
  } catch (error) {
    console.error("Research API error:", error);
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
