import webpush from "web-push";
import { PRAYER_LABELS } from "./i18n";
import { getSubscriptions, removeSubscriptions } from "./storage";
import { PRAYER_KEYS, type TimingsData } from "./types";

function configureWebPush(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:admin@masjid-e-tawheed.org";

  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

export function isPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim()
  );
}

export function summarizeTimingChanges(
  prev: TimingsData,
  next: TimingsData
): string[] {
  const changes: string[] = [];
  if (
    prev.hijriMonthArabic !== next.hijriMonthArabic ||
    prev.hijriYear !== next.hijriYear
  ) {
    changes.push(`Hijri: ${next.hijriMonthArabic} ${next.hijriYear}`);
  }
  for (const key of PRAYER_KEYS) {
    const label = PRAYER_LABELS[key].en;
    const oldRow = prev.prayers[key];
    const newRow = next.prayers[key];
    if (oldRow.azaan !== newRow.azaan) {
      changes.push(`${label} Azaan: ${newRow.azaan}`);
    }
    if (oldRow.ekhamat !== newRow.ekhamat) {
      changes.push(`${label} Ekhāmat: ${newRow.ekhamat}`);
    }
  }
  return changes;
}

export async function broadcastPushNotification(payload: {
  title: string;
  body: string;
  url?: string;
}): Promise<{
  configured: boolean;
  total: number;
  sent: number;
  pruned: number;
}> {
  if (!configureWebPush()) {
    return { configured: false, total: 0, sent: 0, pruned: 0 };
  }

  const subs = await getSubscriptions();
  if (subs.length === 0) {
    return { configured: true, total: 0, sent: 0, pruned: 0 };
  }

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/",
    tag: "masjid-timings-update",
  });

  const staleEndpoints: string[] = [];
  let sent = 0;

  const results = await Promise.allSettled(
    subs.map((sub) =>
      webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          expirationTime: sub.expirationTime ?? null,
          keys: sub.keys,
        },
        message,
        { TTL: 60 * 60 * 12, urgency: "high" }
      )
    )
  );

  results.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      sent += 1;
    } else {
      const err = res.reason as { statusCode?: number; body?: string } | undefined;
      console.error("Push send failed:", {
        statusCode: err?.statusCode,
        body: err?.body,
      });
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        staleEndpoints.push(subs[idx].endpoint);
      }
    }
  });

  if (staleEndpoints.length > 0) {
    await removeSubscriptions(staleEndpoints);
  }

  return {
    configured: true,
    total: subs.length,
    sent,
    pruned: staleEndpoints.length,
  };
}
