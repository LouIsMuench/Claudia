import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { expect, test } from 'vitest'
import { createSecretStore } from './secretStore'

test('stores secrets encrypted with a non-extractable key and reads them back', async () => {
  const name = `secrets-${crypto.randomUUID()}`
  const store = createSecretStore(name)
  expect(await store.get('apiKey')).toBeUndefined()
  await store.set('apiKey', 'sk-or-v1-test')
  expect(await store.get('apiKey')).toBe('sk-or-v1-test')

  // a fresh instance (app restart) still decrypts
  expect(await createSecretStore(name).get('apiKey')).toBe('sk-or-v1-test')

  // nothing in the database contains the plaintext, and the key cannot be exported
  const raw = await new Dexie(name).open().then((db) => db.table('secrets').toArray())
  const row = raw.find((r) => r.name === 'apiKey')
  expect(new TextDecoder().decode(row.value.data)).not.toContain('sk-or')
  const key = raw.find((r) => r.name === '__aes_key__').value as CryptoKey
  expect(key.extractable).toBe(false)
  await expect(crypto.subtle.exportKey('raw', key)).rejects.toBeInstanceOf(Error)

  await store.remove('apiKey')
  expect(await store.get('apiKey')).toBeUndefined()
})
