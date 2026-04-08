import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface QualityData {
  overall_score: number;
  coverage_score: number;
  recency_score: number;
  diversity_score: number;
  confidence_score: number;
  gaps: string[];
}

interface QualityGaugeProps {
  quality: QualityData;
  className?: string;
}

type ScoreTier = "high" | "mid" | "low";

function scoreTier(value: number): ScoreTier {
  if (value >= 70) return "high";
  if (value >= 40) return "mid";
  return "low";
}

const barColors: Record<ScoreTier, string> = {
  high: "bg-emerald-500",
  mid: "bg-amber-500",
  low: "bg-red-500",
};

const labelColors: Record<ScoreTier, string> = {
  high: "text-emerald-600 dark:text-emerald-400",
  mid: "text-amber-600 dark:text-amber-400",
  low: "text-red-600 dark:text-red-400",
};

function ScoreBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const tier = scoreTier(value);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground font-medium">{label}</span>
        <span className={cn("font-mono font-semibold", labelColors[tier])}>
          {value}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", barColors[tier])}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

export function QualityGauge({ quality, className }: QualityGaugeProps) {
  const overallTier = scoreTier(quality.overall_score);

  return (
    <Card className={cn(className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Research Quality
            </CardTitle>
          </div>
          <div className="text-right shrink-0">
            <span
              className={cn(
                "font-mono text-3xl font-bold tabular-nums",
                labelColors[overallTier]
              )}
            >
              {quality.overall_score}
            </span>
            <span className="text-muted-foreground text-lg">/100</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-3">
          <ScoreBar label="Coverage" value={quality.coverage_score} />
          <ScoreBar label="Recency" value={quality.recency_score} />
          <ScoreBar label="Diversity" value={quality.diversity_score} />
          <ScoreBar label="Confidence" value={quality.confidence_score} />
        </div>

        {quality.gaps.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Gaps
            </p>
            <div className="flex flex-wrap gap-1.5">
              {quality.gaps.map((gap, i) => (
                <Badge
                  key={i}
                  variant="outline"
                  className="text-xs font-normal text-muted-foreground"
                >
                  {gap}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
