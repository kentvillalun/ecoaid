import { SkipInApp } from "@/components/landing/SkipInApp";
import { LandingNav } from "@/components/landing/LandingNav";
import { Hero } from "@/components/landing/Hero";
import { AppScreens } from "@/components/landing/AppScreens";
import { Tagline } from "@/components/landing/Tagline";
import { VideoCard } from "@/components/landing/VideoCard";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Sides } from "@/components/landing/Sides";
import { Recognition } from "@/components/landing/Recognition";
import { Faq } from "@/components/landing/Faq";
import { PartnerCard } from "@/components/landing/PartnerCard";
import { ClosingCard } from "@/components/landing/ClosingCard";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { HERO_TEXT } from "@/lib/landingContent";

export const metadata = {
  title: "Ecoaid – Basura mo, May halaga",
  description: HERO_TEXT,
};

export default function LandingPage() {
  return (
    <div className="light-only bg-bg text-text-primary font-(family-name:--font-geist-sans)">
      <SkipInApp />
      <LandingNav />
      <main>
        <div className="gradient-hero">
          <Hero />
          <AppScreens />
        </div>
        <Tagline />
        <VideoCard />
        <HowItWorks />
        <Sides />
        <Recognition />
        <Faq />
        <PartnerCard />
        <ClosingCard />
      </main>
      <LandingFooter />
    </div>
  );
}
