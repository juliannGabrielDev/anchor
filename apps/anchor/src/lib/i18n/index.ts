export const SUPPORTED_LOCALES = ['en', 'es'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_COOKIE_NAME = 'anchor_locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function parseAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) {
    return null;
  }

  const candidates = header
    .split(',')
    .map((part, index) => {
      const [rawTag = '', ...params] = part.trim().split(';');
      const tag = rawTag.trim().toLowerCase();
      const qParam = params.find((p) => p.trim().startsWith('q='));
      const qValue = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      const quality = Number.isFinite(qValue) ? qValue : 0;
      return { tag, quality, index };
    })
    .filter((item) => item.tag.length > 0 && item.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const candidate of candidates) {
    const base = candidate.tag.split('-')[0];
    if (isLocale(base)) {
      return base;
    }
  }

  return null;
}

export interface ResolveLocaleInput {
  queryLocale?: string | null;
  cookieLocale?: string | null;
  acceptLanguage?: string | null;
}

export function resolveLocale({
  queryLocale,
  cookieLocale,
  acceptLanguage,
}: ResolveLocaleInput): Locale {
  if (queryLocale && isLocale(queryLocale.toLowerCase())) {
    return queryLocale.toLowerCase() as Locale;
  }

  if (cookieLocale && isLocale(cookieLocale.toLowerCase())) {
    return cookieLocale.toLowerCase() as Locale;
  }

  return parseAcceptLanguage(acceptLanguage) ?? DEFAULT_LOCALE;
}

export function getNextLocale(current: Locale): Locale {
  return current === 'en' ? 'es' : 'en';
}

export function buildLocaleUrl(currentUrl: URL, locale: Locale): URL {
  const nextUrl = new URL(currentUrl);
  nextUrl.searchParams.set('lang', locale);
  return nextUrl;
}

export interface Messages {
  skipToContent: string;
  pageTitle: string;
  pageDescription: string;
  brandLabel: string;
  brandStage: string;
  navLabel: string;
  languageSwitchLabel: string;
  languageOptionEn: string;
  languageOptionEs: string;
  languageAnnounce: string;
  heroBadge: string;
  heroHeading: string;
  heroLead: string;
  architectureTitle: string;
  architectureItems: ReadonlyArray<{
    title: string;
    description: string;
    status: string;
  }>;
  scopeTitle: string;
  scopeBody: string;
  scopeNote: string;
  footerText: string;
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    skipToContent: 'Skip to main content',
    pageTitle: 'Anchor — Identity Foundations (Preview)',
    pageDescription:
      'Temporary preview shell for Anchor, a centralized identity service for first-party applications.',
    brandLabel: 'Anchor',
    brandStage: 'Temporary branding · 0.1.0 shell',
    navLabel: 'Primary controls',
    languageSwitchLabel: 'Language',
    languageOptionEn: 'English',
    languageOptionEs: 'Español',
    languageAnnounce: 'Language set to English.',
    heroBadge: 'Foundations preview',
    heroHeading: 'One identity across first-party apps.',
    heroLead:
      'Anchor is being built as a centralized identity and single sign-on service. This page verifies the bilingual application shell, accessibility baseline, and local tooling.',
    architectureTitle: 'Initial scope',
    architectureItems: [
      {
        title: 'First-party boundary',
        description:
          'Only registered first-party applications will integrate with Anchor. Zumbo is the first planned client.',
        status: 'Planned',
      },
      {
        title: 'Bilingual from day one',
        description:
          'English and Spanish copy share a typed locale module with keyboard-accessible switching and synchronized document language.',
        status: 'Active',
      },
      {
        title: 'Identity & persistence',
        description:
          'Authentication, consent, device sessions, and database migrations are intentionally excluded from this milestone.',
        status: 'Deferred',
      },
    ],
    scopeTitle: 'Milestone status',
    scopeBody:
      'No database, authentication provider, or production deployment is configured in this shell.',
    scopeNote: 'All text and styling on this preview are temporary.',
    footerText: 'Anchor · Milestone 0.1.0 local shell · Temporary branding',
  },
  es: {
    skipToContent: 'Saltar al contenido principal',
    pageTitle: 'Anchor — Base de identidad (Vista previa)',
    pageDescription:
      'Vista previa temporal de Anchor, un servicio de identidad centralizada para aplicaciones propias.',
    brandLabel: 'Anchor',
    brandStage: 'Marca temporal · base 0.1.0',
    navLabel: 'Controles principales',
    languageSwitchLabel: 'Idioma',
    languageOptionEn: 'English',
    languageOptionEs: 'Español',
    languageAnnounce: 'Idioma cambiado a español.',
    heroBadge: 'Vista previa de la base',
    heroHeading: 'Una identidad para nuestras aplicaciones propias.',
    heroLead:
      'Anchor se diseña como un servicio centralizado de identidad e inicio de sesión único. Esta página verifica la base bilingüe, la accesibilidad y las herramientas locales.',
    architectureTitle: 'Alcance inicial',
    architectureItems: [
      {
        title: 'Límite de aplicaciones propias',
        description:
          'Solo aplicaciones propias registradas se integrarán con Anchor. Zumbo es el primer cliente previsto.',
        status: 'Planificado',
      },
      {
        title: 'Bilingüe desde el inicio',
        description:
          'Los textos en inglés y español comparten un módulo tipado con cambio accesible por teclado y atributo lang sincronizado.',
        status: 'Activo',
      },
      {
        title: 'Identidad y persistencia',
        description:
          'La autenticación, el consentimiento, las sesiones de dispositivo y las migraciones de base de datos quedan fuera de este hito.',
        status: 'Diferido',
      },
    ],
    scopeTitle: 'Estado del hito',
    scopeBody:
      'Esta base no configura base de datos, proveedores de autenticación ni despliegue a producción.',
    scopeNote: 'Todos los textos y estilos de esta vista previa son temporales.',
    footerText: 'Anchor · Base local 0.1.0 · Marca temporal',
  },
};
