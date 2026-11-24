export interface SegmentProgress {
  /** e.g. 'download' while the model loads the first time */
  phase: 'download' | 'run'
  /** 0..1, if known */
  progress?: number
}

/**
 * Background removal. Switching libraries touches only the implementation behind this interface.
 * Returns the photo as RGBA image of the same size with the background transparent.
 */
export interface Segmenter {
  segment(photo: Blob, onProgress?: (p: SegmentProgress) => void): Promise<Blob>
}
