/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as activity from "../activity.js";
import type * as admin from "../admin.js";
import type * as brain from "../brain.js";
import type * as chat from "../chat.js";
import type * as company_investors from "../company_investors.js";
import type * as company_metrics from "../company_metrics.js";
import type * as crons from "../crons.js";
import type * as ideas from "../ideas.js";
import type * as investors from "../investors.js";
import type * as jobs from "../jobs.js";
import type * as monitors from "../monitors.js";
import type * as monitors_internal from "../monitors_internal.js";
import type * as quality from "../quality.js";
import type * as research from "../research.js";
import type * as research_internal from "../research_internal.js";
import type * as research_runs from "../research_runs.js";
import type * as schedule_management from "../schedule_management.js";
import type * as signals from "../signals.js";
import type * as stats from "../stats.js";
import type * as trends from "../trends.js";
import type * as triggers from "../triggers.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  activity: typeof activity;
  admin: typeof admin;
  brain: typeof brain;
  chat: typeof chat;
  company_investors: typeof company_investors;
  company_metrics: typeof company_metrics;
  crons: typeof crons;
  ideas: typeof ideas;
  investors: typeof investors;
  jobs: typeof jobs;
  monitors: typeof monitors;
  monitors_internal: typeof monitors_internal;
  quality: typeof quality;
  research: typeof research;
  research_internal: typeof research_internal;
  research_runs: typeof research_runs;
  schedule_management: typeof schedule_management;
  signals: typeof signals;
  stats: typeof stats;
  trends: typeof trends;
  triggers: typeof triggers;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
