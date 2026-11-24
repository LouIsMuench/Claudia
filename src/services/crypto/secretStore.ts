import { Dexie, type EntityTable } from 'dexie'
import type { SecretStore } from '../../platform/types'

// Secrets live in their own database, so backup/export of the main database can never include them.
// The AES-GCM key is a non-extractable CryptoKey: script in this origin can use it, but not read it out.
// This protects against plaintext at rest and accidental export, not against code running in the same origin.

type Row = { name: string; value: CryptoKey | { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer } }
type SecretsDb = Dexie & { secrets: EntityTable<Row, 'name'> }

const KEY_ROW = '__aes_key__'

export function createSecretStore(dbName = 'claudia-secrets'): SecretStore {
  const db = new Dexie(dbName) as SecretsDb
  db.version(1).stores({ secrets: 'name' })

  async function aesKey(): Promise<CryptoKey> {
    const row = await db.secrets.get(KEY_ROW)
    if (row?.value instanceof CryptoKey) return row.value
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    await db.secrets.put({ name: KEY_ROW, value: key })
    return key
  }

  return {
    async get(name) {
      const row = await db.secrets.get(name)
      if (!row || row.value instanceof CryptoKey) return undefined
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: row.value.iv }, await aesKey(), row.value.data)
      return new TextDecoder().decode(plain)
    },
    async set(name, value) {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(), new TextEncoder().encode(value))
      await db.secrets.put({ name, value: { iv, data } })
    },
    async remove(name) {
      await db.secrets.delete(name)
    },
  }
}
