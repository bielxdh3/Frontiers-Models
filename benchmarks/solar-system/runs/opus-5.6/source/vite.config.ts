import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Relative base: the build must run from any folder of any static server, offline. Credits and the font's licence travel with it.
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 },
  plugins: [{ name: 'credits', apply: 'build', closeBundle() { copyFileSync('ASSET-LICENSES.md', 'dist/ASSET-LICENSES.md'); copyFileSync('src/ui/fonts/OFL.txt', 'dist/OFL.txt'); } }],
  server: { port: 5180, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
