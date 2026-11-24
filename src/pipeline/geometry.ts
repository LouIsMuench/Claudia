// Pure image geometry, unit-tested; the canvas work lives in image.worker.ts.

export interface Size {
  width: number
  height: number
}

/** Scales down (never up) so the longer edge is at most `max`. */
export function fitWithin({ width, height }: Size, max: number): Size {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}
