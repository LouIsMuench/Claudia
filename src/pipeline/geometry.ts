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
