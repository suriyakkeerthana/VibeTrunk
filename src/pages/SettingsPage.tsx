import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, MapPin, Zap, Wifi, Database, Info, FileText, Shield, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

export default function SettingsPage() {
  const navigate = useNavigate();
  const [locationServices, setLocationServices] = useState(true);
  const [autoAnalysis, setAutoAnalysis] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [dataSaver, setDataSaver] = useState(false);

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-lg font-bold">Settings</h2>
      </div>

      {/* Notifications */}
      <Card>
        <CardContent className="p-4">
          <button
            onClick={() => navigate("/notifications")}
            className="flex w-full items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <Bell className="h-4 w-4 text-primary" />
              <div className="text-left">
                <p className="text-sm font-medium">Notification Preferences</p>
                <p className="text-xs text-muted-foreground">Push, SMS, and alert filters</p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 text-muted-foreground rotate-180" />
          </button>
        </CardContent>
      </Card>

      {/* Location */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            Location
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Location Services</p>
              <p className="text-xs text-muted-foreground">Auto-detect GPS coordinates</p>
            </div>
            <Switch checked={locationServices} onCheckedChange={setLocationServices} />
          </div>
        </CardContent>
      </Card>

      {/* Analysis */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            Analysis
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Auto-Analysis</p>
              <p className="text-xs text-muted-foreground">Analyze immediately on capture</p>
            </div>
            <Switch checked={autoAnalysis} onCheckedChange={setAutoAnalysis} />
          </div>
        </CardContent>
      </Card>

      {/* Data */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Wifi className="h-4 w-4 text-primary" />
            Data & Storage
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Offline Mode</p>
              <p className="text-xs text-muted-foreground">Cache data for offline use</p>
            </div>
            <Switch checked={offlineMode} onCheckedChange={setOfflineMode} />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Data Saver</p>
              <p className="text-xs text-muted-foreground">Reduce image upload quality</p>
            </div>
            <Switch checked={dataSaver} onCheckedChange={setDataSaver} />
          </div>
          <Separator />
          <button className="flex items-center gap-3 w-full">
            <Database className="h-4 w-4 text-muted-foreground" />
            <div className="text-left">
              <p className="text-sm font-medium">Clear Cache</p>
              <p className="text-xs text-muted-foreground">12.4 MB used</p>
            </div>
          </button>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Info className="h-4 w-4 text-primary" />
            About
          </h3>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Version</span>
            <span className="font-mono text-xs">1.0.0</span>
          </div>
          <Separator />
          <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <FileText className="h-4 w-4" />
            Privacy Policy
          </button>
          <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <Shield className="h-4 w-4" />
            Terms of Service
          </button>
        </CardContent>
      </Card>

      {/* Logout */}
      <Button variant="outline" className="w-full text-destructive border-destructive/30 hover:bg-destructive/10">
        <LogOut className="h-4 w-4 mr-2" />
        Log Out
      </Button>
    </div>
  );
}
