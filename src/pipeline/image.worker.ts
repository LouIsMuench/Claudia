// Image work off the main thread. createImageBitmap applies the EXIF orientation
// (default imageOrientation 'from-image'), so photos from the camera come out upright.
import { alphaBox, fitWithin, withMargin } from './geometry'

export type ImageOp =
  | { op: 'resize'; blob: Blob; max: number; quality: number }
  /** Crops a cutout to its alpha bounding box plus margin; returns [cutout, square thumbnail]. */
  | { op: 'crop'; blob: Blob; thumbSize: number; quality: number }
  /** Flattens a cutout onto white, longer edge ≤ max, JPEG (for the vision model). */
  | { op: 'onWhite'; blob: Blob; max: number; quality: number }
export type ImageRequest = ImageOp & { id: number }
export type ImageResponse = { id: number; blobs: Blob[] } | { id: number; error: string }

function canvas(width: number, height: number) {
  const c = new OffscreenCanvas(width, height)
  const ctx = c.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  return { c, ctx }
}

async function resize(blob: Blob, max: number, quality: number): Promise<Blob[]> {
  const bitmap = await createImageBitmap(blob)
  const size = fitWithin(bitmap, max)
  const { c, ctx } = canvas(size.width, size.height)
  ctx.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()
  return [await c.convertToBlob({ type: 'image/webp', quality })]
}

async function crop(blob: Blob, thumbSize: number, quality: number): Promise<Blob[]> {
  const bitmap = await createImageBitmap(blob)
  const full = canvas(bitmap.width, bitmap.height)
  full.ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const data = full.ctx.getImageData(0, 0, full.c.width, full.c.height).data
  const box = withMargin(alphaBox(data, full.c), full.c)

  const cut = canvas(box.width, box.height)
  cut.ctx.drawImage(full.c, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height)

  // thumbnail: cutout centred on a transparent square (background comes from CSS)
  const { width: w, height: h } = fitWithin(box, thumbSize)
  const thumb = canvas(thumbSize, thumbSize)
  thumb.ctx.drawImage(cut.c, (thumbSize - w) / 2, (thumbSize - h) / 2, w, h)

  return Promise.all([
    cut.c.convertToBlob({ type: 'image/webp', quality }),
    thumb.c.convertToBlob({ type: 'image/webp', quality }),
  ])
}

async function onWhite(blob: Blob, max: number, quality: number): Promise<Blob[]> {
  const bitmap = await createImageBitmap(blob)
  const size = fitWithin(bitmap, max)
  const { c, ctx } = canvas(size.width, size.height)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size.width, size.height)
  ctx.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()
  return [await c.convertToBlob({ type: 'image/jpeg', quality })]
}

self.onmessage = async ({ data }: MessageEvent<ImageRequest>) => {
  try {
    const blobs =
      data.op === 'resize'
        ? await resize(data.blob, data.max, data.quality)
        : data.op === 'crop'
          ? await crop(data.blob, data.thumbSize, data.quality)
          : await onWhite(data.blob, data.max, data.quality)
    self.postMessage({ id: data.id, blobs } satisfies ImageResponse)
  } catch (e) {
    self.postMessage({ id: data.id, error: String(e) } satisfies ImageResponse)
  }
}
