import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config'

// Icons are generated from public/logo.svg at build time; maskable/apple get the accent colour as background.
const accent = { background: '#b84a6e' }

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...preset,
    maskable: { ...preset.maskable, resizeOptions: accent },
    apple: { ...preset.apple, resizeOptions: accent },
  },
  images: ['public/logo.svg'],
})
