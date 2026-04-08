import { cn } from "@/lib/utils";

interface ConfidenceMeterProps {
  value: number; // 0-100
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

function getConfidenceColor(value: number): string {
  if (value >= 75) return "bg-emerald-500";
  if (value >= 50) return "bg-amber-500";
  if (value >= 25) return "bg-orange-500";
  return "bg-red-500";
}

function getConfidenceLabel(value: number): string {
  if (value >= 75) return "High";
  if (value >= 50) return "Moderate";
  if (value >= 25) return "Low";
  return "Very Low";
}

export function ConfidenceMeter({
  value,
  size = "md",
  showLabel = true,
  className,
}: ConfidenceMeterProps) {
  const clamped = Math.max(0, Math.min(100, value));

  const heights = {
    sm: "h-1.5",
    md: "h-2.5",
    lg: "h-4",
  };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          "flex-1 rounded-full bg-muted overflow-hidden",
          heights[size]
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            getConfidenceColor(clamped)
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <div className="flex items-baseline gap-1.5 shrink-0">
          <span className="font-mono text-sm font-semibold tabular-nums">
            {clamped}%
          </span>
          <span className="text-xs text-muted-foreground">
            {getConfidenceLabel(clamped)}
          </span>
        </div>
      )}
    </div>
  );
}
