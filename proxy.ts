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

const PRIVATE_NOINDEX_ROUTE_PREFIXES = [
  "/admin", "/super-admin", "/dashboard", "/seller", "/plant-seller",
  "/account", "/profile", "/orders", "/farms", "/farmer", "/reseller",
  "/wholesaler", "/auth", "/login", "/signup", "/checkout", "/cart",
  "/plant-market/checkout", "/plant-market/orders",
] as const;

function shouldNoindexPrivateRoute(pathname: string): boolean {
  return PRIVATE_NOINDEX_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function markPrivateRouteNoindex(response: NextResponse, pathname: string): NextResponse {
  if (shouldNoindexPrivateRoute(pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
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
  const response = markPrivateRouteNoindex(markAuthResponsePrivate(NextResponse.next({ request })), request.nextUrl.pathname);
  authCookieNames.forEach((name) => response.cookies.delete(name));
  return response;
}

export async function proxy(request: NextRequest) {
  const locale = request.nextUrl.pathname === "/en" || request.nextUrl.pathname.startsWith("/en/") ? "en" : "bn";
  request.headers.set("x-agriva-locale", locale);

  // Most visitors are anonymous. Avoid a Supabase Auth network request when
  // there is no session cookie; preserve locale headers in NextResponse.
  const hasAuthCookie = request.cookies.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));
  if (!hasAuthCookie) return markPrivateRouteNoindex(NextResponse.next({ request }), request.nextUrl.pathname);

  let response = markPrivateRouteNoindex(markAuthResponsePrivate(NextResponse.next({ request })), request.nextUrl.pathname);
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

  return markPrivateRouteNoindex(markAuthResponsePrivate(response), request.nextUrl.pathname);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)",
  ],
};
