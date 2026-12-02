# CHESS-001 — Architectural Recommendation and Updated Roadmap

## Primary foundation

Create the next implementation branch from **Open Chess** because it already provides the widest coherent set of ChessLab modules and a complete local/offline architecture.

## Reuse strategy

1. Preserve Open Chess navigation, Dexie schema, PWA setup, chessground/chess.js integration and Stockfish worker.
2. Port what’sthisposition’s move-facts, line reasoning, explanation and puzzle-generation algorithms into domain modules rather than React components.
3. Keep T-Julsgaard methods as calibration/reference data with explicit provenance and limitations.
4. Do not port proprietary UI assets or model results as if they were Chess.com data.

## Target architecture

- React 19/TypeScript presentation.
- Vite PWA shell.
- chess.js for rules and PGN/FEN.
- chessground for board interaction.
- Native Stockfish preferred in CHESS-004, with browser Stockfish retained as fallback.
- Dexie/IndexedDB for local-first persistence.
- Modular domains: import, engine, review, classification, intelligence, coaching, analytics, puzzles, openings, lessons and training.
- Optional Ollama adapter isolated behind a provider interface.
- No mandatory server, account or paid API.

## CHESS-002 acceptance criteria

CHESS-002 may begin when all of the following are confirmed:

1. Open Chess is copied or initialized with upstream attribution and a clean commit baseline.
2. `npm ci`, `npm test`, `npm run build`, and `npm run dev` succeed on the selected Node 22+ toolchain.
3. Stockfish WASM starts, accepts UCI commands, returns progressive evaluations and can be cancelled.
4. A representative Opera Game PGN parses, all moves are legal, and one complete browser review runs.
5. Existing persisted Open Chess data reloads after an application restart.
6. Licenses and third-party notices are recorded.
7. Native engine support is specified, but browser WASM remains the fallback.
8. README and architecture documentation describe the copied-versus-original code boundaries.

## CHESS-002 status

- **Complete:** foundation copied from the exact audited Open Chess commit.
- **Complete:** Node 22 toolchain installed and documented.
- **Complete:** browser Stockfish worker and Dexie persistence retained.
- **Complete:** native-engine strategy, cache and UCI requirements documented.
- **Complete:** lint, unit tests, typecheck, production build and Playwright passed.
- **Complete:** representative PGN parsing fixture added.

Proceed to CHESS-003 after implementing a local ChessLab data migration boundary
and the first complete chess.com/Lichess import workflow.

## CHESS-003 status

- **Complete:** existing Chess.com archive and Lichess NDJSON import verified.
- **Complete:** external-ID and PGN-identity duplicate prevention verified.
- **Complete:** monthly Chess.com pagination and Lichess older-game pagination retained.
- **Complete:** result, color, time control, date, opponent, opponent Elo and opening filters added to game history.
- **Complete:** bounded 10 MB PGN file/import validation added.
- **Complete:** public API requests retry transient HTTP 5xx and 429 responses with bounded exponential backoff.
- **Complete:** 399 unit tests and 22 desktop/mobile browser scenarios pass.

CHESS-003 has strengthened import and persistence, but it does not add a native
desktop database or ChessLab's final account synchronization metadata. Proceed
to CHESS-004 for engine profiles, batch queues and persistent result caching.

## CHESS-004 status

- **Complete:** Fast, Standard, Deep and Custom browser-engine profiles.
- **Complete:** configurable depth, time cap, MultiPV and hash memory.
- **Complete:** serialized engine search queue and stale-search cancellation.
- **Complete:** persistent IndexedDB evaluation cache keyed by engine version,
  position history, depth, MultiPV and hash configuration.
- **Complete:** matching position evaluations are reused across re-reviews.
- **Complete:** interrupted reviews remain resumable through partial-review storage.
- **Complete:** 403 unit tests and 22 desktop/mobile browser scenarios pass.
- **Partial:** native desktop UCI integration remains a separate Linux service phase.

Proceed to CHESS-005 for independent move classification and transparent accuracy validation.

## CHESS-005 status

- **Complete:** existing independent win-loss, mate, sacrifice and missed-opportunity classification retained.
- **Complete:** each move stores auditable classification evidence and precedence.
- **Complete:** Brilliant and Great labels expose provisional status based on search depth.
- **Complete:** opening, middlegame and endgame accuracy is computed with sample counts.
- **Complete:** move classification and metric rules are documented separately.
- **Complete:** 406 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-006 for the central Game Review workspace refinements.

## CHESS-006 status

- **Complete:** central board review experience retained and keyboard navigable.
- **Complete:** evaluation graph and move list navigate directly to positions.
- **Complete:** best-move and threat arrows, engine variations and retry mode retained.
- **Complete:** previous/next turning-point navigation uses tested helper logic.
- **Complete:** board orientation is persisted across review sessions.
- **Complete:** coach panel exposes win-loss evidence and provisional deep-analysis status.
- **Complete:** review summary exposes opening, result and per-phase sample counts.
- **Complete:** 407 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-007 for a deeper deterministic chess-intelligence module.

## CHESS-007 status

- **Complete:** existing fork, pin, back-rank mate, trap, hanging-piece and missed-tactic detection retained.
- **Complete:** conservative doubled-pawn, isolated-pawn, open-file and undeveloped-piece facts added.
- **Complete:** explanation precedence is tested and positional fallback follows missed tactical checks.
- **Complete:** localized coach text added for the new grounded facts.
- **Complete:** 411 unit tests and 22 desktop/mobile browser scenarios pass.
- **Partial:** broader strategic concept coverage remains future work, explicitly documented.

Proceed to CHESS-008 for optional Ollama coaching and deterministic fallback.

## CHESS-008 status

- **Complete:** opt-in local Ollama settings and model discovery.
- **Complete:** structured verified coaching context.
- **Complete:** JSON-only response adapter.
- **Complete:** all suggested UCI moves validated against current legal moves.
- **Complete:** deterministic coaching remains the authority and offline fallback.
- **Complete:** 414 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-009 for personal performance analytics.

## CHESS-009 status

- **Complete:** profile date-range and time-control filters.
- **Complete:** imported-versus-analyzed game distinction.
- **Complete:** average mover win-loss, blunders/mistakes/missed opportunities and per-game rates.
- **Complete:** opening/middlegame/endgame accuracy samples on the profile.
- **Complete:** existing result, rating, opening and bot aggregates retained.
- **Complete:** 415 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-010 for recurring weakness ranking and representative evidence.

## CHESS-010 status

- **Complete:** weakness themes rank by frequency and deterministic severity evidence.
- **Complete:** representative game count and recent/earlier occurrence counts are retained.
- **Complete:** each weakness exposes improved, worse or stable progress labels.
- **Complete:** training cards link representative reviewed positions and targeted puzzle themes.
- **Complete:** 415 unit tests and 22 desktop/mobile browser scenarios pass.
- **Evidence limit:** rankings derive from reviewed games and explicit mistake explanations, not psychological assumptions.

Proceed to CHESS-011 for personalized puzzle generation from verified mistakes.

## CHESS-011 status

- **Complete:** personal puzzles are generated from reviewed blunders, mistakes and missed opportunities.
- **Complete:** puzzles start from the opponent’s setup move and use the stored engine best move.
- **Complete:** terminal, malformed and one-move-only positions are rejected.
- **Complete:** alternative answers are engine-checked and only accepted within the documented margin or a clearly winning result.
- **Complete:** puzzles include a theme, rated estimate, hint and solution explanation.
- **Complete:** 416 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-012 for general puzzle datasets, streaks and adaptive difficulty.

## CHESS-012 status

- **Complete:** existing Glicko-2 rated puzzle selection remains the adaptive baseline.
- **Complete:** played-puzzle exclusion, seen-puzzle fallback and offline bucket loading remain.
- **Complete:** daily puzzle, rush, survival and streak modes remain verified.
- **Complete:** spaced-repetition due rules and weakness-theme prioritization helpers added.
- **Complete:** puzzle theme hub presents verified weakness themes first when available.
- **Complete:** 418 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-013 for opening intelligence and personalized repertoire coaching.

## CHESS-013 status

- **Complete:** named opening recognition and searchable local opening data retained.
- **Complete:** local, master and Lichess explorer sources retained.
- **Complete:** SM-2 repertoire trainer and shared-line deduplication retained.
- **Complete:** personal opening performance groups family names and reports score/sample/accuracy.
- **Complete:** understanding-focused opening lesson summaries cover objectives, breaks, king safety and common warnings.
- **Complete:** 422 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-014 for endgame intelligence and tablebase-backed lessons.

## CHESS-014 status

- **Complete:** live Lichess Syzygy tablebase integration retained for positions with seven pieces or fewer.
- **Complete:** tablebase move ordering prefers exact wins/draws before losses and distinguishes mate/DTZ.
- **Complete:** endgame classification identifies pawn, rook, bishop, knight, queen and basic-mate endings.
- **Complete:** rule-of-the-square helper added.
- **Complete:** Bishop and Knight endgame lessons added alongside KQ, KR, opposition, Lucena and Philidor lessons.
- **Complete:** 429 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-015 for adaptive training plans that combine weaknesses, puzzle history and performance.

## CHESS-015 status

- **Complete:** weekly plan combines recurring weaknesses, worst phases and recent game evidence.
- **Complete:** 15-minute, 30-minute, 60-minute and bounded custom sessions are supported.
- **Complete:** session length scales daily puzzle targets.
- **Complete:** plan preferences are persisted in Settings and regenerate plans on change.
- **Complete:** existing daily progress and mistake-puzzle plan support remain.
- **Complete:** 430 unit tests and 22 desktop/mobile browser scenarios pass.

Proceed to CHESS-016 for final integration, release and acceptance verification.

## CHESS-016 status

- **Complete:** all CHESS-002 through CHESS-015 implementation phases have verification evidence.
- **Complete:** lint, typecheck, 430 unit tests, production build and 22 Playwright scenarios pass.
- **Complete:** production dependency audit reports zero vulnerabilities after React Router 7.18.7.
- **Complete:** security, performance and user-guide documentation added.
- **Documented limitation:** native desktop UCI, native Linux packaging and full Chess.com account synchronization are beyond the browser/PWA foundation and remain future work.
- **Documented limitation:** full Ollama, 20+ game, internet-disconnected and live account acceptance scenarios require real user resources and cannot be claimed solely from automated fixtures.

The repository is ready for handoff and subsequent native-service work, but is
not represented as a completed proprietary-grade Chess.com replacement.

## Mandatory what-if feature

- **Complete:** legal alternative moves can be played from any reviewed position.
- **Complete:** nested variation nodes support switch, rename, delete, undo and redo.
- **Complete:** variations persist with the reviewed game record.
- **Complete:** named variation annotations are included in exported PGN.
- **Complete:** manual exploration and Stockfish opponent modes are available.
- **Complete:** engine results use preliminary and deeper searches with stale-search cancellation.
- **Complete:** alternative/original/best/comparison and provisional status are displayed.

## Updated implementation sequence

1. CHESS-002 — establish foundation, native engine adapter, PWA baseline and data migration.
2. CHESS-003 — strengthen Chess.com/Lichess import, filtering, duplicate prevention and incremental sync.
3. CHESS-004 — complete engine profiles, queue, cache and cancellation.
4. CHESS-005 — integrate explainable classification and accuracy.
5. CHESS-006 — complete central Game Review workspace.
6. CHESS-007 — port verified tactical and positional intelligence.
7. CHESS-008 — add optional Ollama coaching.
8. CHESS-009–015 — analytics, weakness detection, puzzles, training, openings and endgames.
9. CHESS-016 — final security, performance and release validation.
