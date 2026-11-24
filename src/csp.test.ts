import { expect, test } from 'vitest'
import { CSP_DIRECTIVES, cspString } from './csp'

test('connect-src allows only the approved hosts', () => {
  expect(CSP_DIRECTIVES['connect-src']).toEqual([
    "'self'",
    'https://openrouter.ai',
    'https://api.open-meteo.com',
    'https://geocoding-api.open-meteo.com',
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
