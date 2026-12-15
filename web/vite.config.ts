import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Makes the app installable. It writes the manifest (name, icon, colors) and a service worker,
    // a small script that keeps a copy of the app's files on the phone so it opens quickly.
    VitePWA({
      registerType: 'autoUpdate', // fetch new versions in the background
      manifest: {
        id: '/',
        name: 'Daily Tracker',
        short_name: 'Tracker',
        description: 'Food, water, steps, workouts and weight on one screen.',
        start_url: '/',
        display: 'standalone', // open like an app, without the browser's bars
        background_color: '#f5f6f4',
        theme_color: '#f5f6f4',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Only the app's own files are kept. /api always goes to the server.
      workbox: { navigateFallbackDenylist: [/^\/api/] },
    }),
  ],
  server: {
    // While developing, the web app and the API run on different ports. Passing /api through
    // makes them look like one site to the browser, so the sign-in cookie just works.
    // Once deployed they really are one site, and this isn't used.
    proxy: { '/api': 'http://localhost:5037' },
  },
})
