import { Chess, type PieceSymbol } from 'chess.js'
import type { PvLine, Score } from '../../engine/engine'
import { PIECE_VALUE, playUci, uciLineToSan } from '../../chess/util'
import { forkAfter, pinAfter, positionalFeatures, trappedAfter, type Target } from '../../chess/tactics'
import { classifyMoves, isSacrifice, terminalScore, winPercent, type MoveReview, type PositionEval, type Quality } from './classify'
import { explainMove, type Explanation } from './explain'

export type WhatIfConsequence =
  | { kind: 'checkmate' }
  | { kind: 'check' }
  | { kind: 'capture'; piece: PieceSymbol; square: string }
  | { kind: 'sacrifice' }
  | { kind: 'createsFork'; targets: Target[] }
  | { kind: 'createsPin'; pinned: Target; behind: Target }
  | { kind: 'trapsPiece'; piece: Target }
  | { kind: 'tactical'; explanation: Explanation }
  | { kind: 'positional'; key: 'doubledPawn' | 'isolatedPawn' | 'openFile' | 'undeveloped'; detail: string }

export type ComparisonVerdict = 'better' | 'equal' | 'worse' | 'onlyMove' | 'continuation'

export type ComparisonReasonKey =
  | 'matchesBest'
  | 'avoidsError'
  | 'gainsScore'
  | 'losesScore'
  | 'missesBest'
  | 'equalChoice'
  | 'forcedMove'
  | 'continuation'

export interface AlternativeComparisonData {
  fenBefore: string
  fenAfter: string
  moverColor: 'w' | 'b'
  originalSan: string | null
  originalUci: string | null
  originalQuality?: Quality
  originalLoss?: number
  originalScoreAfter?: Score
  alternativeSan: string
  alternativeUci: string
  alternativeQuality: Quality
  alternativeLoss: number
  expectedScoreDiff: number | null
  scoreBefore: Score
  scoreAfter: Score
  bestUci: string | null
  bestSan: string | null
  opponentBestReplyUci: string | null
  opponentBestReplySan: string | null
  opponentBestLineSan: string[]
  consequences: WhatIfConsequence[]
  verdict: ComparisonVerdict
  reasonKey: ComparisonReasonKey
  provisional: boolean
  depth: number
}

export interface OriginalMoveContext {
  san: string
  uci: string
  quality?: Quality
  loss?: number
  scoreAfter?: Score
  bestUci?: string | null
  bestSan?: string | null
}

/** Converts a White-POV score to mover win% (0-100). */
export function moverWinPercent(score: Score, moverColor: 'w' | 'b'): number {
  const whiteWin = winPercent(score)
  return moverColor === 'w' ? whiteWin : 100 - whiteWin
}

/** Evaluates an alternative move against the position before it and an optional original move. */
export function evaluateAlternativeComparison(input: {
  fenBefore: string
  alternativeUci: string
  beforeEval: PositionEval
  afterEval: PositionEval
  original?: OriginalMoveContext
  provisional: boolean
  depth: number
  isRepetition?: boolean
}): AlternativeComparisonData | null {
  const chessBefore = new Chess(input.fenBefore)
  const moverColor = chessBefore.turn()
  const played = playUci(chessBefore, input.alternativeUci)
  if (!played) return null
  const fenAfter = chessBefore.fen()

  const term = terminalScore(fenAfter)
  const effectiveAfterScore = term ?? (input.isRepetition ? { cp: 0 } : input.afterEval.score)
  const effectiveAfterEval: PositionEval = {
    fen: fenAfter,
    score: effectiveAfterScore,
    lines: term ? [] : input.afterEval.lines,
  }

  const classified = classifyMoves(
    [input.beforeEval, effectiveAfterEval],
    [{ san: played.san, uci: input.alternativeUci }],
    () => false,
  )[0]

  const bestUci = classified.bestUci ?? input.original?.bestUci ?? null
  let bestSan = classified.bestSan ?? input.original?.bestSan ?? null
  if (bestUci && !bestSan) {
    bestSan = playUci(new Chess(input.fenBefore), bestUci)?.san ?? null
  }

  const opponentLine = effectiveAfterEval.lines[0]?.pv ?? []
  const opponentBestReplyUci = opponentLine[0] ?? null
  const opponentBestLineSan = opponentLine.length ? uciLineToSan(fenAfter, opponentLine, 4) : []
  const opponentBestReplySan = opponentBestLineSan[0] ?? null

  const altWin = moverWinPercent(effectiveAfterScore, moverColor)
  const origWin = input.original?.scoreAfter ? moverWinPercent(input.original.scoreAfter, moverColor) : null
  const beforeWin = moverWinPercent(input.beforeEval.score, moverColor)
  const origLoss =
    input.original?.loss ??
    (origWin !== null ? Math.max(0, beforeWin - origWin) : undefined)
  const expectedScoreDiff = origWin !== null ? altWin - origWin : null

  const consequences = collectConsequences({
    fenBefore: input.fenBefore,
    fenAfter,
    played,
    uci: input.alternativeUci,
    classified,
    scoreBefore: input.beforeEval.score,
    afterPv: opponentLine,
  })

  const { verdict, reasonKey } = classifyVerdict({
    classified,
    bestUci,
    original: input.original,
    expectedScoreDiff,
  })

  return {
    fenBefore: input.fenBefore,
    fenAfter,
    moverColor,
    originalSan: input.original?.san ?? null,
    originalUci: input.original?.uci ?? null,
    originalQuality: input.original?.quality,
    originalLoss: origLoss,
    originalScoreAfter: input.original?.scoreAfter,
    alternativeSan: played.san,
    alternativeUci: input.alternativeUci,
    alternativeQuality: classified.quality,
    alternativeLoss: classified.loss,
    expectedScoreDiff,
    scoreBefore: input.beforeEval.score,
    scoreAfter: effectiveAfterScore,
    bestUci,
    bestSan,
    opponentBestReplyUci,
    opponentBestReplySan,
    opponentBestLineSan,
    consequences,
    verdict,
    reasonKey,
    provisional: input.provisional,
    depth: input.depth,
  }
}

function collectConsequences(input: {
  fenBefore: string
  fenAfter: string
  played: NonNullable<ReturnType<typeof playUci>>
  uci: string
  classified: MoveReview
  scoreBefore: Score
  afterPv: string[]
}): WhatIfConsequence[] {
  const out: WhatIfConsequence[] = []
  const chessAfter = new Chess(input.fenAfter)

  if (chessAfter.isCheckmate()) {
    out.push({ kind: 'checkmate' })
  } else if (chessAfter.inCheck()) {
    out.push({ kind: 'check' })
  }

  if (input.played.captured) {
    out.push({ kind: 'capture', piece: input.played.captured, square: input.played.to })
  }

  if (isSacrifice(input.fenBefore, input.uci) && input.classified.loss < 3) {
    out.push({ kind: 'sacrifice' })
  }

  const fork = forkAfter(input.fenBefore, input.uci)
  if (fork) out.push({ kind: 'createsFork', targets: fork.targets })

  const pin = pinAfter(input.fenBefore, input.uci)
  if (pin) out.push({ kind: 'createsPin', pinned: pin.pinned, behind: pin.behind })

  const trapped = trappedAfter(input.fenBefore, input.uci)
  if (trapped) out.push({ kind: 'trapsPiece', piece: trapped })

  const tactical = explainMove(input.classified, input.fenBefore, input.scoreBefore, input.afterPv)
  if (tactical) {
    out.push({ kind: 'tactical', explanation: tactical })
  } else {
    const beforeFeatures = new Set(positionalFeatures(input.fenBefore).map((f) => JSON.stringify(f)))
    const afterFeatures = positionalFeatures(input.fenAfter)
    for (const f of afterFeatures) {
      if (beforeFeatures.has(JSON.stringify(f))) continue
      if (f.key === 'openFile') {
        out.push({ kind: 'positional', key: 'openFile', detail: f.file })
        break
      }
      if ((f.key === 'doubledPawn' || f.key === 'isolatedPawn') && f.color === input.classified.color) {
        out.push({ kind: 'positional', key: f.key, detail: f.square })
        break
      }
    }
  }

  return out
}

function classifyVerdict(input: {
  classified: MoveReview
  bestUci: string | null
  original?: OriginalMoveContext
  expectedScoreDiff: number | null
}): { verdict: ComparisonVerdict; reasonKey: ComparisonReasonKey } {
  if (input.classified.quality === 'forced') {
    return { verdict: 'onlyMove', reasonKey: 'forcedMove' }
  }
  if (!input.original) {
    return { verdict: 'continuation', reasonKey: 'continuation' }
  }

  const diff = input.expectedScoreDiff ?? 0
  const sameAsBest = input.bestUci !== null && input.classified.uci === input.bestUci

  if (diff >= 3) {
    const wasBad = input.original.quality && ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(input.original.quality)
    if (sameAsBest) return { verdict: 'better', reasonKey: 'matchesBest' }
    if (wasBad) return { verdict: 'better', reasonKey: 'avoidsError' }
    return { verdict: 'better', reasonKey: 'gainsScore' }
  }

  if (diff <= -3) {
    return { verdict: 'worse', reasonKey: input.classified.loss >= 5 ? 'losesScore' : 'missesBest' }
  }

  if (sameAsBest) return { verdict: 'equal', reasonKey: 'matchesBest' }
  return { verdict: 'equal', reasonKey: 'equalChoice' }
}

/** Converts a mainline MoveReview at `ply` (0-based index into `review.moves`) into OriginalMoveContext. */
export function originalContextFromReview(
  move: { san: string; uci: string } | undefined,
  reviewMove: MoveReview | undefined,
): OriginalMoveContext | undefined {
  if (!move) return undefined
  return {
    san: move.san,
    uci: move.uci,
    quality: reviewMove?.quality,
    loss: reviewMove?.loss,
    scoreAfter: reviewMove?.scoreAfter,
    bestUci: reviewMove?.bestUci,
    bestSan: reviewMove?.bestSan,
  }
}

/** Rough material balance difference (White - Black) in pawns for descriptive coaching. */
export function materialBalance(fen: string): number {
  const c = new Chess(fen)
  let total = 0
  for (const row of c.board()) {
    for (const p of row) {
      if (!p || p.type === 'k') continue
      const val = PIECE_VALUE[p.type] ?? 0
      total += p.color === 'w' ? val : -val
    }
  }
  return total
}

/** Helper to turn a PvLine[] + fen into PositionEval. */
export function toPositionEval(fen: string, lines: PvLine[], fallbackScore: Score = { cp: 0 }): PositionEval {
  const term = terminalScore(fen)
  if (term) return { fen, lines: [], score: term }
  return {
    fen,
    lines,
    score: lines[0]?.score ?? fallbackScore,
  }
}
