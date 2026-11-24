import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type { FileSaver } from '../types'

// The bridge passes base64 strings; chunks keep a large backup from building one huge string.
// Multiple of 3 bytes, so the base64 parts concatenate without padding in between.
const CHUNK = 3 * 1024 * 1024

const base64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] ?? '')
    reader.onerror = () => reject(reader.error ?? new Error('read failed'))
    reader.readAsDataURL(blob)
  })

/** APK: no download folder for the WebView, so the file goes to the cache and the share sheet (Drive, mail …). */
export const nativeFileSaver: FileSaver = {
  async save(name, blob) {
    const path = name
    for (let start = 0; start < blob.size || start === 0; start += CHUNK) {
      const data = await base64(blob.slice(start, start + CHUNK))
      if (start === 0) await Filesystem.writeFile({ path, data, directory: Directory.Cache })
      else await Filesystem.appendFile({ path, data, directory: Directory.Cache })
    }
    const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache })
    try {
      await Share.share({ title: name, files: [uri], dialogTitle: 'Sicherung ablegen' })
    } catch (e) {
      // closing the share sheet rejects with "Share canceled": not an error for the user
      if (e instanceof Error && /cancel/i.test(e.message)) return 'canceled'
      throw e
    }
    return 'shared'
  },
}
