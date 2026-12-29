import { Outlet } from "react-router-dom";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { BottomNavigation } from "@/components/BottomNavigation";
import { HamburgerMenu } from "@/components/HamburgerMenu";
import { LocationOnboarding } from "@/components/LocationOnboarding";

export function AppLayout() {
  return (
    <LocationOnboarding>
      <div className="flex min-h-screen flex-col bg-background">
        <OfflineIndicator />
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-card px-4">
          <HamburgerMenu />
          <h1 className="text-lg font-bold text-primary">🐘 VibeTrunk</h1>
          <div className="w-10" /> {/* spacer */}
        </header>

        {/* Page content */}
        <main className="flex-1 pb-20">
          <Outlet />
        </main>

        <BottomNavigation />
      </div>
    </LocationOnboarding>
  );
}
