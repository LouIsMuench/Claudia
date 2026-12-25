// Pure image geometry, unit-tested; the canvas work lives in image.worker.ts.

export interface Size {
  width: number
  height: number
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Scales down (never up) so the longer edge is at most `max`. */
export function fitWithin({ width, height }: Size, max: number): Size {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/**
 * Bounding box of all pixels with alpha above `threshold` in RGBA data.
 * Returns the full image if nothing is opaque, so a failed cutout never ends up empty.
 * 64: on the test photos the segmenter left smudges of background with alpha up to 49, and one of them doubled the crop width.
 */
export function alphaBox(data: Uint8ClampedArray, { width, height }: Size, threshold = 64): Box {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! > threshold) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return { x: 0, y: 0, width, height }
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
}

/** Grows the box by `fraction` of its longer edge on every side, clamped to the image. */
export function withMargin(box: Box, { width, height }: Size, fraction = 0.04): Box {
  const m = Math.round(Math.max(box.width, box.height) * fraction)
  const x = Math.max(0, box.x - m)
  const y = Math.max(0, box.y - m)
  return {
    x,
    y,
    width: Math.min(width, box.x + box.width + m) - x,
    height: Math.min(height, box.y + box.height + m) - y,
  }
}

type Pixels = Size & { data: Uint8ClampedArray }

/** Mean difference per colour channel up to which a spot counts as the same picture; WebP noise was 1-2 on the test photos. */
const SAME_PICTURE = 8

/**
 * Where a cutout sits in the photo it was cut from. The crop never scales, so comparing opaque pixels finds the exact
 * spot without storing it, for pieces saved long ago too. undefined if the cutout is not from this photo.
 */
export function findOffset(cutout: Pixels, photo: Pixels): { x: number; y: number } | undefined {
  const opaque: number[] = []
  for (let i = 0; i < cutout.width * cutout.height; i++) if (cutout.data[i * 4 + 3]! >= 250) opaque.push(i)
  if (!opaque.length) return undefined
  // golden-ratio steps: any few samples in a row are spread over the whole piece, so wrong spots drop out early
  const samples = Array.from({ length: Math.min(400, opaque.length) }, (_, n) => opaque[Math.floor(((n * 0.618034) % 1) * opaque.length)]!)
  let best = SAME_PICTURE * 3 * samples.length
  let found: { x: number; y: number } | undefined
  for (let y = 0; y <= photo.height - cutout.height; y++) {
    for (let x = 0; x <= photo.width - cutout.width; x++) {
      let sum = 0
      for (let n = 0; n < samples.length; n++) {
        const i = samples[n]!
        const p = ((y + Math.floor(i / cutout.width)) * photo.width + x + (i % cutout.width)) * 4
        for (let c = 0; c < 3; c++) sum += Math.abs(cutout.data[i * 4 + c]! - photo.data[p + c]!)
        // the second limit drops a wrong spot after a handful of samples instead of a hundred
        if (sum >= best || sum > SAME_PICTURE * 3 * (n + 10)) {
          sum = Infinity
          break
        }
      }
      if (sum < best) {
        best = sum
        found = { x, y }
      }
    }
  }
  return found
}
