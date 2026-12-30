import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The frontend never talks to Ring APIs directly. All authenticated Ring
// requests go through the Express proxy, reached via the /api proxy below.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
});
