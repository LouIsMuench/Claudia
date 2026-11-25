/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { cspString } from './src/csp.ts'

// CSP only in the production build: the dev server needs inline scripts and websockets for HMR.
const csp = (native: boolean): Plugin => ({
  name: 'claudia-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: cspString(native ? 'native' : 'web') },
      injectTo: 'head-prepend',
    },
  ],
})

// `vite build --mode native` (npm run build:native): app for the Capacitor WebView, without service worker and manifest.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    csp(mode === 'native'),
    mode !== 'native' &&
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'] },
      pwaAssets: { config: true, overrideManifestIcons: true, injectThemeColor: false },
      manifest: {
        name: 'Claudia',
        short_name: 'Claudia',
        description: 'Dein Kleiderschrank und deine Outfit-Beraterin',
        lang: 'de',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#faf6f3',
        theme_color: '#faf6f3',
      },
    }),
  ],
  // IPv4 so that 'adb reverse' reaches the server (Node may bind localhost to ::1 only). '--host' still overrides.
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
}))
