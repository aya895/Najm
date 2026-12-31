import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Next.js 16 Proxy (formerly middleware).
 *
 * - Local backend: a `sky_session` cookie is the fast-path signal for a signed-in visitor.
 * - Supabase: refreshes the auth cookie on every app route so pages, detail views, server
 *   actions and client-side navigations always see a fresh session (not only protected routes).
 * Pages and Server Actions still verify every request server-side; this proxy is only the first gate.
 * Deliberately self-contained: do not import app modules shared with pages (proxy runs in isolation).
 */

const SESSION_COOKIE = "sky_session";
const PROTECTED_PREFIXES = ["/observatory", "/onboarding"];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function loginRedirect(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  const explicitBackend = process.env.SKY_BACKEND?.trim().toLowerCase();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  // Respect SKY_BACKEND=local even when Supabase credentials happen to be present in the env.
  if (explicitBackend !== "local" && supabaseUrl && supabaseKey) {
    let normalizedUrl: string | null = null;
    try {
      const parsed = new URL(supabaseUrl);
      if ((parsed.protocol === "https:" || parsed.protocol === "http:") && (parsed.pathname === "/" || parsed.pathname === "")) {
        normalizedUrl = parsed.origin;
      }
    } catch {
      normalizedUrl = null;
    }
    if (!normalizedUrl) {
      if (isProtected(pathname)) return loginRedirect(request);
      return NextResponse.next();
    }
    let response = NextResponse.next({ request });
    const supabase = createServerClient(normalizedUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        },
      },
    });
    let signedIn = false;
    try {
      const { data } = await supabase.auth.getUser();
      signedIn = Boolean(data.user);
    } catch {
      signedIn = false;
    }
    if (!signedIn && isProtected(pathname)) {
      const redirect = loginRedirect(request);
      for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
      return redirect;
    }
    return response;
  }

  if (!isProtected(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return loginRedirect(request);
  return NextResponse.next();
}

export const config = {
  // Refresh the session on every page/route handler data request, but skip static assets.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon|apple-icon|robots.txt|sitemap.xml|.*\\..*).*)"],
};
