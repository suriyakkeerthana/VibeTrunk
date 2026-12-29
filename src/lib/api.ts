import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type EmotionType = "calm" | "angry" | "aggressive";

export interface Analysis {
  id: string;
  user_id: string;
  image_url: string;
  emotion: EmotionType;
  confidence: number;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  ai_response: Record<string, unknown> | null;
  created_at: string;
}

export interface Alert {
  id: string;
  analysis_id: string;
  sender_id: string;
  emotion: string;
  confidence: number;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  message: string | null;
  created_at: string;
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function analyzeElephant(params: {
  imageFile: File;
  latitude?: number;
  longitude?: number;
  address?: string;
  sendAlert: boolean;
}): Promise<{ analysis: Analysis; alert: Alert | null; classification: Record<string, unknown> }> {
  const imageBase64 = await fileToBase64(params.imageFile);
  
  const { data, error } = await supabase.functions.invoke("analyze-elephant", {
    body: {
      imageBase64,
      latitude: params.latitude,
      longitude: params.longitude,
      address: params.address,
      sendAlert: params.sendAlert,
    },
  });

  if (error) throw new Error(error.message || "Analysis failed");
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function fetchAnalyses(): Promise<Analysis[]> {
  const { data, error } = await supabase
    .from("analyses")
    .select("*")
    .order("created_at", { ascending: false });
  
  if (error) throw error;
  return (data as unknown as Analysis[]) || [];
}

export async function fetchAnalysis(id: string): Promise<Analysis | null> {
  const { data, error } = await supabase
    .from("analyses")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  
  if (error) throw error;
  return data as unknown as Analysis | null;
}

export async function deleteAnalysis(id: string): Promise<void> {
  const { error } = await supabase.from("analyses").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchAlerts(): Promise<Alert[]> {
  const { data, error } = await supabase
    .from("alerts")
    .select("*")
    .order("created_at", { ascending: false });
  
  if (error) throw error;
  return (data as unknown as Alert[]) || [];
}
