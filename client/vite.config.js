import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Fail loudly if the port is taken: another port would be blocked by the API's CORS allowlist.
  server: { port: 5173, strictPort: true },
});
