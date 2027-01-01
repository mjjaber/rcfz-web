import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
export default defineConfig({
  site: 'https://rcflightzone.com', trailingSlash: 'always', build: { format: 'directory', inlineStylesheets: 'auto' },
  integrations: [sitemap({ filter: p => !p.includes('/thanks/') })], prefetch: { prefetchAll: false, defaultStrategy: 'hover' }, devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
