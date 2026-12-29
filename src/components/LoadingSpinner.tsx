import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  text?: string;
  className?: string;
}

const sizeClasses = {
  sm: "h-6 w-6",
  md: "h-10 w-10",
  lg: "h-16 w-16",
};

export function LoadingSpinner({ size = "md", text, className }: LoadingSpinnerProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3", className)}>
      <div className="relative">
        <div
          className={cn(
            "rounded-full border-4 border-muted animate-spin",
            sizeClasses[size]
          )}
          style={{ borderTopColor: "hsl(var(--primary))" }}
        />
        <span className="absolute inset-0 flex items-center justify-center text-lg">
          🐘
        </span>
      </div>
      {text && <p className="text-sm text-muted-foreground animate-pulse-gentle">{text}</p>}
    </div>
  );
}
