import { getRequestLocale } from '$lib/server/locale';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
  const locale = getRequestLocale(event.url, event.cookies, event.request.headers);
  event.locals.locale = locale;

  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%lang%', locale),
  });
};
