import { LandingNavbar } from '@/components/layout';
import { HeroSection, LandingFooter } from '@/pages/landing/sections';

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white">
      <LandingNavbar />
      <main className="flex-1">
        <HeroSection />
      </main>
      <LandingFooter />
    </div>
  );
}
