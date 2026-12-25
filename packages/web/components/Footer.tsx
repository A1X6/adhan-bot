import Link from 'next/link'

export function Footer() {
  return (
    <footer className="border-t border-border/50 px-6 py-8 mt-auto">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" width={20} height={20} className="rounded" />
          <span>Adhan Bot</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground/60">
          <span>Prayer times by Aladhan API</span>
          <span>&middot;</span>
          <a href="https://github.com/A1X6/adhan-bot" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-400 transition-colors">
            GitHub
          </a>
          <span>&middot;</span>
          <Link href="/privacy" className="hover:text-emerald-400 transition-colors">
            Privacy and terms
          </Link>
        </div>
      </div>
    </footer>
  )
}
