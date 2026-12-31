import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/features/auth/state";

/**
 * Supabase e-mail confirmation callback.
 *
 * Supports both flows:
 * - PKCE: `?code=...` -> exchangeCodeForSession
 * - Token hash e-mail templates: `?token_hash=...&type=email|signup|recovery` -> verifyOtp
 *
 * On success the session cookies are written and the visitor continues to `next`.
 * On failure they are sent back to /login with a friendly notice.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = sanitizeNextPath(url.searchParams.get("next"), "/onboarding");
  const redirectTo = (pathname: string, params?: Record<string, string>) => {
    const target = new URL(pathname, url.origin);
    if (params) for (const [key, value] of Object.entries(params)) target.searchParams.set(key, value);
    return NextResponse.redirect(target);
  };

  if (url.searchParams.get("error") || url.searchParams.get("error_description")) {
    return redirectTo("/login", { error: "confirmation", next });
  }

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const explicitBackend = process.env.SKY_BACKEND?.trim().toLowerCase();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (explicitBackend === "local" || !supabaseUrl || !supabaseKey) {
    return redirectTo("/login", { error: "confirmation", next });
  }
  let normalizedUrl: string;
  try {
    normalizedUrl = new URL(supabaseUrl).origin;
  } catch {
    return redirectTo("/login", { error: "confirmation", next });
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(normalizedUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
      },
    },
  });

  let confirmed = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    confirmed = !error;
  } else if (tokenHash && type) {
    const allowedTypes = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);
    if (allowedTypes.has(type)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type as "signup" | "invite" | "magiclink" | "recovery" | "email_change" | "email",
      });
      confirmed = !error;
    }
  }

  if (!confirmed) return redirectTo("/login", { error: "confirmation", next });
  return redirectTo(next);
}
