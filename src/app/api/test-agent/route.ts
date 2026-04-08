import { NextResponse } from "next/server";

export async function GET() {
  const diagnostics: Record<string, unknown> = {};

  // 1. Check env vars
  diagnostics.has_openrouter_key = !!process.env.OPENROUTER_API_KEY;
  diagnostics.openrouter_key_prefix = process.env.OPENROUTER_API_KEY?.substring(0, 10) || "NOT SET";
  diagnostics.has_exa_key = !!process.env.EXA_API_KEY;
  diagnostics.has_tavily_key = !!process.env.TAVILY_API_KEY;
  diagnostics.convex_url = process.env.NEXT_PUBLIC_CONVEX_URL?.substring(0, 30) || "NOT SET";

  // 2. Test pi-ai import
  try {
    const { getModel } = await import("@mariozechner/pi-ai");
    const model = getModel("openrouter", "anthropic/claude-sonnet-4");
    diagnostics.pi_ai_import = "OK";
    diagnostics.model_id = model.id;
  } catch (e: any) {
    diagnostics.pi_ai_import = `FAILED: ${e.message}`;
  }

  // 3. Test pi-agent-core import
  try {
    const { Agent } = await import("@mariozechner/pi-agent-core");
    diagnostics.pi_agent_import = "OK";
  } catch (e: any) {
    diagnostics.pi_agent_import = `FAILED: ${e.message}`;
  }

  // 4. Test a minimal agent call
  try {
    const { getModel } = await import("@mariozechner/pi-ai");
    const { Agent } = await import("@mariozechner/pi-agent-core");

    const model = getModel("openrouter", "anthropic/claude-sonnet-4");
    const agent = new Agent({
      initialState: {
        systemPrompt: "Respond with exactly: AGENT_WORKS",
        model,
        tools: [],
        messages: [],
      },
    });

    const startTime = Date.now();
    await agent.prompt("Say the word");
    const duration = Date.now() - startTime;

    const lastMsg = agent.state.messages.at(-1);
    const content = lastMsg?.role === "assistant"
      ? typeof lastMsg.content === "string"
        ? lastMsg.content
        : Array.isArray(lastMsg.content)
          ? lastMsg.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("")
          : ""
      : "";

    diagnostics.agent_test = "OK";
    diagnostics.agent_response = content.substring(0, 200);
    diagnostics.agent_duration_ms = duration;
    diagnostics.agent_error = agent.state.errorMessage || null;
    diagnostics.agent_messages = agent.state.messages.length;
  } catch (e: any) {
    diagnostics.agent_test = `FAILED: ${e.message}`;
    diagnostics.agent_stack = e.stack?.substring(0, 500);
  }

  return NextResponse.json(diagnostics, { status: 200 });
}
