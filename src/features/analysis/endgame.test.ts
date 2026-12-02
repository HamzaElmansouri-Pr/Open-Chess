import { describe, expect, it } from 'vitest'
import { endgameType, ruleOfTheSquare } from './endgame'

describe('endgame classification', () => {
  it('classifies pawn, rook, bishop, knight and queen endings', () => {
    expect(endgameType('8/8/8/4k3/8/4P3/8/4K3 w - - 0 1')).toBe('pawn')
    expect(endgameType('8/8/8/4k3/8/8/8/R2K3R w - - 0 1')).toBe('rook')
    expect(endgameType('4k3/8/8/8/8/8/8/2B1K3 w - - 0 1')).toBe('bishop')
    expect(endgameType('4k3/8/8/8/8/8/8/2N1K3 w - - 0 1')).toBe('knight')
    expect(endgameType('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1')).toBe('queen')
  })
  it('returns other for malformed FEN', () => {
    expect(endgameType('bad-fen')).toBe('other')
  })
})

describe('rule of the square', () => {
  it('counts a king inside the pawn square as close enough', () => {
    expect(ruleOfTheSquare('a4', 'd4', 'w')).toBe(true)
  })
  it('rejects kings outside the square', () => {
    expect(ruleOfTheSquare('a4', 'f4', 'w')).toBe(false)
  })
})
