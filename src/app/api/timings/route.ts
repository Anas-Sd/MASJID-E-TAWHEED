import { NextResponse } from "next/server";
import { isHeadAuthenticated } from "@/lib/auth";
import { broadcastPushNotification, summarizeTimingChanges } from "@/lib/push";
import { getTimings, saveTimings } from "@/lib/storage";
import {
  PRAYER_KEYS,
  type PrayersMap,
  type TimingsData,
  normalize12hTime,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const timings = await getTimings();
    return NextResponse.json(timings, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err) {
    console.error("GET /api/timings error:", err);
    return NextResponse.json(
      { error: "Failed to load timings" },
      { status: 500 }
    );
  }
}

interface UpdateBody {
  hijriMonthArabic?: string;
  hijriYear?: string;
  prayers?: Partial<Record<string, { azaan?: string; ekhamat?: string }>>;
  notify?: boolean;
  customNote?: string;
}

export async function PUT(request: Request) {
  const authed = await isHeadAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as UpdateBody;
    const prev = await getTimings();

    const hijriMonthArabic =
      body.hijriMonthArabic?.trim() || prev.hijriMonthArabic;
    const hijriYear = body.hijriYear?.trim() || prev.hijriYear;

    if (!/^\d{3,5}$/.test(hijriYear)) {
      return NextResponse.json(
        { error: "Hijri year must be a valid number (e.g. 1448)." },
        { status: 400 }
      );
    }

    const nextPrayers = { ...prev.prayers } as PrayersMap;
    for (const key of PRAYER_KEYS) {
      const incoming = body.prayers?.[key];
      if (!incoming) {
        return NextResponse.json(
          { error: `Missing timing fields for ${key}.` },
          { status: 400 }
        );
      }
      const azaan = normalize12hTime(incoming.azaan ?? "");
      const ekhamat = normalize12hTime(incoming.ekhamat ?? "");
      if (!azaan || !ekhamat) {
        return NextResponse.json(
          {
            error: `Invalid time format for ${key}. Expected HH:MM AM/PM.`,
          },
          { status: 400 }
        );
      }
      nextPrayers[key] = { azaan, ekhamat };
    }

    const nextTimings: TimingsData = {
      hijriMonthArabic,
      hijriYear,
      prayers: nextPrayers,
      updatedAt: new Date().toISOString(),
    };

    const changes = summarizeTimingChanges(prev, nextTimings);
    const saved = await saveTimings(nextTimings);

    let pushResult = null;
    if (body.notify !== false) {
      const note = body.customNote?.trim();
      const summaryBody =
        note ||
        (changes.length > 0
          ? changes.join(" • ")
          : "Namaz timings have been updated.");

      pushResult = await broadcastPushNotification({
        title: "Masjid-e-Tawheed — Namaz Timings Updated",
        body: summaryBody,
        url: "/",
      });
    }

    return NextResponse.json({
      timings: saved,
      changes,
      pushResult,
    });
  } catch (err) {
    console.error("PUT /api/timings error:", err);
    return NextResponse.json(
      { error: "Failed to save timings" },
      { status: 500 }
    );
  }
}
