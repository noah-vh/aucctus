"use client";

import { useState } from "react";
import { Check, X, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface FeatureMatrixProps {
  features: Record<string, Record<string, boolean>>;
  companies: string[];
  className?: string;
}

type SortState = { company: string; direction: "asc" | "desc" } | null;

function countFeatures(
  features: Record<string, Record<string, boolean>>,
  company: string
): number {
  return Object.values(features).filter((row) => row[company] === true).length;
}

function isUniqueFeature(
  row: Record<string, boolean>,
  companies: string[]
): boolean {
  const haveIt = companies.filter((c) => row[c] === true);
  return haveIt.length === 1;
}

function isGapFeature(
  row: Record<string, boolean>,
  companies: string[]
): boolean {
  return companies.every((c) => row[c] !== true);
}

export function FeatureMatrix({
  features,
  companies,
  className,
}: FeatureMatrixProps) {
  const [sort, setSort] = useState<SortState>(null);

  const sortedCompanies = [...companies].sort((a, b) => {
    if (!sort) return 0;
    const aCount = countFeatures(features, a);
    const bCount = countFeatures(features, b);
    if (sort.company === "__all__") {
      return sort.direction === "desc" ? bCount - aCount : aCount - bCount;
    }
    if (a === sort.company) return sort.direction === "desc" ? -1 : 1;
    if (b === sort.company) return sort.direction === "desc" ? 1 : -1;
    return 0;
  });

  function handleColumnClick(company: string) {
    setSort((prev) => {
      if (prev?.company === company) {
        return prev.direction === "desc"
          ? { company, direction: "asc" }
          : null;
      }
      return { company, direction: "desc" };
    });
  }

  const featureNames = Object.keys(features);

  return (
    <div className={cn("overflow-x-auto rounded-lg border", className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/40">
            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider min-w-[180px]">
              Feature
            </th>
            {sortedCompanies.map((company) => {
              const isActive = sort?.company === company;
              return (
                <th
                  key={company}
                  className={cn(
                    "px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider cursor-pointer select-none whitespace-nowrap transition-colors hover:bg-muted/60",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground"
                  )}
                  onClick={() => handleColumnClick(company)}
                >
                  <span className="inline-flex items-center gap-1">
                    {company}
                    {isActive && (
                      <span className="text-[10px]">
                        {sort?.direction === "desc" ? "↓" : "↑"}
                      </span>
                    )}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {featureNames.map((featureName, i) => {
            const row = features[featureName] ?? {};
            const unique = isUniqueFeature(row, companies);
            const gap = isGapFeature(row, companies);

            return (
              <tr
                key={featureName}
                className={cn(
                  "border-b last:border-0 transition-colors",
                  i % 2 === 0 ? "bg-background" : "bg-muted/20",
                  gap && "opacity-60"
                )}
              >
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{featureName}</span>
                    {unique && (
                      <Badge
                        variant="outline"
                        className="text-[10px] px-1.5 py-0 border-amber-500/40 text-amber-600 dark:text-amber-400"
                      >
                        unique
                      </Badge>
                    )}
                    {gap && (
                      <Badge
                        variant="outline"
                        className="text-[10px] px-1.5 py-0 border-muted-foreground/30 text-muted-foreground"
                      >
                        gap
                      </Badge>
                    )}
                  </div>
                </td>
                {sortedCompanies.map((company) => {
                  const val = row[company];
                  return (
                    <td key={company} className="px-3 py-2.5 text-center">
                      {val === true ? (
                        <Check className="h-4 w-4 text-emerald-500 mx-auto" />
                      ) : val === false ? (
                        <X className="h-4 w-4 text-red-500 mx-auto" />
                      ) : (
                        <Minus className="h-4 w-4 text-muted-foreground/40 mx-auto" />
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t bg-muted/40">
            <td className="px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Total features
            </td>
            {sortedCompanies.map((company) => (
              <td
                key={company}
                className="px-3 py-2.5 text-center font-mono text-sm font-semibold"
              >
                {countFeatures(features, company)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
