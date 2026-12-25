import type { Metadata } from 'next'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'Privacy and terms — Adhan Bot',
  description: 'What Adhan Bot stores, why, and how to have it deleted.',
}

/** The same for everyone, so a CDN can keep it for this many seconds. */
export const revalidate = 300

const sections = [
  {
    title: 'What is stored about a server',
    text: [
      "The server's id, name and icon, the city, country, timezone and calculation method that were set for it, the channel for alerts, the chosen reciters, and the Discord id of the person who saved the settings on the dashboard.",
    ],
  },
  {
    title: 'What is stored about a person',
    text: [
      'If you turn on private messages: your Discord id and the city, country, timezone and calculation method you chose.',
      'If you sign in to the dashboard: your Discord id, username and picture, and which servers you manage. The bot never asks for your email address, and it cannot read messages.',
      'One cookie keeps you signed in for up to seven days. There are no advertising or tracking cookies.',
    ],
  },
  {
    title: 'Who else is involved',
    text: [
      'Prayer times come from the AlAdhan service, which is asked about the city, never about you. The Quran texts come from AlQuran Cloud and Quran.com. Messages are delivered by Discord. The site is protected by Cloudflare. Nothing is sold or shared for advertising.',
    ],
  },
  {
    title: 'How to have it deleted',
    text: [
      "Remove the bot from a server and that server's settings are deleted at once. Private messages stop with /adhan-dm disable. To have everything about you deleted, write to us through the contact form at a1x6.dev.",
      'What was sent at which prayer is kept for a week, and copies in backups for up to 60 days.',
    ],
  },
  {
    title: 'Terms',
    text: [
      "Adhan Bot is free and comes without a guarantee. Prayer times are calculated and can differ from your local mosque, so follow your mosque when they differ. Please don't use the bot to disturb people or against Discord's rules; the bot can be taken out of a server that does.",
    ],
  },
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 px-6 py-16 max-w-2xl mx-auto w-full">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Privacy and terms</h1>
        <p className="text-sm text-muted-foreground mb-10">In force since 25 December 2026</p>
        {sections.map(({ title, text }) => (
          <section key={title} className="mb-8">
            <h2 className="text-lg font-semibold mb-2">{title}</h2>
            {text.map((paragraph) => (
              <p key={paragraph} className="text-sm text-muted-foreground leading-relaxed mb-3">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </main>
      <Footer />
    </div>
  )
}
