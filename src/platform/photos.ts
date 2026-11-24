import type { PhotoSource } from './types'

export const photoSource: PhotoSource = {
  pick: ({ camera, multiple }) =>
    new Promise((resolve) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*'
      input.multiple = multiple
      if (camera) input.capture = 'environment'
      input.addEventListener('change', () => resolve(Array.from(input.files ?? [])))
      input.addEventListener('cancel', () => resolve([]))
      input.click()
    }),
}
