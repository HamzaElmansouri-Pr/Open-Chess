# ChessLab Architecture — CHESS-002 Foundation

## Baseline

ChessLab is established from Open Chess commit
`84747b05b41437baf1af9733cc8886cb19c53e1f`.

The baseline is a Vite/React 19/TypeScript PWA with:

- chess.js for chess rules, PGN and FEN handling
- chessground for board interaction
- Stockfish 19 WebAssembly in a Web Worker
- Dexie/IndexedDB for local data
- optional Supabase sync
- local Lichess puzzle and opening datasets
- a modular feature layout

## Domain boundaries

Presentation components must remain separate from chess-domain logic. Existing
feature modules should evolve toward these responsibilities:

| Domain | Responsibility |
|---|---|
| import | Chess.com, Lichess, URL, PGN and FEN ingestion |
| chess | position, move and variation management |
| engine | worker/native process lifecycle, UCI and result parsing |
| analysis | batch queue, progress, cancellation and caching |
| review | accuracy, graph, move navigation and classifications |
| intelligence | tactical/positional facts and explanations |
| coaching | deterministic fallback and optional Ollama provider |
| analytics | ratings, phases, openings and recurring weaknesses |
| puzzles | generation, attempts and spaced repetition |
| persistence | IndexedDB migrations, backup and restore |

## Engine strategy

The browser Stockfish worker is the CHESS-002 fallback. CHESS-004 will add a
native UCI service for Linux Mint:

- Native Stockfish remains authoritative for configurable depth/node/time work.
- Browser Stockfish remains available for PWA/offline use.
- The UI communicates through an engine-provider interface.
- Heavy native work runs outside the UI process.
- Engine paths are validated; arbitrary command execution is forbidden.

## Persistence

The baseline database is `open-chess` in IndexedDB. Game, puzzle, repertoire,
lesson, clone and key/value records use Dexie. Future ChessLab tables or
versioned schema migrations must extend this model without dropping existing
reviews or puzzle history.

## Network and privacy

The baseline PWA performs public game API requests only. Ollama and external
providers must be opt-in. Coaching data and private analysis must never be sent
externally by default.
