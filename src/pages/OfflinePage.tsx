import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { WifiOff, RefreshCw, Clock, HardDrive, CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function OfflinePage() {
  const navigate = useNavigate();
  const [syncing, setSyncing] = useState(false);

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => setSyncing(false), 2000);
  };

  return (
    <div className="p-4 space-y-5">
      <div className="flex items-center gap-3">
        <CloudOff className="h-5 w-5 text-warning" />
        <h2 className="text-lg font-bold">Offline Mode</h2>
      </div>

      {/* Status banner */}
      <Card className="border-warning/30 bg-warning/5">
        <CardContent className="p-4 flex items-center gap-3">
          <WifiOff className="h-5 w-5 text-warning shrink-0" />
          <div>
            <p className="text-sm font-medium">Limited Connectivity</p>
            <p className="text-xs text-muted-foreground">Some features are unavailable offline</p>
          </div>
        </CardContent>
      </Card>

      {/* Sync */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <RefreshCw className={`h-4 w-4 text-primary ${syncing ? "animate-spin" : ""}`} />
            Sync Status
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">Pending Analyses</p>
              <p className="text-xs text-muted-foreground">2 queued for upload</p>
            </div>
            <span className="text-xs font-mono bg-warning/10 text-warning px-2 py-0.5 rounded-full">Pending</span>
          </div>
          <Button onClick={handleSync} variant="outline" className="w-full" disabled={syncing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync Now"}
          </Button>
        </CardContent>
      </Card>

      {/* Cached data */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Cached History
          </h3>
          <p className="text-xs text-muted-foreground">
            Your last 10 analyses are available offline.
          </p>
          <Button variant="outline" size="sm" onClick={() => navigate("/history")}>
            View Cached History
          </Button>
        </CardContent>
      </Card>

      {/* Storage */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-primary" />
            Storage Usage
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Cached Images</span>
              <span className="font-mono">8.2 MB</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Analysis Data</span>
              <span className="font-mono">1.1 MB</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">App Cache</span>
              <span className="font-mono">3.1 MB</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-primary rounded-full" style={{ width: "24%" }} />
            </div>
            <p className="text-[10px] text-muted-foreground text-right">12.4 MB / 50 MB</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
