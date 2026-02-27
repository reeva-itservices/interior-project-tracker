import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Create a Supabase client for use in middleware.
 * This refreshes the session cookie on every request.
 */
function createMiddlewareClient(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  return { supabase, response: supabaseResponse };
}

/** Routes that don't require auth */
const PUBLIC_ROUTES = ["/login", "/auth/callback", "/shared"];

/** Static asset prefixes to skip middleware entirely */
const SKIP_PREFIXES = ["/_next", "/favicon.ico", "/api/supabase-image"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static assets
  if (SKIP_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const { supabase, response } = createMiddlewareClient(request);

  // Refresh the session (important for cookie refresh)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    // If already logged in and hitting /login, redirect to home
    if (pathname === "/login" && user) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return response;
  }

  // Not authenticated → redirect to login
  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Whitelist check — only whitelisted emails get full dashboard access.
  // Shared users (non-whitelisted) can only access /shared/* routes (handled above).
  const whitelisted = (process.env.WHITELISTED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase());

  const userEmail = user.email?.toLowerCase() ?? "";

  if (!whitelisted.includes(userEmail)) {
    // Check if the user has any project shares — if so, let them through
    const { count } = await supabase
      .from("project_shares")
      .select("*", { count: "exact", head: true })
      .eq("shared_with_user_id", user.id);

    if (!count || count === 0) {
      // No shares and not whitelisted — unauthorized
      return NextResponse.redirect(new URL("/login?error=unauthorized", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public folder files
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
