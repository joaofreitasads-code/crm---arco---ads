/** Lógica de sessão compatível com Edge (middleware). */
export const SESSION_COOKIE = "arco_crm_session";
const SESSION_VERSION = "v1";

function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

async function hmacSha256Base64Url(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  const bytes = new Uint8Array(sig);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(s: string): string {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return atob(b64);
}

export async function verifySessionToken(
  token: string | undefined
): Promise<boolean> {
  const authSecret = getAuthSecret();
  if (!token || !authSecret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  let payload: string;
  try {
    payload = decodeBase64Url(parts[0]);
  } catch {
    return false;
  }

  const [version, expStr] = payload.split(":");
  if (version !== SESSION_VERSION) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;

  const expected = await hmacSha256Base64Url(authSecret, payload);
  return expected === parts[1];
}
