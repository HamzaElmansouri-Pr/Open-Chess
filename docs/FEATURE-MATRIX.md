# CHESS-001 — Feature Coverage Matrix

Legend: **V** verified runtime/source, **D** documented only, **P** partial, **M** missing, **B** broken in the audited environment.

| ChessLab requirement | Open Chess | what’sthisposition | T-Julsgaard Chess Review | Ginzoh chess-review |
|---|---|---|---|---|
| Home/dashboard | V | V | P | P |
| Chess.com game import | V | V | V | V |
| Lichess game import | V | V | V | M |
| PGN/FEN/URL import | V | V | V | V |
| Date/opponent/Elo/opening history filters | V | M | P | M |
| Duplicate detection for external/PGN imports | V | V | P | P |
| 10 MB PGN size guard | V | M | M | M |
| Exponential retry/backoff | V | P | P | P |
| Browser Stockfish review | V | V | V | V |
| Native/local UCI engine | M | M | M | M |
| Evaluation graph | V | V | V | V |
| Move labels | V | V | V | V |
| Accuracy | V | V | V | V |
| Tactical explanation | P | V | P | V |
| Positional explanation | P | V | P | P |
| Doubled/isolated pawn, open-file and development facts | V | P | M | M |
| Missed opportunity | V | V | V | V |
| Brilliant/sound-sacrifice detection | P | V | V | P |
| Auditable move-classification evidence | V | V | P | P |
| Phase-specific accuracy and sample counts | V | P | P | P |
| Alternative move exploration | V | V | V | V |
| Interactive what-if variations/stockfish opponent | V | P | P | M |
| Board editor | V | V | P | V |
| Analysis variations | V | V | V | V |
| Opening recognition/explorer | V | V | V | P |
| Personal repertoire | V | M | P | M |
| Personal opening performance and understanding lessons | V | P | P | M |
| Puzzle training | V | V | P | M |
| Adaptive Glicko/spaced repetition/theme-priority puzzle selection | V | P | P | M |
| Mistake puzzles | V | V | P | M |
| Personal-puzzle theme/hint/explanation metadata | V | P | P | M |
| Weakness profile | V | V | P | P |
| Severity/evidence/trend-ranked weaknesses | V | P | P | M |
| Lessons/endgames | V | P | P | P |
| Adaptive training plan | P | M | M | M |
| 15/30/60/custom-session adaptive plans | V | M | M | M |
| IndexedDB/local persistence | V | V | P | P |
| PWA/offline | V | P | V | V |
| LLM coaching/Ollama | M | M | M | M |
| Verified local Ollama adapter | V | M | M | M |
| Date/time-control performance analytics | V | P | P | M |
| Analyzed/imported game counts | V | P | P | M |
| Native desktop packaging | P Android/PWA | M | M browser extension | M |
| Automated tests | V 396 tests | V 364 tests | B on Node 20, package requires newer Node | P |
| Production build | V | V | P extension build | V development server |

## Strongest reusable coverage

- **Open Chess:** breadth, persistence, puzzles, openings, lessons, weakness profile, PWA/offline.
- **what’sthisposition:** deterministic explanation depth, tested classification/facts, personal puzzle generation.
- **T-Julsgaard Chess Review:** calibration, accuracy research, profile/clock analysis.
- **Ginzoh chess-review:** small reference for reports and browser review UI.
