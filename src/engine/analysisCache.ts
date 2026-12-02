import { db, type AnalysisCacheRow } from '../db/db'
import type { PositionEval } from '../features/review/classify'

export const ENGINE_CACHE_VERSION = 'stockfish-19-lite'

export function analysisCacheKey(input: {
  fen: string
  startFen: string
  moves: string[]
  depth: number
  multipv: number
  hashMb: number
}): string {
  const plain = [ENGINE_CACHE_VERSION, input.fen, input.startFen, input.moves.join(','), input.depth, input.multipv, input.hashMb].join('|')
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < plain.length; i++) {
    const ch = plain.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 'analysis:' + (h2 >>> 0).toString(36).padStart(7, '0') + (h1 >>> 0).toString(36).padStart(7, '0')
}

export async function getCachedAnalysis(id: string): Promise<PositionEval | undefined> {
  return (await db.analysisCache.get(id))?.result
}

export async function setCachedAnalysis(id: string, result: PositionEval): Promise<void> {
  await db.analysisCache.put({ id, result, updatedAt: Date.now() } satisfies AnalysisCacheRow)
}
