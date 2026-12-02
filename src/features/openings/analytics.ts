import type { GameRow } from '../../db/db'
import { gameOutcome } from '../profile/gameFilter'

export interface OpeningPerformance {
  name: string
  games: number
  wins: number
  draws: number
  losses: number
  score: number
  accuracy: number | null
}

export function openingFamily(name: string): string {
  return name.split(':')[0].replace(/^[A-E]\d\d\s+/, '').trim()
}

export function personalOpeningStats(games: GameRow[]): OpeningPerformance[] {
  const map = new Map<string, { games: number; wins: number; draws: number; losses: number; accSum: number; accN: number }>()
  for (const game of games) {
    if (game.deleted || !game.opening || !game.userColor) continue
    const outcome = gameOutcome(game)
    if (!outcome) continue
    const name = openingFamily(game.opening)
    const row = map.get(name) ?? { games: 0, wins: 0, draws: 0, losses: 0, accSum: 0, accN: 0 }
    row.games++
    if (outcome === 'win') row.wins++
    if (outcome === 'draw') row.draws++
    if (outcome === 'loss') row.losses++
    if (game.review) {
      const accuracy = game.userColor === 'w' ? game.review.accuracy.white : game.review.accuracy.black
      row.accSum += accuracy
      row.accN++
    }
    map.set(name, row)
  }
  return [...map.entries()].map(([name, row]) => ({
    name,
    games: row.games,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    score: ((row.wins + row.draws * 0.5) / row.games) * 100,
    accuracy: row.accN ? row.accSum / row.accN : null,
  })).sort((a, b) => b.games - a.games)
}

export interface OpeningLesson {
  objectives: string[]
  break: string
  king: string
  warning: string
}

export function openingLesson(name: string): OpeningLesson {
  const lower = name.toLowerCase()
  if (lower.includes('sicilian')) return {
    objectives: ['Control d4 and develop quickly', 'Create queenside counterplay', 'Keep the king safe'],
    break: 'Common breaks include d5 or b5 depending on the pawn structure.',
    king: 'Choose a castle before starting a major pawn storm.',
    warning: 'Avoid swapping active pieces while leaving d4 weak.',
  }
  if (lower.includes('french')) return {
    objectives: ['Challenge White’s e5 pawn', 'Develop the dark-squared bishop', 'Plan a break in the center'],
    break: 'The c5 and f6 breaks are important structural resources.',
    king: 'Complete development before committing both sides to a pawn attack.',
    warning: 'Do not leave the c8 bishop inactive for too long.',
  }
  if (lower.includes('italian') || lower.includes('ruy') || lower.includes('spanish')) return {
    objectives: ['Develop naturally', 'Control the center', 'Coordinate pieces before attacking'],
    break: 'Typical central breaks are d4 or f4 once pieces are ready.',
    king: 'Castle early and avoid unnecessary queen moves.',
    warning: 'Do not overextend pawns before completing development.',
  }
  if (lower.includes('queen') && lower.includes('gambit')) return {
    objectives: ['Build a healthy pawn center', 'Develop minors without delay', 'Solve the c-pawn question clearly'],
    break: 'Central breaks such as c5 or e4 depend on piece coordination.',
    king: 'Castle once the center and queen activity are understood.',
    warning: 'Do not pursue a pawn if it delays safe development.',
  }
  return {
    objectives: ['Develop the pieces', 'Control the center', 'Castle and coordinate'],
    break: 'Identify one pawn break that improves a piece or fights for a file.',
    king: 'Complete king safety before attacking.',
    warning: 'Avoid long memorized sequences; understand the resulting pawn structure.',
  }
}
