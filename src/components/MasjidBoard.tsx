"use client";

import { useEffect, useMemo, useState } from "react";
import { PRAYER_LABELS, SECONDARY_COPY, URDU_FIXED } from "@/lib/i18n";
import {
  PRAYER_KEYS,
  type PrayerKey,
  type SecondaryLang,
  type TimingsData,
} from "@/lib/types";
import {
  BottomArabesqueCorner,
  CalendarGlyph,
  ClockGlyph,
  CornerMinaretLantern,
  MasjidBadgeGlyph,
  MosqueSilhouette,
  PrayerIcon,
} from "./PosterArtwork";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __mtInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function parseMinutesSinceMidnight(time12: string): number | null {
  const m = time12.trim().match(/^(\d{1,2}):(\d{2})\s?(AM|PM)$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const period = m[3].toUpperCase();
  if (period === "AM") {
    if (h === 12) h = 0;
  } else if (h !== 12) {
    h += 12;
  }
  return h * 60 + min;
}

function splitTimeAndPeriod(value: string): { time: string; period: string } {
  const parts = value.trim().split(/\s+/);
  return {
    time: parts[0] || value,
    period: parts[1] || "",
  };
}

function TimePill({ value, highlight }: { value: string; highlight: boolean }) {
  const { time, period } = splitTimeAndPeriod(value);
  return (
    <div
      className={`gold-pill-shadow flex h-full w-full items-center justify-center gap-0.5 rounded-full border-[1.5px] bg-gradient-to-b from-[#fffef7] via-[#fbf2d8] to-[#f2e2b3] px-1 py-0.5 sm:gap-1 sm:px-1.5 ${
        highlight ? "border-[#f6d970] ring-1 ring-[#f6d970]/60" : "border-[#caa238]"
      }`}
    >
      <span className="font-sans-ui text-[clamp(0.82rem,min(4vw,2.3vh),1.32rem)] font-extrabold leading-none tracking-tight text-[#082c1d] tabular-nums">
        {time}
      </span>
      {period && (
        <span className="font-sans-ui text-[clamp(0.48rem,min(2.2vw,1.1vh),0.7rem)] font-extrabold leading-none text-[#781118]">
          {period}
        </span>
      )}
    </div>
  );
}

export default function MasjidBoard({
  initialTimings,
  vapidPublicKey,
}: {
  initialTimings: TimingsData;
  vapidPublicKey: string;
}) {
  const [timings, setTimings] = useState<TimingsData>(initialTimings);
  const [lang, setLang] = useState<SecondaryLang>("en");
  const [pushState, setPushState] = useState<
    "idle" | "subscribed" | "blocked" | "busy" | "unsupported"
  >("idle");
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nowMinutes, setNowMinutes] = useState<number | null>(null);
  const [isFriday, setIsFriday] = useState(false);

  const copy = SECONDARY_COPY[lang];

  // Hydrate saved language preference + clock for next-prayer highlight
  useEffect(() => {
    const saved = window.localStorage.getItem("mt_lang");
    if (saved === "en" || saved === "te") {
      setLang(saved);
    }

    const updateClock = () => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
      setIsFriday(now.getDay() === 5);
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Poll fresh timings periodically & on focus so changes appear quickly
  useEffect(() => {
    const refresh = async () => {
      try {
        const res = await fetch("/api/timings", { cache: "no-store" });
        if (res.ok) {
          const fresh = (await res.json()) as TimingsData;
          setTimings(fresh);
        }
      } catch {
        // Offline: keep cached timings
      }
    };
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    const interval = window.setInterval(refresh, 5 * 60 * 1000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(interval);
    };
  }, []);

  // Register Service Worker, check existing Push subscription & PWA install prompt
  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error iOS Safari standalone property
      Boolean(window.navigator.standalone);
    setIsStandalone(standalone);

    if (window.__mtInstallPrompt) {
      setInstallPrompt(window.__mtInstallPrompt);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__mtInstallPrompt = promptEvent;
      setInstallPrompt(promptEvent);
    };
    const onAppInstalled = () => {
      window.__mtInstallPrompt = null;
      setInstallPrompt(null);
      setIsStandalone(true);
      showToast("App installed on your home screen!");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    if (!("serviceWorker" in navigator)) {
      setPushState("unsupported");
      return () => {
        window.removeEventListener("beforeinstallprompt", onBeforeInstall);
        window.removeEventListener("appinstalled", onAppInstalled);
      };
    }

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(async (reg) => {
        if (!("PushManager" in window) || !("Notification" in window)) {
          setPushState("unsupported");
          return;
        }
        if (Notification.permission === "denied") {
          setPushState("blocked");
          return;
        }
        const existing = await reg.pushManager.getSubscription();
        setPushState(existing ? "subscribed" : "idle");
      })
      .catch(() => {
        // SW registration failed silently
      });

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const toggleLanguage = (next: SecondaryLang) => {
    setLang(next);
    window.localStorage.setItem("mt_lang", next);
  };

  const handleNotificationToggle = async () => {
    if (pushState === "busy") return;

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      showToast(isIos ? copy.iosInstallHint : "Push alerts are not supported on this browser.");
      return;
    }

    if (!vapidPublicKey) {
      showToast("Push keys are not configured on the server yet.");
      return;
    }

    setPushState("busy");
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();

      if (existing) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
        setPushState("idle");
        showToast("Notifications turned off.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushState(permission === "denied" ? "blocked" : "idle");
        showToast("Please allow notifications in browser settings.");
        return;
      }

      const appServerKey = urlBase64ToUint8Array(vapidPublicKey);
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey.buffer as ArrayBuffer,
      });

      const json = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });

      if (!res.ok) {
        throw new Error("Subscription API error");
      }
      setPushState("subscribed");
      showToast("Subscribed! You will be alerted when timings change.");
    } catch {
      setPushState("idle");
      showToast("Could not enable notifications on this device.");
    }
  };

  const handleInstallClick = async () => {
    const activePrompt = installPrompt ?? window.__mtInstallPrompt ?? null;
    if (activePrompt) {
      await activePrompt.prompt();
      const choice = await activePrompt.userChoice;
      if (choice.outcome === "accepted") {
        window.__mtInstallPrompt = null;
        setInstallPrompt(null);
      }
      return;
    }

    const ua = navigator.userAgent;
    if (/iphone|ipad|ipod/i.test(ua)) {
      showToast(copy.iosInstallHint);
    } else if (/android/i.test(ua)) {
      showToast(copy.androidInstallHint);
    } else {
      showToast(copy.desktopInstallHint);
    }
  };

  const nextPrayerKey = useMemo<PrayerKey | null>(() => {
    if (nowMinutes === null) return null;
    const dailyKeys: PrayerKey[] = isFriday
      ? ["fazar", "jumah", "asar", "magrib", "isha"]
      : ["fazar", "zohar", "asar", "magrib", "isha"];

    for (const key of dailyKeys) {
      const mins = parseMinutesSinceMidnight(timings.prayers[key].ekhamat);
      if (mins !== null && mins >= nowMinutes) {
        return key;
      }
    }
    return "fazar";
  }, [nowMinutes, isFriday, timings]);

  return (
    <main className="emerald-board-bg relative flex h-[100dvh] w-screen items-center justify-center overflow-hidden p-1.5 sm:p-2.5">
      {/* Main Poster Frame */}
      <div className="relative flex h-full w-full max-w-[500px] flex-col overflow-hidden rounded-[22px] border-2 border-[#d4af37] bg-[#073f29] shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
        {/* Top corner minarets & hanging lanterns */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-[clamp(58px,11vh,92px)] justify-between">
          <CornerMinaretLantern side="left" />
          <CornerMinaretLantern side="right" />
        </div>

        {/* Bottom corner arabesques */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-between">
          <BottomArabesqueCorner side="left" />
          <BottomArabesqueCorner side="right" />
        </div>

        {/* Inner Ivory Arch Card */}
        <div className="ivory-arch-bg relative m-1.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] border-[2.5px] border-[#d4af37] px-2 pt-1.5 pb-1 sm:m-2 sm:px-3">
          {/* Decorative Islamic Arch Top Rim */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-[#0a5236] via-[#d4af37] to-[#0a5236]" />

          {/* Header Block */}
          <header className="relative z-10 flex shrink-0 flex-col items-center pt-0.5 text-center">
            <p
              dir="rtl"
              className="font-bismillah-ui text-[clamp(0.88rem,2.15vh,1.25rem)] font-bold leading-tight text-[#08482f]"
            >
              {URDU_FIXED.bismillah}
            </p>

            <h1
              className={`mt-0.5 leading-[1.06] font-extrabold tracking-wide text-[#07442c] ${
                lang === "te"
                  ? "font-telugu-ui text-[clamp(1.12rem,2.85vh,1.68rem)]"
                  : "font-display-ui text-[clamp(1.22rem,3.1vh,1.82rem)]"
              }`}
            >
              {copy.masjidName}
            </h1>

            <p
              className={`leading-tight font-extrabold tracking-wider text-[#7e1118] ${
                lang === "te"
                  ? "font-telugu-ui text-[clamp(0.82rem,1.95vh,1.18rem)]"
                  : "font-sans-ui text-[clamp(0.85rem,2.1vh,1.25rem)]"
              }`}
            >
              {copy.sectName}
            </p>

            <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[#08442c]">
              <span className="text-[clamp(0.6rem,1.3vh,0.8rem)] font-bold text-[#14704b]">
                »
              </span>
              <p className="font-sans-ui text-[clamp(0.64rem,1.45vh,0.88rem)] font-extrabold tracking-wider">
                {copy.address}
              </p>
              <span className="text-[clamp(0.6rem,1.3vh,0.8rem)] font-bold text-[#14704b]">
                «
              </span>
            </div>
          </header>

          {/* Hijri Month & Year Strip */}
          <section
            aria-label="Hijri Date"
            className="mt-1 grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-1 sm:gap-1.5"
          >
            {/* Left Badge: Month / مہینہ */}
            <div className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#d4af37] bg-gradient-to-b from-[#0b5a3c] to-[#063825] px-1.5 py-1 text-[#fdf7e2] shadow-sm sm:px-2">
              <CalendarGlyph className="h-3.5 w-3.5 shrink-0 text-[#f3d574] sm:h-4 sm:w-4" />
              <div className="flex flex-col leading-none">
                <span className="font-sans-ui text-[clamp(0.54rem,1.2vh,0.72rem)] font-bold">
                  {copy.monthLabel}
                </span>
                <span
                  dir="rtl"
                  className="font-arabic-ui text-[clamp(0.58rem,1.25vh,0.76rem)] font-semibold text-[#f7e19c]"
                >
                  {URDU_FIXED.month}
                </span>
              </div>
            </div>

            {/* Center Hijri Month Arabic Pill */}
            <div className="flex h-full min-w-0 items-center justify-center rounded-lg border-[1.5px] border-[#caa238] bg-gradient-to-b from-[#fffef8] to-[#f4e5bc] px-1.5 py-0.5 shadow-sm sm:px-2">
              <span
                dir="rtl"
                className="font-arabic-ui truncate text-[clamp(0.84rem,2.05vh,1.24rem)] font-bold leading-none text-[#7c1118]"
              >
                {timings.hijriMonthArabic}
              </span>
            </div>

            {/* Hijri Year Pill */}
            <div className="flex h-full shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[#d4af37] bg-gradient-to-b from-[#0b5a3c] to-[#063825] px-2 py-0.5 shadow-sm">
              <span className="font-sans-ui text-[clamp(0.84rem,2.05vh,1.22rem)] font-extrabold leading-none text-[#fdf7e2] tabular-nums">
                {timings.hijriYear}
              </span>
            </div>

            {/* Right Badge: Hijri / ہجری */}
            <div className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#d4af37] bg-gradient-to-b from-[#0b5a3c] to-[#063825] px-1.5 py-1 text-[#fdf7e2] shadow-sm sm:px-2">
              <div className="flex flex-col items-end leading-none">
                <span className="font-sans-ui text-[clamp(0.54rem,1.2vh,0.72rem)] font-bold">
                  {copy.hijriLabel}
                </span>
                <span
                  dir="rtl"
                  className="font-arabic-ui text-[clamp(0.58rem,1.25vh,0.76rem)] font-semibold text-[#f7e19c]"
                >
                  {URDU_FIXED.hijri}
                </span>
              </div>
              <MasjidBadgeGlyph className="h-3.5 w-3.5 shrink-0 text-[#f3d574] sm:h-4 sm:w-4" />
            </div>
          </section>

          {/* Maroon NAMAZ TIMINGS Banner */}
          <div className="mt-1 flex shrink-0 items-center justify-between rounded-xl border-[1.5px] border-[#d4af37] bg-gradient-to-b from-[#8b141c] via-[#740f16] to-[#57090e] px-2.5 py-1 text-[#fff9e8] shadow-sm">
            <span className="text-[clamp(0.65rem,1.4vh,0.85rem)] text-[#f2cf66]">
              ✦
            </span>
            <div className="flex items-center gap-2 sm:gap-3">
              <span
                className={`font-extrabold tracking-wide ${
                  lang === "te"
                    ? "font-telugu-ui text-[clamp(0.84rem,2vh,1.16rem)]"
                    : "font-sans-ui text-[clamp(0.88rem,2.15vh,1.24rem)]"
                }`}
              >
                {copy.bannerTitle}
              </span>
              <span
                dir="rtl"
                className="font-arabic-ui text-[clamp(0.88rem,2.15vh,1.26rem)] font-bold text-[#f7de8d]"
              >
                {URDU_FIXED.bannerTitle}
              </span>
            </div>
            <span className="text-[clamp(0.65rem,1.4vh,0.85rem)] text-[#f2cf66]">
              ✦
            </span>
          </div>

          {/* Dark Emerald Timings Table Card (flex-1 min-h-0 guarantees zero scroll!) */}
          <section
            aria-label="Namaz Timings Table"
            className="mt-1 grid min-h-0 flex-1 grid-rows-[auto_repeat(6,minmax(0,1fr))] gap-1 rounded-2xl border-2 border-[#d4af37] bg-gradient-to-b from-[#084d33] via-[#063d28] to-[#042a1b] p-1.5 shadow-inner sm:gap-1.5 sm:p-2"
          >
            {/* Table Column Headers (Exact Poster R-to-L order: Ekhāmat | Azaan | Namaz) */}
            <div className="grid grid-cols-[minmax(0,0.88fr)_minmax(0,0.88fr)_minmax(0,1.44fr)] items-center gap-1 border-b border-[#d4af37]/55 pb-1 text-[#fdf7e2] sm:gap-2">
              {/* Ekhāmat Header (Left) */}
              <div className="flex items-center justify-center gap-1">
                <ClockGlyph className="h-3 w-3 shrink-0 text-[#f3d574] sm:h-3.5 sm:w-3.5" />
                <div className="flex flex-col items-center leading-tight">
                  <span className="font-sans-ui text-[clamp(0.64rem,min(3.1vw,1.45vh),0.86rem)] font-bold">
                    {copy.colEkhamat}
                  </span>
                  <span
                    dir="rtl"
                    className="font-arabic-ui text-[clamp(0.58rem,min(2.8vw,1.3vh),0.78rem)] font-semibold text-[#f7e19c]"
                  >
                    {URDU_FIXED.colEkhamat}
                  </span>
                </div>
              </div>

              {/* Azaan Header (Middle) */}
              <div className="flex items-center justify-center gap-1">
                <ClockGlyph className="h-3 w-3 shrink-0 text-[#f3d574] sm:h-3.5 sm:w-3.5" />
                <div className="flex flex-col items-center leading-tight">
                  <span className="font-sans-ui text-[clamp(0.64rem,min(3.1vw,1.45vh),0.86rem)] font-bold">
                    {copy.colAzaan}
                  </span>
                  <span
                    dir="rtl"
                    className="font-arabic-ui text-[clamp(0.58rem,min(2.8vw,1.3vh),0.78rem)] font-semibold text-[#f7e19c]"
                  >
                    {URDU_FIXED.colAzaan}
                  </span>
                </div>
              </div>

              {/* Namaz Header (Right) */}
              <div className="flex items-center justify-center gap-1">
                <MasjidBadgeGlyph className="h-3 w-3 shrink-0 text-[#f3d574] sm:h-3.5 sm:w-3.5" />
                <div className="flex flex-col items-center leading-tight">
                  <span className="font-sans-ui text-[clamp(0.64rem,min(3.1vw,1.45vh),0.86rem)] font-bold">
                    {copy.colNamaz}
                  </span>
                  <span
                    dir="rtl"
                    className="font-arabic-ui text-[clamp(0.58rem,min(2.8vw,1.3vh),0.78rem)] font-semibold text-[#f7e19c]"
                  >
                    {URDU_FIXED.colNamaz}
                  </span>
                </div>
              </div>
            </div>

            {/* 6 Prayer Rows */}
            {PRAYER_KEYS.map((key) => {
              const labels = PRAYER_LABELS[key];
              const row = timings.prayers[key];
              const isJumah = key === "jumah";
              const isNext = nextPrayerKey === key;

              return (
                <div
                  key={key}
                  className={`grid min-h-0 grid-cols-[minmax(0,0.88fr)_minmax(0,0.88fr)_minmax(0,1.44fr)] items-stretch gap-1 border-b border-[#d4af37]/30 pb-1 last:border-b-0 last:pb-0 sm:gap-2 ${
                    isNext ? "rounded-lg bg-[#d4af37]/10" : ""
                  }`}
                >
                  {/* Ekhāmat Pill (Left) */}
                  <TimePill value={row.ekhamat} highlight={isNext} />

                  {/* Azaan Pill (Middle) */}
                  <TimePill value={row.azaan} highlight={isNext} />

                  {/* Namaz Label + Icon (Right) */}
                  <div
                    className={`flex min-w-0 items-center justify-end gap-1 rounded-xl ${
                      isJumah
                        ? "border border-[#d4af37] bg-gradient-to-b from-[#8b141c] to-[#5e0b11] px-1.5 shadow-sm sm:px-2"
                        : "px-0.5 sm:px-1.5"
                    }`}
                  >
                    <div className="flex min-w-0 flex-wrap items-baseline justify-end gap-x-1 gap-y-0 text-right leading-none sm:gap-x-1.5">
                      <span
                        className={`whitespace-nowrap font-bold leading-none text-[#fdf7e2] ${
                          lang === "te"
                            ? "font-telugu-ui text-[clamp(0.72rem,min(3.5vw,1.8vh),1.04rem)]"
                            : "font-sans-ui text-[clamp(0.78rem,min(3.8vw,1.98vh),1.14rem)]"
                        }`}
                      >
                        {lang === "te" ? labels.te : labels.en}
                      </span>
                      <span
                        dir="rtl"
                        className="font-arabic-ui shrink-0 whitespace-nowrap text-[clamp(0.68rem,min(3.3vw,1.7vh),0.98rem)] font-bold leading-none text-[#f7de8d]"
                      >
                        {labels.urdu}
                      </span>
                    </div>
                    <PrayerIcon prayer={key} />
                  </div>
                </div>
              );
            })}
          </section>

          {/* Bottom Mosque Silhouette + Compact Utility Bar (No extra height!) */}
          <footer className="relative z-30 mt-1 flex h-[clamp(38px,6.2vh,52px)] shrink-0 items-center justify-between px-4 sm:px-6">
            {/* Background Mosque Silhouette */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-full opacity-30">
              <MosqueSilhouette />
            </div>

            {/* Compact EN / తెలుగు Language Switcher */}
            <div
              role="group"
              aria-label="Language toggle"
              className="relative z-10 flex items-center rounded-full border border-[#c8a238] bg-[#fffaf0]/95 p-0.5 shadow-sm"
            >
              <button
                type="button"
                onClick={() => toggleLanguage("en")}
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold transition ${
                  lang === "en"
                    ? "bg-[#084d33] text-[#fdf7e2]"
                    : "text-[#084d33] hover:bg-[#084d33]/10"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => toggleLanguage("te")}
                className={`font-telugu-ui rounded-full px-2 py-0.5 text-[11px] font-bold transition ${
                  lang === "te"
                    ? "bg-[#084d33] text-[#fdf7e2]"
                    : "text-[#084d33] hover:bg-[#084d33]/10"
                }`}
              >
                తెలుగు
              </button>
            </div>

            {/* Right Utility Pills: Notify + Install App */}
            <div className="relative z-10 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleNotificationToggle}
                disabled={pushState === "busy"}
                className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-sm transition active:scale-95 ${
                  pushState === "subscribed"
                    ? "border-[#0b5a3c] bg-[#0b5a3c] text-[#fdf7e2]"
                    : pushState === "blocked"
                      ? "border-[#781118]/40 bg-[#781118]/10 text-[#781118]"
                      : "border-[#c8a238] bg-[#fffaf0]/95 text-[#084d33] hover:bg-[#f7ecc8]"
                }`}
                title="Receive notifications when timings change"
              >
                <span aria-hidden="true">
                  {pushState === "subscribed" ? "🔔" : "🔕"}
                </span>
                <span>
                  {pushState === "subscribed"
                    ? copy.notifyOn
                    : pushState === "blocked"
                      ? copy.notifyBlocked
                      : copy.notifyOff}
                </span>
              </button>

              {!isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="flex items-center gap-1 rounded-full border border-[#d4af37] bg-[#781118] px-2.5 py-1 text-[11px] font-bold text-[#fdf7e2] shadow-sm transition hover:bg-[#8e151d] active:scale-95"
                >
                  <span aria-hidden="true">📲</span>
                  <span>{copy.installApp}</span>
                </button>
              )}
            </div>
          </footer>
        </div>

        {/* Floating Non-intrusive Toast */}
        {toast && (
          <div className="pointer-events-none absolute inset-x-4 bottom-14 z-40 flex justify-center">
            <div className="rounded-xl border border-[#d4af37] bg-[#04281a]/95 px-3 py-2 text-center text-xs font-semibold text-[#fdf7e2] shadow-lg backdrop-blur">
              {toast}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
