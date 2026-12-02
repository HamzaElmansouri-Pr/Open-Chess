# Engine Integration

## Verified baseline

Open Chess ships Stockfish 19 lite, single-threaded WebAssembly through
`public/stockfish/stockfish-19-lite-single.js`.

The UCI client is [src/engine/engine.ts](../src/engine/engine.ts). It:

- runs Stockfish in a Web Worker
- serializes searches
- cancels stale searches
- supports depth, movetime, MultiPV, UCI Elo and skill
- reports progressive `info` lines
- converts scores to White's perspective
- includes position history for repetition-sensitive analysis

## CHESS-002 local benchmark

The native `/usr/games/stockfish` package returned depth 22 in a two-second
search on the start position with one thread and 128 MB hash. It reported
`e2e4` as the best move and approximately 446,950 nodes per second.

This result is a baseline only.

## CHESS-004 browser implementation

The browser engine exposes:

- Fast: depth 14, 800 ms per position, MultiPV 2
- Standard: depth 18, 1200 ms per position, MultiPV 2
- Deep: depth 22, 2500 ms per position, MultiPV 3
- Custom: user-selected depth, time, MultiPV and hash memory

Analysis jobs are serialized, stale searches are stopped, and users can cancel
an active review. Completed position evaluations are stored locally in IndexedDB
and reused only when engine version, FEN/history, depth, MultiPV and hash
configuration match.

## Required profiles

| Profile | Initial target |
|---|---|
| Fast | depth 14-16 |
| Standard | depth 18-20 |
| Deep | depth 22-26+ |
| Custom | user-selected UCI settings |

Hardware limits and actual benchmark data take precedence over static targets.

## Cache and process requirements

CHESS-004 must add persistent analysis caching keyed by engine version,
configuration and position history, plus a bounded batch queue. Native process
implementation must support startup, UCI handshake, timeout, cancellation,
crash recovery and resource limits.
