"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { LayoutShell } from "@/components/layout-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Send, Bot, Radar, Plus, MessageSquare, Trash2, ArrowRight } from "lucide-react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { AgentThread, agentMeta, type AgentEvent } from "@/components/agent-thread";

// ---- Types returned by Convex queries ----

interface ConvexMessage {
  _id: string;
  session_id: string;
  role: string;
  content: string;
  timestamp: number;
  agent?: string;
  agent_events?: string; // JSON-serialized AgentEvent[]
  idea_id?: string;
}

interface ConvexSession {
  _id: string;
  title: string;
  status: string;
  created_at: number;
  updated_at: number;
}

// ---- Helpers ----

function parseAgentEvents(raw: string | undefined): AgentEvent[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as AgentEvent[];
  } catch {
    return [];
  }
}

export default function ChatPage() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamEvents, setStreamEvents] = useState<AgentEvent[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Convex queries
  const sessions = useQuery((api as any).chat.listSessions) as ConvexSession[] | undefined;
  const messages = useQuery(
    (api as any).chat.getMessages,
    activeSessionId ? { session_id: activeSessionId } : "skip"
  ) as ConvexMessage[] | undefined;

  // Convex mutations
  const createSession = useMutation((api as any).chat.createSession);
  const addMessage = useMutation((api as any).chat.addMessage);
  const deleteSession = useMutation((api as any).chat.deleteSession);

  // Auto-scroll when messages or stream events change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamEvents]);

  // If active session was deleted or sessions loaded and none selected, pick first
  useEffect(() => {
    if (!sessions) return;
    if (activeSessionId && sessions.some((s) => s._id === activeSessionId)) return;
    setActiveSessionId(sessions.length > 0 ? sessions[0]._id : null);
  }, [sessions, activeSessionId]);

  async function createNewChat() {
    const id = await createSession({ title: "New research" });
    setActiveSessionId(id as string);
  }

  async function deleteChat(id: string) {
    await deleteSession({ id } as any);
    if (activeSessionId === id) {
      const remaining = (sessions || []).filter((s) => s._id !== id);
      setActiveSessionId(remaining.length > 0 ? remaining[0]._id : null);
    }
  }

  async function handleSend() {
    if (!input.trim() || isStreaming) return;

    const description = input.trim();

    // Create a session if none active
    let sessionId = activeSessionId;
    if (!sessionId) {
      const id = await createSession({ title: description.slice(0, 50) });
      sessionId = id as string;
      setActiveSessionId(sessionId);
    }

    setInput("");

    // Write user message to Convex
    await addMessage({
      session_id: sessionId,
      role: "user",
      content: description,
    } as any);

    setIsStreaming(true);
    setStreamEvents([]);

    try {
      const response = await fetch("/api/research-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, session_id: sessionId }),
      });

      if (!response.ok) {
        const errText = await response.text();
        await addMessage({
          session_id: sessionId,
          role: "assistant",
          content: `Error: ${errText}`,
        } as any);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event: AgentEvent = JSON.parse(line.slice(6));

            if (event.type === "done") continue;

            // Accumulate all non-done events for the streaming overlay
            setStreamEvents((prev) => [...prev, event]);
          } catch {
            // Skip malformed events
          }
        }
      }
    } catch (error) {
      await addMessage({
        session_id: sessionId,
        role: "assistant",
        content: `Error: ${error instanceof Error ? error.message : "Connection lost"}`,
      } as any);
    } finally {
      setIsStreaming(false);
      setStreamEvents([]);
    }
  }

  const displayMessages = messages || [];

  // Group streaming events by agent for the overlay display.
  // Only show agents that don't already have a committed Convex message.
  const committedAgents = new Set(
    displayMessages
      .filter((m: ConvexMessage) => m.role === "assistant" && m.agent)
      .map((m: ConvexMessage) => m.agent!)
  );

  const streamByAgent = new Map<string, AgentEvent[]>();
  for (const ev of streamEvents) {
    const agentName = ev.agent || "system";
    if (agentName === "system") continue;
    if (committedAgents.has(agentName)) continue; // already in Convex, skip overlay
    if (!streamByAgent.has(agentName)) streamByAgent.set(agentName, []);
    streamByAgent.get(agentName)!.push(ev);
  }

  return (
    <LayoutShell fullBleed>
      <div className="flex flex-1 min-h-0">
        {/* Session sidebar */}
        <div className="w-52 flex flex-col shrink-0 overflow-hidden border-r border-foreground/[0.06]">
          <div className="p-3">
            <Button
              onClick={createNewChat}
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2"
            >
              <Plus className="h-3.5 w-3.5" />
              New Research
            </Button>
          </div>
          <ScrollArea className="flex-1">
            <div className="px-2 pb-2 space-y-0.5">
              {sessions === undefined ? (
                <p className="text-xs text-muted-foreground px-3 py-4 text-center">
                  Loading...
                </p>
              ) : sessions.length === 0 ? (
                <p className="text-xs text-muted-foreground px-3 py-4 text-center">
                  No chats yet
                </p>
              ) : (
                sessions.map((session) => (
                  <div
                    key={session._id}
                    className={cn(
                      "group flex items-center gap-2 rounded-xl px-3 py-2 text-xs cursor-pointer transition-colors",
                      activeSessionId === session._id
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                    )}
                    onClick={() => setActiveSessionId(session._id)}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate flex-1">{session.title}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteChat(session._id);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Main chat area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 min-h-0">
            {displayMessages.length === 0 && streamEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="rounded-xl bg-muted p-5 mb-6">
                  <Radar className="h-10 w-10 text-muted-foreground" />
                </div>
                <h2 className="text-xl font-semibold font-heading mb-2">
                  Market Intelligence
                </h2>
                <p className="text-muted-foreground text-xs max-w-md leading-relaxed">
                  Describe a product space and I&apos;ll research the incumbents,
                  funding landscape, and growth trajectory to help you decide
                  whether to pursue it.
                </p>
                <div className="mt-6 flex flex-wrap gap-2 justify-center">
                  {[
                    "autonomous delivery robots",
                    "AI code generation tools",
                    "EV charging infrastructure",
                  ].map((example) => (
                    <button
                      key={example}
                      onClick={() => setInput(example)}
                      className="rounded-md border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl space-y-4">
                {/* Committed messages from Convex */}
                {displayMessages.map((msg) => {
                  const meta = msg.agent ? agentMeta[msg.agent] || agentMeta.system : null;
                  const AgentIcon = meta?.icon || Bot;
                  const agentEvents = parseAgentEvents(msg.agent_events);

                  if (msg.role === "user") {
                    return (
                      <div key={msg._id} className="flex justify-end">
                        <div className="rounded-2xl bg-accent border border-white/[0.04] px-4 py-3 max-w-[80%]">
                          <p className="text-xs leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg._id} className="flex gap-3 justify-start">
                      <div className="shrink-0 mt-1">
                        <div className={cn(
                          "h-6 w-6 rounded-lg flex items-center justify-center",
                          meta?.bgColor || "bg-muted"
                        )}>
                          <AgentIcon className={cn("h-3.5 w-3.5", meta?.color || "text-muted-foreground")} />
                        </div>
                      </div>
                      <div className="max-w-[85%] space-y-1">
                        {meta && meta.label !== "System" && (
                          <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                            {meta.label}
                          </span>
                        )}
                        <div className="rounded-2xl bg-muted border border-white/[0.04] px-4 py-3">
                          {agentEvents.length > 0 && (
                            <AgentThread events={agentEvents} />
                          )}
                          {msg.content && (
                            <div className="text-xs leading-relaxed prose-chat">
                              <ReactMarkdown>{msg.content}</ReactMarkdown>
                            </div>
                          )}
                          {msg.idea_id && (
                            <Link
                              href={`/ideas/${msg.idea_id}`}
                              className="flex items-center gap-1.5 mt-2 pt-2 border-t border-border/50 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                            >
                              View full research
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          )}
                          {!msg.content && agentEvents.length === 0 && (
                            <div className="flex gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 animate-bounce" />
                              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:150ms]" />
                              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:300ms]" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Streaming overlay - live agent bubbles during active research */}
                {isStreaming && Array.from(streamByAgent.entries()).map(([agentName, events]) => {
                  const meta = agentMeta[agentName] || agentMeta.system;
                  const AgentIcon = meta.icon;

                  return (
                    <div key={`stream-${agentName}`} className="flex gap-3 justify-start">
                      <div className="shrink-0 mt-1">
                        <div className={cn(
                          "h-6 w-6 rounded-lg flex items-center justify-center",
                          meta.bgColor
                        )}>
                          <AgentIcon className={cn("h-3.5 w-3.5", meta.color)} />
                        </div>
                      </div>
                      <div className="max-w-[85%] space-y-1">
                        {meta.label !== "System" && (
                          <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                            {meta.label}
                          </span>
                        )}
                        <div className="rounded-2xl bg-muted border border-white/[0.04] px-4 py-3">
                          <AgentThread events={events} />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Initial spinner before first stream events arrive */}
                {isStreaming && streamByAgent.size === 0 && (
                  <div className="flex gap-3">
                    <div className="shrink-0 mt-1">
                      <div className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center">
                        <Bot className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                    </div>
                    <div className="rounded-2xl bg-muted border border-white/[0.04] px-4 py-3">
                      <div className="flex gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 animate-bounce" />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Input */}
          <div className="px-6 py-4">
            <div className="mx-auto max-w-2xl flex items-center gap-2 bg-muted rounded-xl px-4 py-2.5 border border-white/[0.04]">
              <Textarea
                placeholder="Describe a product space to research..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                rows={1}
                className="resize-none min-h-8 max-h-32 border-0 bg-transparent focus-visible:ring-0 text-sm py-1.5 px-0"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isStreaming}
                size="icon"
                className="shrink-0 h-8 w-8 rounded-lg"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </LayoutShell>
  );
}
