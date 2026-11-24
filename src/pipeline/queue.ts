import type { ClaudiaDB } from '../db/db'
import type { Id, Job } from '../types/domain'

/** Thrown by a step when the network is gone: the job keeps its status and resumes when online. */
export class OfflineError extends Error {}

/** Thrown by a step when it cannot run yet (e.g. no API key): the job waits without failing. */
export class BlockedError extends Error {}

export interface QueueSteps {
  /** Cuts out the photo; returns cutoutId and thumbnailId. */
  segment(job: Job): Promise<Partial<Job>>
  /** Classifies the cutout; returns draft and cost. */
  classify(job: Job): Promise<Partial<Job>>
}

export const LIMITS = { segment: 1, classify: 3 } as const

const stepFor = (job: Job) =>
  job.status === 'waiting' || job.status === 'segmenting' ? 'segment' : job.status === 'classifying' ? 'classify' : undefined

/**
 * Persistent job queue. All state lives in the jobs table, so closing the app loses nothing:
 * a new queue simply picks up every job whose status says a step is due.
 */
export function createQueue(db: ClaudiaDB, steps: QueueSteps, isOnline: () => boolean) {
  const running = new Map<Id, 'segment' | 'classify'>()
  // set by OfflineError/BlockedError: no API calls until the next external kick()
  let paused = false
  const idleWaiters: (() => void)[] = []

  async function run(job: Job, step: 'segment' | 'classify') {
    running.set(job.id, step)
    try {
      // the snapshot kick() read may be stale by now
      const fresh = await db.jobs.get(job.id)
      if (!fresh || stepFor(fresh) !== step) return
      job = fresh
      if (step === 'segment') {
        await db.jobs.update(job.id, { status: 'segmenting' })
        const patch = await steps.segment(job)
        await db.jobs.update(job.id, { ...patch, status: 'classifying' })
      } else {
        const patch = await steps.classify(job)
        await db.jobs.update(job.id, { ...patch, status: 'review', error: undefined })
      }
    } catch (e) {
      if (e instanceof OfflineError) {
        paused = true // stays 'classifying'; kick() on the 'online' event resumes it
      } else if (e instanceof BlockedError) {
        paused = true
        await db.jobs.update(job.id, { error: e.message })
      } else {
        await db.jobs.update(job.id, { status: 'failed', error: e instanceof Error ? e.message : String(e) })
      }
    } finally {
      running.delete(job.id)
      void kick()
    }
  }

  async function kick() {
    const jobs = await db.jobs.orderBy('createdAt').toArray()
    const busy = (step: 'segment' | 'classify') => [...running.values()].filter((s) => s === step).length
    let segFree = LIMITS.segment - busy('segment')
    let apiFree = LIMITS.classify - busy('classify')
    for (const job of jobs) {
      if (running.has(job.id)) continue
      const step = stepFor(job)
      if (step === 'segment' && segFree > 0) {
        segFree--
        void run(job, 'segment')
      } else if (step === 'classify' && apiFree > 0 && isOnline() && !paused) {
        apiFree--
        void run(job, 'classify')
      }
    }
    if (running.size === 0) idleWaiters.splice(0).forEach((w) => w())
  }

  return {
    /** Starts whatever is due. Call on app start, after adding jobs, on 'online' and after setting the API key. */
    kick() {
      paused = false
      return kick()
    },
    /** Puts a failed job back at the step it failed in. */
    async retry(id: Id) {
      const job = await db.jobs.get(id)
      if (job?.status !== 'failed') return
      await db.jobs.update(id, { status: job.cutoutId ? 'classifying' : 'waiting', error: undefined })
      await this.kick()
    },
    /** Resolves once nothing is running (for tests). */
    idle: () => new Promise<void>((resolve) => (running.size ? idleWaiters.push(resolve) : resolve())),
  }
}

export type Queue = ReturnType<typeof createQueue>
