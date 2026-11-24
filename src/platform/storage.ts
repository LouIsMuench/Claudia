import type { PersistentStorage, PersistStatus } from './types'

const toStatus = (persisted: boolean): PersistStatus => (persisted ? 'persisted' : 'not-persisted')

export const persistentStorage: PersistentStorage = {
  async request() {
    if (!navigator.storage?.persist) return 'unsupported'
    return toStatus(await navigator.storage.persist())
  },
  async status() {
    if (!navigator.storage?.persisted) return 'unsupported'
    return toStatus(await navigator.storage.persisted())
  },
}
