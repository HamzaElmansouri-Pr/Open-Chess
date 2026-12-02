# Move Classification

## Labels

The review uses documented, independent labels:

- Brilliant
- Great
- Best
- Excellent
- Good
- Book
- Inaccuracy
- Mistake
- Missed opportunity
- Blunder
- Forced

These names are interface labels and do not claim exact Chess.com equivalence.

## Precedence

Classification is applied in this order:

1. Book move when the position remains in the opening book.
2. Forced move when only one legal move exists.
3. Engine best move.
4. Win-loss thresholds using mover-relative win probability.
5. Missed mate/opponent opportunity overrides where the evidence is meaningful.
6. Brilliant sound-sacrifice and Great unique-alternative checks.

Overlapping special cases use the first evidence established above. The move
record stores `evidence` with:

- mover win-loss
- move accuracy
- best move
- second-best win gap
- forced status
- sacrifice status
- mate values before and after
- book status
- classification precedence
- provisional status

Brilliant and Great labels at shallow search depth are marked provisional.
They must be re-evaluated at deeper targets before being presented as final.
