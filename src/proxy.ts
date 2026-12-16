import { getSessionCookie } from "better-auth/cookies";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";

const handleIntl = createIntlMiddleware(routing);

const LOCALIZED_PATH = /^\/(ru|uz)(\/.*)?$/;

/**
 * 1) добавляет язык в адрес (/ → /ru);
 * 2) без cookie входа отправляет на страницу входа.
 *
 * Это только быстрая проверка. Настоящая проверка прав выполняется
 * на сервере в каждой странице и действии (src/lib/session.ts).
 */
export default function proxy(request: NextRequest) {
  const intlResponse = handleIntl(request);

  const match = LOCALIZED_PATH.exec(request.nextUrl.pathname);
  if (!match) return intlResponse; // next-intl сам перенаправит на /ru

  const [, locale, rest = ""] = match;
  const isLoginPage = rest === "/login" || rest.startsWith("/login/");

  if (!isLoginPage && !getSessionCookie(request)) {
    return NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  }

  return intlResponse;
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};
