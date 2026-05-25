import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth-edge";

const PUBLIC_PATHS = ["/login"];

function isPublicPath(pathname: string) {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  if (pathname === "/api/webhooks/respondi") return true;
  return false;
}

/** Cron do Railway (ou outro) pode chamar POST /api/meta/sync com Bearer secret. */
function isAuthorizedMetaSyncCron(request: NextRequest): boolean {
  const secret = process.env.META_SYNC_CRON_SECRET?.trim();
  if (!secret) return false;
  if (request.method !== "POST") return false;
  if (request.nextUrl.pathname !== "/api/meta/sync") return false;
  const auth = request.headers.get("authorization") ?? "";
  return auth === `Bearer ${secret}`;
}

function authEnabled(): boolean {
  const secret = process.env.AUTH_SECRET?.trim();
  const passwords =
    process.env.CRM_ACCESS_PASSWORDS?.trim() ||
    process.env.CRM_ACCESS_PASSWORD?.trim();
  return !!(secret && secret.length >= 16 && passwords);
}

export async function middleware(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const valid = await verifySessionToken(token);

  if (isPublicPath(pathname) || isAuthorizedMetaSyncCron(request)) {
    if (pathname === "/login" && valid) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (valid) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  if (pathname !== "/") {
    loginUrl.searchParams.set("from", pathname);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
