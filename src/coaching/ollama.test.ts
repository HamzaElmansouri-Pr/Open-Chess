import { describe, expect, it } from 'vitest'
import { coachingPrompt, normalizeOllamaUrl, validateSuggestedMoves } from './ollama'

describe('Ollama adapter', () => {
  it('allows only local Ollama hosts', () => {
    expect(normalizeOllamaUrl('http://127.0.0.1:11434/')).toBe('http://127.0.0.1:11434')
    expect(normalizeOllamaUrl('http://localhost:11434')).toBe('http://localhost:11434')
    expect(() => normalizeOllamaUrl('https://example.com')).toThrow('local host')
  })

  it('rejects illegal suggested moves', () => {
    expect(validateSuggestedMoves('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ['e2e4'])).toEqual(['e2e4'])
    expect(() => validateSuggestedMoves('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ['e2e5'])).toThrow('Illegal')
  })

  it('provides verified position facts but no external authority', () => {
    const prompt = coachingPrompt({
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      sideToMove: 'w',
      actualMove: 'a2a3',
      bestMove: 'e2e4',
      bestSan: 'e4',
      score: '+0.3',
      principalVariation: ['e2e4', 'e7e5'],
      legalMoves: ['e2e4'],
      rating: 1200,
      difficulty: 'club',
      deterministicExplanation: 'The move is not the engine best move.',
      question: 'Why is this a mistake?',
    })
    expect(prompt).toContain('e2e4')
    expect(prompt).toContain('Do not invent')
  })
})
