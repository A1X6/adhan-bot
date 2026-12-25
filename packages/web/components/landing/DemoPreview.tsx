export function DemoPreview() {
  return (
    <section className="px-6 py-24 max-w-4xl mx-auto">
      <div className="text-center mb-14">
        <p className="text-emerald-400 text-sm font-medium tracking-wider uppercase mb-3">Preview</p>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
          See it in action
        </h2>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Here&apos;s what your server members see when prayer time arrives.
        </p>
      </div>

      {/* Mock Discord messages */}
      <div className="max-w-xl mx-auto space-y-3">
        {/* ── Message 1: Main prayer alert ────────────────────────────── */}
        <div className="bg-[#313338] rounded-lg p-5 border border-[#3f4147]/50 shadow-2xl shadow-black/30">
          {/* @here mention */}
          <div className="mb-2">
            <span className="bg-[#f0b132]/15 text-[#f0b132] px-0.5 rounded text-sm">@here</span>
          </div>

          {/* Bot header */}
          <div className="flex items-center gap-2 mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Adhan Bot"
              width={40}
              height={40}
              className="rounded-full shrink-0"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-medium text-[#f2f3f5] hover:underline cursor-pointer">Adhan Bot</span>
              <span className="bg-[#5865f2] text-[10px] text-white px-1 py-0.5 rounded font-medium leading-none">
                BOT
              </span>
            </div>
            <span className="text-xs text-[#949ba4] ml-1">Today at 12:01</span>
          </div>

          {/* Main Embed */}
          <div className="ml-12">
            <div className="border-l-4 border-emerald-500 bg-[#2b2d31] rounded-r-lg overflow-hidden max-w-md">
              <div className="p-4">
                {/* Title */}
                <div className="text-white font-semibold text-base mb-1">
                  🕌&ensp;حان وقت صلاة الظهر&ensp;🕌
                </div>
                <div className="text-[#dcddde] text-sm mb-4">
                  It&apos;s time for <strong>Dhuhr</strong> prayer
                </div>

                {/* Surah field */}
                <div className="mb-3">
                  <div className="text-xs font-semibold text-[#dcddde] mb-1">
                    📖&ensp;سورة يونس — Yunus (Jonah)
                  </div>
                  <div className="text-xs text-[#949ba4] italic mb-2">
                    Meccan · Verses 10:3-6 · Juz 11
                  </div>
                  <p className="text-[#b5bac1] text-xs leading-relaxed text-right" dir="rtl">
                    ﴿إِنَّ رَبَّكُمُ اللَّهُ الَّذِي خَلَقَ السَّمَاوَاتِ وَالْأَرْضَ فِي سِتَّةِ أَيَّامٍ ثُمَّ اسْتَوَىٰ عَلَى الْعَرْشِ﴾
                  </p>
                </div>

                {/* Translation field */}
                <div className="mb-3">
                  <div className="text-xs font-semibold text-[#dcddde] mb-1">
                    Translation (Saheeh International)
                  </div>
                  <p className="text-[#949ba4] text-xs italic leading-relaxed">
                    Indeed, your Lord is Allah, who created the heavens and the earth in six days and then established Himself above the Throne...
                  </p>
                </div>

                {/* About field */}
                <div>
                  <div className="text-xs font-semibold text-[#dcddde] mb-1">
                    📚 About this Surah
                  </div>
                  <p className="text-[#949ba4] text-xs leading-relaxed">
                    Prophet Yunus&apos;s story, God&apos;s signs in creation, patience in delivering the message of truth.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-2 border-t border-[#3f4147]/30">
                <p className="text-[10px] text-[#949ba4]">
                  Cairo, Egypt · Day 83/365 · 22.7% of the Quran · Adhan Bot
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Message 2: Tafsir follow-up ─────────────────────────────── */}
        <div className="bg-[#313338] rounded-lg p-5 border border-[#3f4147]/50 shadow-2xl shadow-black/30">
          {/* Bot header */}
          <div className="flex items-center gap-2 mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Adhan Bot"
              width={40}
              height={40}
              className="rounded-full shrink-0"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-medium text-[#f2f3f5] hover:underline cursor-pointer">Adhan Bot</span>
              <span className="bg-[#5865f2] text-[10px] text-white px-1 py-0.5 rounded font-medium leading-none">
                BOT
              </span>
            </div>
            <span className="text-xs text-[#949ba4] ml-1">Today at 12:01</span>
          </div>

          {/* Tafsir Embed */}
          <div className="ml-12">
            <div className="border-l-4 border-[#3d6b1e] bg-[#2b2d31] rounded-r-lg overflow-hidden max-w-md">
              <div className="p-4">
                {/* Title */}
                <div className="text-white font-semibold text-sm mb-3">
                  📜 تفسير ابن كثير
                </div>

                {/* Tafsir content in Arabic */}
                <p className="text-[#b5bac1] text-xs leading-[1.8] text-right" dir="rtl">
                  يخبر تعالى أنه رب العالمين وأنه خلق السماوات والأرض في ستة أيام وأن عرشه كان على الماء قبل ذلك كما قال البخاري... ثم استوى على العرش أي ارتفع وعلا كما قال مجاهد وغيره من السلف...
                </p>
              </div>

              {/* Footer */}
              <div className="px-4 py-2 border-t border-[#3f4147]/30">
                <p className="text-[10px] text-[#949ba4]">
                  Verses 10:3-6 · Yunus · Adhan Bot
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
