import { describe, expect, it } from 'vitest'
import type { GameRow } from '../../db/db'
import { reviewErrorCounts } from './analytics'

describe('reviewErrorCounts', () => {
  it('counts only the selected player and sums mover win-loss', () => {
    const game = {
      id: 'g',
      updatedAt: 1,
      source: 'pgn',
      pgn: '',
      white: 'me',
      black: 'them',
      result: '1-0',
      userColor: 'w',
      date: 1,
      review: {
        depth: 14,
        accuracy: { white: 80, black: 70 },
        curve: [],
        moves: [
          { ply: 1, san: 'e4', uci: 'e2e4', color: 'w', quality: 'blunder', loss: 12, accuracy: 70, bestUci: 'd2d4', bestSan: 'd4', scoreAfter: { cp: 0 } },
          { ply: 2, san: 'e5', uci: 'e7e5', color: 'b', quality: 'mistake', loss: 4, accuracy: 80, bestUci: null, bestSan: null, scoreAfter: { cp: 0 } },
          { ply: 3, san: 'Nf3', uci: 'g1f3', color: 'w', quality: 'miss', loss: 9, accuracy: 75, bestUci: null, bestSan: null, scoreAfter: { cp: 0 } },
        ],
      },
    } as GameRow
    expect(reviewErrorCounts(game, 'w')).toEqual({
      winLossSum: 21,
      moveCount: 2,
      blunders: 1,
      mistakes: 0,
      missed: 1,
    })
  })
})
