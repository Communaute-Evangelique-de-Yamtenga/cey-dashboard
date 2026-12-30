import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function buildCsp(nonce: string): string {
  const supabaseOrigin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
  const apiOrigin = new URL(process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000").origin;
  const scriptSrc = process.env.NODE_ENV !== "production"
    ? `'nonce-${nonce}' 'unsafe-eval'`
    : `'nonce-${nonce}'`;
  return [
    "default-src 'self'",
    `script-src 'self' ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://res.cloudinary.com https://urqdhcgrvrdjilcpbniy.supabase.co`,
    `connect-src 'self' ${supabaseOrigin} ${apiOrigin} https://*.supabase.co`,
    "font-src 'self' data:",
    "frame-src https://www.google.com https://maps.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}


export async function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  // Next lit le nonce dans la requête : sans ces en-têtes, ses scripts sont bloqués en ligne.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", csp);
  requestHeaders.set("x-nonce", nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("x-nonce", nonce);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const isActivationPage = request.nextUrl.pathname === "/login/activation";

  if (!user && request.nextUrl.pathname !== "/login" && !isActivationPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const isPasswordReset = request.nextUrl.searchParams.get("reset") === "1";

  if (user && request.nextUrl.pathname === "/login" && !isActivationPage && !isPasswordReset) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icones/).*)"],
};
