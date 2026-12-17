export type PrayerKey =
  | "fazar"
  | "zohar"
  | "asar"
  | "magrib"
  | "isha"
  | "jumah";

export type SecondaryLang = "en" | "te";

export interface PrayerTiming {
  azaan: string;   // e.g. "04:55 AM"
  ekhamat: string; // e.g. "05:15 AM"
}

export type PrayersMap = Record<PrayerKey, PrayerTiming>;

export interface TimingsData {
  hijriMonthArabic: string;
  hijriYear: string;
  prayers: PrayersMap;
  updatedAt: string;
}

export interface StoredPushSubscription {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  createdAt: string;
}

export const PRAYER_KEYS: PrayerKey[] = [
  "fazar",
  "zohar",
  "asar",
  "magrib",
  "isha",
  "jumah",
];

export const DEFAULT_TIMINGS: TimingsData = {
  hijriMonthArabic: "جُمَادَى الْأُولٰى",
  hijriYear: "1448",
  prayers: {
    fazar: { azaan: "04:55 AM", ekhamat: "05:15 AM" },
    zohar: { azaan: "01:00 PM", ekhamat: "01:15 PM" },
    asar: { azaan: "03:45 PM", ekhamat: "04:00 PM" },
    magrib: { azaan: "05:41 PM", ekhamat: "05:47 PM" },
    isha: { azaan: "08:15 PM", ekhamat: "08:30 PM" },
    jumah: { azaan: "12:30 PM", ekhamat: "01:00 PM" },
  },
  updatedAt: new Date(0).toISOString(),
};

export const HIJRI_MONTHS: { arabic: string; en: string; te: string }[] = [
  { arabic: "مُحَرَّم", en: "Muharram", te: "మొహర్రం" },
  { arabic: "صَفَر", en: "Safar", te: "సఫర్" },
  { arabic: "رَبِيعُ الْأَوَّل", en: "Rabi al-Awwal", te: "రబీ ఉల్ అవ్వల్" },
  { arabic: "رَبِيعُ الثَّانِي", en: "Rabi al-Thani", te: "రబీ ఉస్ సానీ" },
  { arabic: "جُمَادَى الْأُولٰى", en: "Jumada al-Ula", te: "జుమాదా అల్-ఊలా" },
  { arabic: "جُمَادَى الثَّانِيَة", en: "Jumada al-Thaniya", te: "జుమాదా అస్-సానియా" },
  { arabic: "رَجَب", en: "Rajab", te: "రజబ్" },
  { arabic: "شَعْبَان", en: "Sha'ban", te: "షాబాన్" },
  { arabic: "رَمَضَان", en: "Ramadan", te: "రంజాన్" },
  { arabic: "شَوَّال", en: "Shawwal", te: "షవ్వాల్" },
  { arabic: "ذُو الْقَعْدَة", en: "Dhul Qa'dah", te: "జుల్ ఖఅదా" },
  { arabic: "ذُو الْحِجَّة", en: "Dhul Hijjah", te: "జుల్ హిజ్జా" },
];

const TIME_12H_REGEX = /^(0[1-9]|1[0-2]):([0-5][0-9])\s(AM|PM)$/;

export function isValid12hTime(value: string): boolean {
  return TIME_12H_REGEX.test(value.trim());
}

export function normalize12hTime(value: string): string | null {
  const cleaned = value.trim().toUpperCase().replace(/\s+/g, " ");
  const match = cleaned.match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/);
  if (!match) return null;
  const hourNum = Number(match[1]);
  const minStr = match[2];
  const minNum = Number(minStr);
  const period = match[3];
  if (hourNum < 1 || hourNum > 12 || minNum < 0 || minNum > 59) return null;
  const hourStr = String(hourNum).padStart(2, "0");
  return `${hourStr}:${minStr} ${period}`;
}

export function to24hTime(time12: string): string {
  const norm = normalize12hTime(time12);
  if (!norm) return "05:00";
  const [hm, period] = norm.split(" ");
  let [h, m] = hm.split(":").map(Number);
  if (period === "AM") {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function from24hTime(time24: string): string {
  const match = time24.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return "05:00 AM";
  let h = Number(match[1]);
  const m = match[2];
  const period = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${String(h).padStart(2, "0")}:${m} ${period}`;
}
