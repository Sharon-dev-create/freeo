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

## Notes

The first browser attempt used a stale development bundle and reported missing generated webpack chunks. The dev server was restarted from a clean `.next` cache on port 3001; the clean matrix above is the authoritative result.

Manual Varial verification remains required for wallet-authorized likes, bio updates and retractions.
