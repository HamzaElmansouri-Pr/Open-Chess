# Testing and CHESS-002 Verification

## Linux Mint commands

Use Node 22 or later:

```bash
nvm install 22
nvm use 22
npm ci
npm run lint
npm test
npm run typecheck
npm run build
npm run e2e
npm run dev -- --host 127.0.0.1
```

## CHESS-002 evidence

At commit `84747b05b41437baf1af9733cc8886cb19c53e1f`:

- lint passed
- unit tests passed: 396
- Playwright tests passed: 22 desktop/mobile scenarios
- typecheck passed
- production build passed
- browser smoke check returned HTTP 200 with no console or page errors
- representative Opera Game PGN parsing is covered by an automated test
- native Stockfish benchmark: depth 22 in 2 seconds on the start position

## CHESS-003 verification

- Unit tests: 399 passed
- Playwright: 22 passed
- Added tests cover opponent, date, opening and opponent-Elo game filtering
- Added tests cover a 10 MB PGN upload boundary
- Browser smoke confirmed the game-history filters render without console errors

## CHESS-004 verification

- Unit tests: 403 passed
- Playwright: 22 passed
- Added tests cover Fast/Standard/Deep/Custom profile targets
- Added tests cover serialized batch queue behavior
- Browser smoke confirmed engine-profile settings render without console errors
- The IndexedDB cache and engine profile settings typecheck and build successfully

## CHESS-005 verification

- Unit tests: 406 passed
- Playwright: 22 passed
- Added tests cover classification evidence, deterministic game phases and phase sample counts
- Added tests cover opening/middlegame/endgame classification fixtures
- Production build, lint and typecheck passed

## CHESS-012 verification

- Unit tests: 418 passed
- Playwright: 22 passed
- Added tests cover failed/solved spaced-repetition intervals
- Added tests cover weakness-theme ordering and deduplication
- Puzzle hub browser smoke passed without console or page errors

## CHESS-013 verification

- Unit tests: 422 passed
- Playwright: 22 passed
- Added tests cover opening-family grouping, opening score/accuracy and generic/Sicilian lesson plans
- Opening browser smoke passed without console or page errors

## CHESS-014 verification

- Unit tests: 429 passed
- Playwright: 22 passed
- Added tests cover endgame classification, rule of the square and exact tablebase move preference
- Added Bishop and Knight lesson content, with localized overlays
- Analysis browser smoke passed without console or page errors

## CHESS-015 verification

- Unit tests: 430 passed
- Playwright: 22 passed
- Added tests cover 15/30/60/custom session plan sizing
- Training/settings browser smoke passed without console or page errors

## CHESS-016 final gate

- Unit tests: 430 passed
- Playwright: 22 passed
- Production build: passed
- Lint: passed
- Typecheck: passed
- Production dependency audit: zero vulnerabilities
- React Router: updated to 7.18.7
- Native UCI and full external-account acceptance remain explicitly outside the browser/PWA evidence completed here

## Interactive what-if acceptance

- Unit tests: 433 passed
- Playwright: 22 passed
- Browser acceptance performs a real alternative move after a reviewed move and returns to the main line
- Nested variation tree and variation PGN export have unit coverage

## CHESS-006 verification

- Unit tests: 407 passed
- Playwright: 22 passed
- Added tests cover previous and next turning-point navigation
- Browser smoke rendered the Game Review route without console or page errors

## CHESS-007 verification

- Unit tests: 411 passed
- Playwright: 22 passed
- Added tests cover doubled/isolated pawns, open files, undeveloped pieces and positional precedence
- Build, lint and typecheck passed

## CHESS-008 verification

- Unit tests: 414 passed
- Playwright: 22 passed
- Added tests cover local-host restriction, Ollama prompt context and illegal-move rejection
- i18n key parity passed across all seven languages
- Settings browser smoke passed without console errors

## CHESS-009 verification

- Unit tests: 415 passed
- Playwright: 22 passed
- Added tests cover selected-player blunder/mistake/missed-opportunity and win-loss counts
- i18n key parity passed
- Profile browser smoke passed without console or page errors

## CHESS-010 verification

- Unit tests: 415 passed
- Playwright: 22 passed
- Weakness ranking test verifies severity, evidence-game count and newest representative examples
- Training browser smoke passed and correctly showed the minimum reviewed-game gate

## CHESS-011 verification

- Unit tests: 416 passed
- Playwright: 22 passed after a legal SAN assertion update (`Bxc4` vs `Bc4`)
- Added tests cover personal-puzzle terminal/unusable positions
- Production build, lint and typecheck passed
