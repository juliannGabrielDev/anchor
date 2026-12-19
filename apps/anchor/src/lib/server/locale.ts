import { LOCALE_COOKIE_NAME, type Locale, resolveLocale } from '$lib/i18n';
import type { Cookies } from '@sveltejs/kit';

export function getRequestLocale(url: URL, cookies: Cookies, headers: Headers): Locale {
  return resolveLocale({
    queryLocale: url.searchParams.get('lang'),
    cookieLocale: cookies.get(LOCALE_COOKIE_NAME),
    acceptLanguage: headers.get('accept-language'),
  });
}
