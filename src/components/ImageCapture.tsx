import { useState, useRef, useCallback } from "react";
import { Camera, Upload, RotateCw, X, SwitchCamera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageCaptureProps {
  onImageSelected: (file: File, previewUrl: string) => void;
  className?: string;
}

export function ImageCapture({ onImageSelected, className }: ImageCaptureProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [mode, setMode] = useState<"choose" | "preview">("choose");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      setPreview(url);
      setMode("preview");
      onImageSelected(file, url);
    },
    [onImageSelected]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) handleFile(file);
  };

  const clearImage = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setMode("choose");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  if (mode === "preview" && preview) {
    return (
      <div className={cn("relative rounded-xl overflow-hidden border bg-card", className)}>
        <img src={preview} alt="Captured elephant" className="w-full aspect-[4/3] object-cover" />
        <div className="absolute top-3 right-3 flex gap-2">
          <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full bg-card/80 backdrop-blur-sm" onClick={clearImage}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {/* Camera capture */}
      <button
        onClick={() => cameraInputRef.current?.click()}
        className="w-full flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 p-8 transition-colors hover:border-primary/50 hover:bg-primary/10 active:scale-[0.98]"
      >
        <div className="rounded-full bg-primary/10 p-4">
          <Camera className="h-8 w-8 text-primary" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-sm">Take a Photo</p>
          <p className="text-xs text-muted-foreground mt-0.5">Use your camera to capture an elephant</p>
        </div>
      </button>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <div className="flex-1 h-px bg-border" />
        <span>or</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      {/* File upload */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        onClick={() => fileInputRef.current?.click()}
        className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-6 cursor-pointer transition-colors hover:border-muted-foreground/40 hover:bg-muted/50"
      >
        <Upload className="h-6 w-6 text-muted-foreground" />
        <div className="text-center">
          <p className="text-sm font-medium">Upload Image</p>
          <p className="text-xs text-muted-foreground">Drag & drop or tap to browse</p>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
