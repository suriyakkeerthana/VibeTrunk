import { cn } from "@/lib/utils";

type EmotionState = "calm" | "angry" | "aggressive";

interface EmotionBadgeProps {
  emotion: EmotionState;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const emotionConfig: Record<EmotionState, { label: string; colorClass: string; icon: string }> = {
  calm: { label: "Calm", colorClass: "bg-calm text-calm-foreground", icon: "😌" },
  angry: { label: "Angry", colorClass: "bg-warning text-warning-foreground", icon: "😠" },
  aggressive: { label: "Aggressive", colorClass: "bg-danger text-danger-foreground", icon: "🔴" },
};

const sizeClasses = {
  sm: "px-2 py-0.5 text-xs gap-1",
  md: "px-3 py-1 text-sm gap-1.5",
  lg: "px-4 py-2 text-base gap-2",
};

export function EmotionBadge({ emotion, size = "md", className }: EmotionBadgeProps) {
  const config = emotionConfig[emotion];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-semibold",
        config.colorClass,
        sizeClasses[size],
        className
      )}
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  );
}

export type { EmotionState };
