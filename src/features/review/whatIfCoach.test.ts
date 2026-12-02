import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { createInstance } from 'i18next'
import en from '../../i18n/en.json'
import { answerCoachingQuestion, detectCoachingTopic, verifyLegalMoves } from './whatIfCoach'
import { evaluateAlternativeComparison, toPositionEval } from './whatIf'

async function makeT() {
  const i18n = createInstance()
  await i18n.init({ lng: 'en', resources: { en: { translation: en } } })
  return i18n.t.bind(i18n)
}

describe('whatIfCoach', () => {
  it('detects all coaching question intents', () => {
    expect(detectCoachingTopic('Why is my alternative move worse?')).toBe('whyWorse')
    expect(detectCoachingTopic('What happens if I sacrifice this piece?')).toBe('sacrifice')
    expect(detectCoachingTopic("What is my opponent's strongest response?")).toBe('opponentReply')
    expect(detectCoachingTopic('Can I defend this position?')).toBe('defend')
    expect(detectCoachingTopic('What if I exchange these pieces?')).toBe('exchange')
    expect(detectCoachingTopic('Is there another good move?')).toBe('otherGoodMove')
    expect(detectCoachingTopic('What strategic plan should I follow?')).toBe('strategicPlan')
  })

  it('validates suggested moves strictly against legal moves', () => {
    const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    const res = verifyLegalMoves(start, ['e2e4', 'e2e5', 'g1f3', 'INVALID'])
    expect(res).toEqual([
      { uci: 'e2e4', san: 'e4' },
      { uci: 'g1f3', san: 'Nf3' },
    ])
  })

  it('answers all 7 coaching topics deterministically with legal moves', async () => {
    const t = await makeT()
    const fenBefore = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2'
    const fenAfter = 'rnbqkbnr/pppp2pp/5p2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3' // 2...f6 blunder
    const beforeLines = [
      { multipv: 1, depth: 14, score: { cp: 20 }, pv: ['b8c6', 'f1b5', 'a7a6'] },
      { multipv: 2, depth: 14, score: { cp: 35 }, pv: ['g8f6', 'f3e5'] },
    ]
    const afterLines = [
      { multipv: 1, depth: 14, score: { cp: 450 }, pv: ['f3e5', 'f6e5', 'd1h5'] },
      { multipv: 2, depth: 14, score: { cp: 250 }, pv: ['f1c4', 'b8c6'] },
    ]
    const comparison = evaluateAlternativeComparison({
      fenBefore,
      alternativeUci: 'f7f6',
      beforeEval: toPositionEval(fenBefore, beforeLines),
      afterEval: toPositionEval(fenAfter, afterLines),
      original: { san: 'Nc6', uci: 'b8c6', quality: 'best', loss: 0, scoreAfter: { cp: 20 } },
      provisional: false,
      depth: 14,
    })

    const mockSearch = async (targetFen: string) => ({
      bestmove: targetFen === fenAfter ? 'f3e5' : 'b8c6',
      depth: 12,
      lines: targetFen === fenAfter ? afterLines : beforeLines,
    })

    const whyRes = await answerCoachingQuestion({
      topic: 'whyWorse',
      fen: fenAfter,
      lines: afterLines,
      beforeLines,
      comparison,
      search: mockSearch,
      t,
    })
    expect(whyRes.verified).toBe(true)
    expect(whyRes.answer).toContain('f6')
    expect(whyRes.answer).toContain('Nxe5')
    for (const m of whyRes.suggestedMoves) {
      expect(new Chess(fenAfter).moves({ verbose: true }).some((l) => l.from + l.to === m.uci)).toBe(true)
    }

    const oppRes = await answerCoachingQuestion({
      topic: 'opponentReply',
      fen: fenAfter,
      lines: afterLines,
      beforeLines,
      comparison,
      search: mockSearch,
      t,
    })
    expect(oppRes.answer).toContain('Nxe5')

    const sacRes = await answerCoachingQuestion({
      topic: 'sacrifice',
      fen: fenAfter,
      lines: afterLines,
      search: mockSearch,
      t,
    })
    expect(sacRes.answer.length).toBeGreaterThan(10)

    const defRes = await answerCoachingQuestion({
      topic: 'defend',
      fen: fenAfter,
      lines: afterLines,
      search: mockSearch,
      t,
    })
    expect(defRes.suggestedMoves.length).toBeGreaterThan(0)

    const exchRes = await answerCoachingQuestion({
      topic: 'exchange',
      fen: fenAfter,
      lines: afterLines,
      search: mockSearch,
      t,
    })
    expect(exchRes.answer.length).toBeGreaterThan(10)

    const otherRes = await answerCoachingQuestion({
      topic: 'otherGoodMove',
      fen: fenAfter,
      lines: afterLines,
      beforeLines,
      comparison,
      search: mockSearch,
      t,
    })
    expect(otherRes.suggestedMoves.some((m) => m.san === 'Nc6' && m.fromBefore)).toBe(true)

    const planRes = await answerCoachingQuestion({
      topic: 'strategicPlan',
      fen: fenAfter,
      lines: afterLines,
      search: mockSearch,
      t,
    })
    expect(planRes.lineSan.length).toBeGreaterThan(0)
  })
})
