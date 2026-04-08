import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Daily at 6:00 AM UTC - check for new funding across tracked spaces
crons.daily(
  "funding-pulse",
  { hourUTC: 6, minuteUTC: 0 },
  internal.monitors.fundingPulse
);

// Daily at 6:30 AM UTC - check for company news
crons.daily(
  "news-monitor",
  { hourUTC: 6, minuteUTC: 30 },
  internal.monitors.newsMonitor
);

// Weekly Monday at 9:00 AM UTC - full rescan of active ideas
crons.weekly(
  "weekly-rescan",
  { dayOfWeek: "monday", hourUTC: 9, minuteUTC: 0 },
  internal.monitors.weeklyRescan
);

// Weekly Wednesday at 9:00 AM UTC - check hiring trends
crons.weekly(
  "hiring-velocity",
  { dayOfWeek: "wednesday", hourUTC: 9, minuteUTC: 0 },
  internal.monitors.hiringVelocity
);

// Weekly Monday at 9:30 AM UTC - signal digest
crons.weekly(
  "signal-digest",
  { dayOfWeek: "monday", hourUTC: 9, minuteUTC: 30 },
  internal.monitors.signalDigest
);

// Monthly 1st at 10:00 AM UTC - stale entity check
crons.monthly(
  "stale-check",
  { day: 1, hourUTC: 10, minuteUTC: 0 },
  internal.monitors.staleCheck
);

export default crons;
