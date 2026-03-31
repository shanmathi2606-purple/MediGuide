import { HeroSection } from '@/components/home/hero-section';
import { FeaturesGrid } from '@/components/home/features-grid';
import { SourcesShowcase } from '@/components/home/sources-showcase';
import { RoleSelectorCTA } from '@/components/home/role-selector-cta';

export default function HomePage() {
  return (
    <div className="-mt-16">
      <HeroSection />
      <FeaturesGrid />
      <SourcesShowcase />
      <RoleSelectorCTA />
    </div>
  );
}
