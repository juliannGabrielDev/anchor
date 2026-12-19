<script lang="ts">
  interface Props {
    label: string;
    tone?: 'active' | 'planned' | 'neutral';
  }

  let { label, tone = 'neutral' }: Props = $props();

  const toneClasses = $derived(
    tone === 'active'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
      : tone === 'planned'
        ? 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300'
        : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  );
</script>

<span
  class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide {toneClasses}"
>
  {label}
</span>
