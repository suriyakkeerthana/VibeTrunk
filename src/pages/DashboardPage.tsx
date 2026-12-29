import { useNavigate } from "react-router-dom";
import { Camera, Phone, AlertTriangle, MapPin, ChevronRight, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmotionBadge, type EmotionState } from "@/components/EmotionBadge";
import { LocationDisplay } from "@/components/LocationDisplay";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalyses } from "@/lib/api";
import { useRealtimeAlerts } from "@/hooks/use-realtime-alerts";
import { useLiveLocation } from "@/hooks/use-live-location";

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const displayName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Explorer";

  const {
    gpsStatus,
    latitude,
    longitude,
    address,
    retry: handleRetryPermission,
  } = useLiveLocation();

  const { data: analyses = [] } = useQuery({
    queryKey: ["analyses"],
    queryFn: fetchAnalyses,
  });

  const { alerts } = useRealtimeAlerts();

  const recentAnalyses = analyses.slice(0, 3);
  const todayAlerts = alerts.filter(
    (a) => new Date(a.created_at).toDateString() === new Date().toDateString()
  );
  const aggressiveToday = todayAlerts.filter((a) => a.emotion === "aggressive").length;

  return (
    <div className="p-4 space-y-5">
      <div>
        <h2 className="text-xl font-bold">Welcome back, {displayName}! 👋</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Stay safe with elephant emotion tracking</p>
      </div>

      <button
        onClick={() => navigate("/analyze")}
        className="w-full relative overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg active:scale-[0.98] transition-transform"
      >
        <div className="relative z-10 flex items-center gap-4">
          <div className="rounded-xl bg-primary-foreground/20 p-3">
            <Camera className="h-8 w-8" />
          </div>
          <div className="text-left flex-1">
            <h3 className="text-lg font-bold">Quick Analysis</h3>
            <p className="text-sm opacity-90">Capture or upload an elephant photo</p>
          </div>
          <ChevronRight className="h-5 w-5 opacity-70" />
        </div>
        <div className="absolute -right-4 -bottom-4 text-7xl opacity-10">🐘</div>
      </button>

      <div className="grid grid-cols-2 gap-3">
        <LocationDisplay
          latitude={latitude}
          longitude={longitude}
          address={address}
          status={gpsStatus}
          compact={false}
          className="col-span-1"
          onRetryPermission={handleRetryPermission}
        />
        <Card className="col-span-1">
          <CardContent className="p-3 flex flex-col justify-between h-full">
            <div className="flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="h-4 w-4 text-warning" />
              Today&apos;s Alerts
            </div>
            <div className="mt-2">
              <span className="text-3xl font-bold">{todayAlerts.length}</span>
              <span className="text-xs text-muted-foreground ml-1">alerts</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {aggressiveToday > 0 ? `${aggressiveToday} aggressive detected` : "No threats detected"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Recent Analyses</h3>
          <button onClick={() => navigate("/history")} className="text-xs font-medium text-primary hover:underline">
            View all
          </button>
        </div>
        {recentAnalyses.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No analyses yet. Tap Quick Analysis to start!</p>
        ) : (
          <div className="space-y-2">
            {recentAnalyses.map((item) => (
              <Card key={item.id} className="cursor-pointer active:scale-[0.99] transition-transform" onClick={() => navigate(`/results/${item.id}`)}>
                <CardContent className="flex items-center gap-3 p-3">
                  <div className="h-12 w-12 rounded-lg bg-muted overflow-hidden flex items-center justify-center">
                    {item.image_url ? (
                      <img src={item.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-2xl">🐘</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <EmotionBadge emotion={item.emotion as EmotionState} size="sm" />
                      <span className="text-xs text-muted-foreground">{item.confidence}%</span>
                    </div>
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span className="truncate">{item.address || "Unknown"}</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="font-semibold mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-auto flex-col gap-2 py-4" onClick={() => navigate("/emergency")}>
            <Phone className="h-5 w-5 text-destructive" />
            <span className="text-xs font-medium">Emergency</span>
          </Button>
          <Button variant="outline" className="h-auto flex-col gap-2 py-4" onClick={() => navigate("/map")}>
            <Shield className="h-5 w-5 text-primary" />
            <span className="text-xs font-medium">Safety Map</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
