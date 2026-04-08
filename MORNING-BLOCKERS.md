# Morning Blockers - What Needs You

## What's Done (builds and compiles clean)

### Phase 1: Foundation - COMPLETE
- Next.js 16 + shadcn/ui (preset b2GWP8n6bS) + Convex + Tailwind
- TypeBox shared schemas (all 10 types)
- Convex schema (12 tables with indexes)
- Convex brain mutations/queries
- Shared config (OpenRouter via pi-ai)
- Agent system prompts (all 4 agents + news classifier + eval judge)
- .env.example

### Phase 2: Agent Core - COMPLETE
- 4 research tools: exa_search, tavily_search, web_fetch, brain tools
- 3 specialist agents: incumbents, funding, growth
- Orchestrator with agent-as-tool pattern
- runResearch() entry point
- All using pi-agent-core + pi-ai via OpenRouter

### Phase 3: Convex Integration - COMPLETE
- research.ts action + research_internal.ts mutations
- ideas.ts, signals.ts, jobs.ts, activity.ts
- All queries/mutations wired up

### Phase 5: Web UI - COMPLETE
- 5 pages: Dashboard, Chat, Ideas, Monitoring, Agents
- Custom components: VerdictCard, VerdictBadge, ConfidenceMeter, SignalFeed, ActivityFeed, AgentCard
- Sidebar navigation, layout shell
- Premium typography (Geist), semantic colors
- Build passes clean

### README - DONE

## What Needs You (Interactive / API Keys)

### 1. Create .env.local (security hook blocks automated write)
```bash
cat > ~/Projects/aucctus/web/.env.local << 'EOF'
OPENROUTER_API_KEY=<your-key>
EXA_API_KEY=<sign-up-at-exa.ai>
TAVILY_API_KEY=<sign-up-at-tavily.com>
NEXT_PUBLIC_CONVEX_URL=
EOF
```

### 2. Set up Convex (interactive auth)
```bash
cd ~/Projects/aucctus/web
npx convex dev --once --configure=new
```
This will:
- Open browser for Convex auth
- Create a new project
- Generate real types in convex/_generated/
- Set NEXT_PUBLIC_CONVEX_URL automatically

### 3. Get API keys
- Exa: https://exa.ai (sign up, get API key)
- Tavily: https://tavily.com (sign up, get API key)

## What I Can Continue Building (no blockers)

### Phase 4: Continuous Intelligence
- convex/crons.ts (scheduled jobs)
- Lightweight monitors (funding pulse, news monitor)
- Event-triggered jobs

### Phase 6: Slack Integration (pi-mom)
- Docker setup, research skill, brain query skill

### Phase 7: Eval Suite
- Vitest tests against ground truth spaces
- LLM-as-judge implementation
- Eval scorecard

## Quick Test

After setting up .env.local and Convex:
```bash
cd ~/Projects/aucctus/web
npx convex dev &     # Start Convex backend
npm run dev          # Start Next.js at localhost:3000
```

Navigate to localhost:3000 - should see the Dashboard.
