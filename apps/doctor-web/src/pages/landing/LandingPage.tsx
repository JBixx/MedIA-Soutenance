import { LandingNavbar, Footer } from '@/components/layout';
import {
  HeroSection,
  FeaturesSection,
  ServicesSection,
  HowItWorksSection,
  PricingSection,
  StatsSection,
  TestimonialsSection,
  CTASection,
} from '@/pages/landing/sections';

export function LandingPage() {
  return (
    <div className="scroll-smooth overflow-x-hidden">
      <LandingNavbar />
      <main>
        <HeroSection />
        <FeaturesSection />
        <ServicesSection />
        <HowItWorksSection />
        <PricingSection />
        <StatsSection />
        <TestimonialsSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
