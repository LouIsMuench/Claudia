import 'fake-indexeddb/auto'
import { beforeEach, expect, test, vi } from 'vitest'
import type { ModelInfo } from './client'

const listModels = vi.fn<() => Promise<ModelInfo[]>>()
const keyInfo = vi.fn<() => Promise<unknown>>()
vi.mock('./client', () => ({ listModels: () => listModels(), keyInfo: () => keyInfo() }))

const fresh = async () => {
  vi.resetModules()
  return (await import('./settings')).cachedModels
}

beforeEach(() => listModels.mockReset())

test('the model list is fetched once', async () => {
  const cachedModels = await fresh()
  listModels.mockResolvedValue([{ id: 'a' } as ModelInfo])
  expect(await Promise.all([cachedModels(), cachedModels()])).toHaveLength(2)
  expect(await cachedModels()).toHaveLength(1)
  expect(listModels).toHaveBeenCalledTimes(1)
})

test('a failed fetch is not cached, so the next page tries again', async () => {
  const cachedModels = await fresh()
  listModels.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([{ id: 'a' } as ModelInfo])
  await expect(cachedModels()).rejects.toThrow('offline')
  expect(await cachedModels()).toHaveLength(1)
  expect(listModels).toHaveBeenCalledTimes(2)
})
