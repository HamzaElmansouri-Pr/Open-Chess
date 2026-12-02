# Security and Privacy

## Local-first model

ChessLab/Open Chess stores games, analysis, puzzles and preferences in
IndexedDB. Private coaching context is not sent externally unless the user
explicitly enables and uses local Ollama coaching.

Optional Supabase sync is disabled unless explicitly configured. It uses row
level controls, account cursors and last-write timestamps.

## Network boundaries

Documented public network destinations include:

- Chess.com public game APIs
- Lichess public game, opening and tablebase APIs
- Optional local Ollama loopback endpoint
- Optional Supabase account sync

No Chess.com password or protected API is used.

## Engine settings

Engine profiles accept bounded numeric depth, time, MultiPV and hash values.
No engine setting constructs or executes an arbitrary shell command.

## Import safety

PGN and public API inputs are parsed as untrusted data. Imports have size
limits, duplicate identity checks and per-game parse failure handling.

## Dependencies

The production dependency audit reports no vulnerabilities after the React
Router update. Full-tree build-tool findings may remain in PWA/workbox
transitives and should be resolved through a compatible Vite PWA major upgrade
when undertaken.
