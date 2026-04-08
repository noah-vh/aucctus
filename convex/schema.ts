import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Business ideas being researched
  ideas: defineTable({
    description: v.string(),
    status: v.string(), // "active" | "archived" | "paused"
    current_verdict: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    created_at: v.number(),
    last_researched_at: v.optional(v.number()),
    related_ideas: v.optional(v.array(v.string())),
    research_quality_score: v.optional(v.number()),
    score_history: v.optional(
      v.array(
        v.object({
          date: v.number(),
          recommendation: v.string(),
          confidence: v.number(),
        })
      )
    ),
  }),

  // Competitor companies discovered for a given idea
  companies: defineTable({
    idea_id: v.id("ideas"),
    name: v.string(),
    url: v.optional(v.string()),
    description: v.optional(v.string()),
    product_names: v.array(v.string()),
    features: v.array(v.string()),
    pricing_model: v.optional(v.string()),
    target_segment: v.optional(v.string()),
    differentiator: v.optional(v.string()),
    weakness: v.optional(v.string()),
    employee_estimate: v.optional(v.number()),
    founded_year: v.optional(v.number()),
    headquarters: v.optional(v.string()),
    data_confidence: v.string(), // "high" | "medium" | "low"
    source_urls: v.array(v.string()),
    first_seen: v.number(),
    last_seen: v.number(),
    total_funding_raised: v.optional(v.number()),
    technology_stack: v.optional(v.array(v.string())),
    integrations: v.optional(v.array(v.string())),
    customer_segments: v.optional(v.array(v.string())),
    key_people: v.optional(
      v.array(v.object({ name: v.string(), role: v.string() }))
    ),
    change_history: v.optional(
      v.array(
        v.object({
          date: v.number(),
          field: v.string(),
          old_value: v.string(),
          new_value: v.string(),
        })
      )
    ),
  })
    .index("by_idea", ["idea_id"])
    .index("by_name_and_idea", ["name", "idea_id"]),

  // Funding rounds detected for companies in a given idea space
  funding_events: defineTable({
    idea_id: v.id("ideas"),
    company_id: v.optional(v.id("companies")),
    company_name: v.string(),
    round: v.string(), // "Seed" | "Series A" | "Series B" | etc.
    amount_usd: v.optional(v.number()),
    date: v.string(),
    lead_investor: v.optional(v.string()),
    co_investors: v.array(v.string()),
    source_url: v.string(),
    data_confidence: v.string(),
    first_seen: v.number(),
    valuation_estimate: v.optional(v.number()),
    use_of_funds: v.optional(v.string()),
  })
    .index("by_idea", ["idea_id"])
    .index("by_company", ["company_name", "idea_id"]),

  // Quantitative market signals (TAM, growth rate, search volume, etc.)
  market_signals: defineTable({
    idea_id: v.id("ideas"),
    signal_type: v.string(), // "tam" | "growth_rate" | "search_volume" | etc.
    value: v.string(),
    unit: v.optional(v.string()),
    source_url: v.string(),
    source_credibility: v.string(), // "high" | "medium" | "low"
    date: v.optional(v.string()),
    captured_at: v.number(),
  })
    .index("by_idea", ["idea_id"])
    .index("by_type", ["signal_type", "idea_id"]),

  // Each agent research run triggered for an idea
  research_runs: defineTable({
    idea_id: v.id("ideas"),
    status: v.string(), // "pending" | "running" | "completed" | "failed"
    triggered_by: v.string(), // "user" | "scheduler" | "system"
    started_at: v.number(),
    completed_at: v.optional(v.number()),
    agents_completed: v.array(v.string()),
    token_usage: v.optional(v.number()),
    cost_estimate: v.optional(v.number()),
  })
    .index("by_idea", ["idea_id"])
    .index("by_status", ["status"]),

  // Synthesized verdict produced at the end of a research run
  verdicts: defineTable({
    run_id: v.id("research_runs"),
    idea_id: v.id("ideas"),
    recommendation: v.string(), // "pursue" | "watch" | "avoid"
    previous_recommendation: v.optional(v.string()),
    recommendation_changed: v.boolean(),
    confidence: v.number(), // 0.0 - 1.0
    summary: v.string(),
    delta_narrative: v.optional(v.string()),
    opportunity_score: v.number(), // 0 - 10
    opportunity_factors: v.array(v.string()),
    risk_score: v.number(), // 0 - 10
    risk_factors: v.array(v.string()),
    timing: v.string(), // "early" | "right" | "late"
    competitive_density: v.string(), // "low" | "medium" | "high"
    funding_signal: v.string(), // "none" | "early" | "active" | "saturated"
    growth_signal: v.string(), // "flat" | "growing" | "accelerating"
    key_question: v.string(),
    evidence_gaps: v.array(v.string()),
  })
    .index("by_idea", ["idea_id"])
    .index("by_run", ["run_id"]),

  // Intelligence signals - notable events or anomalies detected
  signals: defineTable({
    idea_id: v.id("ideas"),
    run_id: v.optional(v.id("research_runs")),
    signal_type: v.string(), // "new_competitor" | "funding" | "pivot" | "exit" | etc.
    description: v.string(),
    severity: v.string(), // "low" | "medium" | "high" | "critical"
    detected_at: v.number(),
  })
    .index("by_idea", ["idea_id"])
    .index("by_severity", ["severity"]),

  // Background job executions
  jobs: defineTable({
    job_type: v.string(),
    target_type: v.string(),
    target_id: v.optional(v.string()),
    status: v.string(), // "pending" | "running" | "completed" | "failed"
    scheduled_at: v.optional(v.number()),
    started_at: v.optional(v.number()),
    completed_at: v.optional(v.number()),
    result_summary: v.optional(v.string()),
    items_processed: v.optional(v.number()),
    items_found: v.optional(v.number()),
    items_new: v.optional(v.number()),
    error: v.optional(v.string()),
    triggered_by: v.string(),
  })
    .index("by_status", ["status"])
    .index("by_type", ["job_type"]),

  // Investors and venture/PE entities tracked across the idea space
  investors: defineTable({
    name: v.string(),
    type: v.string(), // "vc" | "angel" | "pe" | "corporate" | "accelerator"
    thesis: v.optional(v.string()),
    check_size_min: v.optional(v.number()),
    check_size_max: v.optional(v.number()),
    focus_areas: v.optional(v.array(v.string())),
    portfolio_count: v.optional(v.number()),
    notable_portfolio: v.optional(v.array(v.string())),
    source_urls: v.array(v.string()),
    data_confidence: v.string(),
    first_seen: v.number(),
    last_seen: v.number(),
  }).index("by_name", ["name"]),

  // Links between investors and the companies they have backed
  investor_company_links: defineTable({
    investor_id: v.id("investors"),
    company_id: v.id("companies"),
    idea_id: v.id("ideas"),
    round: v.optional(v.string()),
    role: v.string(), // "lead" | "participant" | "unknown"
    amount_contributed: v.optional(v.number()),
  })
    .index("by_investor", ["investor_id"])
    .index("by_company", ["company_id"]),

  // Time-series metrics captured per company
  company_metrics: defineTable({
    company_id: v.id("companies"),
    idea_id: v.id("ideas"),
    metric_type: v.string(), // "revenue_estimate" | "employee_count" | "job_postings" | "web_traffic"
    value: v.number(),
    unit: v.optional(v.string()),
    date: v.string(),
    source_url: v.optional(v.string()),
    captured_at: v.number(),
  })
    .index("by_company", ["company_id"])
    .index("by_type_and_company", ["metric_type", "company_id"]),

  // Feature matrix comparisons across companies for a given idea
  feature_comparisons: defineTable({
    idea_id: v.id("ideas"),
    features: v.string(), // JSON string of feature matrix
    companies_compared: v.array(v.string()),
    shared_features: v.array(v.string()),
    gap_features: v.array(v.string()),
    created_at: v.number(),
  }).index("by_idea", ["idea_id"]),

  // Computed trend signals for an idea across multiple dimensions
  market_trends: defineTable({
    idea_id: v.id("ideas"),
    trend_type: v.string(), // "tam_trajectory" | "funding_momentum" | "hiring_velocity" | "search_interest" | "sentiment"
    direction: v.string(), // "accelerating" | "steady" | "decelerating" | "emerging" | "declining"
    data_points: v.number(),
    confidence: v.number(),
    period: v.optional(v.string()),
    description: v.string(),
    computed_at: v.number(),
  }).index("by_idea", ["idea_id"]),

  // Research quality assessment for a given idea and run
  research_quality: defineTable({
    run_id: v.optional(v.id("research_runs")),
    idea_id: v.id("ideas"),
    overall_score: v.number(),
    coverage_score: v.number(),
    recency_score: v.number(),
    diversity_score: v.number(),
    confidence_score: v.number(),
    gaps: v.array(v.string()),
    recommendations: v.array(v.string()),
    stale_items: v.number(),
    computed_at: v.number(),
  }).index("by_idea", ["idea_id"]),

  // Chat sessions for the research interface
  chat_sessions: defineTable({
    title: v.string(),
    created_at: v.number(),
    updated_at: v.number(),
    status: v.string(), // "active" | "archived"
    idea_id: v.optional(v.id("ideas")),
  }),

  // Messages within chat sessions
  chat_messages: defineTable({
    session_id: v.id("chat_sessions"),
    role: v.string(), // "user" | "assistant"
    content: v.string(),
    timestamp: v.number(),
    agent: v.optional(v.string()), // "orchestrator" | "incumbents" | "funding" | "growth"
    agent_events: v.optional(v.string()), // JSON string of AgentEvent[]
    idea_id: v.optional(v.string()),
  }).index("by_session", ["session_id"]),

  // Recurring job schedule configuration
  job_schedules: defineTable({
    job_type: v.string(),
    cadence: v.string(), // "daily" | "weekly" | "hourly" | cron string
    target_type: v.string(),
    target_id: v.optional(v.string()),
    enabled: v.boolean(),
    last_run_at: v.optional(v.number()),
    next_run_at: v.optional(v.number()),
  }),

  // Audit log for entity-level activity
  activity_log: defineTable({
    entity_type: v.string(),
    entity_id: v.string(),
    activity_type: v.string(),
    description: v.string(),
    details: v.optional(v.string()),
    source: v.string(),
    created_at: v.number(),
  })
    .index("by_entity", ["entity_type", "entity_id"])
    .index("by_type", ["activity_type"]),

  // Learned skills registered per agent
  agent_skills: defineTable({
    agent_name: v.string(),
    skill_name: v.string(),
    description: v.string(),
    created_at: v.number(),
    last_used: v.optional(v.number()),
    use_count: v.number(),
    status: v.string(), // "active" | "deprecated"
  }),

  // Evaluation scores for agent output quality
  eval_scores: defineTable({
    run_id: v.optional(v.id("research_runs")),
    agent_name: v.string(),
    metric: v.string(),
    score: v.number(),
    details: v.optional(v.string()),
    evaluated_at: v.number(),
  })
    .index("by_agent", ["agent_name"])
    .index("by_run", ["run_id"]),
});
