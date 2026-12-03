import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function stripStaticFallbackPlugin() {
  return {
    name: 'strip-github-pages-fallback',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(/<!-- GH_PAGES_FALLBACK_START -->[\s\S]*?<!-- GH_PAGES_FALLBACK_END -->/g, '');
    },
  };
}

export default defineConfig({
  plugins: [react(), stripStaticFallbackPlugin()],
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
