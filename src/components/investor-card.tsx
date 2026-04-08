import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Briefcase } from "lucide-react";

interface Investor {
  name: string;
  type: string;
  thesis?: string;
  focus_areas?: string[];
  portfolio_count?: number;
  notable_portfolio?: string[];
}

interface InvestorCardProps {
  investor: Investor;
  className?: string;
}

const typeStyles: Record<string, string> = {
  vc: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30",
  angel: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  pe: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  corporate:
    "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
  accelerator:
    "bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/30",
};

const typeLabels: Record<string, string> = {
  vc: "VC",
  angel: "Angel",
  pe: "PE",
  corporate: "Corporate",
  accelerator: "Accelerator",
};

export function InvestorCard({ investor, className }: InvestorCardProps) {
  const typeKey = investor.type.toLowerCase();
  const typeStyle = typeStyles[typeKey] ?? "bg-muted text-muted-foreground border-muted-foreground/20";
  const typeLabel = typeLabels[typeKey] ?? investor.type;

  return (
    <Card className={cn(className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base">{investor.name}</CardTitle>
            {investor.portfolio_count != null && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                <span className="font-mono">{investor.portfolio_count}</span>
                {" "}portfolio companies
              </p>
            )}
          </div>
          <Badge
            variant="outline"
            className={cn("text-xs shrink-0", typeStyle)}
          >
            {typeLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {investor.thesis && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {investor.thesis}
          </p>
        )}

        {investor.focus_areas && investor.focus_areas.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Focus areas
            </p>
            <div className="flex flex-wrap gap-1">
              {investor.focus_areas.map((area) => (
                <Badge key={area} variant="secondary" className="text-xs font-normal">
                  {area}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {investor.notable_portfolio && investor.notable_portfolio.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Notable portfolio
            </p>
            <div className="flex flex-wrap gap-x-2 gap-y-0.5">
              {investor.notable_portfolio.map((company, i) => (
                <span key={company} className="text-xs text-foreground/80">
                  {company}
                  {i < investor.notable_portfolio!.length - 1 && (
                    <span className="text-muted-foreground/40 ml-2">-</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
