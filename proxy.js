import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

/**
 * Refreshes the Supabase session on every request so that expired cookies are
 * renewed before a Server Component tries to read them.
 */
export async function proxy(request) {
  // The old Vercel address still answers; send visitors to the real one (27 Dec, owner).
  // Only the production alias: preview deployments keep their own addresses for testing.
  if (request.headers.get("host") === "agdesk.vercel.app") {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, "https://ledgedesk.com");
    return NextResponse.redirect(url, 308);
  }
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        }
      }
    }
  );

  await supabase.auth.getUser();
  return response;
}

export const config = {
  // sw.js and the manifest are static files the browser fetches on its own; no session work needed.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw\\.js|offline\\.html|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
};
