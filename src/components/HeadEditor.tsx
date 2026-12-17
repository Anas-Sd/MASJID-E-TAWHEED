"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PRAYER_LABELS } from "@/lib/i18n";
import {
  HIJRI_MONTHS,
  PRAYER_KEYS,
  type TimingsData,
  from24hTime,
  to24hTime,
} from "@/lib/types";

interface HeadStatus {
  authenticated: boolean;
  passcodeConfigured: boolean;
  persistentStoreConfigured: boolean;
  pushConfigured: boolean;
  subscriberCount: number;
}

export default function HeadEditor({
  initialTimings,
  initialStatus,
}: {
  initialTimings: TimingsData;
  initialStatus: HeadStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<HeadStatus>(initialStatus);
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [timings, setTimings] = useState<TimingsData>(initialTimings);
  const [customNote, setCustomNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const refreshStatus = async () => {
    const res = await fetch("/api/head/auth", { cache: "no-store" });
    if (res.ok) {
      setStatus((await res.json()) as HeadStatus);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch("/api/head/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setAuthError(data.error || "Invalid passcode.");
        return;
      }
      setPasscode("");
      await refreshStatus();
      const timingsRes = await fetch("/api/timings", { cache: "no-store" });
      if (timingsRes.ok) {
        setTimings((await timingsRes.json()) as TimingsData);
      }
    } catch {
      setAuthError("Network error while verifying passcode.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLock = async () => {
    await fetch("/api/head/auth", { method: "DELETE" });
    setStatus((prev) => ({ ...prev, authenticated: false }));
    setFeedback(null);
  };

  const handleTimeChange = (
    prayer: (typeof PRAYER_KEYS)[number],
    field: "azaan" | "ekhamat",
    time24: string
  ) => {
    if (!time24) return;
    const formatted12 = from24hTime(time24);
    setTimings((prev) => ({
      ...prev,
      prayers: {
        ...prev.prayers,
        [prayer]: {
          ...prev.prayers[prayer],
          [field]: formatted12,
        },
      },
    }));
  };

  const handleSave = async (notify: boolean) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/timings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hijriMonthArabic: timings.hijriMonthArabic,
          hijriYear: timings.hijriYear,
          prayers: timings.prayers,
          notify,
          customNote,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        timings?: TimingsData;
        changes?: string[];
        pushResult?: {
          configured: boolean;
          total: number;
          sent: number;
          pruned: number;
        } | null;
      };
      if (!res.ok) {
        if (res.status === 401) {
          setStatus((prev) => ({ ...prev, authenticated: false }));
        }
        setFeedback({
          type: "err",
          text: data.error || "Failed to save timings.",
        });
        return;
      }

      if (data.timings) setTimings(data.timings);
      setCustomNote("");

      let summary = notify
        ? "Timings saved."
        : "Timings saved silently (no notification sent).";
      if (notify && data.pushResult) {
        if (!data.pushResult.configured) {
          summary += " (VAPID keys not set yet, so push alerts were skipped.)";
        } else {
          summary += ` Push sent to ${data.pushResult.sent}/${data.pushResult.total} device(s).`;
        }
      }
      setFeedback({ type: "ok", text: summary });
      router.push("/");
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  };

  const handleTestPush = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = (await res.json()) as {
        configured?: boolean;
        sent?: number;
        total?: number;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || "Failed to send test notification.",
        });
        return;
      }
      if (!data.configured) {
        setFeedback({
          type: "err",
          text: "Push keys (VAPID) are not configured in environment variables yet.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: `Test notification sent to ${data.sent ?? 0}/${data.total ?? 0} subscribed device(s).`,
        });
      }
    } catch {
      setFeedback({ type: "err", text: "Error sending test notification." });
    } finally {
      setSaving(false);
    }
  };

  if (!status.authenticated) {
    return (
      <main className="emerald-board-bg flex min-h-[100dvh] w-full items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border-2 border-[#d4af37] bg-[#fdf8e6] p-6 shadow-2xl">
          <div className="text-center">
            <p className="font-arabic-ui text-lg font-bold text-[#08482f]">
              بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ
            </p>
            <h1 className="font-display-ui mt-1 text-xl font-extrabold text-[#07442c]">
              MASJID-E-TAWHEED
            </h1>
            <p className="text-xs font-bold tracking-wider text-[#7e1118]">
              HEAD AUTHORIZATION (/head)
            </p>
          </div>

          {!status.passcodeConfigured ? (
            <div className="mt-5 rounded-xl border border-[#781118]/30 bg-[#781118]/10 p-4 text-sm text-[#781118]">
              <strong>Setup required:</strong> Set{" "}
              <code className="rounded bg-white/70 px-1 font-mono">
                HEAD_PASSCODE
              </code>{" "}
              in your environment variables (or{" "}
              <code className="rounded bg-white/70 px-1 font-mono">
                .env.local
              </code>
              ) to unlock <code className="font-mono">/head</code>.
            </div>
          ) : (
            <form onSubmit={handleUnlock} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="passcode"
                  className="block text-xs font-bold uppercase tracking-wide text-[#08482f]"
                >
                  Enter Masjid Head Passcode
                </label>
                <div className="mt-1.5 flex overflow-hidden rounded-xl border-2 border-[#caa238] bg-white focus-within:border-[#08482f]">
                  <input
                    id="passcode"
                    type={showPasscode ? "text" : "password"}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter passcode"
                    autoFocus
                    required
                    className="w-full px-3.5 py-2.5 text-base font-semibold text-[#082c1d] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((v) => !v)}
                    className="px-3 text-xs font-bold text-[#08482f] hover:bg-[#f4e5bc]/40"
                  >
                    {showPasscode ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {authError && (
                <p className="rounded-lg bg-[#781118]/10 px-3 py-2 text-xs font-semibold text-[#781118]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl border border-[#d4af37] bg-[#084d33] py-2.5 text-sm font-bold text-[#fdf7e2] shadow transition hover:bg-[#0b5e3f] disabled:opacity-60"
              >
                {authBusy ? "Verifying..." : "Unlock Timing Editor"}
              </button>
            </form>
          )}

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="text-xs font-bold text-[#08482f] underline hover:text-[#781118]"
            >
              ← Back to Namaz Timings Board
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="emerald-board-bg min-h-[100dvh] w-full px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-2xl rounded-2xl border-2 border-[#d4af37] bg-[#fdf8e6] p-4 shadow-2xl sm:p-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#caa238]/50 pb-3">
          <div>
            <h1 className="font-display-ui text-lg font-extrabold text-[#07442c] sm:text-xl">
              MASJID-E-TAWHEED — /head
            </h1>
            <p className="text-xs font-semibold text-[#7e1118]">
              Update Namaz Timings &amp; Notify Subscribers
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-[#caa238] bg-white px-3 py-1.5 text-xs font-bold text-[#08482f] hover:bg-[#f4e5bc]/40"
            >
              View Board ↗
            </Link>
            <button
              type="button"
              onClick={handleLock}
              className="rounded-lg border border-[#781118]/40 bg-[#781118]/10 px-3 py-1.5 text-xs font-bold text-[#781118] hover:bg-[#781118]/20"
            >
              Lock
            </button>
          </div>
        </div>

        {/* Status Warnings if needed */}
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span
            className={`rounded-full px-2.5 py-1 font-semibold ${
              status.persistentStoreConfigured
                ? "bg-[#084d33]/10 text-[#084d33]"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {status.persistentStoreConfigured
              ? "Storage: Ready"
              : "Storage: Link Upstash Redis in Vercel for persistence"}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-semibold ${
              status.pushConfigured
                ? "bg-[#084d33]/10 text-[#084d33]"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {status.pushConfigured
              ? `Subscribers: ${status.subscriberCount}`
              : "Push Alerts: VAPID keys not set"}
          </span>
        </div>

        {/* Hijri Month & Year */}
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#caa238] bg-white/80 p-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[#08482f]">
              Hijri Month (ہجری مہینہ)
            </label>
            <select
              value={
                HIJRI_MONTHS.some(
                  (m) => m.arabic === timings.hijriMonthArabic
                )
                  ? timings.hijriMonthArabic
                  : "__custom__"
              }
              onChange={(e) => {
                if (e.target.value !== "__custom__") {
                  setTimings((prev) => ({
                    ...prev,
                    hijriMonthArabic: e.target.value,
                  }));
                }
              }}
              className="mt-1 w-full rounded-lg border border-[#caa238] bg-white px-2.5 py-2 text-sm font-semibold text-[#082c1d]"
            >
              {HIJRI_MONTHS.map((m) => (
                <option key={m.arabic} value={m.arabic}>
                  {m.en} — {m.arabic} ({m.te})
                </option>
              ))}
              {!HIJRI_MONTHS.some(
                (m) => m.arabic === timings.hijriMonthArabic
              ) && <option value="__custom__">Custom</option>}
            </select>
            <input
              type="text"
              dir="rtl"
              value={timings.hijriMonthArabic}
              onChange={(e) =>
                setTimings((prev) => ({
                  ...prev,
                  hijriMonthArabic: e.target.value,
                }))
              }
              className="font-arabic-ui mt-1.5 w-full rounded-lg border border-[#caa238]/60 bg-[#fffef8] px-2.5 py-1.5 text-sm font-bold text-[#7c1118]"
              placeholder="Arabic month text"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#08482f]">
              Hijri Year (ہجری سال)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={timings.hijriYear}
              onChange={(e) =>
                setTimings((prev) => ({
                  ...prev,
                  hijriYear: e.target.value.replace(/[^\d]/g, ""),
                }))
              }
              className="mt-1 w-full rounded-lg border border-[#caa238] bg-white px-3 py-2 text-base font-bold text-[#082c1d] tabular-nums"
              placeholder="1448"
            />
          </div>
        </div>

        {/* Prayer Timings Editor */}
        <div className="mt-4 space-y-2.5">
          <div className="grid grid-cols-[1.1fr_1fr_1fr] gap-2 px-2 text-xs font-extrabold uppercase tracking-wide text-[#08482f]">
            <span>Namaz</span>
            <span>Azaan (اذان)</span>
            <span>Ekhāmat (اقامت)</span>
          </div>

          {PRAYER_KEYS.map((key) => {
            const labels = PRAYER_LABELS[key];
            const row = timings.prayers[key];
            const isJumah = key === "jumah";
            return (
              <div
                key={key}
                className={`grid grid-cols-[1.1fr_1fr_1fr] items-center gap-2 rounded-xl border p-2.5 ${
                  isJumah
                    ? "border-[#781118]/50 bg-[#781118]/5"
                    : "border-[#caa238]/70 bg-white/90"
                }`}
              >
                <div className="min-w-0">
                  <div className="font-bold text-[#07442c]">
                    {labels.en}{" "}
                    <span className="font-arabic-ui text-[#7e1118]">
                      {labels.urdu}
                    </span>
                  </div>
                  <div className="font-telugu-ui text-[11px] font-semibold text-[#08482f]/75">
                    {labels.te}
                  </div>
                </div>

                <div>
                  <input
                    type="time"
                    value={to24hTime(row.azaan)}
                    onChange={(e) =>
                      handleTimeChange(key, "azaan", e.target.value)
                    }
                    className="w-full rounded-lg border border-[#caa238] bg-[#fffef8] px-2 py-1.5 text-sm font-bold text-[#082c1d] tabular-nums"
                  />
                  <div className="mt-0.5 text-[11px] font-bold text-[#08482f]/75">
                    {row.azaan}
                  </div>
                </div>

                <div>
                  <input
                    type="time"
                    value={to24hTime(row.ekhamat)}
                    onChange={(e) =>
                      handleTimeChange(key, "ekhamat", e.target.value)
                    }
                    className="w-full rounded-lg border border-[#caa238] bg-[#fffef8] px-2 py-1.5 text-sm font-bold text-[#082c1d] tabular-nums"
                  />
                  <div className="mt-0.5 text-[11px] font-bold text-[#781118]">
                    {row.ekhamat}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional Custom Notification Note */}
        <div className="mt-4">
          <label className="block text-xs font-bold text-[#08482f]">
            Optional Notification Note (leave empty for automatic change summary)
          </label>
          <input
            type="text"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            maxLength={180}
            placeholder="e.g. Asar Ekhāmat changed to 04:15 PM from tomorrow"
            className="mt-1 w-full rounded-xl border border-[#caa238] bg-white px-3 py-2 text-sm text-[#082c1d]"
          />
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
              feedback.type === "ok"
                ? "border-[#084d33]/30 bg-[#084d33]/10 text-[#084d33]"
                : "border-[#781118]/30 bg-[#781118]/10 text-[#781118]"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="flex-1 rounded-xl border border-[#d4af37] bg-[#084d33] px-4 py-2.5 text-sm font-bold text-[#fdf7e2] shadow transition hover:bg-[#0b5e3f] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save & Notify Subscribers"}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="rounded-xl border border-[#caa238] bg-white px-4 py-2.5 text-sm font-bold text-[#08482f] transition hover:bg-[#f4e5bc]/40 disabled:opacity-60"
          >
            Save Silently
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleTestPush}
            className="rounded-xl border border-[#781118]/40 bg-[#781118] px-4 py-2.5 text-sm font-bold text-[#fdf7e2] transition hover:bg-[#8f161e] disabled:opacity-60"
          >
            Test Alert
          </button>
        </div>
      </div>
    </main>
  );
}
