import type { GameRow } from '../../db/db'

export interface ReviewErrorCounts {
  winLossSum: number
  moveCount: number
  blunders: number
  mistakes: number
  missed: number
}

export function reviewErrorCounts(game: GameRow, color: 'w' | 'b' | undefined): ReviewErrorCounts {
  if (!game.review || !color) return { winLossSum: 0, moveCount: 0, blunders: 0, mistakes: 0, missed: 0 }
  let winLossSum = 0
  let moveCount = 0
  let blunders = 0
  let mistakes = 0
  let missed = 0
  for (const move of game.review.moves) {
    if (move.color !== color) continue
    winLossSum += move.loss
    moveCount++
    if (move.quality === 'blunder') blunders++
    if (move.quality === 'mistake') mistakes++
    if (move.quality === 'miss') missed++
  }
  return { winLossSum, moveCount, blunders, mistakes, missed }
}
