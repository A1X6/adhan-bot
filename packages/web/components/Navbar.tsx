import Link from 'next/link'
import { Button } from '@/components/ui/button'

export function Navbar() {
  return (
    <nav className="border-b border-border/50 px-6 py-3.5 flex items-center justify-between backdrop-blur-md bg-background/70 sticky top-0 z-50">
      <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" width={30} height={30} className="rounded-lg" />
        <span className="text-[15px]">Adhan Bot</span>
      </Link>

      <div className="flex items-center gap-2.5">
        <Button size="sm" className="h-8 px-4 text-xs font-medium shadow-sm shadow-emerald-500/10" asChild>
          <a href="/invite" target="_blank" rel="noopener noreferrer">
            Add to Discord
          </a>
        </Button>
        <Button variant="ghost" size="sm" className="h-8 px-4 text-xs" asChild>
          <a href="/dashboard">Dashboard</a>
        </Button>
      </div>
    </nav>
  )
}
