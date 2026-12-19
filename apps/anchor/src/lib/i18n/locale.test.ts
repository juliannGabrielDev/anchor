import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  MESSAGES,
  buildLocaleUrl,
  getNextLocale,
  isLocale,
  parseAcceptLanguage,
  resolveLocale,
} from './index';

describe('locale utilities', () => {
  it('validates supported locales strictly', () => {
    expect(isLocale('en')).toBe(true);
    expect(isLocale('es')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale('EN')).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it('prefers explicit query locale over cookie and Accept-Language', () => {
    expect(
      resolveLocale({
        queryLocale: 'es',
        cookieLocale: 'en',
        acceptLanguage: 'en-US,en;q=0.9',
      }),
    ).toBe('es');
  });

  it('falls back to cookie locale when query locale is absent or unsupported', () => {
    expect(
      resolveLocale({
        queryLocale: 'fr',
        cookieLocale: 'es',
        acceptLanguage: 'en-US,en;q=0.9',
      }),
    ).toBe('es');
  });

  it('selects the highest-quality supported language from Accept-Language', () => {
    expect(parseAcceptLanguage('fr-FR,fr;q=0.9,es-MX;q=0.8,en;q=0.7')).toBe('es');
    expect(parseAcceptLanguage('de-DE;q=0.9,en-GB;q=0.5,es;q=0.4')).toBe('en');
    expect(parseAcceptLanguage('es;q=0.0,en;q=0.6')).toBe('en');
    expect(parseAcceptLanguage('ja-JP,zh-CN;q=0.8')).toBeNull();
  });

  it('falls back to the default locale when no supported preference is present', () => {
    expect(
      resolveLocale({
        queryLocale: null,
        cookieLocale: 'de',
        acceptLanguage: 'pt-BR,pt;q=0.9',
      }),
    ).toBe(DEFAULT_LOCALE);
  });

  it('handles case-insensitive query and cookie inputs', () => {
    expect(resolveLocale({ queryLocale: 'ES' })).toBe('es');
    expect(resolveLocale({ cookieLocale: 'EN' })).toBe('en');
  });

  it('toggles between English and Spanish', () => {
    expect(getNextLocale('en')).toBe('es');
    expect(getNextLocale('es')).toBe('en');
  });

  it('keeps matching message keys across supported locales', () => {
    expect(Object.keys(MESSAGES.en).sort()).toEqual(Object.keys(MESSAGES.es).sort());
    expect(MESSAGES.en.architectureItems.length).toBe(MESSAGES.es.architectureItems.length);
  });

  it('updates the lang query param while preserving unrelated params and fragment', () => {
    const updated = buildLocaleUrl(new URL('http://127.0.0.1:4173/?foo=bar&lang=es#scope'), 'en');
    expect(updated.pathname).toBe('/');
    expect(updated.searchParams.get('lang')).toBe('en');
    expect(updated.searchParams.get('foo')).toBe('bar');
    expect(updated.hash).toBe('#scope');

    const added = buildLocaleUrl(new URL('http://127.0.0.1:4173/?ref=nav#top'), 'es');
    expect(added.searchParams.get('lang')).toBe('es');
    expect(added.searchParams.get('ref')).toBe('nav');
    expect(added.hash).toBe('#top');
  });
});
