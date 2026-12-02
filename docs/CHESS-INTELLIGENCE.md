# Deterministic Chess Intelligence

## Verified facts

The deterministic layer names a motif only when it can verify a concrete
board fact or engine-supported variation:

- fork
- pin
- back-rank mate
- hanging moved piece
- trapped piece
- missed fork or pin
- missed/allowed mate
- losing trade into an ending
- doubled pawn
- isolated pawn
- open file
- undeveloped minor piece

Detectors operate from chess.js positions and local engine principal variations.
They do not claim motifs that were not found in the board or line.

## Explanation precedence

For a bad move, explanation checks are ordered by evidence:

1. allowed forced mate or back-rank mate
2. missed forced mate
3. moved piece left hanging
4. opponent reply fork, trap or pin
5. losing trade
6. missed fork or pin
7. doubled/isolated pawn or undeveloped piece fallback

Missing certainty is communicated by omitting a motif rather than inventing a
claim.

## CHESS-007 limitations

The current implementation covers a conservative verified subset. Skewers,
discovered attacks/checks, double checks, sacrifice verification, overloaded
pieces, passed-pawn plans and king-safety plans remain future or partially
engine-dependent extensions. Their absence must not be represented as proof
that a motif does not exist.
