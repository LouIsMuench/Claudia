import type { PhotoSource } from './types'

export const photoSource: PhotoSource = {
  pick: ({ camera, multiple }) =>
    new Promise((resolve) => {
      // A detached input can be garbage-collected while Android has the camera app in front, and its change event
      // never fires. Keep it in the document until it settles; drop a leftover from a picker that never reported back.
      document.querySelectorAll('input[data-photo-pick]').forEach((old) => old.remove())
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*'
      input.multiple = multiple
      input.hidden = true
      input.dataset.photoPick = ''
      if (camera) input.capture = 'environment'
      const settle = (files: File[]) => {
        input.remove()
        resolve(files)
      }
      input.addEventListener('change', () => settle(Array.from(input.files ?? [])))
      input.addEventListener('cancel', () => settle([]))
      document.body.append(input)
      input.click()
    }),
}
