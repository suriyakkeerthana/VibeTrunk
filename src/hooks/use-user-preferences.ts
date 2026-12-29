import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface UserPreferences {
  push_enabled: boolean;
  sms_enabled: boolean;
  alert_radius_km: number;
  notify_calm: boolean;
  notify_angry: boolean;
  notify_aggressive: boolean;
  auto_analysis: boolean;
  data_saving: boolean;
  offline_mode: boolean;
}

const defaults: UserPreferences = {
  push_enabled: true,
  sms_enabled: true,
  alert_radius_km: 50,
  notify_calm: false,
  notify_angry: true,
  notify_aggressive: true,
  auto_analysis: false,
  data_saving: false,
  offline_mode: false,
};

export function useUserPreferences() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<UserPreferences>(defaults);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    (async () => {
      const { data, error } = await supabase
        .from("user_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data) {
        setPrefs({
          push_enabled: data.push_enabled ?? defaults.push_enabled,
          sms_enabled: data.sms_enabled ?? defaults.sms_enabled,
          alert_radius_km: data.alert_radius_km ?? defaults.alert_radius_km,
          notify_calm: data.notify_calm ?? defaults.notify_calm,
          notify_angry: data.notify_angry ?? defaults.notify_angry,
          notify_aggressive: data.notify_aggressive ?? defaults.notify_aggressive,
          auto_analysis: data.auto_analysis ?? defaults.auto_analysis,
          data_saving: data.data_saving ?? defaults.data_saving,
          offline_mode: data.offline_mode ?? defaults.offline_mode,
        });
      }
      setLoading(false);
    })();
  }, [user]);

  const updatePref = useCallback(
    async <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
      if (!user) return;
      setPrefs((prev) => ({ ...prev, [key]: value }));

      const { data: existing } = await supabase
        .from("user_preferences")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        await supabase
          .from("user_preferences")
          .update({ [key]: value })
          .eq("user_id", user.id);
      } else {
        await supabase
          .from("user_preferences")
          .insert({ user_id: user.id, [key]: value });
      }
    },
    [user]
  );

  return { prefs, loading, updatePref };
}
