import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "arco_crm_session";
const SESSION_VERSION = "v1";
const SESSION_DAYS = 30;

function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

/** Senhas permitidas: CRM_ACCESS_PASSWORDS=senha1,senha2 ou CRM_ACCESS_PASSWORD=uma */
export function getAllowedPasswords(): string[] {
  const list = process.env.CRM_ACCESS_PASSWORDS?.trim();
  if (list) {
    return list
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  const single = process.env.CRM_ACCESS_PASSWORD?.trim();
  return single ? [single] : [];
}

export function isAuthConfigured(): boolean {
  return getAllowedPasswords().length > 0 && !!getAuthSecret();
}

function signSessionValue(secret: string): string {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${SESSION_VERSION}:${exp}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined,
  secret?: string
): boolean {
  const authSecret = secret ?? getAuthSecret();
  if (!token || !authSecret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  let payload: string;
  try {
    payload = Buffer.from(parts[0], "base64url").toString("utf8");
  } catch {
    return false;
  }

  const [version, expStr] = payload.split(":");
  if (version !== SESSION_VERSION) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;

  const expected = createHmac("sha256", authSecret)
    .update(payload)
    .digest("base64url");

  try {
    const a = Buffer.from(parts[1]);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function createSessionToken(): string | null {
  const secret = getAuthSecret();
  if (!secret) return null;
  return signSessionValue(secret);
}

export function checkPassword(password: string): boolean {
  const allowed = getAllowedPasswords();
  if (allowed.length === 0) return false;
  return allowed.some((p) => {
    if (p.length !== password.length) return false;
    try {
      return timingSafeEqual(Buffer.from(p), Buffer.from(password));
    } catch {
      return false;
    }
  });
}

export async function getSessionFromCookies(): Promise<boolean> {
  if (!isAuthConfigured()) return true;
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}
