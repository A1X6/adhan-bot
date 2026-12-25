import { Button } from '@/components/ui/button'

export function HeroSection() {
  return (
    <section className="relative flex flex-col items-center justify-center px-6 pt-28 pb-24 sm:pt-36 sm:pb-32 text-center overflow-hidden">
      {/* Background layers */}
      <div className="absolute inset-0 islamic-pattern pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-48 mosque-silhouette pointer-events-none" />

      {/* Radial glow */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-emerald-500/[0.07] rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-40 left-1/2 -translate-x-1/2 w-[300px] h-[200px] bg-emerald-400/[0.05] rounded-full blur-[60px] pointer-events-none" />

      <div className="relative z-10 max-w-3xl">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400 border border-emerald-500/20 bg-emerald-500/[0.08] rounded-full px-4 py-1.5 mb-8 backdrop-blur-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Free &amp; Open Source
        </div>

        {/* Heading */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-[1.1]">
          Prayer Times in Your{' '}
          <span className="text-gradient">Discord Server</span>
        </h1>

        {/* Subheading */}
        <p className="text-muted-foreground text-base sm:text-lg max-w-xl mx-auto mb-10 leading-relaxed">
          Adhan Bot joins your voice channels at prayer time, plays the call to prayer,
          and sends daily Quran readings — all automatically.
        </p>

        {/* CTAs */}
        <div className="flex gap-3 flex-wrap justify-center">
          <Button size="lg" className="h-12 px-8 text-base font-semibold shadow-lg shadow-emerald-500/20" asChild>
            <a href="/invite" target="_blank" rel="noopener noreferrer">
              Add to Discord
            </a>
          </Button>
          <Button variant="outline" size="lg" className="h-12 px-8 text-base border-border/60" asChild>
            <a href="/dashboard">Sign in to Configure</a>
          </Button>
        </div>

        {/* Social proof */}
        <p className="text-xs text-muted-foreground/60 mt-8">
          Supports 40+ timezones &middot; 9 reciters &middot; 5 calculation methods
        </p>
      </div>
    </section>
  )
}
