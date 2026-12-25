import { Volume2, BookOpen, Settings, Users, Clock, Bell, MessageSquare, Sparkles } from 'lucide-react'

const features = [
  {
    icon: Volume2,
    title: 'Voice Channel Adhan',
    description: 'Bot joins every occupied voice channel at prayer time and plays the call to prayer automatically.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: BookOpen,
    title: 'Daily Quran Readings',
    description: 'Complete the entire Quran in a year — different verses at each prayer with Arabic tafsir.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Bell,
    title: 'Personal DM Alerts',
    description: 'Get prayer time notifications sent directly to your Discord DMs with your own location.',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Users,
    title: '9 Famous Reciters',
    description: 'Mishary Alafasy, Abdul Basit, Masjid Al-Haram, Masjid An-Nabawi, and more.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Clock,
    title: 'Accurate Times',
    description: 'Powered by 5 calculation methods — Umm Al-Qura, Egyptian, ISNA, MWL, and Karachi.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Settings,
    title: 'Web Dashboard',
    description: 'Configure everything from the browser — no commands needed. Changes sync in minutes.',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
]

export function FeaturesSection() {
  return (
    <section className="px-6 py-24 max-w-5xl mx-auto">
      <div className="text-center mb-16">
        <p className="text-emerald-400 text-sm font-medium tracking-wider uppercase mb-3">Features</p>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
          Everything your server needs
        </h2>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Set up once — the bot handles the rest. Prayer times adjust daily, Quran readings progress automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="group relative rounded-xl border border-border/50 bg-card/50 p-6 transition-all duration-300 hover:border-emerald-500/30 hover:bg-card/80"
          >
            <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg ${feature.bg} mb-4`}>
              <feature.icon className={`h-5 w-5 ${feature.color}`} />
            </div>
            <h3 className="font-semibold mb-2 text-[15px]">{feature.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
