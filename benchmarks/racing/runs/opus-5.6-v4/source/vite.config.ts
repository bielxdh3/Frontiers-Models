import { defineConfig } from 'vite';
// Relative base: the build runs from any folder of any static server and never needs the network.
export default defineConfig({ base: './', build: { target: 'es2022', outDir: 'dist', assetsDir: 'app', chunkSizeWarningLimit: 4000, sourcemap: false, copyPublicDir: true }, server: { port: 5173, strictPort: true, host: '127.0.0.1', hmr: false }, assetsInclude: [] });
