import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// EDU-53: dev server proxies /api to the FastAPI backend on port 8000
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
});
