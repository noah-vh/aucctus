"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ComparisonItem {
  name: string;
  fields: Record<string, string | number | boolean>;
}

interface ComparisonTableProps {
  items: ComparisonItem[];
  className?: string;
}

function allSame(values: (string | number | boolean)[]): boolean {
  return values.every((v) => v === values[0]);
}

export function ComparisonTable({ items, className }: ComparisonTableProps) {
  if (items.length === 0) return null;

  // Collect all unique field names across all items (preserve insertion order)
  const fieldNames = Array.from(
    new Set(items.flatMap((item) => Object.keys(item.fields)))
  );

  return (
    <div className={cn("overflow-x-auto rounded-lg border", className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/40">
            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider min-w-[140px]">
              Field
            </th>
            {items.map((item) => (
              <th
                key={item.name}
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
              >
                {item.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fieldNames.map((field, i) => {
            const values = items.map((item) => item.fields[field]);
            const allDefined = values.every((v) => v !== undefined);
            const differs = allDefined && !allSame(values);

            return (
              <tr
                key={field}
                className={cn(
                  "border-b last:border-0 transition-colors",
                  i % 2 === 0 ? "bg-background" : "bg-muted/20"
                )}
              >
                <td className="px-4 py-2.5">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {field}
                  </span>
                </td>
                {items.map((item) => {
                  const val = item.fields[field];
                  return (
                    <td
                      key={item.name}
                      className={cn(
                        "px-4 py-2.5",
                        differs && "bg-amber-500/8 dark:bg-amber-500/10"
                      )}
                    >
                      <CellValue value={val} />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CellValue({ value }: { value: string | number | boolean | undefined }) {
  if (value === undefined || value === null) {
    return <span className="text-muted-foreground/40">-</span>;
  }

  if (typeof value === "boolean") {
    return value ? (
      <Check className="h-4 w-4 text-emerald-500" />
    ) : (
      <X className="h-4 w-4 text-red-500" />
    );
  }

  if (typeof value === "number") {
    return (
      <span className="font-mono text-sm tabular-nums">
        {value.toLocaleString()}
      </span>
    );
  }

  return <span className="text-sm">{value}</span>;
}
