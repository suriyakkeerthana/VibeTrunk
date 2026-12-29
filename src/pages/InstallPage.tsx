import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Smartphone, Wifi, WifiOff, Battery, Bell, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPage() {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    // Detect iOS
    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setDeferredPrompt(null);
  };

  const features = [
    { icon: WifiOff, label: "Works Offline", desc: "Analyze even without internet" },
    { icon: Bell, label: "Push Alerts", desc: "Get real-time safety notifications" },
    { icon: Battery, label: "Lightweight", desc: "Uses minimal storage and battery" },
    { icon: Smartphone, label: "Home Screen", desc: "Launch like a native app" },
  ];

  if (isInstalled) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <CheckCircle2 className="h-16 w-16 text-primary mb-4" />
        <h2 className="text-xl font-bold mb-2">Already Installed!</h2>
        <p className="text-sm text-muted-foreground mb-6">VibeTrunk is installed on your device.</p>
        <Button onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-md mx-auto">
      <div className="text-center pt-6">
        <span className="text-6xl block mb-4">🐘</span>
        <h1 className="text-2xl font-bold">Install VibeTrunk</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Add VibeTrunk to your home screen for the best experience
        </p>
      </div>

      {/* Features grid */}
      <div className="grid grid-cols-2 gap-3">
        {features.map(({ icon: Icon, label, desc }) => (
          <Card key={label}>
            <CardContent className="p-3 text-center space-y-1.5">
              <Icon className="h-6 w-6 text-primary mx-auto" />
              <p className="text-sm font-semibold">{label}</p>
              <p className="text-[10px] text-muted-foreground">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Install action */}
      {deferredPrompt ? (
        <Button onClick={handleInstall} className="w-full" size="lg">
          <Download className="h-4 w-4 mr-2" />
          Install VibeTrunk
        </Button>
      ) : isIOS ? (
        <Card>
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-semibold">Install on iOS</p>
            <ol className="text-xs text-muted-foreground space-y-1.5 list-decimal pl-4">
              <li>Tap the <strong>Share</strong> button in Safari <span className="inline-block">⬆️</span></li>
              <li>Scroll down and tap <strong>"Add to Home Screen"</strong></li>
              <li>Tap <strong>"Add"</strong> to confirm</li>
            </ol>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground text-center">
              Open this page in Chrome or Safari to install the app.
            </p>
          </CardContent>
        </Card>
      )}

      <button
        onClick={() => navigate("/dashboard")}
        className="block w-full text-center text-sm text-muted-foreground hover:underline"
      >
        Skip for now
      </button>
    </div>
  );
}
