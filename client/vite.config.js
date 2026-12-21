import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The single .env is at the repo root. Only VITE_ variables ever reach the browser.
  envDir: '..',
  // Fail loudly if the port is taken: another port would be blocked by the API's CORS allowlist.
  server: { port: 5173, strictPort: true },
});
