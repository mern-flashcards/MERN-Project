// Temporary local-testing config (untracked): serves this checkout's frontend
// on :3000 but sends API calls to the deployed backend, so no local
// API/Mongo is needed. NOTE: you are reading and writing PRODUCTION data.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const target = 'https://mern.sigfoid.com';
const api = { target, changeOrigin: true, secure: true };

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    proxy: { '/auth': api, '/users': api, '/classes': api, '/decks': api },
  },
});
