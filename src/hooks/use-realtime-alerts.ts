import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Alert } from "@/lib/api";

export function useRealtimeAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInitial = useCallback(async () => {
    const { data, error } = await supabase
      .from("alerts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && data) {
      setAlerts(data as unknown as Alert[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchInitial();

    const channel = supabase
      .channel("alerts-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "alerts" },
        (payload) => {
          const newAlert = payload.new as unknown as Alert;
          setAlerts((prev) => [newAlert, ...prev]);

          // Browser notification
          if (Notification.permission === "granted") {
            const emotion = newAlert.emotion;
            const location =
              newAlert.address ||
              (newAlert.latitude != null && newAlert.longitude != null
                ? `${newAlert.latitude.toFixed(4)}, ${newAlert.longitude.toFixed(4)} (https://maps.google.com/maps?q=${newAlert.latitude},${newAlert.longitude})`
                : "Location unavailable");
            new Notification(`🐘 ${emotion.charAt(0).toUpperCase() + emotion.slice(1)} Elephant Alert`, {
              body: `Detected at ${location} with ${newAlert.confidence}% confidence`,
              icon: "/pwa-192x192.png",
              tag: newAlert.id,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchInitial]);

  return { alerts, loading };
}

export function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}
