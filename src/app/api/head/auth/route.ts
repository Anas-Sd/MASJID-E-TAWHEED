import { NextResponse } from "next/server";
import {
  HEAD_COOKIE_NAME,
  createSessionToken,
  getCookieOptions,
  isHeadAuthenticated,
  isPasscodeConfigured,
  verifyPasscode,
} from "@/lib/auth";
import { isPushConfigured } from "@/lib/push";
import {
  checkRateLimit,
  clearFailedAttempts,
  getSubscriptionCount,
  isPersistentStoreConfigured,
  recordFailedAttempt,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function GET() {
  const authenticated = await isHeadAuthenticated();
  const subscriberCount = authenticated ? await getSubscriptionCount() : 0;

  return NextResponse.json({
    authenticated,
    passcodeConfigured: isPasscodeConfigured(),
    persistentStoreConfigured: isPersistentStoreConfigured(),
    pushConfigured: isPushConfigured(),
    subscriberCount,
  });
}

export async function POST(request: Request) {
  if (!isPasscodeConfigured()) {
    return NextResponse.json(
      {
        error:
          "HEAD_PASSCODE is not configured in environment variables yet.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const limit = await checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed attempts. Try again in ${Math.ceil(
          limit.retryAfterSeconds / 60
        )} minute(s).`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as { passcode?: string };
    const passcode = body.passcode ?? "";
    if (!passcode.trim() || !verifyPasscode(passcode)) {
      await recordFailedAttempt(ip);
      return NextResponse.json(
        { error: "Incorrect passcode." },
        { status: 401 }
      );
    }

    await clearFailedAttempts(ip);
    const token = createSessionToken();
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      new URL(request.url).protocol === "https:";
    const res = NextResponse.json({ ok: true });
    res.cookies.set({
      ...getCookieOptions(isHttps),
      value: token,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: HEAD_COOKIE_NAME,
    value: "",
    path: "/",
    maxAge: 0,
  });
  return res;
}
