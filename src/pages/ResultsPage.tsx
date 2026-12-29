import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Send, RotateCcw, Share2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmotionBadge, type EmotionState } from "@/components/EmotionBadge";
import { ConfidenceIndicator } from "@/components/ConfidenceIndicator";
import { LocationDisplay } from "@/components/LocationDisplay";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { fetchAnalysis, type Analysis } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export default function ResultsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: result, isLoading } = useQuery({
    queryKey: ["analysis", id],
    queryFn: () => fetchAnalysis(id!),
    enabled: !!id,
  });

  const handleSendAlert = async () => {
    if (!result || !user) return;
    try {
      const { error } = await supabase.from("alerts").insert({
        analysis_id: result.id,
        sender_id: user.id,
        emotion: result.emotion,
        confidence: result.confidence,
        latitude: result.latitude,
        longitude: result.longitude,
        address: result.address,
        message: `${result.emotion.charAt(0).toUpperCase() + result.emotion.slice(1)} elephant detected at ${result.address || (result.latitude != null && result.longitude != null ? `${result.latitude.toFixed(4)}, ${result.longitude.toFixed(4)}` : "location unavailable")} with ${result.confidence}% confidence.`,
      } as any);
      if (error) throw error;
      toast({ title: "Alert Sent!", description: "All nearby users have been notified." });
    } catch (err: any) {
      toast({ title: "Failed to send alert", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner text="Loading result..." />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-4 text-center">
        <span className="text-5xl">🔍</span>
        <p className="text-muted-foreground">Analysis not found</p>
        <Button onClick={() => navigate("/analyze")}>New Analysis</Button>
      </div>
    );
  }

  const aiResponse = result.ai_response as Record<string, unknown> | null;

  return (
    <div className="p-4 space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-lg font-bold">Analysis Result</h2>
      </div>

      {/* Image */}
      <div className="rounded-xl overflow-hidden border bg-muted aspect-[4/3] flex items-center justify-center">
        {result.image_url ? (
          <img src={result.image_url} alt="Analyzed elephant" className="w-full h-full object-cover" />
        ) : (
          <div className="text-center text-muted-foreground">
            <span className="text-6xl block mb-2">🐘</span>
            <p className="text-sm">Elephant image</p>
          </div>
        )}
      </div>

      {/* Emotion Result */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Emotional State</span>
            <EmotionBadge emotion={result.emotion as EmotionState} size="lg" />
          </div>
          <ConfidenceIndicator value={result.confidence} />
          {aiResponse?.reasoning && (
            <p className="text-xs text-muted-foreground italic">{String(aiResponse.reasoning)}</p>
          )}
        </CardContent>
      </Card>

      {/* Location */}
      <LocationDisplay
        latitude={result.latitude ?? undefined}
        longitude={result.longitude ?? undefined}
        address={result.address ?? undefined}
        status={result.latitude ? "active" : "inactive"}
      />

      {/* Timestamp */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock className="h-4 w-4" />
        <span>{new Date(result.created_at).toLocaleString()}</span>
      </div>

      {/* Actions */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="flex-col h-auto py-3 gap-1.5" onClick={() => navigate("/analyze")}>
            <RotateCcw className="h-4 w-4" />
            <span className="text-xs">Retake</span>
          </Button>
          <Button variant="outline" className="flex-col h-auto py-3 gap-1.5" onClick={() => {
            if (navigator.share) {
              navigator.share({ title: "VibeTrunk Alert", text: `Elephant emotion: ${result.emotion} (${result.confidence}%)` });
            }
          }}>
            <Share2 className="h-4 w-4" />
            <span className="text-xs">Share</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
