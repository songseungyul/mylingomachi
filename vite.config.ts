import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig(({ mode }) => ({
  // relative asset paths, so the site also works from a sub-path (GitHub Pages)
  base: './',
  // Offline rendering caches and model checkpoints are not served assets.
  server: { host: true, watch: { ignored: ['**/e2e-out/**'] } },
  // three.js alone is ~600 KB (170 KB gzipped); one file is fine for this app
  build: { chunkSizeWarningLimit: 900 },
  // `npm run dev:phone`: https with a self-signed certificate, so a phone on
  // the same Wi-Fi may use the microphone (browsers allow it only on https or
  // localhost). The phone warns about the certificate once; continue past it.
  plugins: mode === 'phone' ? [basicSsl()] : [],
}));
