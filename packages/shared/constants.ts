/** Prayer name literal type. */
export type PrayerName = (typeof PRAYERS)[number];

/** The 5 daily prayers in order. */
export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;

/** Arabic names for each prayer. */
export const ARABIC_NAMES: Record<PrayerName, string> = {
  Fajr: 'الفجر',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

export interface CalculationMethod {
  value: number;
  label: string;
}

/** Calculation method options (Aladhan API). */
export const CALCULATION_METHODS: CalculationMethod[] = [
  { value: 1, label: 'Karachi University' },
  { value: 2, label: 'ISNA (North America)' },
  { value: 3, label: 'Muslim World League' },
  { value: 4, label: 'Umm Al-Qura (Makkah)' },
  { value: 5, label: 'Egyptian General Authority' },
];

/** Default Adhan audio URLs from AlAdhan CDN. */
export const DEFAULT_ADHAN_URLS: Record<PrayerName, string> = {
  Fajr: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  Dhuhr: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
  Asr: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
  Maghrib: 'https://cdn.aladhan.com/audio/adhans/a7.mp3',
  Isha: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
};

export interface AdhanOption {
  label: string;
  value: string;
  reciter?: string;
}

/** Available Adhan audio options from AlAdhan CDN. */
export const ADHAN_OPTIONS: AdhanOption[] = [
  { label: 'Mishary Rashid Alafasy', value: 'https://cdn.aladhan.com/audio/adhans/a1.mp3', reciter: 'Mishary Rashid Alafasy' },
  { label: 'Abdul Basit', value: 'https://cdn.aladhan.com/audio/adhans/a2.mp3', reciter: 'Abdul Basit' },
  { label: 'Abu Star Al-Halabi', value: 'https://cdn.aladhan.com/audio/adhans/a3.mp3', reciter: 'Abu Star Al-Halabi' },
  { label: 'Ahmad Al Nafees', value: 'https://cdn.aladhan.com/audio/adhans/a4.mp3', reciter: 'Ahmad Al Nafees' },
  { label: 'Masjid Al-Haram (Makkah)', value: 'https://cdn.aladhan.com/audio/adhans/a5.mp3', reciter: 'Masjid Al-Haram' },
  { label: 'Masjid Al-Aqsa', value: 'https://cdn.aladhan.com/audio/adhans/a6.mp3', reciter: 'Masjid Al-Aqsa' },
  { label: 'Egyptian Style', value: 'https://cdn.aladhan.com/audio/adhans/a7.mp3', reciter: 'Egyptian Adhan' },
  { label: 'Masjid An-Nabawi (Medina)', value: 'https://cdn.aladhan.com/audio/adhans/a8.mp3', reciter: 'Masjid An-Nabawi' },
  { label: 'Turkish Style', value: 'https://cdn.aladhan.com/audio/adhans/a9.mp3', reciter: 'Turkish Adhan' },
];

export interface TimezoneOption {
  value: string;
  label: string;
  region: string;
}

/** Common IANA timezones grouped by region. */
export const COMMON_TIMEZONES: TimezoneOption[] = [
  // Africa
  { value: 'Africa/Cairo', label: 'Cairo (Egypt)', region: 'Africa' },
  { value: 'Africa/Casablanca', label: 'Casablanca (Morocco)', region: 'Africa' },
  { value: 'Africa/Algiers', label: 'Algiers (Algeria)', region: 'Africa' },
  { value: 'Africa/Tunis', label: 'Tunis (Tunisia)', region: 'Africa' },
  { value: 'Africa/Lagos', label: 'Lagos (Nigeria)', region: 'Africa' },
  { value: 'Africa/Nairobi', label: 'Nairobi (Kenya)', region: 'Africa' },
  { value: 'Africa/Khartoum', label: 'Khartoum (Sudan)', region: 'Africa' },
  // Asia
  { value: 'Asia/Riyadh', label: 'Riyadh (Saudi Arabia)', region: 'Asia' },
  { value: 'Asia/Dubai', label: 'Dubai (UAE)', region: 'Asia' },
  { value: 'Asia/Qatar', label: 'Doha (Qatar)', region: 'Asia' },
  { value: 'Asia/Kuwait', label: 'Kuwait', region: 'Asia' },
  { value: 'Asia/Muscat', label: 'Muscat (Oman)', region: 'Asia' },
  { value: 'Asia/Bahrain', label: 'Bahrain', region: 'Asia' },
  { value: 'Asia/Baghdad', label: 'Baghdad (Iraq)', region: 'Asia' },
  { value: 'Asia/Amman', label: 'Amman (Jordan)', region: 'Asia' },
  { value: 'Asia/Beirut', label: 'Beirut (Lebanon)', region: 'Asia' },
  { value: 'Asia/Jerusalem', label: 'Jerusalem (Palestine)', region: 'Asia' },
  { value: 'Asia/Tehran', label: 'Tehran (Iran)', region: 'Asia' },
  { value: 'Asia/Kabul', label: 'Kabul (Afghanistan)', region: 'Asia' },
  { value: 'Asia/Karachi', label: 'Karachi (Pakistan)', region: 'Asia' },
  { value: 'Asia/Kolkata', label: 'Kolkata (India)', region: 'Asia' },
  { value: 'Asia/Colombo', label: 'Colombo (Sri Lanka)', region: 'Asia' },
  { value: 'Asia/Dhaka', label: 'Dhaka (Bangladesh)', region: 'Asia' },
  { value: 'Asia/Jakarta', label: 'Jakarta (Indonesia)', region: 'Asia' },
  { value: 'Asia/Kuala_Lumpur', label: 'Kuala Lumpur (Malaysia)', region: 'Asia' },
  { value: 'Asia/Singapore', label: 'Singapore', region: 'Asia' },
  { value: 'Asia/Brunei', label: 'Brunei', region: 'Asia' },
  { value: 'Asia/Manila', label: 'Manila (Philippines)', region: 'Asia' },
  { value: 'Asia/Tashkent', label: 'Tashkent (Uzbekistan)', region: 'Asia' },
  { value: 'Asia/Baku', label: 'Baku (Azerbaijan)', region: 'Asia' },
  // Europe
  { value: 'Europe/Istanbul', label: 'Istanbul (Turkey)', region: 'Europe' },
  { value: 'Europe/London', label: 'London (UK)', region: 'Europe' },
  { value: 'Europe/Berlin', label: 'Berlin (Germany)', region: 'Europe' },
  { value: 'Europe/Paris', label: 'Paris (France)', region: 'Europe' },
  { value: 'Europe/Sarajevo', label: 'Sarajevo (Bosnia)', region: 'Europe' },
  { value: 'Europe/Moscow', label: 'Moscow (Russia)', region: 'Europe' },
  // Americas
  { value: 'America/New_York', label: 'New York (US East)', region: 'Americas' },
  { value: 'America/Chicago', label: 'Chicago (US Central)', region: 'Americas' },
  { value: 'America/Denver', label: 'Denver (US Mountain)', region: 'Americas' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (US West)', region: 'Americas' },
  { value: 'America/Toronto', label: 'Toronto (Canada)', region: 'Americas' },
  { value: 'America/Sao_Paulo', label: 'Sao Paulo (Brazil)', region: 'Americas' },
  // Oceania
  { value: 'Australia/Sydney', label: 'Sydney (Australia)', region: 'Oceania' },
  { value: 'Pacific/Auckland', label: 'Auckland (New Zealand)', region: 'Oceania' },
];

/** Get unique timezone regions for grouping. */
export const TIMEZONE_REGIONS = [...new Set(COMMON_TIMEZONES.map(tz => tz.region))];
