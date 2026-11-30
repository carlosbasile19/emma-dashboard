import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

const PUBLIC_PATHS = ["/login", "/auth", "/invite", "/billing/setup"];

function isPublic(path: string): boolean {
  return PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

// Refreshes the Supabase session cookie on every request and gates dashboard routes.
export async function updateSession(request: NextRequest) {
  // Outcomes moved onto Overview. Do this before auth so a bookmark still
  // keeps its range and campaign query if the session check is slow.
  const path = request.nextUrl.pathname;
  if (path === "/dashboard/outcomes" || path.startsWith("/dashboard/outcomes/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: getUser() validates the JWT with Supabase (don't trust getSession alone).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLanding = path === "/"; // public marketing page

  // Unauthenticated → bounce protected routes to /login (landing + /login + /auth stay open).
  if (!user && !isLanding && !isPublic(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Authenticated visiting /login → send to the dashboard.
  if (user && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}
