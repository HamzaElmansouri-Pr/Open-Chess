import { describe, expect, it } from 'vitest'
import { prioritizeThemes, spacedRepetitionDue } from './puzzlesData'

describe('spaced puzzle repetition', () => {
  it('returns failed puzzles after one day and solved puzzles after three', () => {
    const now = Date.UTC(2026, 11, 1)
    expect(spacedRepetitionDue({ puzzleId: 'a', solved: false, date: now - 86_400_000 }, now)).toBe(true)
    expect(spacedRepetitionDue({ puzzleId: 'b', solved: true, date: now - 2 * 86_400_000 }, now)).toBe(false)
    expect(spacedRepetitionDue({ puzzleId: 'c', solved: true, date: now - 3 * 86_400_000 }, now)).toBe(true)
  })
})

describe('weakness-priority theme selection', () => {
  it('puts verified weakness themes first and removes duplicates', () => {
    expect(prioritizeThemes(['fork', 'fork', 'unknown'], ['pin', 'fork', 'mate'])).toEqual(['fork', 'pin', 'mate'])
  })
})
