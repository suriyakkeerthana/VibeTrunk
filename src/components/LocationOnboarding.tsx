import { useState, useEffect } from "react";
import { MapPin, Shield, Navigation, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const ONBOARDING_KEY = "vibetrunk_location_onboarding_done";

interface LocationOnboardingProps {
  children: React.ReactNode;
}

export function LocationOnboarding({ children }: LocationOnboardingProps) {
  const [show, setShow] = useState(false);
  const [step, setStep] = useState<"intro" | "requesting" | "granted" | "denied">("intro");

  useEffect(() => {
    const done = localStorage.getItem(ONBOARDING_KEY);
    if (done) return;

    // Check if permission is already granted
    if (navigator.permissions) {
      navigator.permissions.query({ name: "geolocation" }).then((result) => {
        if (result.state === "granted") {
          localStorage.setItem(ONBOARDING_KEY, "true");
        } else {
          setShow(true);
        }
      }).catch(() => {
        setShow(true);
      });
    } else {
      setShow(true);
    }
  }, []);

  const handleEnableLocation = () => {
    setStep("requesting");
    navigator.geolocation.getCurrentPosition(
      () => {
        setStep("granted");
        localStorage.setItem(ONBOARDING_KEY, "true");
        setTimeout(() => setShow(false), 1200);
      },
      () => {
        setStep("denied");
        localStorage.setItem(ONBOARDING_KEY, "true");
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const handleSkip = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    setShow(false);
  };

  if (!show) return <>{children}</>;

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center p-6">
      {step === "intro" && (
        <div className="max-w-sm w-full flex flex-col items-center text-center gap-6 animate-in fade-in duration-300">
          {/* Illustration */}
          <div className="relative">
            <div className="h-28 w-28 rounded-full bg-primary/10 flex items-center justify-center">
              <Navigation className="h-14 w-14 text-primary" />
            </div>
            <div className="absolute -bottom-1 -right-1 h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center">
              <span className="text-2xl">🐘</span>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold">Enable Location Access</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              VibeTrunk uses your location to tag elephant sightings and send safety alerts to nearby users.
            </p>
          </div>

          {/* Benefits */}
          <div className="w-full space-y-3 text-left">
            <div className="flex items-start gap-3 rounded-lg border bg-card p-3">
              <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Accurate Sighting Reports</p>
                <p className="text-xs text-muted-foreground">Auto-tag GPS coordinates on every analysis</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg border bg-card p-3">
              <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Safety Alerts Near You</p>
                <p className="text-xs text-muted-foreground">Receive alerts when elephants are detected nearby</p>
              </div>
            </div>
          </div>

          <div className="w-full space-y-2 pt-2">
            <Button className="w-full gap-2" size="lg" onClick={handleEnableLocation}>
              Enable Location
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={handleSkip}>
              Skip for now
            </Button>
          </div>
        </div>
      )}

      {step === "requesting" && (
        <div className="flex flex-col items-center gap-4 animate-in fade-in duration-200">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Navigation className="h-8 w-8 text-primary animate-pulse" />
          </div>
          <p className="text-sm text-muted-foreground">Requesting location access...</p>
          <p className="text-xs text-muted-foreground">Please allow access in the browser prompt</p>
        </div>
      )}

      {step === "granted" && (
        <div className="flex flex-col items-center gap-4 animate-in fade-in duration-200">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <MapPin className="h-8 w-8 text-primary" />
          </div>
          <p className="text-sm font-medium text-primary">Location enabled! ✓</p>
        </div>
      )}

      {step === "denied" && (
        <div className="max-w-sm w-full flex flex-col items-center text-center gap-5 animate-in fade-in duration-200">
          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
            <MapPin className="h-8 w-8 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold">Location Denied</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              You can still use VibeTrunk by entering locations manually. To enable GPS later, update your browser's site permissions.
            </p>
          </div>
          <Button className="w-full" onClick={handleSkip}>
            Continue to App
          </Button>
        </div>
      )}
    </div>
  );
}
