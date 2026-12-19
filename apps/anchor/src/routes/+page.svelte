<script lang="ts">
  import { replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import LanguageSwitch from '#lib/components/LanguageSwitch.svelte';
  import StatusBadge from '#lib/components/StatusBadge.svelte';
  import SurfaceCard from '#lib/components/SurfaceCard.svelte';
  import { buildLocaleUrl, LOCALE_COOKIE_NAME, type Locale, MESSAGES } from '#lib/i18n';
  import type { LayoutData } from './$types';

  const browser = typeof window !== 'undefined';

  interface Props {
    data: LayoutData;
  }

  let { data }: Props = $props();

  let selectedLocale = $state<Locale | null>(null);
  let announcement = $state('');

  const locale = $derived<Locale>(selectedLocale ?? data.locale);
  const copy = $derived(MESSAGES[locale]);

  $effect(() => {
    if (browser) {
      document.documentElement.lang = locale;
    }
  });

  function handleLocaleSelect(next: Locale) {
    if (next === locale) {
      return;
    }

    selectedLocale = next;
    announcement = MESSAGES[next].languageAnnounce;

    if (browser) {
      document.documentElement.lang = next;
      document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
      const nextUrl = buildLocaleUrl(new URL(window.location.href), next);
      if (nextUrl.href !== window.location.href) {
        replaceState(nextUrl, page.state);
      }
    }
  }

  function statusTone(index: number): 'active' | 'planned' | 'neutral' {
    if (index === 1) return 'active';
    if (index === 0) return 'planned';
    return 'neutral';
  }
</script>

<svelte:head>
  <title>{copy.pageTitle}</title>
  <meta name="description" content={copy.pageDescription} />
</svelte:head>

<a
  href="#main-content"
  class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white dark:focus:bg-slate-100 dark:focus:text-slate-950"
>
  {copy.skipToContent}
</a>

<div class="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8 sm:px-8">
  <header class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
    <div class="flex items-center gap-3">
      <div
        aria-hidden="true"
        class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold tracking-tight text-white dark:bg-slate-100 dark:text-slate-950"
      >
        A
      </div>
      <div>
        <p class="text-base font-semibold tracking-tight text-slate-950 dark:text-white">
          {copy.brandLabel}
        </p>
        <p class="text-xs text-slate-600 dark:text-slate-400">
          {copy.brandStage}
        </p>
      </div>
    </div>

    <nav aria-label={copy.navLabel} class="flex items-center gap-3">
      <span class="text-sm font-medium text-slate-600 dark:text-slate-400">
        {copy.languageSwitchLabel}
      </span>
      <LanguageSwitch
        {locale}
        groupLabel={copy.languageSwitchLabel}
        enLabel={copy.languageOptionEn}
        esLabel={copy.languageOptionEs}
        onSelect={handleLocaleSelect}
      />
    </nav>
  </header>

  <p class="sr-only" aria-live="polite" aria-atomic="true">
    {announcement}
  </p>

  <main id="main-content" class="flex-1 py-12 sm:py-16">
    <section aria-labelledby="hero-heading" class="max-w-3xl space-y-5">
      <StatusBadge label={copy.heroBadge} tone="planned" />
      <h1
        id="hero-heading"
        class="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl dark:text-white"
      >
        {copy.heroHeading}
      </h1>
      <p class="text-lg leading-relaxed text-slate-600 dark:text-slate-300">
        {copy.heroLead}
      </p>
    </section>

    <section aria-labelledby="scope-heading" class="mt-12 space-y-6">
      <h2
        id="scope-heading"
        class="text-xl font-semibold tracking-tight text-slate-950 dark:text-white"
      >
        {copy.architectureTitle}
      </h2>

      <div class="grid gap-5 md:grid-cols-3">
        {#each copy.architectureItems as item, index (item.title)}
          <SurfaceCard class="flex h-full flex-col gap-3">
            <div class="flex items-center justify-between gap-2">
              <StatusBadge label={item.status} tone={statusTone(index)} />
            </div>
            <h3 class="text-base font-semibold text-slate-950 dark:text-white">
              {item.title}
            </h3>
            <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {item.description}
            </p>
          </SurfaceCard>
        {/each}
      </div>
    </section>

    <section aria-labelledby="status-heading" class="mt-10">
      <SurfaceCard class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div class="space-y-1">
          <h2
            id="status-heading"
            class="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            {copy.scopeTitle}
          </h2>
          <p class="text-sm text-slate-700 dark:text-slate-300">
            {copy.scopeBody}
          </p>
        </div>
        <p class="shrink-0 text-xs text-slate-500 dark:text-slate-400">
          {copy.scopeNote}
        </p>
      </SurfaceCard>
    </section>
  </main>

  <footer class="border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
    {copy.footerText}
  </footer>
</div>
