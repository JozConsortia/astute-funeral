import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the Spring Boot API runs on :8080 and Vite proxies to it.
// `npm run build` writes straight into Spring Boot's static folder, so the
// backend jar serves the whole site in production.
// BACKEND_URL points the dev server at another backend, e.g. a second copy on a test database.
declare const process: { env: Record<string, string | undefined> }; // (no @types/node needed for this one line)
const backend = process.env.BACKEND_URL || 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': backend,
      '/robots.txt': backend,
      '/sitemap.xml': backend,
    },
  },
  build: {
    outDir: '../backend/src/main/resources/static',
    emptyOutDir: true,
  },
});
