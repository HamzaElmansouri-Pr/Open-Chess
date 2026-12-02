import { Chess } from 'chess.js'

export interface OllamaModel {
  name: string
  size?: number
}

export interface CoachingContext {
  fen: string
  sideToMove: 'w' | 'b'
  actualMove: string | null
  bestMove: string | null
  bestSan: string | null
  score: string
  principalVariation: string[]
  legalMoves: string[]
  rating: number | null
  difficulty: 'beginner' | 'club' | 'advanced'
  deterministicExplanation: string
  question: string
}

export function normalizeOllamaUrl(raw: string): string {
  const url = raw.trim().replace(/\/+$/, '')
  if (!/^https?:\/\//i.test(url)) throw new Error('Ollama URL must use HTTP or HTTPS')
  const parsed = new URL(url)
  if (!['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname) && !parsed.hostname.endsWith('.localhost')) {
    throw new Error('Ollama must run on a local host')
  }
  return parsed.origin
}

export async function listOllamaModels(url: string, signal?: AbortSignal): Promise<OllamaModel[]> {
  const base = normalizeOllamaUrl(url)
  const res = await fetch(`${base}/api/tags`, { signal })
  if (!res.ok) throw new Error(`Ollama returned ${res.status}`)
  const data = await res.json() as { models?: { name?: string; size?: number }[] }
  return (data.models ?? [])
    .filter((model) => typeof model.name === 'string')
    .map((model) => ({ name: model.name!, size: model.size }))
}

export function validateSuggestedMoves(fen: string, moves: unknown): string[] {
  if (!Array.isArray(moves)) throw new Error('Coaching response has no move array')
  const chess = new Chess(fen)
  const legal = new Set(chess.moves({ verbose: true }).map((move) => move.from + move.to + (move.promotion ?? '')))
  return moves.map((move) => {
    if (typeof move !== 'string') throw new Error('Suggested move is not a string')
    const uci = move.trim().toLowerCase()
    if (!legal.has(uci)) throw new Error(`Illegal suggested move: ${uci}`)
    return uci
  })
}

export function coachingPrompt(context: CoachingContext): string {
  return `You are a chess coach. Use only the verified facts below. Do not invent evaluations, tactical motifs, or moves.

Difficulty: ${context.difficulty}
FEN: ${context.fen}
Side to move: ${context.sideToMove === 'w' ? 'White' : 'Black'}
Actual move: ${context.actualMove ?? 'none'}
Best move UCI: ${context.bestMove ?? 'none'}
Best move SAN: ${context.bestSan ?? 'none'}
Verified score: ${context.score}
Verified principal variation UCI: ${context.principalVariation.join(' ') || 'none'}
Legal moves UCI: ${context.legalMoves.join(' ')}
Player rating: ${context.rating ?? 'unknown'}
Deterministic explanation: ${context.deterministicExplanation}

Question: ${context.question}

Reply only as JSON with this exact shape:
{"message":"short grounded explanation","moves":["only legal UCI moves from the legal-moves list, or []"]}
Do not put SAN, comments, Markdown, or text outside the JSON object.`
}

export async function askOllama(url: string, model: string, context: CoachingContext, signal?: AbortSignal): Promise<{ message: string; moves: string[] }> {
  if (!model.trim()) throw new Error('No Ollama model selected')
  const base = normalizeOllamaUrl(url)
  const res = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model,
      stream: false,
      format: 'json',
      messages: [{ role: 'user', content: coachingPrompt(context) }],
      options: { temperature: 0.1 },
    }),
  })
  if (!res.ok) throw new Error(`Ollama returned ${res.status}`)
  const data = await res.json() as { message?: { content?: string } }
  const raw = data.message?.content
  if (!raw) throw new Error('Ollama returned no coaching text')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Ollama response was not valid JSON')
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid Ollama coaching response')
  const body = parsed as { message?: unknown; moves?: unknown }
  if (typeof body.message !== 'string' || body.message.trim().length === 0) throw new Error('Ollama response has no message')
  return {
    message: body.message.trim(),
    moves: validateSuggestedMoves(context.fen, body.moves ?? []),
  }
}
