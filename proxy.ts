import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type AuthErrorLike = { code?: unknown; message?: unknown };

function isInvalidRefreshToken(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as AuthErrorLike;
  const code = typeof candidate.code === "string" ? candidate.code.toLowerCase() : "";
  const message = typeof candidate.message === "string" ? candidate.message : "";
  return code === "refresh_token_not_found" ||
    code === "invalid_refresh_token" ||
    code === "invalid_grant" ||
    /invalid refresh token|refresh token (not found|expired)/i.test(message);
}

function markAuthResponsePrivate(response: NextResponse): NextResponse {
  // Never let a CDN cache a response that may contain refreshed or cleared
  // Supabase session cookies and replay it to another visitor.
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

function clearSupabaseAuthCookies(request: NextRequest): NextResponse {
  const authCookieNames = request.cookies.getAll()
    .filter((cookie) => cookie.name.startsWith("sb-"))
    .map((cookie) => cookie.name);

  authCookieNames.forEach((name) => request.cookies.delete(name));
  const response = markAuthResponsePrivate(NextResponse.next({ request }));
  authCookieNames.forEach((name) => response.cookies.delete(name));
  return response;
}

export async function proxy(request: NextRequest) {
  // Keep the canonical Bangla homepage visible to search crawlers.
  // Search engines discover the English URL through hreflang and the sitemap;
  // geo-redirecting crawlers could otherwise hide the Bangla canonical URL.
  const userAgent = request.headers.get("user-agent") ?? "";
  const isSearchCrawler = /Googlebot|Google-InspectionTool|AdsBot-Google|bingbot|DuckDuckBot|Slurp|YandexBot|Applebot|OAI-SearchBot|ChatGPT-User|GPTBot|PerplexityBot|ClaudeBot|OpenSEO-Audit/i.test(userAgent);

  // Choose the initial homepage language from Vercel's country header for people.
  // A visitor's explicit language choice is remembered in a first-party cookie.
  if (request.nextUrl.pathname === "/" && !isSearchCrawler) {
    const preference = request.cookies.get("agriva-locale")?.value;
    const country = request.headers.get("x-vercel-ip-country")?.toUpperCase();
    const locale = preference === "bn" || preference === "en"
      ? preference
      : country === "BD" ? "bn" : "en";

    if (locale === "en") {
      const destination = request.nextUrl.clone();
      destination.pathname = "/en";
      return NextResponse.redirect(destination, 302);
    }
  }

  const locale = request.nextUrl.pathname === "/en" || request.nextUrl.pathname.startsWith("/en/") ? "en" : "bn";
  request.headers.set("x-agriva-locale", locale);

  // Most visitors are anonymous. Avoid a Supabase Auth network request when
  // there is no session cookie; preserve locale headers in NextResponse.
  const hasAuthCookie = request.cookies.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));
  if (!hasAuthCookie) return NextResponse.next({ request });

  let response = markAuthResponsePrivate(NextResponse.next({ request }));
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return response;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        // Keep the request cookie view in sync so Server Components in this
        // request see the refreshed session.
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = markAuthResponsePrivate(NextResponse.next({ request }));
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Refresh expired auth tokens before Server Components render. A revoked or
  // malformed refresh token cannot be refreshed; clear only Supabase auth
  // cookies so subsequent requests do not retry the same invalid token.
  try {
    const { error } = await supabase.auth.getUser();
    if (isInvalidRefreshToken(error)) response = clearSupabaseAuthCookies(request);
  } catch (error) {
    if (isInvalidRefreshToken(error)) response = clearSupabaseAuthCookies(request);
  }

  return markAuthResponsePrivate(response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)",
  ],
};
