import { NextResponse } from "next/server";
import { removeSubscriptions, upsertSubscription } from "@/lib/storage";

export const dynamic = "force-dynamic";

interface SubscribePayload {
  endpoint?: string;
  expirationTime?: number | null;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SubscribePayload;
    if (
      !body.endpoint ||
      !body.keys?.p256dh ||
      !body.keys?.auth ||
      !body.endpoint.startsWith("https://")
    ) {
      return NextResponse.json(
        { error: "Invalid push subscription payload." },
        { status: 400 }
      );
    }

    await upsertSubscription({
      endpoint: body.endpoint,
      expirationTime: body.expirationTime ?? null,
      keys: {
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/push/subscribe error:", err);
    return NextResponse.json(
      { error: "Failed to save subscription." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const body = (await request.json()) as { endpoint?: string };
    if (!body.endpoint) {
      return NextResponse.json(
        { error: "Missing endpoint." },
        { status: 400 }
      );
    }
    await removeSubscriptions([body.endpoint]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/push/subscribe error:", err);
    return NextResponse.json(
      { error: "Failed to remove subscription." },
      { status: 500 }
    );
  }
}
