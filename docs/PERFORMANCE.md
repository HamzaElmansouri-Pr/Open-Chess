# Performance Baseline

## Native engine baseline

An ordinary Linux environment reached depth 22 in a two-second start-position
search with `/usr/games/stockfish`, one thread and 128 MB hash. This is a
baseline, not a hardware guarantee.

## Browser engine

The browser Stockfish worker runs outside the UI thread, search jobs are
serialized and stale work is stopped. Reviews include partial progress
resumption and persistent position evaluation caching.

## Profiles

- Fast: depth 14, 800 ms, MultiPV 2
- Standard: depth 18, 1200 ms, MultiPV 2
- Deep: depth 22, 2500 ms, MultiPV 3
- Custom: bounded user-selected values

## Verification

CHESS-016 retained the production build, lint, typecheck, 430 unit tests and
22 desktop/mobile Playwright scenarios as release gates.
