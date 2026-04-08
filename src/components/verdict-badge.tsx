import { cn } from "@/lib/utils";

const verdictStyles = {
  pursue: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  watch: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  pass: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
};

const verdictLabels = {
  pursue: "Pursue",
  watch: "Watch",
  pass: "Pass",
};

interface VerdictBadgeProps {
  verdict: "pursue" | "watch" | "pass" | string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function VerdictBadge({ verdict, size = "md", className }: VerdictBadgeProps) {
  const key = verdict as keyof typeof verdictStyles;
  const style = verdictStyles[key] || "bg-muted text-muted-foreground border-border";
  const label = verdictLabels[key] || verdict;

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-1.5 font-semibold",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium uppercase tracking-wide",
        style,
        sizeClasses[size],
        className
      )}
    >
      {label}
    </span>
  );
}
