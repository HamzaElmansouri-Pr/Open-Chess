# Accuracy Metric

## Overall accuracy

The app uses a documented mover-relative implementation of the published
Lichess win-probability and per-move accuracy methods. Mates are handled
separately and values are reported as descriptive local scores, not Chess.com
accuracy.

Game accuracy considers:

- win probability before and after each move
- mover color
- the chosen per-move formula
- volatility-weighted and harmonic aggregation

Short or incomplete games must not be presented as reliable rating estimates.

## Phase accuracy

CHESS-005 adds deterministic opening/middlegame/endgame accuracy:

- Opening: early play while the position still has a normal piece count.
- Endgame: at most 12 pieces, or at most 14 pieces with no queens.
- Middlegame: remaining positions.

Phase results include white, black and sample-move counts. Missing samples
remain 100% by code fallback but should be displayed with `0 moves`, never
presented as a measured result.
