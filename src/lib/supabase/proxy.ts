import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";

/** Pages that need a login. */
const protectedPrefixes = ["/dashboard", "/admin", "/checkout"];
/** Pages that make no sense once logged in. */
const guestOnly = ["/login", "/register", "/forgot-password"];

const matches = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/**
 * Runs before every page: keeps the login session fresh and blocks pages the
 * visitor may not open. The pages check again on the server (defence in depth).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not put any code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  const path = request.nextUrl.pathname;

  /** Redirect while keeping any refreshed login cookies. */
  const redirectTo = (target: URL) => {
    const res = NextResponse.redirect(target);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  };

  if (!userId && protectedPrefixes.some((p) => matches(path, p))) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path + request.nextUrl.search);
    return redirectTo(login);
  }

  if (userId && matches(path, "/admin")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_banned")
      .eq("id", userId)
      .maybeSingle();
    if (profile?.role !== "admin" || profile.is_banned) {
      return redirectTo(new URL("/dashboard", request.url));
    }
  }

  if (userId && guestOnly.some((p) => matches(path, p))) {
    return redirectTo(new URL("/dashboard", request.url));
  }

  return response;
}
