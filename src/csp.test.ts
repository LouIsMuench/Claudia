import { expect, test } from 'vitest'
import { CSP_DIRECTIVES, NATIVE_CSP_DIRECTIVES, cspString } from './csp'

test('connect-src allows only the approved hosts', () => {
  expect(CSP_DIRECTIVES['connect-src']).toEqual([
    "'self'",
    'https://openrouter.ai',
    'https://api.open-meteo.com',
    'https://geocoding-api.open-meteo.com',
    'https://archive-api.open-meteo.com',
    'https://huggingface.co',
    'https://*.hf.co',
  ])
})

test('scripts never allow inline or eval', () => {
  const script = CSP_DIRECTIVES['script-src']!.join(' ')
  expect(script).not.toMatch(/unsafe-inline|unsafe-eval|\*/)
})

test('serialises to a meta-tag policy string', () => {
  expect(cspString()).toContain("default-src 'self'; script-src 'self'")
  expect(cspString()).toContain("object-src 'none'")
})

test('the WebView policy keeps the same hosts and script rules, without a manifest', () => {
  expect(NATIVE_CSP_DIRECTIVES['connect-src']).toEqual(CSP_DIRECTIVES['connect-src'])
  expect(NATIVE_CSP_DIRECTIVES['script-src']).toEqual(["'self'"])
  expect(cspString('native')).toContain("manifest-src 'none'")
})
