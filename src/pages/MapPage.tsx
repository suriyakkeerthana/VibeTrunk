import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { EmotionBadge, type EmotionState } from "@/components/EmotionBadge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRealtimeAlerts } from "@/hooks/use-realtime-alerts";
import { formatDistanceToNow } from "date-fns";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default marker icon issue with bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const emotionIconColor: Record<EmotionState, string> = {
  calm: "#4A90E2",
  angry: "#FF6B35",
  aggressive: "#DC3545",
};

function createEmotionIcon(emotion: EmotionState) {
  const color = emotionIconColor[emotion] || "#888";
  return L.divIcon({
    className: "",
    html: `<div style="width:24px;height:24px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  });
}

// Auto-fit map bounds to markers
function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions.map(([lat, lng]) => [lat, lng]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [positions, map]);
  return null;
}

export default function MapPage() {
  const navigate = useNavigate();
  const { alerts, loading } = useRealtimeAlerts();
  const [timeFilter, setTimeFilter] = useState("all");

  const sightings = useMemo(() => {
    const now = Date.now();
    return alerts
      .filter((a) => a.latitude && a.longitude)
      .filter((a) => {
        if (timeFilter === "all") return true;
        const age = now - new Date(a.created_at).getTime();
        if (timeFilter === "hour") return age < 3600_000;
        if (timeFilter === "day") return age < 86400_000;
        if (timeFilter === "week") return age < 604800_000;
        return true;
      });
  }, [alerts, timeFilter]);

  const markerPositions = useMemo(
    () => sightings.map((s) => [s.latitude!, s.longitude!] as [number, number]),
    [sightings]
  );

  const defaultCenter: [number, number] = [0, 20];

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Map */}
      <div className="relative flex-1">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-muted z-10">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <MapContainer
            center={defaultCenter}
            zoom={3}
            className="h-full w-full z-0"
            style={{ minHeight: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FitBounds positions={markerPositions} />
            {sightings.map((s) => (
              <Marker
                key={s.id}
                position={[s.latitude!, s.longitude!]}
                icon={createEmotionIcon(s.emotion as EmotionState)}
                eventHandlers={{
                  click: () => navigate(`/results/${s.analysis_id}`),
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-semibold capitalize">{s.emotion} Elephant</p>
                    <p>
                      {s.address ||
                        (s.latitude != null && s.longitude != null
                          ? `${s.latitude.toFixed(4)}, ${s.longitude.toFixed(4)}`
                          : "Location unavailable")}
                    </p>
                    {s.latitude != null && s.longitude != null && (
                      <a
                        href={`https://maps.google.com/maps?q=${s.latitude},${s.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline"
                      >
                        Open in Google Maps
                      </a>
                    )}
                    <p>Confidence: {s.confidence}%</p>
                    <p className="text-muted-foreground">
                      {formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}

        {/* Time filter overlay */}
        <div className="absolute top-3 right-3 z-[1000]">
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger className="h-8 text-xs bg-card/90 backdrop-blur w-[120px]">
              <Clock className="h-3 w-3 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="hour">Last Hour</SelectItem>
              <SelectItem value="day">Last 24h</SelectItem>
              <SelectItem value="week">Last Week</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Legend overlay */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-card/90 backdrop-blur rounded-lg border p-2.5 text-xs space-y-1.5">
          <p className="font-semibold text-[10px] uppercase text-muted-foreground">Legend</p>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: "#4A90E2" }} /> Calm</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: "#FF6B35" }} /> Angry</div>
          <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: "#DC3545" }} /> Aggressive</div>
        </div>
      </div>

      {/* Recent sightings strip */}
      <div className="border-t bg-card p-3">
        <p className="text-xs font-semibold text-muted-foreground mb-2">
          Recent Sightings ({sightings.length})
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sightings.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">No sightings yet</p>
          ) : (
            sightings.slice(0, 10).map((s) => (
              <Card
                key={s.id}
                className="shrink-0 w-44 cursor-pointer active:scale-[0.98] transition-transform"
                onClick={() => navigate(`/results/${s.analysis_id}`)}
              >
                <CardContent className="p-2.5 space-y-1">
                  <EmotionBadge emotion={s.emotion as EmotionState} size="sm" />
                  <p className="text-xs text-muted-foreground truncate">
                    {s.address ||
                      (s.latitude != null && s.longitude != null
                        ? `${s.latitude.toFixed(4)}, ${s.longitude.toFixed(4)}`
                        : "Location unavailable")}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
