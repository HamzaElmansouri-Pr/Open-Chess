# Coaching Engine

## Ollama integration

Ollama is optional and fully local. The user must enable it in Settings, choose
a local HTTP endpoint and discover a model. No Ollama request is made while
disabled.

The adapter:

- restricts endpoints to loopback/local-host URLs
- discovers models through `/api/tags`
- sends verified FEN, side-to-move, actual move, best move, PV, legal moves,
  rating and deterministic explanation context
- requests JSON-only output
- validates every suggested UCI move against the current legal move set
- rejects malformed or illegal model responses

The Stockfish/Stockfish-derived classification and deterministic explanation
remain authoritative. Ollama can rephrase verified context but cannot become
the chess engine or add unsupported chess claims.

## Fallback

If Ollama is stopped, unavailable, has no selected model or returns invalid
JSON/an illegal move, the UI keeps the deterministic coach visible and reports
that the enhanced answer could not be used.

## Privacy

No private chess data is sent externally by this provider. Ollama receives the
verified position context only when the user enables coaching and submits a
question.
