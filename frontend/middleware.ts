import { NextRequest, NextResponse } from "next/server";

const LOCALES = ["ur", "en"] as const;
type Locale = (typeof LOCALES)[number];

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const pathname = request.nextUrl.pathname;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return response;
  }

  // No redirect — pages live at root. Locale is detected client-side
  // by IntlProviderWrapper from the first pathname segment.
  return response;
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
