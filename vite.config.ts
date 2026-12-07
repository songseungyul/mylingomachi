import { defineConfig } from 'vite';

export default defineConfig({
  // relative asset paths, so the site also works from a sub-path (GitHub Pages)
  base: './',
  server: { host: true },
});
