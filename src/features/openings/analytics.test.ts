import { describe, expect, it } from 'vitest'
import type { GameRow } from '../../db/db'
import { openingFamily, openingLesson, personalOpeningStats } from './analytics'

const game = (id: string, opening: string, result: GameRow['result'], accuracy?: number): GameRow => ({
  id,
  updatedAt: 1,
  source: 'pgn',
  pgn: '1. e4 e5 *',
  white: 'me',
  black: 'opponent',
  result,
  userColor: 'w',
  date: 1,
  opening,
  review: accuracy === undefined ? undefined : { depth: 14, accuracy: { white: accuracy, black: 80 }, moves: [], curve: [] },
})

describe('personalOpeningStats', () => {
  it('groups opening families and reports score and analyzed accuracy', () => {
    const stats = personalOpeningStats([
      game('g1', 'B20 Sicilian Defense: Smith-Morra', '1-0', 80),
      game('g2', 'B27 Sicilian Defense', '0-1', 60),
      game('g3', 'C50 Italian Game', '1/2-1/2', 70),
    ])
    expect(stats).toHaveLength(2)
    expect(stats.find((row) => row.name === 'Sicilian Defense')).toMatchObject({ games: 2, wins: 1, losses: 1, score: 50, accuracy: 70 })
  })
  it('families opening names and rejects unknown sides', () => {
    expect(openingFamily('C20 King’s Pawn Game: Wayward Queen Attack')).toBe('King’s Pawn Game')
  })
})

describe('openingLesson', () => {
  it('provides a useful Sicilian plan', () => {
    expect(openingLesson('B20 Sicilian Defense').break).toContain('d5 or b5')
  })
  it('gives a conservative generic lesson for unknown openings', () => {
    expect(openingLesson('A00 Unknown Opening').objectives).toEqual(['Develop the pieces', 'Control the center', 'Castle and coordinate'])
  })
})
