import { Chess, type Square } from 'chess.js'
import type { TFunction } from 'i18next'
import { formatScore, type PvLine, type SearchResult } from '../../engine/engine'
import { PIECE_VALUE, playUci, uciLineToSan } from '../../chess/util'
import { forkAfter, isEndgame, pinAfter, positionalFeatures, tradeIntoEndgame, trappedAfter } from '../../chess/tactics'
import { isSacrifice, winPercent } from './classify'
import { moverWinPercent, type AlternativeComparisonData } from './whatIf'

export type CoachingTopic =
  | 'whyWorse'
  | 'sacrifice'
  | 'opponentReply'
  | 'defend'
  | 'exchange'
  | 'otherGoodMove'
  | 'strategicPlan'

export interface SuggestedMove {
  uci: string
  san: string
  /** True when the move applies to the parent position (fenBefore) rather than current fen. */
  fromBefore?: boolean
}

export interface CoachingResponse {
  topic: CoachingTopic
  answer: string
  suggestedMoves: SuggestedMove[]
  lineSan: string[]
  verified: boolean
}

export type QuickSearchFn = (fen: string, multipv?: number) => Promise<SearchResult>

/** Maps free-text questions in any language (via common chess keywords) to a coaching topic. */
export function detectCoachingTopic(question: string): CoachingTopic {
  const q = question.toLowerCase()
  if (/sacrific|sacrifi|sac\b|gambit|opfer|пожерт|犠牲|poświęc/i.test(q)) return 'sacrifice'
  if (/exchange|trade|swap|camb|échang|scamb|交換|wymian|simplif/i.test(q)) return 'exchange'
  if (/defen|hold|save|surviv|escap|защит|守|obron|difend|récup/i.test(q)) return 'defend'
  if (/opponent|reply|response|threat|respuesta|réponse|risposta|相手|odpowied|amenaza|menace/i.test(q)) return 'opponentReply'
  if (/why|worse|bad|mistake|blunder|por qué|pourquoi|perché|なぜ|dlaczego/i.test(q)) return 'whyWorse'
  if (/another|other move|else|otra jugada|autre coup|altra mossa|別の手|inny ruch|alternat/i.test(q)) return 'otherGoodMove'
  if (/plan|strateg|idea|estrateg|stratég|strategi|方針|計画/i.test(q)) return 'strategicPlan'
  return 'strategicPlan'
}

/** Verifies every UCI move in a list is legal from `fen` and converts to `{ uci, san }`. */
export function verifyLegalMoves(fen: string, ucis: string[]): SuggestedMove[] {
  const chess = new Chess(fen)
  const legal = new Map(
    chess.moves({ verbose: true }).map((m) => [m.from + m.to + (m.promotion ?? ''), m.san]),
  )
  const seen = new Set<string>()
  const out: SuggestedMove[] = []
  for (const raw of ucis) {
    const uci = raw.trim().toLowerCase()
    const san = legal.get(uci)
    if (san && !seen.has(uci)) {
      seen.add(uci)
      out.push({ uci, san })
    }
  }
  return out
}

function legalCaptureMoves(fen: string): { uci: string; san: string; capturedValue: number; pieceValue: number }[] {
  const chess = new Chess(fen)
  return chess
    .moves({ verbose: true })
    .filter((m) => Boolean(m.captured))
    .map((m) => ({
      uci: m.from + m.to + (m.promotion ?? ''),
      san: m.san,
      capturedValue: PIECE_VALUE[m.captured!] ?? 1,
      pieceValue: PIECE_VALUE[m.piece] ?? 1,
    }))
    .sort((a, b) => b.capturedValue - a.capturedValue || a.pieceValue - b.pieceValue)
}

function legalSacrificeMoves(fen: string): { uci: string; san: string; pieceValue: number }[] {
  const chess = new Chess(fen)
  const out: { uci: string; san: string; pieceValue: number }[] = []
  for (const m of chess.moves({ verbose: true })) {
    const uci = m.from + m.to + (m.promotion ?? '')
    if (isSacrifice(fen, uci)) {
      out.push({ uci, san: m.san, pieceValue: PIECE_VALUE[m.piece] ?? 3 })
    }
  }
  return out.sort((a, b) => b.pieceValue - a.pieceValue)
}

function describeTacticalReply(fen: string, replyUci: string, t: TFunction): string | null {
  const c = new Chess(fen)
  const played = playUci(c, replyUci)
  if (!played) return null
  if (c.isCheckmate()) return t('review.coach.replyCheckmate', { san: played.san })
  const fork = forkAfter(fen, replyUci)
  if (fork) return t('review.coach.replyFork', { san: played.san })
  const pin = pinAfter(fen, replyUci)
  if (pin) return t('review.coach.replyPin', { san: played.san })
  const trapped = trappedAfter(fen, replyUci)
  if (trapped) return t('review.coach.replyTrap', { san: played.san })
  if (played.captured) return t('review.coach.replyCapture', { san: played.san })
  return null
}

/**
 * Generates a deterministic, Stockfish-verified coaching answer for the current position
 * and optional alternative move comparison. All suggested moves are verified legal via chess.js.
 */
export async function answerCoachingQuestion(input: {
  topic: CoachingTopic
  fen: string
  lines: PvLine[]
  beforeLines?: PvLine[]
  comparison?: AlternativeComparisonData | null
  search: QuickSearchFn
  t: TFunction
}): Promise<CoachingResponse> {
  const { topic, fen, comparison, search, t } = input
  let lines = input.lines
  const chess = new Chess(fen)
  const turn = chess.turn()

  if (!lines.length && !chess.isGameOver()) {
    try {
      const res = await search(fen, 3)
      lines = res.lines
    } catch {
      lines = []
    }
  }

  if (topic === 'whyWorse') {
    if (comparison) {
      const bestTarget = comparison.bestSan ?? comparison.alternativeSan
      const scoreBefore = formatScore(comparison.scoreBefore)
      const scoreAfter = formatScore(comparison.scoreAfter)
      const reply = comparison.opponentBestReplySan
      const parts: string[] = []

      if (comparison.verdict === 'better') {
        parts.push(
          t('review.coach.notWorseBetter', {
            alt: comparison.alternativeSan,
            orig: comparison.originalSan ?? '—',
            before: scoreBefore,
            after: scoreAfter,
          }),
        )
      } else if (comparison.verdict === 'equal' && comparison.alternativeLoss < 2) {
        parts.push(
          t('review.coach.notWorseEqual', {
            alt: comparison.alternativeSan,
            best: bestTarget,
            after: scoreAfter,
          }),
        )
      } else {
        parts.push(
          t('review.coach.whyWorseSummary', {
            alt: comparison.alternativeSan,
            loss: comparison.alternativeLoss.toFixed(1),
            before: scoreBefore,
            after: scoreAfter,
            best: bestTarget,
          }),
        )
      }

      if (reply) {
        const tacticNote = describeTacticalReply(comparison.fenAfter, comparison.opponentBestReplyUci ?? '', t)
        parts.push(tacticNote ?? t('review.coach.strongestReplyIs', { san: reply, eval: scoreAfter }))
      }

      const candidateUcis = [
        comparison.bestUci,
        comparison.opponentBestReplyUci,
      ].filter((x): x is string => Boolean(x))
      // Verify moves against the position where they apply (best move in fenBefore, or reply in fen)
      const suggestedMoves = comparison.fenAfter === fen && comparison.opponentBestReplyUci
        ? verifyLegalMoves(fen, [comparison.opponentBestReplyUci])
        : verifyLegalMoves(fen, candidateUcis)

      return {
        topic,
        answer: parts.join(' '),
        suggestedMoves,
        lineSan: comparison.opponentBestLineSan,
        verified: true,
      }
    }

    const top = lines[0]
    const topSan = top?.pv[0] ? uciLineToSan(fen, [top.pv[0]], 1)[0] : undefined
    const lineSan = top?.pv.length ? uciLineToSan(fen, top.pv, 5) : []
    return {
      topic,
      answer: topSan
        ? t('review.coach.noAlternativeYet', { san: topSan, eval: formatScore(top.score) })
        : t('review.coach.gameOver'),
      suggestedMoves: top?.pv[0] ? verifyLegalMoves(fen, [top.pv[0]]) : [],
      lineSan,
      verified: true,
    }
  }

  if (topic === 'opponentReply') {
    if (comparison && comparison.fenAfter === fen && comparison.opponentBestReplySan) {
      const tactic = comparison.opponentBestReplyUci
        ? describeTacticalReply(fen, comparison.opponentBestReplyUci, t)
        : null
      const base = t('review.coach.opponentReplyAfterMove', {
        move: comparison.alternativeSan,
        reply: comparison.opponentBestReplySan,
        eval: formatScore(comparison.scoreAfter),
      })
      return {
        topic,
        answer: tactic ? `${base} ${tactic}` : base,
        suggestedMoves: comparison.opponentBestReplyUci ? verifyLegalMoves(fen, [comparison.opponentBestReplyUci]) : [],
        lineSan: comparison.opponentBestLineSan,
        verified: true,
      }
    }

    const top = lines[0]
    if (!top?.pv.length) {
      return { topic, answer: t('review.coach.gameOver'), suggestedMoves: [], lineSan: [], verified: true }
    }
    const lineSan = uciLineToSan(fen, top.pv, 5)
    const replySan = lineSan[1] ?? lineSan[0]
    const firstSan = lineSan[0]
    const answer = lineSan[1]
      ? t('review.coach.opponentReplyAfterBest', { best: firstSan, reply: replySan, eval: formatScore(top.score) })
      : t('review.coach.strongestReplyIs', { san: firstSan, eval: formatScore(top.score) })
    return {
      topic,
      answer,
      suggestedMoves: verifyLegalMoves(fen, [top.pv[0]]),
      lineSan,
      verified: true,
    }
  }

  if (topic === 'defend') {
    if (chess.isGameOver()) {
      return { topic, answer: t('review.coach.gameOver'), suggestedMoves: [], lineSan: [], verified: true }
    }
    if (lines.length < 2 && chess.moves().length > 1) {
      try {
        const multi = await search(fen, 3)
        if (multi.lines.length) lines = multi.lines
      } catch {
        // Keep existing lines
      }
    }
    const top = lines[0]
    if (!top?.pv[0]) {
      return { topic, answer: t('review.coach.gameOver'), suggestedMoves: [], lineSan: [], verified: true }
    }
    const win = moverWinPercent(top.score, turn)
    const topSan = uciLineToSan(fen, [top.pv[0]], 1)[0]
    const secondSan = lines[1]?.pv[0] ? uciLineToSan(fen, [lines[1].pv[0]], 1)[0] : undefined
    const statusKey =
      win >= 42 ? 'review.coach.defendHoldable' : win >= 20 ? 'review.coach.defendTough' : 'review.coach.defendCritical'
    const answer = [
      t(statusKey, { best: topSan, eval: formatScore(top.score) }),
      secondSan ? t('review.coach.defendBackup', { san: secondSan, eval: formatScore(lines[1].score) }) : '',
    ]
      .filter(Boolean)
      .join(' ')
    return {
      topic,
      answer,
      suggestedMoves: verifyLegalMoves(
        fen,
        lines.map((l) => l.pv[0]).filter((x): x is string => Boolean(x)),
      ),
      lineSan: uciLineToSan(fen, top.pv, 5),
      verified: true,
    }
  }

  if (topic === 'sacrifice') {
    // Check if the just-played alternative was itself a sacrifice
    if (comparison && comparison.fenAfter === fen && isSacrifice(comparison.fenBefore, comparison.alternativeUci)) {
      const sound = comparison.alternativeLoss < 3 || moverWinPercent(comparison.scoreAfter, comparison.moverColor) >= 50
      const reply = comparison.opponentBestReplySan ?? '—'
      return {
        topic,
        answer: t(sound ? 'review.coach.sacrificeSound' : 'review.coach.sacrificeUnsound', {
          san: comparison.alternativeSan,
          reply,
          eval: formatScore(comparison.scoreAfter),
        }),
        suggestedMoves: comparison.opponentBestReplyUci ? verifyLegalMoves(fen, [comparison.opponentBestReplyUci]) : [],
        lineSan: comparison.opponentBestLineSan,
        verified: true,
      }
    }

    const sacs = legalSacrificeMoves(fen)
    if (!sacs.length) {
      const bestMove = lines[0]?.pv[0]
      const bestSan = bestMove ? uciLineToSan(fen, [bestMove], 1)[0] : '—'
      return {
        topic,
        answer: t('review.coach.noSacrificeAvailable', { best: bestSan }),
        suggestedMoves: bestMove ? verifyLegalMoves(fen, [bestMove]) : [],
        lineSan: lines[0]?.pv ? uciLineToSan(fen, lines[0].pv, 4) : [],
        verified: true,
      }
    }

    // Prefer an engine-recommended sacrifice if one is in top lines, else evaluate the top legal sacrifice
    const engineSac = lines.find((l) => l.pv[0] && sacs.some((s) => s.uci === l.pv[0]))
    const candidate = engineSac?.pv[0]
      ? { uci: engineSac.pv[0], san: uciLineToSan(fen, [engineSac.pv[0]], 1)[0] }
      : sacs[0]
    const nextChess = new Chess(fen)
    playUci(nextChess, candidate.uci)
    const afterFen = nextChess.fen()
    let afterScore = engineSac?.score ?? { cp: 0 }
    let replySan = engineSac?.pv[1] ? uciLineToSan(afterFen, [engineSac.pv[1]], 1)[0] : '—'
    let pvSan = engineSac?.pv ? uciLineToSan(fen, engineSac.pv, 5) : [candidate.san]
    if (!engineSac && !nextChess.isGameOver()) {
      try {
        const res = await search(afterFen, 1)
        if (res.lines[0]) {
          afterScore = res.lines[0].score
          const replyUci = res.lines[0].pv[0]
          if (replyUci) replySan = uciLineToSan(afterFen, [replyUci], 1)[0] ?? '—'
          pvSan = [candidate.san, ...uciLineToSan(afterFen, res.lines[0].pv, 4)]
        }
      } catch {
        // Keep fallback
      }
    }
    const baseWin = lines[0] ? moverWinPercent(lines[0].score, turn) : 50
    const sacWin = moverWinPercent(afterScore, turn)
    const sound = baseWin - sacWin < 4 || sacWin >= 55
    return {
      topic,
      answer: t(sound ? 'review.coach.sacrificeSound' : 'review.coach.sacrificeUnsound', {
        san: candidate.san,
        reply: replySan,
        eval: formatScore(afterScore),
      }),
      suggestedMoves: verifyLegalMoves(fen, [candidate.uci]),
      lineSan: pvSan,
      verified: true,
    }
  }

  if (topic === 'exchange') {
    const captures = legalCaptureMoves(fen)
    if (!captures.length) {
      return {
        topic,
        answer: t('review.coach.noExchangeAvailable'),
        suggestedMoves: lines[0]?.pv[0] ? verifyLegalMoves(fen, [lines[0].pv[0]]) : [],
        lineSan: lines[0]?.pv ? uciLineToSan(fen, lines[0].pv, 4) : [],
        verified: true,
      }
    }
    const engineCapture = lines.find((l) => l.pv[0] && captures.some((c) => c.uci === l.pv[0]))
    const candidate = engineCapture?.pv[0]
      ? { uci: engineCapture.pv[0], san: uciLineToSan(fen, [engineCapture.pv[0]], 1)[0] }
      : captures[0]

    const nextChess = new Chess(fen)
    playUci(nextChess, candidate.uci)
    const afterFen = nextChess.fen()
    let afterScore = engineCapture?.score ?? { cp: 0 }
    let replyUci = engineCapture?.pv[1]
    let pvSan = engineCapture?.pv ? uciLineToSan(fen, engineCapture.pv, 5) : [candidate.san]
    if (!engineCapture && !nextChess.isGameOver()) {
      try {
        const res = await search(afterFen, 1)
        if (res.lines[0]) {
          afterScore = res.lines[0].score
          replyUci = res.lines[0].pv[0]
          pvSan = [candidate.san, ...uciLineToSan(afterFen, res.lines[0].pv, 4)]
        }
      } catch {
        // Keep fallback
      }
    }
    const entersEndgame = tradeIntoEndgame(fen, candidate.uci, replyUci)
    const replySan = replyUci ? uciLineToSan(afterFen, [replyUci], 1)[0] : undefined
    const baseWin = lines[0] ? moverWinPercent(lines[0].score, turn) : 50
    const exchWin = moverWinPercent(afterScore, turn)
    const goodTrade = baseWin - exchWin < 3
    return {
      topic,
      answer: t(
        entersEndgame
          ? 'review.coach.exchangeEndgame'
          : goodTrade
            ? 'review.coach.exchangeGood'
            : 'review.coach.exchangeBad',
        {
          san: candidate.san,
          reply: replySan ?? '—',
          eval: formatScore(afterScore),
        },
      ),
      suggestedMoves: verifyLegalMoves(fen, [candidate.uci]),
      lineSan: pvSan,
      verified: true,
    }
  }

  if (topic === 'otherGoodMove') {
    const searchFen = comparison && comparison.fenAfter === fen ? comparison.fenBefore : fen
    let candLines = comparison && comparison.fenAfter === fen ? (input.beforeLines ?? []) : lines
    if (candLines.length < 3 && new Chess(searchFen).moves().length > 1) {
      try {
        const res = await search(searchFen, 3)
        if (res.lines.length) candLines = res.lines
      } catch {
        // Keep existing lines
      }
    }
    const excludeUci = comparison && comparison.fenAfter === fen ? comparison.alternativeUci : undefined
    const searchTurn = new Chess(searchFen).turn()
    const bestWin = candLines[0] ? moverWinPercent(candLines[0].score, searchTurn) : 50
    const goodCandidates = candLines
      .filter((l) => l.pv[0] && l.pv[0] !== excludeUci)
      .filter((l, idx) => idx === 0 || bestWin - moverWinPercent(l.score, searchTurn) <= 4)

    if (!goodCandidates.length) {
      const only = candLines[0]?.pv[0]
      const onlySan = only ? uciLineToSan(searchFen, [only], 1)[0] : '—'
      return {
        topic,
        answer: t('review.coach.noOtherGoodMove', { best: onlySan }),
        suggestedMoves: searchFen === fen && only ? verifyLegalMoves(fen, [only]) : [],
        lineSan: candLines[0]?.pv ? uciLineToSan(searchFen, candLines[0].pv, 4) : [],
        verified: true,
      }
    }

    const formatted = goodCandidates
      .slice(0, 3)
      .map((l) => `${uciLineToSan(searchFen, [l.pv[0]], 1)[0]} (${formatScore(l.score)})`)
      .join(', ')

    return {
      topic,
      answer: t('review.coach.otherGoodMovesList', { moves: formatted }),
      suggestedMoves: verifyLegalMoves(searchFen, goodCandidates.map((l) => l.pv[0])).map((m) => ({
        ...m,
        fromBefore: searchFen !== fen,
      })),
      lineSan: uciLineToSan(searchFen, goodCandidates[0].pv, 5),
      verified: true,
    }
  }

  // strategicPlan
  const top = lines[0]
  if (!top?.pv.length) {
    return { topic: 'strategicPlan', answer: t('review.coach.gameOver'), suggestedMoves: [], lineSan: [], verified: true }
  }
  const lineSan = uciLineToSan(fen, top.pv, 5)
  const features = positionalFeatures(fen)
  const ownUndeveloped = features.find(
    (f) => f.key === 'undeveloped' && ((turn === 'w' && f.square[1] === '1') || (turn === 'b' && f.square[1] === '8')),
  )
  const openFile = features.find((f) => f.key === 'openFile')
  const oppWeakPawn = features.find((f) => (f.key === 'isolatedPawn' || f.key === 'doubledPawn') && f.color !== turn)
  const endgame = isEndgame(chess)

  const planNotes: string[] = [
    t('review.coach.planMain', { move: lineSan[0], line: lineSan.join(' '), eval: formatScore(top.score) }),
  ]
  if (endgame) {
    planNotes.push(t('review.coach.planEndgame'))
  } else if (ownUndeveloped && ownUndeveloped.key === 'undeveloped') {
    planNotes.push(t('review.coach.planDevelop', { square: ownUndeveloped.square }))
  } else if (oppWeakPawn && (oppWeakPawn.key === 'isolatedPawn' || oppWeakPawn.key === 'doubledPawn')) {
    planNotes.push(t('review.coach.planTargetPawn', { square: oppWeakPawn.square }))
  } else if (openFile && openFile.key === 'openFile') {
    planNotes.push(t('review.coach.planOpenFile', { file: openFile.file }))
  }

  return {
    topic: 'strategicPlan',
    answer: planNotes.join(' '),
    suggestedMoves: verifyLegalMoves(fen, [top.pv[0]]),
    lineSan,
    verified: true,
  }
}

/** Helper to check if a square belongs to a side's pieces (unused outside, exported for tests). */
export function squarePiece(fen: string, sq: Square) {
  return new Chess(fen).get(sq)
}

export function whiteWinFromScore(score: { cp?: number; mate?: number }): number {
  return winPercent(score)
}
