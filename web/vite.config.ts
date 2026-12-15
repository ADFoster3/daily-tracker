import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // While developing, the web app and the API run on different ports. Passing /api through
    // makes them look like one site to the browser, so the sign-in cookie just works.
    // Once deployed they really are one site, and this isn't used.
    proxy: { '/api': 'http://localhost:5037' },
  },
})
