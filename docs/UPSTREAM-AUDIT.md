# CHESS-001 — Upstream Audit

## Scope

This report records the repository audit required by CHESS-001. It does not implement the full ChessLab platform.

## Exact evaluated commits

| Candidate | Commit | Evaluated date |
|---|---|---|
| `jupiutrera/open-chess` | `84747b05b41437baf1af9733cc8886cb19c53e1f` | 2026-12-01 |
| `acunli/whatsthisposition` | `860a5e1e180cffe5b2510349e28c78b0791f3a1a` | 2026-12-01 |
| `T-Julsgaard/Chess-Review` | `2b4b92160e8a4b4cfd1da989f35b71023ad453e1` | 2026-12-01 |
| `Ginzoh/chess-review` | `262bec9042b7159336d9dfec65ebf3ed5ba599ee` | 2026-12-01 |

## Executive decision

Select **Open Chess** as the primary foundation.

It provides the strongest broad fit for ChessLab: React/TypeScript, chessground, chess.js, Stockfish 19 Web Worker, IndexedDB via Dexie, PWA/offline support, game review, 104,000-puzzle dataset support, openings, repertoire, lessons, weakness profiles, imports, analysis and a tested modular architecture. It is GPL-3.0-compatible and has a reproducible Node 22 setup.

Reuse **what’sthisposition** selectively for its deeper move explanations and independent deterministic fact/probe infrastructure. It should not be copied wholesale because it is a Next.js application with a more web-centric data model and browser-only engine architecture.

Do not select T-Julsgaard Chess Review or Ginzoh chess-review as the foundation. The former is primarily an extension/research workspace and has unresolved third-party asset redistribution notes; the latter is a small browser review app whose persistence and training architecture are insufficient.

## Verified runtime evidence

### Open Chess

- Installed successfully with Node 20 despite declaring Node 22+, but Vitest and some dependencies emit Node engine warnings.
- Production build passed.
- Unit tests: **42 files passed, 396 tests passed**.
- Local Vite server returned HTTP 200.
- Home page rendered through Playwright with working navigation labels, import entry, daily puzzle, and no console/page errors.
- Screenshot: [open-chess-home.png](images/open-chess-home.png).

### what’sthisposition

- Installed successfully and copied Stockfish 19 WASM.
- Production build passed.
- Unit tests: **48 files passed, 364 tests passed; 13 files/15 tests skipped**.
- Local Next.js server returned HTTP 200.
- Home page rendered through Playwright and exposed game review, PGN, puzzle, and position-analysis entry points with no console/page errors.
- Screenshot: [whatsthisposition-home.png](images/whatsthisposition-home.png).
- It has especially strong source coverage for move facts, explanations, sacrifice detection, and puzzle generation.

### T-Julsgaard Chess Review

- Installed successfully and `verify:engines` passed for all bundled engine hashes.
- Unit tests did not start on Node 20 because the jsdom dependency stack requires a newer Node runtime (`zstd` binding error); this is an environment incompatibility, not a confirmed application failure.
- It declares Node 24+ for normal use and its package design is centered on a browser extension rather than a local desktop application.
- Source shows strong calibration/research, accuracy work, and opening/profile features.
- It is a useful source of documented methods, not the best primary foundation.

### Ginzoh chess-review

- Yarn was unavailable; `npm install` succeeded with no audit findings.
- The app server launched and served HTTP 200 on port 5173.
- Playwright rendered the search-based review homepage with no console/page errors.
- Screenshot: [chess-review-home.png](images/chess-review-home.png).
- It is small and working, but lacks the breadth and persistence required for ChessLab.

## Baseline Stockfish result

System environment: `/usr/games/stockfish`, one thread, 128 MB hash, a 2-second start-position search.

- Final best move: `e2e4`
- Final search: depth 22
- Nodes: 895,241
- NPS: approximately 446,950
- No native engine failure was observed.

This is one ordinary-laptop baseline, not a final hardware benchmark.

## Licensing and compatibility

| Candidate | Own license | Key third-party considerations |
|---|---|---|
| Open Chess | GPL-3.0-or-later | Stockfish GPL-3.0, chess.js BSD-2-Clause, chessground likely GPL/third-party component set. CC0 puzzle/opening data. |
| what’sthisposition | GPL-3.0-or-later | Stockfish GPL-3.0, mpchess GPL-3.0+, chess.js BSD-2-Clause, opening book CC BY-SA 4.0 and CC0 sources, licensed fonts/assets. |
| Chess Review | GPL-3.0 | Bundled Stockfish GPL, third-party assets; the README explicitly notes unresolved redistribution rights for some assets. |
| Ginzoh chess-review | License not present in a repository-level file in the audited snapshot | Piece assets cite CC BY-SA 3.0, cm-chessboard MIT, Stockfish GPL-3.0 and stockfish.js GPL-3.0. |

Before copying source or assets, CHESS-002 must preserve upstream licenses and create a consolidated attribution file.

## Recommended reusable modules

### Adopt as foundation

- Open Chess app shell and navigation
- IndexedDB/Dexie persistence
- Import, review, opening, puzzle, lesson, weakness, and PWA modules
- Existing unit and Playwright test conventions

### Adapt from what’sthisposition

- Deterministic fact extraction
- Targeted engine probes
- Move-reasoning and line-story algorithms
- Puzzle-from-mistake implementation
- Accuracy and classification methodology
- Browser Engine/worker cache concepts

### Use as reference only

- T-Julsgaard calibration and experiment structure
- Ginzoh report layout and browser-engine integration

## Missing functionality relative to ChessLab

In the audited snapshot:

- No native Stockfish/UCI desktop integration; all candidates use browser/WASM engines.
- No confirmed Ollama integration.
- No complete Chess.com or Lichess account synchronization with retry/backoff and duplicate policy.
- No complete multi-game incremental history cache.
- No complete ChessLab-style training-plan scheduler.
- Open Chess is strongest for the broad feature set, but its explanation and sacrifice modules are less mature than what’sthisposition.
- Native tablebase support is partial and mostly browser/API-oriented.
- Personal analytics and weakness detection exist in pieces, but not a complete cross-game coaching pipeline.

## Status definitions

- **Verified:** observed in source and executed locally.
- **Documented:** described upstream but not independently verified.
- **Partial:** source exists but important requirements are absent or incomplete.
- **Missing:** no implementation found.
- **Broken:** an executed baseline exposed a reproducible failure.
