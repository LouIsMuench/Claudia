import type { Segmenter } from './types'

/** Placeholder until the comparison in step 1.6: keeps the photo as is, so the pipeline runs end to end. */
export const noneSegmenter: Segmenter = {
  segment: async (photo) => photo,
}
