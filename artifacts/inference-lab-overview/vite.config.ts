import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

import { sdmVitePlugin } from './src/.sdm/sdmVitePlugin';

const port = Number(process.env.PORT || '4173');
const requestedBasePath = process.env.BASE_PATH || '/';
const basePath = requestedBasePath.endsWith('/')
  ? requestedBasePath
  : `${requestedBasePath}/`;

export default defineConfig({
  base: basePath,
  plugins: [react(), tailwindcss(), sdmVitePlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
    // The editor eagerly loads its slide modules to preserve workspace export behavior.
    chunkSizeWarningLimit: 1300,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
