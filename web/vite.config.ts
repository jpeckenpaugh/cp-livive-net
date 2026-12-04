import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
//
// In production, nginx serves the SPA and proxies `/api/*` → backend while
// stripping the `/api` prefix. The dev proxy below mirrors that behaviour so
// `npm run dev` works unchanged against a local backend on :3000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
