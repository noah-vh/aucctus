import { cn } from "@/lib/utils";

interface DataPoint {
  value: number;
  date: string;
}

interface MetricSparklineProps {
  data: DataPoint[];
  color?: string;
  className?: string;
}

const DEFAULT_WIDTH = 80;
const DEFAULT_HEIGHT = 24;
const PADDING = 2;

export function MetricSparkline({
  data,
  color = "currentColor",
  className,
}: MetricSparklineProps) {
  if (!data || data.length < 2) {
    return (
      <span
        className={cn("inline-flex items-center font-mono text-muted-foreground/50", className)}
        style={{ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT }}
      >
        -
      </span>
    );
  }

  const sorted = [...data].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const values = sorted.map((d) => d.value);

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const w = DEFAULT_WIDTH;
  const h = DEFAULT_HEIGHT;
  const innerW = w - PADDING * 2;
  const innerH = h - PADDING * 2;

  const points = values.map((v, i) => {
    const x = PADDING + (i / (values.length - 1)) * innerW;
    const y = PADDING + (1 - (v - min) / range) * innerH;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  const polyline = points.join(" ");

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className={cn("inline-block", className)}
      aria-hidden="true"
    >
      <polyline
        points={polyline}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
