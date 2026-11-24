/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { cspString } from './src/csp.ts'

// CSP only in the production build: the dev server needs inline scripts and websockets for HMR.
const csp: Plugin = {
  name: 'claudia-csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: cspString() }, injectTo: 'head-prepend' },
  ],
}

export default defineConfig({
  plugins: [react(), tailwindcss(), csp],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
})
