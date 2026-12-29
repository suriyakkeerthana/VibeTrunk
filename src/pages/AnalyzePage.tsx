import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Edit3, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageCapture } from "@/components/ImageCapture";
import { LocationDisplay } from "@/components/LocationDisplay";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { useToast } from "@/hooks/use-toast";
import { useLiveLocation } from "@/hooks/use-live-location";
import { analyzeElephant } from "@/lib/api";

export default function AnalyzePage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [editingLocation, setEditingLocation] = useState(false);
  const [manualLocation, setManualLocation] = useState("");
  const [useManualLocation, setUseManualLocation] = useState(false);

  const {
    gpsStatus,
    latitude,
    longitude,
    address: detectedAddress,
    retry: retryLocation,
  } = useLiveLocation({
    onUnavailable: () => setEditingLocation(true),
  });

  const displayedAddress = useManualLocation ? manualLocation.trim() : detectedAddress;

  const handleRetryPermission = () => {
    setUseManualLocation(false);
    setEditingLocation(false);
    setManualLocation("");
    retryLocation();
  };

  const runAnalysis = useCallback(async (file: File) => {
    setIsAnalyzing(true);
    try {
      const resolvedAddress = (
        editingLocation || useManualLocation ? manualLocation : displayedAddress
      ).trim();
      const fallbackMapsAddress =
        latitude != null && longitude != null
          ? `https://maps.google.com/maps?q=${latitude},${longitude}`
          : undefined;

      const result = await analyzeElephant({
        imageFile: file,
        latitude,
        longitude,
        address: resolvedAddress || fallbackMapsAddress,
        sendAlert: true,
      });
      toast({
        title: "Analysis Complete",
        description: `Detected: ${result.classification.emotion} (${result.classification.confidence}% confidence)`,
      });
      navigate(`/results/${result.analysis.id}`);
    } catch (err: any) {
      toast({
        title: "Analysis Failed",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [displayedAddress, editingLocation, latitude, longitude, manualLocation, navigate, toast, useManualLocation]);

  const handleImageSelected = useCallback((file: File, previewUrl: string) => {
    setImageFile(file);
    setImagePreview(previewUrl);
    window.setTimeout(() => {
      void runAnalysis(file);
    }, 300);
  }, [runAnalysis]);

  const handleLocationSave = () => {
    const nextManualLocation = manualLocation.trim();
    setUseManualLocation(Boolean(nextManualLocation));
    setManualLocation(nextManualLocation);
    setEditingLocation(false);
  };

  if (isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 p-4">
        <LoadingSpinner size="lg" text="Analyzing elephant emotions..." />
        <p className="text-xs text-muted-foreground text-center max-w-xs">
          Our AI is examining facial expressions and body language to determine the emotional state.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-5">
      <div>
        <h2 className="text-lg font-bold">Analyze Elephant</h2>
        <p className="text-sm text-muted-foreground">Capture or upload a photo for emotion analysis</p>
      </div>

      <ImageCapture onImageSelected={handleImageSelected} />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" />
            Location
          </h3>
          <button
            onClick={() => {
              setEditingLocation((current) => !current);
              setManualLocation(displayedAddress);
            }}
            className="text-xs text-primary font-medium flex items-center gap-1 hover:underline"
          >
            <Edit3 className="h-3 w-3" />
            Edit
          </button>
        </div>

        {editingLocation ? (
          <div className="flex gap-2">
            <Input
              value={manualLocation}
              onChange={(e) => setManualLocation(e.target.value)}
              placeholder="Enter location manually"
              className="text-sm"
            />
            <Button size="sm" onClick={handleLocationSave}>Save</Button>
          </div>
        ) : (
          <LocationDisplay
            latitude={latitude}
            longitude={longitude}
            address={displayedAddress}
            status={gpsStatus}
            onRetryPermission={handleRetryPermission}
          />
        )}
      </div>

      <div className="flex items-center gap-2 rounded-lg border bg-card p-3">
        <Send className="h-4 w-4 text-primary shrink-0" />
        <p className="text-xs text-muted-foreground">SMS alerts are sent automatically to all registered users upon detection</p>
      </div>

      <Button className="w-full" size="lg" disabled={!imageFile || isAnalyzing} onClick={() => imageFile && runAnalysis(imageFile)}>
        {!imageFile ? "Select an image first" : "Analyze Emotion"}
      </Button>
    </div>
  );
}
