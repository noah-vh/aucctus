"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { LayoutShell } from "@/components/layout-shell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Activity,
  Clock,
  CheckCircle2,
  XCircle,
  Timer,
} from "lucide-react";

const schedulePlan = [
  { job: "Funding Pulse", cadence: "Daily", time: "6:00 AM", description: "Quick search for new funding in tracked spaces" },
  { job: "News Monitor", cadence: "Daily", time: "6:30 AM", description: "Check for news about tracked companies" },
  { job: "Full Rescan (Active)", cadence: "Weekly", time: "Mon 9:00 AM", description: "Complete re-research of active ideas" },
  { job: "Hiring Velocity", cadence: "Weekly", time: "Wed 9:00 AM", description: "Check job posting trends in tracked spaces" },
  { job: "Signal Digest", cadence: "Weekly", time: "Mon 9:30 AM", description: "Summarize week's signals for Slack" },
  { job: "Full Rescan (Watching)", cadence: "Monthly", time: "1st Mon 9:00 AM", description: "Re-research of watching ideas" },
  { job: "Stale Check", cadence: "Monthly", time: "1st Mon 10:00 AM", description: "Flag companies not seen in 90+ days" },
];

const statusIcons: Record<string, React.ReactNode> = {
  running: <Timer className="h-3.5 w-3.5 text-amber-500 animate-pulse" />,
  completed: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  failed: <XCircle className="h-3.5 w-3.5 text-red-500" />,
  pending: <Clock className="h-3.5 w-3.5 text-muted-foreground" />,
};

export default function MonitoringPage() {
  const activeJobs = useQuery(api.jobs.getActive);
  const allJobs = useQuery(api.jobs.list);

  return (
    <LayoutShell
      title="Monitoring"
      description="Background intelligence gathering"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active Jobs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Active Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeJobs === undefined ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : activeJobs.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No jobs running</p>
              </div>
            ) : (
              <div className="space-y-2">
                {activeJobs.map((job: any) => (
                  <div
                    key={job._id}
                    className="flex items-center gap-3 rounded-xl bg-muted border border-white/[0.04] p-3"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium capitalize">
                        {job.job_type.replace(/_/g, " ")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Started {new Date(job.started_at || 0).toLocaleTimeString()}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">
                      {job.target_type}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Jobs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            {allJobs === undefined ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : allJobs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No job history yet</p>
            ) : (
              <div className="space-y-2">
                {allJobs.slice(0, 15).map((job: any) => (
                  <div
                    key={job._id}
                    className="flex items-center gap-2.5 py-1.5 text-sm"
                  >
                    {statusIcons[job.status] || statusIcons.pending}
                    <span className="flex-1 capitalize truncate">
                      {job.job_type.replace(/_/g, " ")}
                    </span>
                    {job.result_summary && (
                      <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                        {job.result_summary}
                      </span>
                    )}
                    <Badge
                      variant="outline"
                      className={`text-[10px] capitalize ${
                        job.status === "completed"
                          ? "border-emerald-500/30 text-emerald-600"
                          : job.status === "failed"
                            ? "border-red-500/30 text-red-600"
                            : ""
                      }`}
                    >
                      {job.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Scheduled Jobs */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="h-5 w-5" />
              Scheduled Intelligence
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Job</th>
                    <th className="pb-2 pr-4 font-medium">Cadence</th>
                    <th className="pb-2 pr-4 font-medium">Time</th>
                    <th className="pb-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {schedulePlan.map((schedule) => (
                    <tr key={schedule.job}>
                      <td className="py-2.5 pr-4 font-medium">
                        {schedule.job}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="secondary" className="text-xs">
                          {schedule.cadence}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-muted-foreground">
                        {schedule.time}
                      </td>
                      <td className="py-2.5 text-muted-foreground">
                        {schedule.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </LayoutShell>
  );
}
