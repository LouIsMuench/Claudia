import type { BackButton } from './types'

/** Web: the browser handles its own back button. */
export const backButton: BackButton = { subscribe: () => () => {}, exit: () => {} }
