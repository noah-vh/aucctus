import { NextRequest } from "next/server";
import Exa from "exa-js";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";

export const maxDuration = 30;

function getConvex() { return new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL || ""); }

const FUNDING_KEYWORDS = ["$", "million", "billion", "raised", "series", "seed", "round", "funding", "valuation", "invested"];

function looksLikeFundingResult(highlights: string[]): boolean {
  const text = highlights.join(" ").toLowerCase();
  return FUNDING_KEYWORDS.some((kw) => text.includes(kw.toLowerCase()));
}

function extractCompanyName(highlights: string[], title: string): string {
  // Best-effort: use the article title as the company name source.
  // Strip common suffixes like "raises $..." or "closes $..." to get the subject.
  const cleaned = title.replace(/\s+(raises?|closes?|secures?|announces?|gets?|lands?).*/i, "").trim();
  return cleaned || "Unknown";
}

function extractRound(highlights: string[]): string {
  const text = highlights.join(" ");
  const roundMatch = text.match(/\b(pre-?seed|seed|series [a-zA-Z]+|series [A-Z]|angel|growth|late.stage|pre-?ipo)\b/i);
  return roundMatch ? roundMatch[0].toLowerCase() : "unknown";
}

function extractAmountUsd(highlights: string[]): number | undefined {
  const text = highlights.join(" ");
  // Match patterns like "$50 million", "$2.5B", "$100M"
  const match = text.match(/\$\s*([\d,.]+)\s*(million|billion|M|B)\b/i);
  if (!match) return undefined;
  const raw = parseFloat(match[1].replace(/,/g, ""));
  const unit = match[2].toLowerCase();
  if (unit === "billion" || unit === "b") return Math.round(raw * 1_000_000_000);
  return Math.round(raw * 1_000_000);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { idea_id, description } = body;

  if (!idea_id || !description) {
    return Response.json({ error: "idea_id and description are required" }, { status: 400 });
  }

  const exaApiKey = process.env.EXA_API_KEY;
  if (!exaApiKey) {
    console.log("[funding-pulse] Missing EXA_API_KEY");
    return Response.json({ error: "EXA_API_KEY is not configured" }, { status: 500 });
  }

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    console.log("[funding-pulse] Missing NEXT_PUBLIC_CONVEX_URL");
    return Response.json({ error: "NEXT_PUBLIC_CONVEX_URL is not configured" }, { status: 500 });
  }

  const query = `${description} funding round 2025 2026`;
  console.log(`[funding-pulse] Searching Exa for: "${query}" | idea_id: ${idea_id}`);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let searchResults: any[] = [];

  try {
    const exa = new Exa(exaApiKey);
    const response = await exa.search(query, {
      type: "auto",
      numResults: 5,
      category: "news",
      contents: {
        highlights: { maxCharacters: 2000 },
      },
    });
    searchResults = response.results ?? [];
    console.log(`[funding-pulse] Exa returned ${searchResults.length} results`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(`[funding-pulse] Exa search error: ${message}`);
    return Response.json({ error: `Exa search failed: ${message}` }, { status: 500 });
  }

  // Fetch existing funding events for dedup
  let existingEvents: Array<{ company_name: string; round: string }> = [];
  try {
    existingEvents = await getConvex().query(api.brain.getFundingByIdea, {
      idea_id: idea_id as any,
    });
    console.log(`[funding-pulse] Found ${existingEvents.length} existing funding events for idea`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(`[funding-pulse] Could not fetch existing funding events: ${message}`);
    // Non-fatal - proceed without dedup
  }

  const existingSet = new Set(
    existingEvents.map((e) => `${e.company_name.toLowerCase()}|${e.round.toLowerCase()}`)
  );

  let eventsFound = 0;
  let newEvents = 0;
  const details: Array<{ title: string; url: string; company: string; round: string; amount_usd?: number; inserted: boolean }> = [];

  for (const result of searchResults) {
    const highlights: string[] =
      "highlights" in result && Array.isArray((result as any).highlights)
        ? (result as any).highlights
        : [];

    if (!looksLikeFundingResult(highlights)) {
      console.log(`[funding-pulse] Skipping non-funding result: "${result.title}"`);
      continue;
    }

    eventsFound++;

    const company = extractCompanyName(highlights, result.title ?? "");
    const round = extractRound(highlights);
    const amount_usd = extractAmountUsd(highlights);
    const dedupKey = `${company.toLowerCase()}|${round}`;

    if (existingSet.has(dedupKey)) {
      console.log(`[funding-pulse] Already exists: ${company} / ${round}`);
      details.push({ title: result.title ?? "", url: result.url, company, round, amount_usd, inserted: false });
      continue;
    }

    const today = new Date().toISOString().slice(0, 10);

    try {
      await getConvex().mutation(api.brain.insertFunding, {
        idea_id: idea_id as any,
        company_name: company,
        round,
        amount_usd,
        date: today,
        co_investors: [],
        source_url: result.url,
        data_confidence: "low",
      });
      existingSet.add(dedupKey);
      newEvents++;
      console.log(`[funding-pulse] Inserted funding event: ${company} / ${round} / ${amount_usd ?? "unknown amount"}`);
      details.push({ title: result.title ?? "", url: result.url, company, round, amount_usd, inserted: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log(`[funding-pulse] Failed to insert funding event for ${company}: ${message}`);
      details.push({ title: result.title ?? "", url: result.url, company, round, amount_usd, inserted: false });
    }
  }

  console.log(`[funding-pulse] Done. events_found=${eventsFound} new_events=${newEvents}`);

  return Response.json({ events_found: eventsFound, new_events: newEvents, details });
}
