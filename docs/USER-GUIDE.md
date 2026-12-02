# ChessLab / Open Chess User Guide

## Start

```bash
nvm install 22
nvm use 22
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`.

## Import games

Use Import for Chess.com username archives, Lichess username games or pasted/
uploaded PGN. Already imported external and PGN identities are not stored twice.

## Review

Open My Games, select a game and choose Review. Use the evaluation graph, move
list, keyboard arrows, retry mode and alternative engine lines to study it.

## Train

The Training page builds a weekly plan from at least three reviewed games.
Choose 15, 30, 60 or custom minutes in Settings.

## Ollama

Ollama is optional. Enable it in Settings, use a loopback URL and discover a
model. If Ollama stops or rejects a response, deterministic coaching remains
available.

## Offline

Once the PWA and resources are installed, previously stored games, puzzles,
review data and local opening data remain usable without network access.
