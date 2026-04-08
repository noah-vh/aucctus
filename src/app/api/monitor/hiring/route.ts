import { NextRequest } from "next/server";
import { tavily } from "@tavily/core";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";

export const maxDuration = 30;

function getConvex() { return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL || ""); }

const HIRING_KEYWORDS = [
  "hiring",
  "jobs",
  "careers",
  "open positions",
  "job openings",
  "we're hiring",
  "now hiring",
  "apply",
  "join our team",
  "recruiter",
  "vacancy",
  "vacancies",
];

function countHiringMentions(results: Array<{ title: string; content: string }>): number {
  let count = 0;
  for (const result of results) {
    const text = `${result.title} ${result.content}`.toLowerCase();
    for (const kw of HIRING_KEYWORDS) {
      if (text.includes(kw.toLowerCase())) {
        count++;
        break; // count each result at most once
      }
    }
  }
  return count;
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { idea_id, description } = body;

  if (!idea_id || !description) {
    return Response.json({ error: "idea_id and description are required" }, { status: 400 });
  }

  const tavilyApiKey = process.env.TAVILY_API_KEY;
  if (!tavilyApiKey) {
    console.log("[monitor/hiring] Missing TAVILY_API_KEY");
    return Response.json({ error: "TAVILY_API_KEY is not configured" }, { status: 500 });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    console.log("[monitor/hiring] Missing NEXT_PUBLIC_CONVEX_URL");
    return Response.json({ error: "NEXT_PUBLIC_CONVEX_URL is not configured" }, { status: 500 });
  }

  const query = `${description} hiring jobs careers open positions`;
  console.log(`[monitor/hiring] Searching Tavily for: "${query}" | idea_id: ${idea_id}`);

  let results: Array<{ title: string; url: string; content: string }> = [];

  try {
    const tvly = tavily({ apiKey: tavilyApiKey });
    const response = await tvly.search(query, {
      searchDepth: "basic",
      maxResults: 5,
    });
    results = response.results ?? [];
    console.log(`[monitor/hiring] Tavily returned ${results.length} results`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(`[monitor/hiring] Tavily search error: ${message}`);
    return Response.json({ error: `Tavily search failed: ${message}` }, { status: 500 });
  }

  const hiringCount = countHiringMentions(results);
  console.log(`[monitor/hiring] Hiring keyword matches across results: ${hiringCount}`);

  let signalInserted = false;

  try {
    const firstUrl = results[0]?.url ?? "https://www.google.com/search?q=" + encodeURIComponent(query);
    await getConvex().mutation(api.brain.insertSignal, {
      idea_id: idea_id as any,
      signal_type: "hiring_trend",
      value: String(hiringCount),
      unit: "results_with_hiring_keywords",
      source_url: firstUrl,
      source_credibility: "low",
      date: new Date().toISOString().slice(0, 10),
    });
    signalInserted = true;
    console.log(`[monitor/hiring] Inserted hiring_trend signal: value=${hiringCount}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(`[monitor/hiring] Failed to insert signal: ${message}`);
  }

  console.log(
    `[monitor/hiring] Done. results_found=${results.length} hiring_mentions=${hiringCount} signal_inserted=${signalInserted}`
  );

  return Response.json({ results_found: results.length, signal_inserted: signalInserted });
}
