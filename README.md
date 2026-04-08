# Aucctus - Living Market Intelligence System

A multi-agent market research system for innovation teams. Given a product idea, four AI agents research incumbents, funding, and growth trajectory, then synthesize a judgment call on whether to pursue the space.

## Architecture

```
INTERFACES
├── Web App (Next.js + shadcn/ui)     Slack (pi-mom)
│   Chat, Dashboard, Ideas,           @mention to trigger research
│   Monitoring, Agents pages          Results in threads
│                                     Scheduled re-scans
AGENT CORE (pi-agent-core + pi-ai)
│   Orchestrator Agent
│   ├── Incumbents Agent (competitive intelligence)
│   ├── Funding Agent (capital markets analysis)
│   └── Growth Agent (market trajectory)
│
THE BRAIN (Convex - real-time database)
    companies, funding_events, market_signals,
    ideas, verdicts, signals, jobs, activity_log
```

### What Makes This Different

1. **Living system, not a pipeline.** The brain accumulates knowledge. Re-runs produce deltas. Verdicts evolve over time.
2. **Two interfaces, one brain.** Web app for deep analysis, Slack for where teams work. Same data.
3. **Self-evolving agents.** Agents can write their own research tools via bash.
4. **Delta as first-class output.** "What changed" is more valuable than "what is."
5. **Cross-idea intelligence.** Companies appearing across multiple spaces surface convergence signals.
6. **Honest confidence.** Every data point tagged with confidence. Evidence gaps explicitly stated.
7. **Continuous monitoring.** Daily funding pulse, news alerts, weekly re-scans.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Agent Runtime | pi-agent-core (Agent class with tool execution) |
| LLM API | pi-ai via OpenRouter (anthropic/claude-sonnet-4) |
| Schema | TypeBox (single source of truth for all data shapes) |
| Search | Exa (structured company/funding) + Tavily (broad web) |
| Database | Convex (real-time, reactive, scheduling) |
| Frontend | Next.js 16 + shadcn/ui + Tailwind CSS |
| Fonts | Geist Sans + Geist Mono |
| Slack | pi-mom (per-channel memory, skills, Docker sandbox) |
| Evals | Vitest |

## Getting Started

### Prerequisites

- Node.js 24+
- npm
- API keys: OpenRouter, Exa, Tavily
- Convex account (free tier works)

### Setup

```bash
cd web

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your API keys

# Set up Convex (interactive - creates project)
npx convex dev --once --configure=new

# Start development
npx convex dev &     # Convex backend
npm run dev          # Next.js frontend
```

### Environment Variables

```
OPENROUTER_API_KEY=     # LLM access via OpenRouter
EXA_API_KEY=            # Exa semantic search
TAVILY_API_KEY=         # Tavily web search
NEXT_PUBLIC_CONVEX_URL= # Set automatically by Convex
```

## Agent System

### Orchestrator (Strategic Advisor)
- Calls the three specialists as sub-agent tools
- No search tools - separation of research from judgment
- Queries brain for historical data, computes deltas
- Produces verdict: pursue / watch / pass

### Incumbents Agent (Competitive Intelligence)
- Finds companies, products, features via Exa and Tavily
- Extracts real features from product pages
- Classifies market position and identifies gaps
- Upserts all findings to the brain

### Funding Agent (Capital Markets)
- Finds funding rounds, investors, amounts
- Deduplicates against known events
- Computes aggregate trend (accelerating/stable/decelerating)
- Classifies space maturity (early/growth/mature/declining)

### Growth Agent (Market Analyst)
- Triangulates TAM, CAGR from multiple signal types
- Always reports ranges, never false precision
- Sources: analyst reports, hiring trends, search interest, organic demand
- Explicit methodology notes explaining triangulation

## Evaluation System

Three categories of evals:

### Agent Output Quality
- Coverage recall (finds known major players)
- Feature/amount accuracy (verified against sources)
- Source diversity (multiple independent signal types)
- Reasoning coherence (LLM-as-judge)
- Verdict calibration (correct on known spaces)

### System Behavior
- Consistency (same input, same verdict)
- Delta accuracy (detects injected changes)
- Brain integrity (no duplicates)
- Idempotency (duplicate run is safe)

### Meta-Evals
- Sensitivity (evals catch quality differences)
- Specificity (evals pass on good output)
- Human agreement (automated scores correlate)

## Continuous Intelligence

| Job | Cadence | What it does |
|-----|---------|-------------|
| Funding Pulse | Daily | Quick search for new funding |
| News Monitor | Daily | Check for company news |
| Full Re-scan | Weekly (active) | Complete re-research with delta |
| Hiring Velocity | Weekly | Job posting trends |
| Signal Digest | Weekly | Summarize signals for Slack |
| Stale Check | Monthly | Flag companies not seen in 90+ days |

## Project Structure

```
web/
├── src/
│   ├── app/                 # Next.js pages
│   │   ├── dashboard/       # Innovation radar
│   │   ├── chat/            # Conversational research
│   │   ├── ideas/           # Tracked product spaces
│   │   ├── monitoring/      # Background jobs
│   │   └── agents/          # Agent system overview
│   ├── agents/              # Agent core
│   │   ├── tools/           # exa, tavily, web_fetch, brain tools
│   │   ├── incumbents.ts    # Competitive intelligence agent
│   │   ├── funding.ts       # Capital markets agent
│   │   ├── growth.ts        # Market analyst agent
│   │   ├── orchestrator.ts  # Synthesis/orchestrator agent
│   │   └── index.ts         # runResearch() entry point
│   ├── shared/              # TypeBox schemas, config, prompts
│   └── components/          # UI components
├── convex/                  # Convex backend
│   ├── schema.ts            # Database schema
│   ├── brain.ts             # Core mutations/queries
│   ├── research.ts          # Research action
│   └── ...                  # Ideas, signals, jobs, activity
└── evals/                   # Vitest evaluation suite
```

## Design Decisions

1. **Pi over CrewAI/LangGraph** - Shows understanding of agent architecture, not framework usage. Pi's minimal core + self-extending design matches deployment into client environments.

2. **Convex over Postgres** - Real-time reactive queries mean the UI updates as agents write. Scheduling built in. Type-safe without an ORM.

3. **OpenRouter over direct Anthropic** - One API key, any model. Swap agents to different models without credential changes.

4. **TypeBox over Zod** - Pi uses TypeBox natively. Single schema system for tools, validation, and type inference.

5. **Brain-first architecture** - Agents query existing knowledge before searching. Re-runs produce deltas. Cross-idea convergence signals emerge naturally.

## License

MIT
