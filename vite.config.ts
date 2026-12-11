import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev playground / demo site. The library itself is built with tsup.
export default defineConfig({
  root: 'src/demo',
  base: './',
  plugins: [react()],
  build: {
    outDir: '../../demo-dist',
    emptyOutDir: true,
  },
});
