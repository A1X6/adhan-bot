import { Button } from '@/components/ui/button'

export function InviteCTA() {
  return (
    <section className="relative px-6 py-24 text-center overflow-hidden">
      <div className="absolute inset-0 islamic-pattern pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[250px] bg-emerald-500/[0.06] rounded-full blur-[100px] pointer-events-none" />

      <div className="relative z-10 max-w-lg mx-auto">
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
          Ready to hear the Adhan?
        </h2>
        <p className="text-muted-foreground mb-10 leading-relaxed">
          Add the bot to your server in seconds. Configure your city and timezone,
          and the bot handles everything else — for free.
        </p>
        <Button size="lg" className="h-12 px-8 text-base font-semibold shadow-lg shadow-emerald-500/20" asChild>
          <a href="/invite" target="_blank" rel="noopener noreferrer">
            Add to Discord — It&apos;s Free
          </a>
        </Button>
      </div>
    </section>
  )
}
