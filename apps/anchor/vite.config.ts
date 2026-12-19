import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const isTestMode = (process.env.ANCHOR_ENV ?? '').trim().toLowerCase() === 'test';
const cloudflareAdapter = adapter(isTestMode ? { persistState: false } : undefined);

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter:
        process.env.ANCHOR_DISABLE_PLATFORM_PROXY === '1'
          ? { ...cloudflareAdapter, emulate: undefined }
          : cloudflareAdapter,
    }),
  ],
  test: {
    include: ['src/**/*.{test,spec}.{js,ts}'],
    environment: 'node',
  },
});
