import { NextRequest } from "next/server";
import { tavily } from "@tavily/core";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";

export const maxDuration = 30;

function getConvex() { return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL || ""); }

const SIGNIFICANT_KEYWORDS = [
  "acquired",
  "acquisition",
  "pivot",
  "shutdown",
  "layoff",
  "partnership",
  "launch",
  "IPO",
  "funding",
];

function isSignificant(title: string, content: string): boolean {
  const text = `${title} ${content}`.toLowerCase();
  return SIGNIFICANT_KEYWORDS.some((kw) => text.includes(kw.toLowerCase()));
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { company_name, idea_id } = body;

  if (!company_name || !idea_id) {
    return Response.json({ error: "company_name and idea_id are required" }, { status: 400 });
  }

  const tavilyApiKey = process.env.TAVILY_API_KEY;
  if (!tavilyApiKey) {
    console.log("[monitor/news] Missing TAVILY_API_KEY");
    return Response.json({ error: "TAVILY_API_KEY is not configured" }, { status: 500 });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    console.log("[monitor/news] Missing NEXT_PUBLIC_CONVEX_URL");
    return Response.json({ error: "NEXT_PUBLIC_CONVEX_URL is not configured" }, { status: 500 });
  }

  const query = `${company_name} news announcement 2025 2026`;
  console.log(`[monitor/news] Searching Tavily for: "${query}" | idea_id: ${idea_id}`);

  let results: Array<{ title: string; url: string; content: string }> = [];

  try {
    const tvly = tavily({ apiKey: tavilyApiKey });
    const response = await tvly.search(query, {
      searchDepth: "basic",
      maxResults: 3,
    });
    results = response.results ?? [];
    console.log(`[monitor/news] Tavily returned ${results.length} results for "${company_name}"`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(`[monitor/news] Tavily search error: ${message}`);
    return Response.json({ error: `Tavily search failed: ${message}` }, { status: 500 });
  }

  const headlines: string[] = [];
  let signalsCreated = 0;
  let hasSignificant = false;

  for (const result of results) {
    headlines.push(result.title);

    if (!isSignificant(result.title, result.content)) {
      console.log(`[monitor/news] Not significant: "${result.title}"`);
      continue;
    }

    hasSignificant = true;
    const matchedKeyword = SIGNIFICANT_KEYWORDS.find((kw) =>
      `${result.title} ${result.content}`.toLowerCase().includes(kw.toLowerCase())
    );

    console.log(
      `[monitor/news] Significant result for "${company_name}" (keyword: ${matchedKeyword}): "${result.title}"`
    );

    try {
      await getConvex().mutation(api.brain.insertSignal, {
        idea_id: idea_id as any,
        signal_type: "news_alert",
        value: result.title,
        source_url: result.url,
        source_credibility: "medium",
        date: new Date().toISOString().slice(0, 10),
      });
      signalsCreated++;
      console.log(`[monitor/news] Inserted signal for "${result.title}"`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log(`[monitor/news] Failed to insert signal: ${message}`);
    }
  }

  console.log(
    `[monitor/news] Done. company="${company_name}" significant=${hasSignificant} signals_created=${signalsCreated}`
  );

  return Response.json({ significant: hasSignificant, signals_created: signalsCreated, headlines });
}
