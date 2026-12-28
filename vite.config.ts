import { defineConfig } from 'vite';

// base './' : GitHub Pages proje alt dizininde de çalışır.
export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
});
