<script lang="ts">
  import type { Locale } from '$lib/i18n';

  interface Props {
    locale: Locale;
    groupLabel: string;
    enLabel: string;
    esLabel: string;
    onSelect: (next: Locale) => void;
  }

  let { locale, groupLabel, enLabel, esLabel, onSelect }: Props = $props();

  const options = $derived<ReadonlyArray<{ code: Locale; label: string; short: string }>>([
    { code: 'en', label: enLabel, short: 'EN' },
    { code: 'es', label: esLabel, short: 'ES' },
  ]);
</script>

<div
  role="group"
  aria-label={groupLabel}
  class="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900"
>
  {#each options as option (option.code)}
    {@const active = locale === option.code}
    <button
      type="button"
      aria-pressed={active}
      lang={option.code}
      data-locale-option={option.code}
      onclick={() => onSelect(option.code)}
      class="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors {active
        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'}"
    >
      <span class="sr-only">{option.label}</span>
      <span aria-hidden="true">{option.short}</span>
    </button>
  {/each}
</div>
