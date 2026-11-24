import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDb, type ClaudiaDB } from '../db/db'
import { jobsRepo } from '../db/repositories'
import type { Job } from '../types/domain'
import { BlockedError, createQueue, LIMITS, OfflineError, type QueueSteps } from './queue'

let db: ClaudiaDB
let online: boolean
let maxSeg: number
let maxApi: number

beforeEach(() => {
  db = openDb(`test-${crypto.randomUUID()}`)
  online = true
  maxSeg = maxApi = 0
})
afterEach(() => db.delete())

const tick = () => new Promise((r) => setTimeout(r, 1))

function countingSteps(classify?: (job: Job) => Promise<Partial<Job>>): QueueSteps {
  let seg = 0
  let api = 0
  return {
    async segment(job) {
      maxSeg = Math.max(maxSeg, ++seg)
      await tick()
      seg--
      return { cutoutId: `cut-${job.id}`, thumbnailId: `thumb-${job.id}` }
    },
    async classify(job) {
      maxApi = Math.max(maxApi, ++api)
      try {
        await new Promise((r) => setTimeout(r, 40)) // slower than segmenting, so calls overlap
        return classify ? await classify(job) : { draft: { ok: job.id }, cost: 0.001 }
      } finally {
        api--
      }
    },
  }
}

const addJobs = (n: number) =>
  Promise.all(Array.from({ length: n }, (_, i) => jobsRepo(db).add(new Blob([`p${i}`]), i)))

test('runs every job through to review within the concurrency limits', async () => {
  await addJobs(6)
  const q = createQueue(db, countingSteps(), () => online)
  await q.kick()
  await q.idle()
  const jobs = await db.jobs.toArray()
  expect(jobs.every((j) => j.status === 'review' && j.cutoutId && j.draft)).toBe(true)
  expect(maxSeg).toBe(LIMITS.segment)
  expect(maxApi).toBeLessThanOrEqual(LIMITS.classify)
  expect(maxApi).toBeGreaterThan(1)
})

test('a new queue resumes jobs that were cut off when the app closed', async () => {
  const [a, b] = await addJobs(2)
  // simulate a crash mid-step: statuses say "in progress", but nothing runs
  await db.jobs.update(a!, { status: 'segmenting' })
  await db.jobs.update(b!, { status: 'classifying', cutoutId: 'c', thumbnailId: 't' })
  const q = createQueue(db, countingSteps(), () => online)
  await q.kick()
  await q.idle()
  expect((await db.jobs.toArray()).map((j) => j.status)).toEqual(['review', 'review'])
})

test('offline: classification waits without failing and resumes when online', async () => {
  await addJobs(1)
  online = false
  const q = createQueue(db, countingSteps(), () => online)
  await q.kick()
  await q.idle()
  expect((await db.jobs.toArray())[0]!.status).toBe('classifying')

  online = true
  await q.kick()
  await q.idle()
  expect((await db.jobs.toArray())[0]!.status).toBe('review')
})

test('a network error during the call keeps the job waiting for the next kick', async () => {
  await addJobs(1)
  let fail = true
  const q = createQueue(
    db,
    countingSteps(async (job) => {
      if (fail) throw new OfflineError('offline')
      return { draft: { ok: job.id } }
    }),
    () => online,
  )
  await q.kick()
  await q.idle()
  expect((await db.jobs.toArray())[0]).toMatchObject({ status: 'classifying', error: 'offline' })
  fail = false
  await q.kick()
  await q.idle()
  expect((await db.jobs.toArray())[0]!.status).toBe('review')
})

test('blocked (no API key) pauses classification with a message until kicked again', async () => {
  await addJobs(2)
  let blocked = true
  const q = createQueue(
    db,
    countingSteps(async () => {
      if (blocked) throw new BlockedError('Kein API-Key')
      return { draft: {} }
    }),
    () => online,
  )
  await q.kick()
  await q.idle()
  const jobs = await db.jobs.toArray()
  expect(jobs.map((j) => j.status)).toEqual(['classifying', 'classifying'])
  expect(jobs.some((j) => j.error === 'Kein API-Key')).toBe(true)
  blocked = false
  await q.kick()
  await q.idle()
  expect((await db.jobs.toArray()).map((j) => [j.status, j.error])).toEqual([
    ['review', undefined],
    ['review', undefined],
  ])
})

test('other errors fail the job; retry resumes at the failed step', async () => {
  await addJobs(1)
  let fail = true
  const q = createQueue(
    db,
    countingSteps(async () => {
      if (fail) throw new Error('Antwort ungültig')
      return { draft: {} }
    }),
    () => online,
  )
  await q.kick()
  await q.idle()
  const [failed] = await db.jobs.toArray()
  expect(failed).toMatchObject({ status: 'failed', error: 'Antwort ungültig', cutoutId: expect.any(String) })

  fail = false
  maxSeg = 0
  await q.retry(failed!.id)
  await q.idle()
  expect((await db.jobs.get(failed!.id))!.status).toBe('review')
  expect(maxSeg).toBe(0) // did not cut out again
})
