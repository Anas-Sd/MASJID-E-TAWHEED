import { NextResponse } from "next/server";
import { isHeadAuthenticated } from "@/lib/auth";
import { broadcastPushNotification } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function POST() {
  const authed = await isHeadAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await broadcastPushNotification({
    title: "Masjid-e-Tawheed",
    body: "Test alert — your prayer timing notifications are working.",
    url: "/",
  });

  return NextResponse.json(result);
}
