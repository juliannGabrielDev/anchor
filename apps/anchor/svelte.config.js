import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const cloudflareAdapter = adapter();

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter:
      process.env.ANCHOR_DISABLE_PLATFORM_PROXY === '1'
        ? { ...cloudflareAdapter, emulate: undefined }
        : cloudflareAdapter,
  },
};

export default config;
