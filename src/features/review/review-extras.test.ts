import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import { explainMove, explanationTheme, type Explanation } from './explain'
import { THEMES } from '../puzzles/puzzlesData'
import { annotatedPgn, annotatedVariationsPgn } from './pgnExport'
import { moveNumberLabel } from './moveNumber'
import { playLine } from './line'
import type { MoveReview } from './classify'
import type { GameRow } from '../../db/db'
import { parseGame } from './analyze'

const mv = (over: Partial<MoveReview>): MoveReview => ({
  ply: 1, san: 'x', uci: 'a2a3', color: 'w', quality: 'blunder', loss: 40, accuracy: 10, bestUci: null, bestSan: null, scoreAfter: { cp: 0 }, ...over,
})

describe('explainMove', () => {
  it('says when a move allows mate', () => {
    expect(explainMove(mv({ scoreAfter: { mate: -2 } }), '4k3/8/8/8/8/8/P7/4K3 w - - 0 1')).toEqual({ key: 'allowsMate', n: 2 })
  })
  it('says when a mate was missed', () => {
    expect(explainMove(mv({ bestSan: 'Qh7#', scoreAfter: { cp: 300 } }), '4k3/8/8/8/8/8/P7/4K3 w - - 0 1', { mate: 1 })).toEqual({ key: 'missedMate', n: 1, best: 'Qh7#' })
  })
  it('spots a hanging piece', () => {
    // the knight goes to d5, attacked by the e6 pawn and undefended
    const fen = '4k3/8/4p3/8/8/2N5/8/4K3 w - - 0 1'
    expect(explainMove(mv({ uci: 'c3d5', san: 'Nd5' }), fen)).toEqual({ key: 'hangs', piece: 'n', square: 'd5' })
  })
  it('names a back-rank mate', () => {
    // Kh1 walks into Ra1#: the f2-g2-h2 pawns leave no air
    const fen = 'r5k1/8/8/8/8/8/5PPP/6K1 w - - 0 1'
    expect(explainMove(mv({ uci: 'g1h1', scoreAfter: { mate: -1 } }), fen, { cp: 0 }, ['a8a1'])).toEqual({ key: 'backRank', n: 1 })
  })
  it('names the fork the move allows', () => {
    const fen = '4k3/8/8/8/3n4/8/7P/R3K3 w - - 0 1'
    expect(explainMove(mv({ uci: 'h2h3', scoreAfter: { cp: -400 } }), fen, { cp: 0 }, ['d4c2'])).toEqual({
      key: 'allowsFork',
      san: 'Nc2+',
      targets: [
        { piece: 'r', square: 'a1' },
        { piece: 'k', square: 'e1' },
      ],
    })
  })
  it('names the pin the move allows', () => {
    // with d2 empty, h3 lets Bb4 pin the c3 knight to the king
    const fen = 'rnbqk1nr/pppp1ppp/8/2b1p3/8/2NP4/PPP1PPPP/R1BQKBNR w KQkq - 0 1'
    expect(explainMove(mv({ uci: 'h2h3', scoreAfter: { cp: -150 } }), fen, { cp: 0 }, ['c5b4'])).toEqual({
      key: 'allowsPin',
      san: 'Bb4',
      pinned: { piece: 'n', square: 'c3' },
      behind: { piece: 'k', square: 'e1' },
    })
  })
  it('names a piece trapped by the reply', () => {
    // the bishop that took on a7 is shut in by b6
    const fen = 'r2rk3/Bpp5/8/8/8/8/8/4K3 w - - 0 1'
    expect(explainMove(mv({ uci: 'e1e2', scoreAfter: { cp: -300 } }), fen, { cp: 0 }, ['b7b6'])).toEqual({
      key: 'trapped',
      san: 'b6',
      piece: { piece: 'b', square: 'a7' },
    })
  })
  it('names a trade that throws away a winning ending', () => {
    const fen = '3rk3/8/8/3r4/8/8/3R4/4K3 w - - 0 1'
    expect(explainMove(mv({ uci: 'd2d5', scoreAfter: { cp: 20 } }), fen, { cp: 600 }, ['d8d5'])).toEqual({ key: 'losingTrade' })
  })
  it('maps every explanation to a puzzle theme', () => {
    const all: Explanation[] = [
      { key: 'allowsMate', n: 2 },
      { key: 'allowsMate', n: 7 },
      { key: 'backRank', n: 1 },
      { key: 'missedMate', n: 3, best: 'Qh7#' },
      { key: 'hangs', piece: 'n', square: 'd5' },
      { key: 'allowsFork', san: 'Nc2+', targets: [] },
      { key: 'missedPin', san: 'Bb5', pinned: { piece: 'n', square: 'c6' }, behind: { piece: 'k', square: 'e8' } },
      { key: 'trapped', san: 'b6', piece: { piece: 'b', square: 'a7' } },
      { key: 'losingTrade' },
    ]
    for (const e of all) expect(THEMES).toContain(explanationTheme(e))
  })
  it('names a fork that was missed', () => {
    const fen = 'r3k3/8/8/3N4/8/8/7P/4K3 w - - 0 1'
    expect(explainMove(mv({ uci: 'h2h3', bestUci: 'd5c7', bestSan: 'Nc7+', scoreAfter: { cp: 0 } }), fen, { cp: 500 }, [])).toMatchObject({
      key: 'missedFork',
      san: 'Nc7+',
    })
  })
  it('stays quiet for good moves', () => {
    expect(explainMove(mv({ quality: 'best' }), '4k3/8/8/8/8/8/P7/4K3 w - - 0 1')).toBeNull()
  })
  it('can explain a grounded isolated-pawn position', () => {
    const fen = '4k3/8/8/8/8/P7/8/4K3 w - - 0 1'
    expect(explainMove(mv({ uci: 'a3a4', quality: 'mistake', scoreAfter: { cp: -150 } }), fen)).toEqual({
      key: 'isolatedPawn',
      square: 'a3',
      color: 'w',
    })
  })
})

describe('representative PGN parsing', () => {
  it('parses the Opera Game and preserves every position', () => {
    const pgn = `[Event "Opera Game"]
[White "Paul Morphy"]
[Black "Duke of Brunswick and Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5
6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5
11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6
15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`

    const parsed = parseGame(pgn)
    expect(parsed.moves).toHaveLength(33)
    expect(parsed.fens).toHaveLength(34)
    expect(parsed.moves.at(-1)?.san).toBe('Rd8#')
    expect(parsed.headers.Result).toBe('1-0')
  })
})

describe('annotated variation export', () => {
  it('keeps the original PGN and adds named alternative lines', () => {
    const game = {
      id: 'g1',
      updatedAt: 1,
      source: 'pgn',
      pgn: '1. e4 e5 2. Nf3 Nc6 *',
      white: 'White',
      black: 'Black',
      result: '*',
      date: 1,
      review: { depth: 14, accuracy: { white: 80, black: 80 }, moves: [], curve: [] },
    } as unknown as GameRow
    const tree = {
      nodes: [
        { id: 'main', name: 'Main line', parentId: null, branchAtPly: 0, startFen: '', moves: [] },
        {
          id: 'v1',
          name: 'Knight sacrifice',
          parentId: 'main',
          branchAtPly: 2,
          startFen: 'start',
          moves: [{ uci: 'g1f3', san: 'Nf3', fenBefore: 'start', fenAfter: 'after', provisional: false }],
        },
      ],
      activeNodeId: 'v1',
      cursor: { main: 0, v1: 1 },
    }
    const exported = annotatedVariationsPgn(game, tree, (q) => q)
    expect(exported).toContain('1. e4 e5')
    expect(exported).toContain('Knight sacrifice')
    expect(exported).toContain('Nf3')
    expect(new Chess().loadPgn(exported)).toBeUndefined()
  })

  it('exports nested variations and preserves mainline quality annotations', () => {
    const p = parseGame('1. e4 e5 2. Nf3 Nc6 *')
    const game = {
      id: 'g2',
      updatedAt: 1,
      source: 'chesscom',
      pgn: '1. e4 e5 2. Nf3 Nc6 *',
      white: 'White',
      black: 'Black',
      result: '*',
      date: 1,
      review: {
        depth: 14,
        accuracy: { white: 90, black: 85 },
        curve: [52, 52, 52, 53, 52],
        moves: [
          mv({ ply: 1, san: 'e4', uci: 'e2e4', quality: 'book', scoreAfter: { cp: 20 } }),
          mv({ ply: 2, san: 'e5', uci: 'e7e5', color: 'b', quality: 'book', scoreAfter: { cp: 20 } }),
          mv({ ply: 3, san: 'Nf3', uci: 'g1f3', quality: 'best', scoreAfter: { cp: 25 } }),
          mv({ ply: 4, san: 'Nc6', uci: 'b8c6', color: 'b', quality: 'best', scoreAfter: { cp: 20 } }),
        ],
      },
    } as unknown as GameRow
    const tree = {
      nodes: [
        { id: 'main', name: 'Main line', parentId: null, branchAtPly: 0, startFen: '', moves: [] },
        {
          id: 'v1',
          name: 'Sicilian',
          parentId: 'main',
          branchAtPly: 1,
          startFen: p.fens[1],
          moves: [
            { uci: 'c7c5', san: 'c5', fenBefore: p.fens[1], fenAfter: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', quality: 'good' as const, scoreAfter: { cp: 30 }, provisional: false },
          ],
        },
        {
          id: 'v2',
          name: 'Closed',
          parentId: 'v1',
          branchAtPly: 2,
          startFen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
          moves: [
            { uci: 'b1c3', san: 'Nc3', fenBefore: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', fenAfter: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 2', quality: 'excellent' as const, scoreAfter: { cp: 15 }, provisional: false },
          ],
        },
      ],
      activeNodeId: 'v2',
      cursor: { main: 1, v1: 1, v2: 1 },
    }
    const exported = annotatedVariationsPgn(game, tree, (q) => q)
    expect(exported).toContain('Sicilian')
    expect(exported).toContain('Closed')
    expect(exported).toContain('1... c5')
    expect(exported).toContain('2. Nc3')
    const check = new Chess()
    check.loadPgn(exported)
    expect(check.history()).toEqual(['e4', 'e5', 'Nf3', 'Nc6'])
  })
})

describe('annotatedPgn', () => {
  it('writes qualities and evals as comments', () => {
    const game = {
      pgn: '1. e4 e5 2. Qh5 Nc6 *',
      review: {
        depth: 14,
        accuracy: { white: 80, black: 80 },
        curve: [],
        moves: [
          mv({ ply: 1, san: 'e4', quality: 'book', scoreAfter: { cp: 30 } }),
          mv({ ply: 2, san: 'e5', color: 'b', quality: 'book', scoreAfter: { cp: 30 } }),
          mv({ ply: 3, san: 'Qh5', quality: 'inaccuracy', bestSan: 'Nf3', scoreAfter: { cp: -10 } }),
          mv({ ply: 4, san: 'Nc6', color: 'b', quality: 'best', scoreAfter: { cp: -10 } }),
        ],
      },
    } as unknown as GameRow
    const pgn = annotatedPgn(game, (q) => q)
    expect(pgn).toContain('?! inaccuracy. Nf3!')
    expect(pgn).toContain('[%eval -0.1]')
    expect(new Chess().loadPgn(pgn)).toBeUndefined()
  })
})

describe('moveNumberLabel', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  it('counts from move 1 with White first', () => {
    expect(moveNumberLabel(1, start)).toBe('1.')
    expect(moveNumberLabel(2, start)).toBe('1…')
    expect(moveNumberLabel(3, start)).toBe('2.')
  })
  it('follows a FEN start with Black to move', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 23'
    expect(moveNumberLabel(1, fen, '...')).toBe('23...')
    expect(moveNumberLabel(2, fen)).toBe('24.')
    expect(moveNumberLabel(3, fen)).toBe('24…')
  })
})

describe('playLine', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  it('steps into an engine line', () => {
    const r = playLine(start, ['e2e4', 'e7e5', 'g1f3'], 2)
    expect(r.played).toBe(2)
    expect(r.last?.san).toBe('e5')
    expect(r.fen.split(' ')[0]).toBe('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR')
  })
  it('step 0 is the position itself, and an illegal move ends the line', () => {
    expect(playLine(start, ['e2e4'], 0)).toEqual({ fen: start, last: null, played: 0 })
    expect(playLine(start, ['e2e4', 'e2e4', 'g1f3'], 3).played).toBe(1)
  })
})
