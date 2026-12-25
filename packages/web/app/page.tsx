import { Navbar } from '@/components/Navbar'
import { HeroSection } from '@/components/landing/HeroSection'
import { FeaturesSection } from '@/components/landing/FeaturesSection'
import { DemoPreview } from '@/components/landing/DemoPreview'
import { InviteCTA } from '@/components/landing/InviteCTA'
import { Footer } from '@/components/Footer'

/** The same for everyone, so a CDN can keep it. */
export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <DemoPreview />
      <InviteCTA />
      <Footer />
    </div>
  )
}
