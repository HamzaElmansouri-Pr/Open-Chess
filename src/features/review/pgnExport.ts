import { Chess } from 'chess.js'
import { formatScore } from '../../engine/engine'
import type { GameRow } from '../../db/db'
import type { Quality } from './classify'
import type { VariationMove, VariationNode, VariationTree } from './variations'

/** Standard NAGs for the qualities that have one. */
const NAG: Partial<Record<Quality, string>> = { brilliant: '!!', great: '!', inaccuracy: '?!', mistake: '?', miss: '?', blunder: '??' }

function evalTag(s: { cp?: number; mate?: number }): string {
  return `[%eval ${s.mate !== undefined ? `#${s.mate}` : formatScore(s).replace('+', '')}]`
}

function moveNumberPrefix(fen: string, firstInLine: boolean): string {
  const parts = fen.split(' ')
  const turn = parts[1] === 'b' ? 'b' : 'w'
  const fullMove = Number(parts[5] ?? 1) || 1
  if (turn === 'w') return `${fullMove}. `
  return firstInLine ? `${fullMove}... ` : ''
}

function formatVariationMoveComment(move: VariationMove, label: (q: Quality) => string, namePrefix?: string): string {
  const parts: string[] = []
  if (namePrefix) parts.push(`[Variation "${namePrefix.replace(/"/g, "'")}"]`)
  if (move.quality && move.quality !== 'best' && move.quality !== 'excellent' && move.quality !== 'good' && move.quality !== 'forced') {
    parts.push(`${NAG[move.quality] ?? ''} ${label(move.quality)}.`.trim())
  }
  if (move.scoreAfter) parts.push(evalTag(move.scoreAfter))
  return parts.length ? `{ ${parts.join(' ')} }` : ''
}

function renderBranch(
  node: VariationNode,
  byParent: Map<string, VariationNode[]>,
  label: (q: Quality) => string,
): string {
  if (!node.moves.length) return ''
  const children = byParent.get(node.id) ?? []
  const tokens: string[] = []

  node.moves.forEach((move, idx) => {
    const prefix = moveNumberPrefix(move.fenBefore, idx === 0)
    const comment = formatVariationMoveComment(move, label, idx === 0 ? node.name : undefined)
    tokens.push(`${prefix}${move.san}${comment ? ` ${comment}` : ''}`)

    const offset = node.branchAtPly + idx
    for (const child of children.filter((c) => c.branchAtPly === offset && c.moves.length > 0)) {
      tokens.push(`(${renderBranch(child, byParent, label)})`)
    }
  })

  // Continuation branches attached after the end of this branch
  const endPly = node.branchAtPly + node.moves.length
  for (const child of children.filter((c) => c.branchAtPly >= endPly && c.moves.length > 0)) {
    tokens.push(`(${renderBranch(child, byParent, label)})`)
  }

  return tokens.join(' ')
}

/**
 * The game's PGN with the review written in: each move gets its quality, the better move
 * when there was one, and the engine score as a [%eval] tag that Lichess and ChessBase read.
 */
export function annotatedPgn(game: GameRow, label: (q: Quality) => string): string {
  const src = new Chess()
  src.loadPgn(game.pgn)
  const review = game.review
  if (!review) return src.pgn()
  const hist = src.history({ verbose: true })
  const out = new Chess(hist[0]?.before)
  for (const [k, v] of Object.entries(src.getHeaders())) if (v) out.setHeader(k, v)
  out.setHeader('Annotator', 'Open Chess')
  hist.forEach((m, i) => {
    out.move(m.san)
    const r = review.moves[i]
    if (!r) return
    const parts: string[] = []
    if (r.quality !== 'best' && r.quality !== 'excellent' && r.quality !== 'good' && r.quality !== 'forced') {
      parts.push(`${NAG[r.quality] ?? ''} ${label(r.quality)}.`.trim())
      if (r.bestSan && r.bestSan !== r.san && r.quality !== 'book' && r.quality !== 'brilliant' && r.quality !== 'great') parts.push(`${r.bestSan}!`)
    }
    parts.push(evalTag(r.scoreAfter))
    out.setComment(parts.join(' '))
  })
  return out.pgn()
}

/** Several games as one PGN file, as stored (no annotations). */
export function gamesPgn(games: GameRow[]): string {
  return games.map((g) => g.pgn.trim()).join('\n\n') + '\n'
}

/** Adds saved what-if lines as standard nested PGN variations (RAVs). It never rewrites the stored mainline PGN. */
export function annotatedVariationsPgn(game: GameRow, tree: VariationTree | undefined, label: (q: Quality) => string): string {
  const base = annotatedPgn(game, label)
  if (!tree) return base
  const branches = tree.nodes.filter((node) => node.parentId && node.moves.length)
  if (!branches.length) return base

  const byParent = new Map<string, VariationNode[]>()
  for (const branch of branches) {
    const parentId = branch.parentId ?? 'main'
    byParent.set(parentId, [...(byParent.get(parentId) ?? []), branch])
  }

  const src = new Chess()
  src.loadPgn(game.pgn)
  const hist = src.history({ verbose: true })
  const headers = src.getHeaders()
  const headerLines = Object.entries({ ...headers, Annotator: 'Open Chess' })
    .filter(([, value]) => Boolean(value))
    .map(([key, value]) => `[${key} "${String(value).replace(/"/g, "'")}"]`)

  const review = game.review
  const tokens: string[] = []
  const mainBranches = byParent.get('main') ?? []

  if (hist.length === 0) {
    for (const child of mainBranches) {
      tokens.push(`(${renderBranch(child, byParent, label)})`)
    }
  } else {
    hist.forEach((move, index) => {
      const prefix = moveNumberPrefix(move.before, index === 0)
      const r = review?.moves[index]
      const commentParts: string[] = []
      if (r) {
        if (r.quality !== 'best' && r.quality !== 'excellent' && r.quality !== 'good' && r.quality !== 'forced') {
          commentParts.push(`${NAG[r.quality] ?? ''} ${label(r.quality)}.`.trim())
          if (r.bestSan && r.bestSan !== r.san && r.quality !== 'book' && r.quality !== 'brilliant' && r.quality !== 'great') commentParts.push(`${r.bestSan}!`)
        }
        commentParts.push(evalTag(r.scoreAfter))
      }
      const comment = commentParts.length ? ` { ${commentParts.join(' ')} }` : ''
      tokens.push(`${prefix}${move.san}${comment}`)

      // In PGN RAVs, an alternative to move `index` (at ply `index`) follows `move` directly.
      for (const child of mainBranches.filter((b) => b.branchAtPly === index)) {
        tokens.push(`(${renderBranch(child, byParent, label)})`)
      }
    })
    // Continuation branches played past the end of the original game
    for (const child of mainBranches.filter((b) => b.branchAtPly >= hist.length)) {
      tokens.push(`(${renderBranch(child, byParent, label)})`)
    }
  }

  const result = headers.Result || game.result || '*'
  return `${headerLines.join('\n')}\n\n${tokens.join(' ')} ${result}\n`
}
