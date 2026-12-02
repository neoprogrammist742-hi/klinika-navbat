import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "kn_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function getAdminEnv(): { login: string; password: string; secret: string } | null {
  const login = process.env.ADMIN_LOGIN;
  const password = process.env.ADMIN_PASSWORD;
  if (!login || !password) {
    return null;
  }
  const secret =
    process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
      ? process.env.ADMIN_SESSION_SECRET
      : crypto
          .createHash("sha256")
          .update(`${password}:klinika-navbat-session-key`)
          .digest("hex");

  return { login, password, secret };
}

export function safeEqualString(a: string, b: string): boolean {
  // Hash both sides to fixed 32-byte digests so length differences never leak via timing
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function verifyAdminCredentials(login: string, password: string): boolean {
  const env = getAdminEnv();
  if (!env) return false;
  return safeEqualString(login.trim(), env.login) && safeEqualString(password, env.password);
}

export function createAdminSessionToken(): string {
  const env = getAdminEnv();
  if (!env) {
    throw new Error("ADMIN_LOGIN and ADMIN_PASSWORD must be configured in environment.");
  }

  const payload = {
    sub: env.login,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", env.secret)
    .update(payloadB64)
    .digest("base64url");

  return `${payloadB64}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const env = getAdminEnv();
  if (!env) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, signature] = parts;

  const expectedSig = crypto
    .createHmac("sha256", env.secret)
    .update(payloadB64)
    .digest("base64url");

  if (!safeEqualString(signature, expectedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { sub?: string; exp?: number };

    if (!parsed.sub || !parsed.exp) return false;
    if (!safeEqualString(parsed.sub, env.login)) return false;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function getAdminCookieOptions() {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
