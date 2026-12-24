import { deflateSync } from 'node:zlib'
import { expect, test } from 'vitest'
import { tryOnPrompt } from '../src/features/tryon/tryOn'
import { generateImage } from '../src/services/openrouter/client'
import { DEFAULT_MODELS } from '../src/services/openrouter/defaults'

// One real try-on request (placeholder figure + a plain red top as reference). Costs a few cents, so only with a key:
//   $env:OPENROUTER_API_KEY = '...'; npx vitest run tests/tryon-live.test.ts
// Optional IMAGE_MODEL overrides the default. Writes the result to tests/tryon-live-result.<ext> (git-ignored).

const KEY = process.env.OPENROUTER_API_KEY

/** Solid-colour RGB PNG, built by hand so the test needs no image library. */
function solidPng(w: number, h: number, [r, g, b]: [number, number, number]) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (buf: Buffer) => {
    let c = 0xffffffff
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc(body), body.length + 4)
    return out
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr.set([8, 2, 0, 0, 0], 8)
  const row = Buffer.from([0, ...Array.from({ length: w }, () => [r, g, b]).flat()])
  const raw = Buffer.concat(Array.from({ length: h }, () => row))
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

const BODY = { heightCm: 162, bustCm: 92, waistCm: 74, hipCm: 104, insideLegCm: 74, updatedAt: 0 }

test.skipIf(!KEY)('live try-on returns an image and a cost', { timeout: 200_000 }, async () => {
  const model = process.env.IMAGE_MODEL ?? DEFAULT_MODELS.image
  const top = `data:image/png;base64,${solidPng(256, 256, [200, 30, 40]).toString('base64')}`
  const started = Date.now()
  const { blob, cost } = await generateImage(KEY!, {
    model,
    // PLAN 9.8: with her measurements, so the figure can be checked against them
    prompt: tryOnPrompt('placeholder', ['top (a plain red crew-neck t-shirt)'], [], BODY),
    references: [top],
    aspectRatio: '2:3',
    signal: AbortSignal.timeout(180_000),
  })
  const { writeFileSync } = await import('node:fs')
  writeFileSync(`tests/tryon-live-result.${blob.type.split('/')[1] ?? 'png'}`, new Uint8Array(await blob.arrayBuffer()))
  console.log(`${model}: ${(Date.now() - started) / 1000} s, ${blob.type}, ${blob.size} bytes, cost ${cost} USD`)
  expect(blob.size).toBeGreaterThan(10_000)
})

// PLAN 9.13: the estimate on the button was only ever checked against one reference. A real outfit sends up to five,
// each a 1024 px cutout, so this compares the number she sees with what the run actually costs.
test.skipIf(!KEY)('estimate holds for five references', { timeout: 200_000 }, async () => {
  const { imagePricing } = await import('../src/services/openrouter/client')
  const { estimateUsd } = await import('../src/features/tryon/tryOn')
  const model = process.env.IMAGE_MODEL ?? DEFAULT_MODELS.image
  const refs = [
    [200, 30, 40],
    [20, 40, 90],
    [230, 220, 200],
    [40, 40, 40],
    [120, 90, 60],
  ].map((rgb) => `data:image/png;base64,${solidPng(1024, 1024, rgb as [number, number, number]).toString('base64')}`)
  const estimate = estimateUsd(await imagePricing(model), refs.length)
  const { cost } = await generateImage(KEY!, {
    model,
    prompt: tryOnPrompt('placeholder', ['top', 'bottom', 'shoes', 'jacket', 'bag'], [], BODY),
    references: refs,
    aspectRatio: '2:3',
    signal: AbortSignal.timeout(180_000),
  })
  console.log(`5 Referenzen: geschätzt ${estimate?.toFixed(4)} USD, echt ${cost?.toFixed(4)} USD`)
  // the point of the number on the button: it may be too high, never too low
  expect(estimate).toBeGreaterThanOrEqual(cost!)
})
