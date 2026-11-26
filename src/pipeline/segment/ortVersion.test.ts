import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const version = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8')).version

// The worker serves ORT's wasm from our own onnxruntime-web; it must be the build transformers.js was made for.
test('onnxruntime-web matches the version transformers.js depends on', () => {
  const wanted = JSON.parse(readFileSync('node_modules/@huggingface/transformers/package.json', 'utf8')).dependencies['onnxruntime-web']
  expect(version('node_modules/onnxruntime-web/package.json')).toBe(wanted)
})
