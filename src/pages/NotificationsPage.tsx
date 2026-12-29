import { useEffect } from "react";
import { Bell, BellOff, MapPin, Clock, Check, AlertTriangle, Shield, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmotionBadge, type EmotionState } from "@/components/EmotionBadge";
import { Separator } from "@/components/ui/separator";
import { useRealtimeAlerts, requestNotificationPermission } from "@/hooks/use-realtime-alerts";
import { useUserPreferences } from "@/hooks/use-user-preferences";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";

export default function NotificationsPage() {
  const { alerts, loading: alertsLoading } = useRealtimeAlerts();
  const { prefs, loading: prefsLoading, updatePref } = useUserPreferences();
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  const markAsRead = (id: string) => {
    setReadIds((prev) => new Set([...prev, id]));
  };

  const filteredAlerts = alerts.filter((a) => {
    if (a.emotion === "calm" && !prefs.notify_calm) return false;
    if (a.emotion === "angry" && !prefs.notify_angry) return false;
    if (a.emotion === "aggressive" && !prefs.notify_aggressive) return false;
    return true;
  });

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-lg font-bold">Notifications</h2>

      <Tabs defaultValue="feed">
        <TabsList className="w-full">
          <TabsTrigger value="feed" className="flex-1">Alert Feed</TabsTrigger>
          <TabsTrigger value="settings" className="flex-1">Preferences</TabsTrigger>
        </TabsList>

        {/* Feed */}
        <TabsContent value="feed" className="space-y-2 mt-3">
          {alertsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BellOff className="h-10 w-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No notifications yet</p>
            </div>
          ) : (
            filteredAlerts.map((n) => {
              const isRead = readIds.has(n.id);
              const isEmergency = n.emotion === "aggressive";
              const emotion = n.emotion as EmotionState;
              const timeAgo = formatDistanceToNow(new Date(n.created_at), { addSuffix: true });
              const locationLabel =
                n.address ||
                (n.latitude != null && n.longitude != null
                  ? `${n.latitude.toFixed(4)}, ${n.longitude.toFixed(4)}`
                  : "Location unavailable");
              const mapsHref =
                n.latitude != null && n.longitude != null
                  ? `https://maps.google.com/maps?q=${n.latitude},${n.longitude}`
                  : n.address
                    ? `https://maps.google.com/maps?q=${encodeURIComponent(n.address)}`
                    : null;

              return (
                <Card
                  key={n.id}
                  className={`transition-colors ${!isRead ? "border-primary/30 bg-primary/5" : ""} ${isEmergency && !isRead ? "border-destructive/50 bg-destructive/5" : ""}`}
                >
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isEmergency && (
                          <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                        )}
                        <EmotionBadge emotion={emotion} size="sm" />
                        <span className="text-xs text-muted-foreground">{n.confidence}%</span>
                      </div>
                      {!isRead && (
                        <button
                          onClick={() => markAsRead(n.id)}
                          className="text-xs text-primary flex items-center gap-1 hover:underline shrink-0"
                        >
                          <Check className="h-3 w-3" />
                          Read
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{locationLabel}</span>
                    </div>
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] text-primary hover:underline"
                      >
                        Open in Google Maps
                      </a>
                    )}
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {timeAgo}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        {/* Settings */}
        <TabsContent value="settings" className="space-y-5 mt-3">
          {prefsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* Push / SMS */}
              <Card>
                <CardContent className="p-4 space-y-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Bell className="h-4 w-4 text-primary" />
                    Notification Channels
                  </h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Push Notifications</p>
                      <p className="text-xs text-muted-foreground">Browser alerts</p>
                    </div>
                    <Switch
                      checked={prefs.push_enabled}
                      onCheckedChange={(v) => {
                        updatePref("push_enabled", v);
                        if (v) requestNotificationPermission();
                      }}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">SMS Notifications</p>
                      <p className="text-xs text-muted-foreground">Text message alerts (coming soon)</p>
                    </div>
                    <Switch
                      checked={prefs.sms_enabled}
                      onCheckedChange={(v) => updatePref("sms_enabled", v)}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Alert radius */}
              <Card>
                <CardContent className="p-4 space-y-3">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    Alert Radius
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Receive alerts within <span className="font-semibold text-foreground">{prefs.alert_radius_km} km</span> of your location
                  </p>
                  <Slider
                    value={[prefs.alert_radius_km]}
                    onValueChange={([v]) => updatePref("alert_radius_km", v)}
                    min={5}
                    max={100}
                    step={5}
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>5 km</span>
                    <span>100 km</span>
                  </div>
                </CardContent>
              </Card>

              {/* Emotion filters */}
              <Card>
                <CardContent className="p-4 space-y-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    Emotion Filters
                  </h3>
                  <div className="flex items-center justify-between">
                    <p className="text-sm">Calm</p>
                    <Switch checked={prefs.notify_calm} onCheckedChange={(v) => updatePref("notify_calm", v)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm">Angry</p>
                    <Switch checked={prefs.notify_angry} onCheckedChange={(v) => updatePref("notify_angry", v)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm">Aggressive</p>
                    <Switch checked={prefs.notify_aggressive} onCheckedChange={(v) => updatePref("notify_aggressive", v)} />
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
