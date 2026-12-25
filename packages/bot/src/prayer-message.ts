import { EmbedBuilder } from 'discord.js';
import { ARABIC_NAMES } from '@adhan/shared';
import type { PrayerName } from '@adhan/shared';
import type { Place } from '@adhan/shared/settings';
import type { Reading } from './reading';

const FIELD_LIMIT = 1024;
const TAFSIR_LIMIT = 3900; // Discord allows 4096 letters in a description
const GREEN = 0x1b7a4e;
const DARK_GREEN = 0x2d5016;

const FALLBACK_VERSE =
  '*إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا*\n*Indeed, prayer has been decreed upon the believers at specified times.* (4:103)';

function shorten(text: string, limit: number): string {
  return text.length <= limit ? text : `${text.slice(0, limit - 3)}...`;
}

/** Cuts at the end of a sentence, or else between two words. */
export function splitText(text: string, limit: number): string[] {
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > limit) {
    const sentence = rest.lastIndexOf('. ', limit - 1);
    const cut = sentence > limit * 0.4 ? sentence : rest.lastIndexOf(' ', limit - 1);
    const end = cut > 0 ? cut + 1 : limit;
    parts.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trim();
  }
  return rest === '' ? parts : [...parts, rest];
}

function explanation({ verses, range, surah }: Reading): EmbedBuilder[] {
  const parts = splitText(verses.map((verse) => verse.tafsir).filter(Boolean).join('\n\n'), TAFSIR_LIMIT);
  return parts.map((part, index) => {
    const page = parts.length > 1 ? ` (${index + 1}/${parts.length})` : '';
    const embed = new EmbedBuilder().setColor(DARK_GREEN).setTitle(`📜 تفسير ابن كثير${page}`).setDescription(part);
    return index === parts.length - 1 ? embed.setFooter({ text: `Verses ${range} · ${surah.englishName} · Adhan Bot` }) : embed;
  });
}

/** What goes out at a prayer: the call with the reading, then its explanation. One embed per message. */
export function prayerMessage(prayer: PrayerName, { city, country }: Place, reading: Reading | null): EmbedBuilder[] {
  const call = new EmbedBuilder()
    .setTitle(`🕌  حان وقت صلاة ${ARABIC_NAMES[prayer]}  🕌`)
    .setDescription(`It's time for **${prayer}** prayer`)
    .setColor(GREEN)
    .setTimestamp();

  if (reading === null) {
    return [call.addFields({ name: '📖 Quran', value: FALLBACK_VERSE }).setFooter({ text: `${city}, ${country} · Adhan Bot` })];
  }

  const { verses, surah, range, dayOfYear, daysInYear, percentOfQuran } = reading;
  const juz = verses[0] ? ` · Juz ${verses[0].juz}` : '';
  const arabic = verses.map((verse) => `﴿${verse.arabic}﴾`).join(' ');
  const english = verses.map((verse) => verse.english).join(' ');
  call
    .addFields(
      {
        name: `📖  سورة ${surah.arabicName} — ${surah.englishName} (${surah.meaning})`,
        value: shorten(`*${surah.revealed} · Verses ${range}${juz}*\n\n${arabic}`, FIELD_LIMIT),
      },
      { name: 'Translation (Saheeh International)', value: shorten(`*${english}*`, FIELD_LIMIT) },
      { name: '📚 About this Surah', value: shorten(surah.theme, FIELD_LIMIT) },
    )
    .setFooter({ text: `${city}, ${country} · Day ${dayOfYear}/${daysInYear} · ${percentOfQuran}% of the Quran · Adhan Bot` });
  return [call, ...explanation(reading)];
}
