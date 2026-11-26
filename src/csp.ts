// Single source of truth for the Content Security Policy (injected as meta tag at build time).
// New external hosts only together with the test in csp.test.ts.
export const CONNECT_HOSTS = [
  'https://openrouter.ai',
  'https://api.open-meteo.com',
  'https://geocoding-api.open-meteo.com',
  // last year's weather for trips beyond the 16-day forecast (Phase 7.7)
  'https://archive-api.open-meteo.com',
  // segmentation model files (ormbg); huggingface.co redirects the large files to a regional *.hf.co CDN
  'https://huggingface.co',
  'https://*.hf.co',
] as const

export const CSP_DIRECTIVES: Record<string, readonly string[]> = {
  'default-src': ["'self'"],
  'script-src': ["'self'"],
  // React and motion set inline styles; no user-controlled CSS exists.
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'blob:', 'data:'],
  'connect-src': ["'self'", ...CONNECT_HOSTS],
  'worker-src': ["'self'", 'blob:'],
  'manifest-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'none'"],
}

// The Capacitor WebView serves the app from https://localhost ('self'); its bridge script is injected at
// document start (not inline) and plugin calls bypass fetch, so it needs no extra host. It has no web manifest.
export const NATIVE_CSP_DIRECTIVES: Record<string, readonly string[]> = {
  ...CSP_DIRECTIVES,
  'manifest-src': ["'none'"],
}

export function cspString(target: 'web' | 'native' = 'web'): string {
  return Object.entries(target === 'native' ? NATIVE_CSP_DIRECTIVES : CSP_DIRECTIVES)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ')
}
