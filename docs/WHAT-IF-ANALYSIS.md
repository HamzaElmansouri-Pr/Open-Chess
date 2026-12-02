# Interactive What-If and Variation Exploration

## Game Review behavior

At any position in a reviewed game, the user can play any legal alternative move directly on the chessboard (click-to-move or drag-and-drop with legal move highlighting) or toggle the What-if panel. Playing an alternative move creates a variation branch without modifying the original PGN.

## Variation tree

- Unlimited nested variations (`src/features/review/variations.ts`).
- Switch between the original game and any variation or individual move within a variation.
- Save (auto-persisted to IndexedDB plus explicit Save action), inline rename, and delete variations.
- Undo and redo moves, and return to the original game at any moment.
- Annotated PGN export (`src/features/review/pgnExport.ts`) preserves the original mainline PGN and exports nested Recursive Annotation Variations `( ... )` with variation names, quality NAGs, and `[%eval]` tags.

## Stockfish evaluation and performance

- Progressive local Stockfish evaluation (`onInfo` streaming preliminary scores/classifications marked `Provisional` followed by deeper finalized analysis, with IndexedDB caching in `src/engine/analysisCache.ts`).
- Outdated engine searches are immediately cancelled whenever the user changes position, undoes/redoes, switches branches, or leaves Review.
- Board shows best-move (green) and opponent strongest-reply/threat (red) arrows, move quality badge, and live evaluation bar updates.

## Engine opponent mode

- Continue playing from any reviewed position against Stockfish.
- Choose which color the user controls, configure engine difficulty (`beginner`, `casual`, `club`, `master`, `max`), toggle automatic replies or request engine moves on demand, and switch freely between manual exploration and engine opponent mode.

## Alternative move comparison and interactive coaching

- `src/features/review/whatIf.ts` compares original vs. alternative moves and classifications, engine best move, before/after evaluations, expected-score loss and delta, opponent's strongest response, tactical/positional consequences, and why one move is better than another.
- `src/features/review/whatIfCoach.ts` provides 100% local, Stockfish-verified interactive coaching (with optional local Ollama phrasing enhancement when enabled and deterministic offline fallback) supporting questions on why a move is worse, sacrifices, opponent responses, defense, exchanges, other good moves, and strategic plans—with all suggested moves verified legal against `chess.js`.
