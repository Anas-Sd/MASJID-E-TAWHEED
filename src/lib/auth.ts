import crypto from "node:crypto";
import { cookies } from "next/headers";

export const HEAD_COOKIE_NAME = "mt_head_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getAuthSecret(): string {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured) return configured;
  if (process.env.HEAD_PASSCODE?.trim()) {
    // Derive deterministic HMAC secret from passcode + static salt if AUTH_SECRET isn't set
    return crypto
      .createHash("sha256")
      .update(`masjid-e-tawheed::${process.env.HEAD_PASSCODE}`)
      .digest("hex");
  }
  if (process.env.NODE_ENV !== "production") {
    return "dev-only-masjid-e-tawheed-secret";
  }
  throw new Error("HEAD_PASSCODE / AUTH_SECRET is not configured in production.");
}

export function isPasscodeConfigured(): boolean {
  return Boolean(process.env.HEAD_PASSCODE?.trim());
}

export function verifyPasscode(input: string): boolean {
  const expected = process.env.HEAD_PASSCODE?.trim();
  if (!expected) return false;

  const expectedHash = crypto.createHash("sha256").update(expected).digest();
  const actualHash = crypto.createHash("sha256").update(input.trim()).digest();
  return crypto.timingSafeEqual(expectedHash, actualHash);
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${exp}.${nonce}`;
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  try {
    const payload = `${expStr}.${nonce}`;
    const expectedSig = crypto
      .createHmac("sha256", getAuthSecret())
      .update(payload)
      .digest("hex");
    const sigBuf = Buffer.from(sig, "hex");
    const expBuf = Buffer.from(expectedSig, "hex");
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

export async function isHeadAuthenticated(): Promise<boolean> {
  if (!isPasscodeConfigured()) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(HEAD_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getCookieOptions(isHttps = process.env.NODE_ENV === "production") {
  return {
    name: HEAD_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
