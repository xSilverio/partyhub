import { defineConfig, loadEnv } from 'vite';
import { resolveSupabase } from './src/net/config';

// base './' : GitHub Pages proje alt dizininde de çalışır.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  resolveSupabase(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
  return {
    base: './',
    esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  };
});
