import { ScrollVideo } from '@/components/home/scroll-video';
import { HeroSection } from '@/components/home/hero-section';
import { FeaturesGrid } from '@/components/home/features-grid';
import { SourcesShowcase } from '@/components/home/sources-showcase';
import { RoleSelectorCTA } from '@/components/home/role-selector-cta';
import { ScrollProgress } from '@/components/home/scroll-progress';

export default function HomePage() {
  return (
    <div className="-mt-16">
      {/* Video scroll section */}
      <div className="relative">
        <ScrollVideo />
        <HeroSection />
      </div>

      {/* Content sections */}
      <FeaturesGrid />
      <SourcesShowcase />
      <RoleSelectorCTA />
      <ScrollProgress />
    </div>
  );
}
