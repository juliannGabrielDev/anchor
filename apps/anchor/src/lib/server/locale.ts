import type { Cookies } from '@sveltejs/kit';
import { LOCALE_COOKIE_NAME, type Locale, resolveLocale } from '#lib/i18n';

export function getRequestLocale(url: URL, cookies: Cookies, headers: Headers): Locale {
  return resolveLocale({
    queryLocale: url.searchParams.get('lang'),
    cookieLocale: cookies.get(LOCALE_COOKIE_NAME),
    acceptLanguage: headers.get('accept-language'),
  });
}
