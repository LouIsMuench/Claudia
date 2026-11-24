import type { FileSaver } from './types'

/** Web: normal download into the browser's download folder. */
export const fileSaver: FileSaver = {
  async save(name, blob) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
    return 'downloaded'
  },
}
