import { ArrowUpRight, ArrowRight, ArrowDownRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface TrendIndicatorProps {
  direction: string;
  label?: string;
  confidence?: number;
  className?: string;
}

type TrendConfig = {
  icon: React.ReactNode;
  color: string;
};

const trendMap: Record<string, TrendConfig> = {
  accelerating: {
    icon: <ArrowUpRight className="h-4 w-4" />,
    color: "text-emerald-500",
  },
  emerging: {
    icon: <ArrowUpRight className="h-4 w-4" />,
    color: "text-emerald-500",
  },
  steady: {
    icon: <ArrowRight className="h-4 w-4" />,
    color: "text-muted-foreground",
  },
  decelerating: {
    icon: <ArrowDownRight className="h-4 w-4" />,
    color: "text-red-500",
  },
  declining: {
    icon: <ArrowDownRight className="h-4 w-4" />,
    color: "text-red-500",
  },
};

const fallbackTrend: TrendConfig = {
  icon: <ArrowRight className="h-4 w-4" />,
  color: "text-muted-foreground",
};

export function TrendIndicator({
  direction,
  label,
  confidence,
  className,
}: TrendIndicatorProps) {
  const config = trendMap[direction.toLowerCase()] ?? fallbackTrend;

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className={config.color}>{config.icon}</span>
      {label && (
        <span className="text-sm font-medium capitalize">{label}</span>
      )}
      {confidence != null && (
        <Badge
          variant="outline"
          className="text-[10px] px-1.5 py-0 text-muted-foreground border-muted-foreground/25"
        >
          <span className="font-mono">{confidence}%</span>
        </Badge>
      )}
    </span>
  );
}
