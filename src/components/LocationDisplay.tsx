import { MapPin, Navigation, LocateFixed } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface LocationDisplayProps {
  latitude?: number;
  longitude?: number;
  address?: string;
  status?: "active" | "inactive" | "searching";
  compact?: boolean;
  className?: string;
  onRetryPermission?: () => void;
}

const statusConfig = {
  active: { color: "text-primary", dot: "bg-primary", label: "GPS Active" },
  inactive: { color: "text-muted-foreground", dot: "bg-muted-foreground", label: "GPS Off" },
  searching: { color: "text-warning", dot: "bg-warning animate-pulse-gentle", label: "Searching..." },
};

export function LocationDisplay({
  latitude,
  longitude,
  address,
  status = "inactive",
  compact = false,
  className,
  onRetryPermission,
}: LocationDisplayProps) {
  const config = statusConfig[status];
  const hasCoordinates = latitude != null && longitude != null;

  if (compact) {
    return (
      <div className={cn("flex items-center gap-1.5 text-sm", config.color, className)}>
        <div className={cn("h-2 w-2 rounded-full", config.dot)} />
        <MapPin className="h-3.5 w-3.5" />
        <span className="truncate">{address || config.label}</span>
      </div>
    );
  }

  return (
    <div className={cn("rounded-lg border bg-card p-3 space-y-2", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Navigation className="h-4 w-4 text-primary" />
          Location
        </div>
        <div className={cn("flex items-center gap-1.5 text-xs", config.color)}>
          <div className={cn("h-2 w-2 rounded-full", config.dot)} />
          {config.label}
        </div>
      </div>
      {hasCoordinates ? (
        <div className="space-y-0.5">
          {address && <p className="text-sm">{address}</p>}
          <p className="text-xs text-muted-foreground font-mono">
            {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {address || "No location available"}
          </p>
          {status === "inactive" && onRetryPermission && (
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-1.5"
              onClick={onRetryPermission}
            >
              <LocateFixed className="h-3.5 w-3.5" />
              Enable Location
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
