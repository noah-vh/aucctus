import { NextRequest } from "next/server";
import { runOrchestratorStreaming, type EmitFn } from "@/agents/orchestrator";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../convex/_generated/api";

export const maxDuration = 300;

function getConvex() {
  return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL || "");
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { description, session_id } = body;

  if (!description || typeof description !== "string") {
    return new Response(
      JSON.stringify({ error: "description is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Check all required API keys upfront
  const missing: string[] = [];
  if (!process.env.OPENROUTER_API_KEY) missing.push("OPENROUTER_API_KEY");
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) missing.push("NEXT_PUBLIC_CONVEX_URL");
  if (!process.env.EXA_API_KEY) missing.push("EXA_API_KEY");

  if (missing.length > 0) {
    return new Response(
      JSON.stringify({ error: `Missing required env vars: ${missing.join(", ")}` }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();

  // Track message IDs for each agent so we can update them
  const agentMessageIds = new Map<string, string>();
  const agentEventAccumulators = new Map<string, any[]>();

  const stream = new ReadableStream({
    async start(controller) {
      const emit: EmitFn = (event) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          );
        } catch {
          // Controller may be closed if client disconnected
        }
      };

      const streamStart = Date.now();
      console.log(`[stream] Research started for: "${description}" session: ${session_id || "none"}`);

      try {
        // Find or create idea (dedup by description)
        emit({ type: "status", agent: "system", message: "Preparing research...", timestamp: Date.now() });

        let ideaId: string;
        const existingIdeas = await getConvex().query(api.ideas.list);
        const existing = existingIdeas?.find(
          (i: any) =>
            i.description.toLowerCase().trim() ===
            description.toLowerCase().trim()
        );

        if (existing) {
          ideaId = existing._id;
          emit({ type: "status", agent: "system", message: "Found existing idea - running updated research...", timestamp: Date.now() });
        } else {
          ideaId = await getConvex().mutation(api.ideas.create, {
            description: description.trim(),
          });
          emit({ type: "status", agent: "system", message: "Created new idea record.", timestamp: Date.now() });
        }

        // Send idea_id to client
        emit({ type: "status", agent: "system", message: "idea_id:" + ideaId, data: { idea_id: ideaId }, timestamp: Date.now() });

        // Link session to idea if we have a session
        if (session_id) {
          try {
            await getConvex().mutation(api.chat.updateSession, {
              id: session_id as any,
              idea_id: ideaId as any,
            });
          } catch (e) {
            console.log("[stream] Could not link session to idea:", e);
          }
        }

        // Create a wrapping emit that also writes agent messages to Convex
        const convexEmit: EmitFn = async (event) => {
          // Always emit to SSE stream
          emit(event);

          // Write agent messages to Convex for persistence
          if (session_id && (event.type === "agent_start" || event.type === "agent_end")) {
            const agentName = event.agent;

            if (event.type === "agent_start" && agentName !== "system") {
              // Create a new message for this agent
              try {
                const msgId = await getConvex().mutation(api.chat.addMessage, {
                  session_id: session_id as any,
                  role: "assistant",
                  content: "",
                  agent: agentName,
                  agent_events: JSON.stringify([event]),
                });
                agentMessageIds.set(agentName, msgId);
                agentEventAccumulators.set(agentName, [event]);
              } catch (e) {
                console.log(`[stream] Could not write ${agentName} start message:`, e);
              }
            }

            if (event.type === "agent_end" && agentName !== "system") {
              // Update the message with final content
              const msgId = agentMessageIds.get(agentName);
              const events = agentEventAccumulators.get(agentName) || [];
              events.push(event);
              if (msgId) {
                try {
                  await getConvex().mutation(api.chat.updateMessage, {
                    id: msgId as any,
                    content: event.message || "",
                    agent_events: JSON.stringify(events),
                  });
                } catch (e) {
                  console.log(`[stream] Could not update ${agentName} end message:`, e);
                }
              }
            }
          }

          // Accumulate tool events for the current agent
          if (session_id && (event.type === "tool_call" || event.type === "tool_result" || event.type === "status")) {
            const agentName = event.agent;
            if (agentName && agentName !== "system") {
              const events = agentEventAccumulators.get(agentName) || [];
              events.push(event);
              agentEventAccumulators.set(agentName, events);

              // Batch update every 5 events to avoid too many mutations
              const msgId = agentMessageIds.get(agentName);
              if (msgId && events.length % 5 === 0) {
                try {
                  await getConvex().mutation(api.chat.updateMessage, {
                    id: msgId as any,
                    agent_events: JSON.stringify(events),
                  });
                } catch {
                  // Non-critical - events will be caught on agent_end
                }
              }
            }
          }
        };

        // Run orchestrator
        emit({ type: "agent_start", agent: "orchestrator", message: `Starting research on "${description.trim()}"`, timestamp: Date.now() });

        console.log(`[stream] Launching orchestrator for idea ${ideaId}`);
        const verdict = await runOrchestratorStreaming(description.trim(), ideaId, convexEmit);

        console.log(`[stream] Orchestrator finished in ${Date.now() - streamStart}ms. Verdict: ${verdict.recommendation} (${verdict.confidence}%)`);

        // Write verdict to Convex
        if (verdict.confidence > 0) {
          await getConvex().mutation(api.brain.updateIdeaVerdict, {
            idea_id: ideaId as any,
            recommendation: verdict.recommendation,
            confidence: verdict.confidence,
          });
        }

        // Write verdict message to chat
        if (session_id) {
          const v = verdict;
          const verdictText = [
            `**${v.recommendation.toUpperCase()}** (${v.confidence}% confidence)`,
            "", v.summary, "",
            v.delta_narrative ? `**What Changed:** ${v.delta_narrative}\n` : "",
            `**Timing:** ${v.timing}  |  **Competition:** ${v.competitive_density}  |  **Funding:** ${v.funding_signal}  |  **Growth:** ${v.growth_signal}`,
            "",
            `**Opportunity (${v.opportunity_score}/100):**`,
            ...(v.opportunity_factors || []).map((f: string) => `  + ${f}`),
            "",
            `**Risk (${v.risk_score}/100):**`,
            ...(v.risk_factors || []).map((f: string) => `  - ${f}`),
            "",
            `**Key Question:** ${v.key_question}`,
            v.evidence_gaps?.length > 0 ? `\n**Evidence Gaps:** ${v.evidence_gaps.join(", ")}` : "",
          ].filter(Boolean).join("\n");

          try {
            await getConvex().mutation(api.chat.addMessage, {
              session_id: session_id as any,
              role: "assistant",
              content: verdictText,
              agent: "orchestrator",
              idea_id: ideaId,
            });
          } catch (e) {
            console.log("[stream] Could not write verdict message:", e);
          }
        }

        emit({ type: "agent_end", agent: "orchestrator", message: `Verdict: ${verdict.recommendation.toUpperCase()} (${verdict.confidence}% confidence)`, timestamp: Date.now() });
        emit({ type: "verdict", agent: "orchestrator", data: verdict, timestamp: Date.now() });
        emit({ type: "done", agent: "system", message: "Research complete.", timestamp: Date.now() });

      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error("[research-stream] Error:", message);
        emit({ type: "error", agent: "system", message, timestamp: Date.now() });

        // Write error to chat
        if (session_id) {
          try {
            await getConvex().mutation(api.chat.addMessage, {
              session_id: session_id as any,
              role: "assistant",
              content: `Research error: ${message}`,
              agent: "system",
            });
          } catch {
            // Best effort
          }
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
