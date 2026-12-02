export interface QueuedAnalysis<T> {
  id: string
  run: () => Promise<T>
  onComplete?: (value: T) => void
  onError?: (error: unknown) => void
}

/** One bounded background job at a time; each queued batch is serialized. */
export class AnalysisQueue {
  private tail: Promise<void> = Promise.resolve()
  private jobs = new Map<string, QueuedAnalysis<unknown>>()

  enqueue<T>(job: QueuedAnalysis<T>): Promise<T> {
    if (this.jobs.has(job.id)) return Promise.reject(new Error('Analysis job is already queued'))
    this.jobs.set(job.id, job as unknown as QueuedAnalysis<unknown>)
    const promise = new Promise<T>((resolve, reject) => {
      this.tail = this.tail.then(async () => {
        if (!this.jobs.has(job.id)) return
        try {
          const value = await job.run()
          job.onComplete?.(value)
          resolve(value)
        } catch (error) {
          job.onError?.(error)
          reject(error)
        } finally {
          this.jobs.delete(job.id)
        }
      })
    })
    return promise
  }

  cancel(id: string): boolean {
    return this.jobs.delete(id)
  }

  get pending(): number {
    return this.jobs.size
  }
}
