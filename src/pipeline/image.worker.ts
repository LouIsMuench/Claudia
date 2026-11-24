// Image work off the main thread. createImageBitmap applies the EXIF orientation
// (default imageOrientation 'from-image'), so photos from the camera come out upright.
import { fitWithin } from './geometry'

export type ImageRequest = { id: number; op: 'resize'; blob: Blob; max: number; quality: number }
export type ImageResponse = { id: number; blob: Blob } | { id: number; error: string }

async function resize(blob: Blob, max: number, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)
  const size = fitWithin(bitmap, max)
  const canvas = new OffscreenCanvas(size.width, size.height)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()
  return canvas.convertToBlob({ type: 'image/webp', quality })
}

self.onmessage = async ({ data }: MessageEvent<ImageRequest>) => {
  try {
    const blob = await resize(data.blob, data.max, data.quality)
    self.postMessage({ id: data.id, blob } satisfies ImageResponse)
  } catch (e) {
    self.postMessage({ id: data.id, error: String(e) } satisfies ImageResponse)
  }
}
