# Aucctus - Living Market Intelligence System

A multi-agent market research system for innovation teams. Given a product idea, four AI agents research incumbents, funding, and growth trajectory, then synthesize a judgment call on whether to pursue the space.

## Architecture

```
WEB APP (Next.js + shadcn/ui)
├── Chat - conversational research with real-time agent streaming
├── Dashboard - innovation radar, signal feed, active jobs
├── Ideas - tracked product spaces with verdict history
├── Trends - market trend analysis across spaces
├── Compare - side-by-side company comparison
├── Monitoring - background job status and schedules
└── Agents - agent system overview and eval scores

AGENT CORE (pi-agent-core + pi-ai)
├── Orchestrator - coordinates research, synthesizes verdict
├── Incumbents Agent - competitive intelligence (9 tools)
├── Funding Agent - capital markets analysis (10 tools)
└── Growth Agent - market trajectory (8 tools)

THE BRAIN (Convex - real-time database, 19 tables)
├── companies, funding_events, market_signals
├── investors, investor_company_links, company_metrics
├── ideas, verdicts, research_runs, signals
├── market_trends, research_quality, feature_comparisons
├── chat_sessions, chat_messages
├── jobs, job_schedules, activity_log
└── agent_skills, eval_scores
```

## What's Built

- **4 AI agents** with 24 tools across 10 tool files
- **Real-time SSE streaming** - watch each agent's tool calls as they happen
- **Persistent chat** via Convex - syncs across devices, survives browser refresh
- **19 database tables** with brain-first architecture (agents query before searching)
- **11 UI pages** - dashboard, chat, ideas, idea detail, company detail, investor detail, compare, trends, monitoring, agents
- **16 custom components** - verdict cards, feature matrices, funding charts, trend indicators, agent threads
- **6 cron jobs** with real search logic - daily funding pulse, news monitor, weekly rescan, hiring velocity, signal digest, stale check
- **Agent-controlled scheduling** - orchestrator adjusts monitoring frequency based on findings
- **Per-idea schedule overrides** - default cadence by idea status, overridable per idea
- **32 eval tests** across 3 ground truth product spaces
- **Delta detection** - re-runs show what changed since last research

## What's Not Built (Future Scope)

- **Slack integration** (pi-mom) - planned but not implemented. Would allow @mention-triggered research and scheduled briefings in Slack channels.
- **Full Vercel deployment optimization** - function timeouts may need tuning for longer research runs on Vercel Pro.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Agent Runtime | pi-agent-core (Agent class with tool execution) |
| LLM API | pi-ai via OpenRouter (configurable model) |
| Schema | TypeBox (single source of truth for all data shapes) |
| Search | Exa (structured company/funding) + Tavily (broad web) |
| Database | Convex (real-time, reactive, scheduling) |
| Frontend | Next.js 16 + shadcn/ui + Tailwind CSS |
| Evals | Vitest |

## Getting Started

### Prerequisites

- Node.js 24+
- npm
- API keys: OpenRouter, Exa, Tavily
- Convex account (free tier works)

### Setup

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Add your API keys to .env.local

# Set up Convex (interactive - creates project)
npx convex dev --once --configure=new

# Start development
npx convex dev &     # Convex backend (keep running)
npm run dev          # Next.js frontend
```

### Environment Variables

```
OPENROUTER_API_KEY=     # LLM access via OpenRouter
EXA_API_KEY=            # Exa semantic search
TAVILY_API_KEY=         # Tavily web search
NEXT_PUBLIC_CONVEX_URL= # Set automatically by Convex
CONVEX_DEPLOYMENT=      # Set automatically by Convex
NEXT_PUBLIC_APP_URL=    # Your deployment URL (for cron monitors)
```

## Agent System

### Orchestrator (Strategic Advisor)
- 8 tools: 3 sub-agent tools + queryBrain + assessEvidenceQuality + crossIdeaCompare + setMonitoringSchedule + getMonitoringSchedule
- No search tools - separation of research from judgment
- Queries brain for historical data, computes deltas
- Adjusts monitoring frequency based on signal strength
- Produces verdict: pursue / watch / pass

### Incumbents Agent (Competitive Intelligence)
- 9 tools: exa search, tavily, web fetch, query brain, upsert company, search companies deep (Exa structured extraction), search hiring, insert company metric, compare features
- Extracts real features from product pages
- Classifies market position and identifies gaps
- Builds feature comparison matrices

### Funding Agent (Capital Markets)
- 10 tools: exa search, tavily, web fetch, query brain, insert funding, search funding deep, analyze investor, upsert investor, link company investor, compute trends
- Profiles investors and maps portfolios
- Deduplicates against known events
- Computes funding velocity and trend direction

### Growth Agent (Market Analyst)
- 8 tools: exa search, tavily, web fetch, query brain, insert signal, search hiring, search community, compute trends
- Scans Reddit/HN/ProductHunt for demand signals
- Tracks hiring velocity as growth proxy
- Always reports ranges, never false precision

## Continuous Intelligence

All crons use real search APIs - not placeholders.

| Job | Cadence | What it does |
|-----|---------|-------------|
| Funding Pulse | Daily 6am UTC | Exa search for new funding in tracked spaces |
| News Monitor | Daily 6:30am UTC | Tavily search for company news, classify significance |
| Full Re-scan | Weekly Mon 9am UTC | Complete 4-agent research pipeline per active idea |
| Hiring Velocity | Weekly Wed 9am UTC | Tavily search for hiring trends |
| Signal Digest | Weekly Mon 9:30am UTC | Summarize week's signals |
| Stale Check | Monthly 1st 10am UTC | Flag companies not seen in 90+ days |

**Schedule defaults by idea status:**
- Active: daily pulse + news, weekly rescan + hiring
- Watching: weekly pulse + news, monthly rescan
- Paused/Archived: no scans

Agents can override schedules per idea via the `setMonitoringSchedule` tool.

## Evaluation System

### Per-Agent Evals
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

### Ground Truth Test Spaces
1. "project management software" - known crowded (Asana, Monday, Notion, ClickUp, Jira)
2. "AI code generation tools" - known hot funding (Cursor, Codium, Tabnine)
3. "electric vehicle charging infrastructure" - known growth market

Run evals: `npx vitest run`

## Project Structure

```
src/
├── app/                     # 11 Next.js pages
│   ├── dashboard/           # Innovation radar
│   ├── chat/                # Conversational research (Convex-persisted)
│   ├── ideas/               # Tracked product spaces
│   ├── ideas/[id]/          # Idea detail with verdict history
│   ├── companies/[id]/      # Company detail with metrics
│   ├── investors/[id]/      # Investor profile
│   ├── compare/             # Side-by-side company comparison
│   ├── trends/              # Market trends dashboard
│   ├── monitoring/          # Background jobs and schedules
│   ├── agents/              # Agent system overview
│   └── api/                 # API routes (research-stream, monitors)
├── agents/                  # Agent core (4 agents)
│   ├── tools/               # 24 tools across 10 files
│   ├── incumbents.ts
│   ├── funding.ts
│   ├── growth.ts
│   ├── orchestrator.ts
│   └── index.ts             # runResearch() entry point
├── shared/                  # TypeBox schemas, config, prompts
└── components/              # 16 custom UI components

convex/                      # 19 Convex files
├── schema.ts                # 19 tables
├── brain.ts                 # Core brain mutations/queries
├── chat.ts                  # Chat session persistence
├── monitors.ts              # 6 cron job implementations
├── crons.ts                 # Cron schedule definitions
├── triggers.ts              # Event-triggered jobs
├── schedule_management.ts   # Per-idea schedule overrides
└── ...                      # Ideas, signals, jobs, investors, etc.

evals/                       # 3 test files, 32 tests
```

## Design Decisions

1. **Pi over CrewAI/LangGraph** - Shows understanding of agent architecture, not framework usage. Pi's minimal core + self-extending design matches deployment into client environments.

2. **Convex over Postgres** - Real-time reactive queries mean the UI updates as agents write. Scheduling built in. Type-safe without an ORM. Chat persistence syncs across devices.

3. **OpenRouter over direct Anthropic** - One API key, any model. Swap agents to different models without credential changes.

4. **TypeBox over Zod** - Pi uses TypeBox natively. Single schema system for tools, validation, and type inference.

5. **Brain-first architecture** - Agents query existing knowledge before searching. Re-runs produce deltas. Cross-idea convergence signals emerge naturally.

6. **SSE streaming over WebSocket** - Simpler for unidirectional agent progress. Each agent's tool calls stream to the chat UI in real-time.

## License

MIT
