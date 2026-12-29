import { cn } from "@/lib/utils";

interface ConfidenceIndicatorProps {
  value: number; // 0-100
  className?: string;
}

function getConfidenceColor(value: number) {
  if (value >= 80) return "bg-primary";
  if (value >= 50) return "bg-warning";
  return "bg-danger";
}

export function ConfidenceIndicator({ value, className }: ConfidenceIndicatorProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground font-medium">Confidence</span>
        <span className="font-bold">{value}%</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-500", getConfidenceColor(value))}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}
