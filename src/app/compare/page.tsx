"use client";

import { useState, useMemo } from "react";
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
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeftRight,
  Building2,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
  CheckCircle2,
  MinusCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

// Rows to compare across companies when data is available
const COMPARISON_ROWS = [
  { key: "description", label: "Description" },
  { key: "features", label: "Features" },
  { key: "pricing_model", label: "Pricing" },
  { key: "target_segment", label: "Target Segment" },
  { key: "differentiator", label: "Differentiator" },
  { key: "weakness", label: "Weakness" },
  { key: "employee_estimate", label: "Employees" },
  { key: "founded_year", label: "Founded" },
  { key: "headquarters", label: "HQ" },
  { key: "data_confidence", label: "Data Confidence" },
];

function formatCellValue(key: string, value: any): React.ReactNode {
  if (value === undefined || value === null || value === "") {
    return <span className="text-muted-foreground/50 text-[10px]">-</span>;
  }
  if (Array.isArray(value)) {
    return (
      <div className="flex flex-wrap gap-1">
        {value.slice(0, 4).map((v: string, i: number) => (
          <Badge key={i} variant="secondary" className="text-[10px] font-normal">
            {v}
          </Badge>
        ))}
        {value.length > 4 && (
          <Badge variant="outline" className="text-[10px]">+{value.length - 4}</Badge>
        )}
      </div>
    );
  }
  if (key === "data_confidence") {
    const colors: Record<string, string> = {
      high: "border-emerald-500/30 text-emerald-500",
      medium: "border-amber-500/30 text-amber-500",
      low: "border-red-500/30 text-red-500",
    };
    return (
      <Badge variant="outline" className={cn("text-[10px] capitalize", colors[value] || "")}>
        {value}
      </Badge>
    );
  }
  if (key === "employee_estimate") {
    return <span className="text-xs font-mono">~{Number(value).toLocaleString()}</span>;
  }
  return <span className="text-xs">{String(value)}</span>;
}

export default function ComparePage() {
  const ideas = useQuery(api.ideas.list);

  // Selected idea IDs to compare companies within
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);

  // The companies for the selected idea come from brain.getCompaniesByIdea,
  // but since we cannot call useQuery conditionally we show a selector first.
  // Once an idea is chosen, ComparisonView renders and calls the query.

  const isLoading = ideas === undefined;

  return (
    <LayoutShell
      title="Compare"
      description="Side-by-side company comparison across tracked spaces"
    >
      {isLoading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">Loading...</div>
      ) : ideas.length === 0 ? (
        <div className="py-16 text-center">
          <ArrowLeftRight className="h-8 w-8 mx-auto mb-3 text-muted-foreground/30" />
          <p className="text-xs font-medium mb-1">No ideas tracked yet</p>
          <p className="text-[10px] text-muted-foreground mb-4">
            Add a product space to start comparing companies.
          </p>
          <Link href="/ideas">
            <Button size="sm">
              <Plus className="h-3.5 w-3.5 mr-1" />
              Go to Ideas
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Idea selector */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Select a Space to Compare</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {ideas.map((idea: any) => (
                  <button
                    key={idea._id}
                    onClick={() =>
                      setSelectedIdeaId(
                        selectedIdeaId === idea._id ? null : idea._id
                      )
                    }
                    className={cn(
                      "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors text-left",
                      selectedIdeaId === idea._id
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                    )}
                  >
                    {idea.description.slice(0, 60)}
                    {idea.description.length > 60 ? "..." : ""}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Comparison table or empty state */}
          {selectedIdeaId ? (
            <ComparisonView ideaId={selectedIdeaId} />
          ) : (
            <div className="py-12 text-center rounded-lg border border-dashed border-border">
              <ArrowLeftRight className="h-10 w-10 mx-auto mb-3 text-muted-foreground/20" />
              <p className="text-sm font-medium text-muted-foreground">
                Select a space above to compare its companies
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Each column will be a company. Each row is an attribute. Differences are highlighted.
              </p>
            </div>
          )}
        </div>
      )}
    </LayoutShell>
  );
}

function ComparisonView({ ideaId }: { ideaId: string }) {
  const companies = useQuery(api.brain.getCompaniesByIdea, {
    idea_id: ideaId as any,
  });

  // Which companies to show in comparison (up to 4 for readability)
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const isLoading = companies === undefined;

  const activeCompanies = useMemo(() => {
    if (!companies) return [];
    if (selected.size === 0) return companies.slice(0, 4);
    return companies.filter((c: any) => selected.has(c._id));
  }, [companies, selected]);

  function toggleCompany(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  if (isLoading) {
    return (
      <div className="py-8 text-center text-xs text-muted-foreground">Loading companies...</div>
    );
  }

  if (companies.length === 0) {
    return (
      <div className="py-12 text-center rounded-lg border border-dashed border-border">
        <Building2 className="h-10 w-10 mx-auto mb-3 text-muted-foreground/20" />
        <p className="text-sm font-medium text-muted-foreground">No companies in this space yet</p>
        <p className="text-xs text-muted-foreground/60 mt-1">
          Companies appear once research runs for this idea.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Company selector chips */}
      {companies.length > 4 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-normal">
              Showing {activeCompanies.length} of {companies.length} companies. Click to select/deselect.
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {companies.map((c: any) => (
                <button
                  key={c._id}
                  onClick={() => toggleCompany(c._id)}
                  className={cn(
                    "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors",
                    selected.has(c._id)
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-accent/50"
                  )}
                >
                  {c.name}
                  {selected.has(c._id) && <X className="h-2.5 w-2.5" />}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comparison table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left text-[10px] font-medium text-muted-foreground w-32">
                Attribute
              </th>
              {activeCompanies.map((c: any) => (
                <th key={c._id} className="px-4 py-3 text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold">{c.name}</span>
                    {c.url && (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Building2 className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {COMPARISON_ROWS.map((row) => {
              // Check if all values are the same (to highlight differences)
              const values = activeCompanies.map((c: any) => c[row.key]);
              const uniqueVals = new Set(
                values.map((v: any) =>
                  Array.isArray(v) ? v.join(",") : String(v ?? "")
                )
              );
              const allSame = uniqueVals.size === 1;

              return (
                <tr
                  key={row.key}
                  className={cn(
                    "transition-colors hover:bg-muted/30",
                    !allSame && activeCompanies.length > 1 && "bg-amber-500/5"
                  )}
                >
                  <td className="px-4 py-3 align-top">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      {row.label}
                    </span>
                    {!allSame && activeCompanies.length > 1 && (
                      <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 align-middle" />
                    )}
                  </td>
                  {activeCompanies.map((c: any) => (
                    <td key={c._id} className="px-4 py-3 align-top">
                      {formatCellValue(row.key, c[row.key])}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-[10px] text-muted-foreground text-right">
        Amber rows indicate attributes that differ between companies.
      </p>
    </div>
  );
}
