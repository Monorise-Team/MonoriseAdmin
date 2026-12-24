import { applySessionCookies, forwardSessionCookie } from "@monorise-team/auth/operator";
import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/server/auth";
import { config as serverConfig } from "@/server/config";

/** Strony dostępne bez logowania. */
const PUBLIC_PAGES = new Set(["/signed-out"]);

/**
 * Przed każdą stroną panelu: sesja z ciasteczka, odświeżona z wyprzedzeniem (Server Component nie zapisze
 * `Set-Cookie`, ADR-0098). Bez sesji: logowanie kluczem dostępu i powrót na tę samą stronę. Trasy API sprawdzają
 * sesję same.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/") || PUBLIC_PAGES.has(pathname)) return NextResponse.next();

  const auth = getAuth();
  const session = await auth.getSession(request).catch(() => null);
  if (!session) {
    // Adres z ustawień: w kontenerze `request.url` wskazuje jego adres wewnętrzny, a nie adres panelu
    const signIn = new URL("/api/auth/sign-in", serverConfig.appUrl);
    signIn.searchParams.set("returnTo", `${pathname}${search}`);
    return NextResponse.redirect(signIn);
  }
  const response = NextResponse.next({ request: { headers: forwardSessionCookie(request, session) } });
  return applySessionCookies(response, session);
}

export const config = {
  // Wszystko poza plikami Next.js i statycznymi
  matcher: ["/((?!_next/|favicon.ico|robots.txt).*)"],
};
