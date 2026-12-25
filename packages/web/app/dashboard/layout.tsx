import { auth, signOut } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { avatarAddress } from '@/lib/avatar'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Plus, LogOut, LayoutDashboard, Bell, ChevronDown } from 'lucide-react'
import { Footer } from '@/components/Footer'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session) redirect('/signin')
  const avatarUrl = avatarAddress(session.user, 64)

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="border-b border-border/50 px-6 py-3 flex items-center justify-between backdrop-blur-md bg-background/70 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt=""
              width={28}
              height={28}
              className="rounded-lg"
            />
            <span className="text-[15px]">Adhan Bot</span>
          </Link>
          <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex h-8 px-3 text-xs border-border/50">
            <a href="/invite" target="_blank" rel="noopener noreferrer">
              <Plus className="h-3 w-3 mr-1.5" />
              Add to Server
            </a>
          </Button>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 hover:opacity-80 transition-opacity outline-none">
              <Avatar className="h-7 w-7 ring-1 ring-border/50">
                <AvatarImage src={avatarUrl} alt={session.user.username} />
                <AvatarFallback className="text-xs">{session.user.username.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground hidden sm:inline">{session.user.username}</span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem asChild>
              <Link href="/dashboard" className="cursor-pointer">
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Your Servers
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/dashboard/personal" className="cursor-pointer">
                <Bell className="h-4 w-4 mr-2" />
                Personal Notifications
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <form
                action={async () => {
                  'use server'
                  await signOut({ redirectTo: '/' })
                }}
                className="w-full"
              >
                <button type="submit" className="flex w-full items-center cursor-pointer">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>

      <main className="flex-1 px-4 sm:px-6 py-8 max-w-5xl mx-auto w-full">
        {children}
      </main>

      <Footer />
    </div>
  )
}
