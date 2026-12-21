# Phase 4G Browser Regression Verification

Date: 2026-12-21

## Automated browser matrix

Playwright Chromium tested these routes at 390×844 and 1440×900 in light and dark color schemes:

- `/square`
- `/discover`
- `/profile`
- `/post/1`
- `/post/2`
- `/post/3`
- `/post/4`
- `/onboarding`

Result: 32 route/theme/viewport runs, 0 browser console errors, 0 page errors, and 0 horizontal-overflow cases.

Screenshots and raw results:

- `frontend/tests/screenshots/phase-4g-regression/clean-results.json`
- `frontend/tests/screenshots/phase-4g-regression/clean-light-390_square.png`
- `frontend/tests/screenshots/phase-4g-regression/clean-light-1440_square.png`
- `frontend/tests/screenshots/phase-4g-regression/clean-dark-390_post_3.png`
- `frontend/tests/screenshots/phase-4g-regression/clean-dark-1440_post_3.png`

The browser run used disconnected-wallet state. No wallet prompt or live transaction was initiated.

## Commands

- `npm run typecheck` — passed
- `npm run lint` — passed
- `npm test` — passed; 4 tests passed
- `npm run build` — passed

## Automated regression suite expansion

Vitest now reports 5 test files and 15 passing tests:

- `src/lib/stellar/transaction.test.ts` — confirmation, rejection, simulation failure, execution failure, uncertain confirmation, duplicate prevention and mutation execution coverage.
- `src/lib/stellar/reaction-cache.test.ts` — concurrent deduplication, invalidation and wallet isolation.
- `src/lib/stellar/read-client.test.ts` — following pagination/filtering, retracted-post filtering and reaction boolean decoding.
- `src/lib/stellar/validation.test.ts` — UTF-8 bio limits, empty bios, handles and post validation.
- `src/components/social/retract-control.test.ts` — retraction control behavior with mocked transaction execution.

Actual results:

- `npm test` — 5 files passed, 15 tests passed.
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run build` — passed.

External RPC and wallet APIs were mocked. No live transaction was submitted.

## Notes

The first browser attempt used a stale development bundle and reported missing generated webpack chunks. The dev server was restarted from a clean `.next` cache on port 3001; the clean matrix above is the authoritative result.

Manual Varial verification remains required for wallet-authorized likes, bio updates and retractions.
