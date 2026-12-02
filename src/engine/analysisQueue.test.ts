import { describe, expect, it } from 'vitest'
import { AnalysisQueue } from './analysisQueue'

describe('AnalysisQueue', () => {
  it('runs jobs serially and tracks pending jobs', async () => {
    const queue = new AnalysisQueue()
    const order: number[] = []
    const first = queue.enqueue({
      id: 'first',
      run: async () => {
        await new Promise((resolve) => setTimeout(resolve, 5))
        order.push(1)
        return 1
      },
    })
    const second = queue.enqueue({
      id: 'second',
      run: async () => {
        order.push(2)
        return 2
      },
    })
    expect(queue.pending).toBe(2)
    await expect(first).resolves.toBe(1)
    await expect(second).resolves.toBe(2)
    expect(order).toEqual([1, 2])
  })

  it('rejects duplicate job ids', async () => {
    const queue = new AnalysisQueue()
    queue.enqueue({ id: 'same', run: async () => 1 })
    await expect(queue.enqueue({ id: 'same', run: async () => 2 })).rejects.toThrow('already queued')
  })
})
