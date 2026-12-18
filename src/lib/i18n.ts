import type { PrayerKey, SecondaryLang } from "./types";

export interface PrayerLabels {
  urdu: string;
  en: string;
  te: string;
}

export const PRAYER_LABELS: Record<PrayerKey, PrayerLabels> = {
  fazar: { urdu: "فجر", en: "Fajr", te: "ఫజర్" },
  zohar: { urdu: "ظہر", en: "Zuhr", te: "జొహర్" },
  asar: { urdu: "عصر", en: "Asr", te: "అసర్" },
  magrib: { urdu: "مغرب", en: "Maghrib", te: "మగ్రిబ్" },
  isha: { urdu: "عشاء", en: "Isha", te: "ఇషా" },
  jumah: { urdu: "جمعه", en: "JUMU'AH", te: "జుమ్మా" },
};

export interface BoardTranslations {
  masjidName: string;
  sectName: string;
  address: string;
  monthLabel: string;
  hijriLabel: string;
  bannerTitle: string;
  colEkhamat: string;
  colAzaan: string;
  colNamaz: string;
  notifyOn: string;
  notifyOff: string;
  notifyBlocked: string;
  installApp: string;
  iosInstallHint: string;
  androidInstallHint: string;
  desktopInstallHint: string;
}

export const URDU_FIXED = {
  bismillah: "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ",
  month: "مہینہ",
  hijri: "ہجری",
  bannerTitle: "اوقاتِ الصَّلَاة",
  colEkhamat: "اقامت",
  colAzaan: "اذان",
  colNamaz: "نماز",
};

export const SECONDARY_COPY: Record<SecondaryLang, BoardTranslations> = {
  en: {
    masjidName: "MASJID-E-TAWHEED",
    sectName: "AHLE HADEES",
    address: "LABBIPET, VIJAYAWADA - 10",
    monthLabel: "Month",
    hijriLabel: "Hijri",
    bannerTitle: "NAMAZ TIMINGS",
    colEkhamat: "Iqamah",
    colAzaan: "Adhan",
    colNamaz: "Namaz",
    notifyOn: "Alerts On",
    notifyOff: "Notify Me",
    notifyBlocked: "Alerts Blocked",
    installApp: "Install App",
    iosInstallHint: "Tap Share → Add to Home Screen for app & alerts",
    androidInstallHint: "Tap ⋮ menu (top-right) → Add to Home screen / Install app",
    desktopInstallHint: "Click the Install icon in the address bar or ⋮ → Install",
  },
  te: {
    masjidName: "మస్జిద్-ఎ-తౌహీద్",
    sectName: "అహ్లె హదీస్",
    address: "లబ్బీపేట, విజయవాడ - 10",
    monthLabel: "నెల",
    hijriLabel: "హిజ్రీ",
    bannerTitle: "నమాజ్ వేళలు",
    colEkhamat: "ఇఖామత్",
    colAzaan: "అజాన్",
    colNamaz: "నమాజ్",
    notifyOn: "అలర్ట్‌లు ఆన్",
    notifyOff: "నోటిఫై చేయండి",
    notifyBlocked: "అలర్ట్‌లు బ్లాక్",
    installApp: "యాప్ ఇన్‌స్టాల్",
    iosInstallHint: "యాప్ & అలర్ట్‌ల కోసం Share → Add to Home Screen నొక్కండి",
    androidInstallHint: "పైన ⋮ మెనూ నొక్కి → Add to Home screen / Install app ఎంచుకోండి",
    desktopInstallHint: "అడ్రస్ బార్‌లోని Install ఐకాన్ లేదా ⋮ → Install నొక్కండి",
  },
};
