import { describe, expect, it } from 'vitest'
import { evaluateAlternativeComparison, toPositionEval } from './whatIf'

describe('evaluateAlternativeComparison', () => {
  it('compares a better alternative against a blunder and computes expected-score diff', () => {
    const fenBefore = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2'
    const beforeEval = toPositionEval(fenBefore, [
      { multipv: 1, depth: 16, score: { cp: 20 }, pv: ['b8c6', 'f1b5', 'a7a6'] },
      { multipv: 2, depth: 16, score: { cp: 35 }, pv: ['g8f6', 'f3e5'] },
    ])
    const afterFen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3'
    const afterEval = toPositionEval(afterFen, [
      { multipv: 1, depth: 16, score: { cp: 20 }, pv: ['f1b5', 'a7a6', 'b5a4'] },
    ])

    const comp = evaluateAlternativeComparison({
      fenBefore,
      alternativeUci: 'b8c6',
      beforeEval,
      afterEval,
      original: {
        san: 'f6',
        uci: 'f7f6',
        quality: 'blunder',
        loss: 35,
        scoreAfter: { cp: 450 },
        bestUci: 'b8c6',
        bestSan: 'Nc6',
      },
      provisional: false,
      depth: 16,
    })

    expect(comp).not.toBeNull()
    expect(comp!.alternativeSan).toBe('Nc6')
    expect(comp!.alternativeQuality).toBe('best')
    expect(comp!.originalSan).toBe('f6')
    expect(comp!.originalQuality).toBe('blunder')
    expect(comp!.opponentBestReplySan).toBe('Bb5')
    expect(comp!.opponentBestLineSan).toEqual(['Bb5', 'a6', 'Ba4'])
    expect(comp!.verdict).toBe('better')
    expect(comp!.reasonKey).toBe('matchesBest')
    expect(comp!.expectedScoreDiff!).toBeGreaterThan(20)
    expect(comp!.provisional).toBe(false)
  })

  it('detects tactical consequences and marks provisional evaluations', () => {
    // White has knight on d5 and plays Nxc7+ forking King and Rook!
    const fenBefore = 'r3k3/8/8/3N4/8/8/7P/4K3 w - - 0 1'
    const beforeEval = toPositionEval(fenBefore, [
      { multipv: 1, depth: 8, score: { cp: 500 }, pv: ['d5c7', 'e8d7', 'c7a8'] },
    ])
    const afterFen = 'r3k3/2N5/8/8/8/8/7P/4K3 b - - 0 1'
    const afterEval = toPositionEval(afterFen, [
      { multipv: 1, depth: 8, score: { cp: 600 }, pv: ['e8d7', 'c7a8'] },
    ])

    const comp = evaluateAlternativeComparison({
      fenBefore,
      alternativeUci: 'd5c7',
      beforeEval,
      afterEval,
      provisional: true,
      depth: 8,
    })

    expect(comp).not.toBeNull()
    expect(comp!.provisional).toBe(true)
    expect(comp!.consequences.some((c) => c.kind === 'check')).toBe(true)
    expect(comp!.consequences.some((c) => c.kind === 'createsFork')).toBe(true)
    expect(comp!.verdict).toBe('continuation')
  })
})
