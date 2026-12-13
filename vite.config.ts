import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { portfolioPages } from './scripts/portfolioPages';

export default defineConfig({
  base: '/',
  plugins: [react(), portfolioPages()],
  build: {
    rollupOptions: { input: { index: 'index.html', reader: 'src/reader.css', gallery: 'src/reader.tsx' } },
    target: 'es2022',
    cssCodeSplit: true,
    sourcemap: false,
  },
});
