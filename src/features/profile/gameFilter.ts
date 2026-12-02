import type { GameRow } from '../../db/db'

export type Outcome = 'win' | 'draw' | 'loss'

export type Speed = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'daily'
export const SPEEDS: Speed[] = ['bullet', 'blitz', 'rapid', 'classical', 'daily']

/**
 * The speed of a stored time control ("180+2" in seconds, "600", daily "3d" or "1/86400"), by its
 * estimated length, base + 40 × increment, as Lichess classifies them. No clock ("-") or unknown: null.
 */
export function gameSpeed(timeControl: string | undefined): Speed | null {
  const tc = (timeControl ?? '').trim()
  if (/^\d+d$/.test(tc) || /^1\/\d+$/.test(tc)) return 'daily'
  const m = /^(\d+)(?:\+(\d+))?$/.exec(tc)
  if (!m) return null
  const est = Number(m[1]) + 40 * Number(m[2] ?? 0)
  if (!est) return null
  return est < 180 ? 'bullet' : est < 480 ? 'blitz' : est < 1500 ? 'rapid' : 'classical'
}

export interface GameFilter {
  source: 'all' | 'bot' | 'imported'
  result: 'all' | Outcome
  color: 'all' | 'w' | 'b'
  speed: 'all' | Speed
  dateFrom: string
  dateTo: string
  opponent: string
  opponentRatingMin: string
  opponentRatingMax: string
  opening: string
  /** matched against both players' names and the opening */
  query: string
}

export const NO_FILTER: GameFilter = {
  source: 'all',
  result: 'all',
  color: 'all',
  speed: 'all',
  dateFrom: '',
  dateTo: '',
  opponent: '',
  opponentRatingMin: '',
  opponentRatingMax: '',
  opening: '',
  query: '',
}

/** The game's result for the user; a game without the user's side (someone else's, imported) has none, draws included. */
export function gameOutcome(g: Pick<GameRow, 'result' | 'userColor'>): Outcome | null {
  if (!g.userColor || g.result === '*') return null
  if (g.result === '1/2-1/2') return 'draw'
  return (g.result === '1-0') === (g.userColor === 'w') ? 'win' : 'loss'
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * A predicate for Dexie's `filter`, deleted rows excluded. `shownName` gives a player's name
 * as the list displays it ("Tú" for a stored "You"), so the search finds what is on screen.
 */
export function gameMatcher(f: GameFilter, shownName: (name: string, g: GameRow) => string = (n) => n): (g: GameRow) => boolean {
  const q = fold(f.query.trim())
  const opponentQuery = fold(f.opponent.trim())
  const openingQuery = fold(f.opening.trim())
  const dateFrom = f.dateFrom ? Date.parse(`${f.dateFrom}T00:00:00`) : null
  const dateTo = f.dateTo ? Date.parse(`${f.dateTo}T23:59:59.999`) : null
  const ratingMin = f.opponentRatingMin.trim() ? Number(f.opponentRatingMin) : null
  const ratingMax = f.opponentRatingMax.trim() ? Number(f.opponentRatingMax) : null
  return (g) => {
    if (g.deleted) return false
    const played = g.source === 'bot' || g.source === 'local'
    if (f.source === 'bot' && !played) return false
    if (f.source === 'imported' && played) return false
    if (f.color !== 'all' && g.userColor !== f.color) return false
    if (f.result !== 'all' && gameOutcome(g) !== f.result) return false
    if (f.speed !== 'all' && gameSpeed(g.timeControl) !== f.speed) return false
    if (dateFrom !== null && g.date < dateFrom) return false
    if (dateTo !== null && g.date > dateTo) return false
    const opponentName = g.userColor === 'w' ? g.black : g.userColor === 'b' ? g.white : ''
    if (opponentQuery && !fold(opponentName).includes(opponentQuery)) return false
    if (openingQuery && !fold(g.opening ?? '').includes(openingQuery)) return false
    const opponentRating = g.userColor === 'w' ? g.blackElo : g.userColor === 'b' ? g.whiteElo : undefined
    if (ratingMin !== null && (opponentRating === undefined || opponentRating < ratingMin)) return false
    if (ratingMax !== null && (opponentRating === undefined || opponentRating > ratingMax)) return false
    if (q && !fold(`${shownName(g.white, g)}\n${shownName(g.black, g)}\n${g.opening ?? ''}`).includes(q)) return false
    return true
  }
}
