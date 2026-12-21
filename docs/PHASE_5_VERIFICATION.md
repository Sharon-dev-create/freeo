# Phase 5 Verification

## Automated tests

`npm test` passed: 6 test files, 19 tests.

Covered preference normalization and persistence, wallet/visitor isolation, lossless bookmarks, keyword filtering, schema/version validation and oversized import rejection. Existing Stellar transaction, relationship, reaction and retraction tests also pass.

## Browser regression matrix

Playwright Chromium tested `/square`, `/discover`, `/profile`, `/post/3`, `/bookmarks` and `/settings` at 390×844 and 1440×900 in light and dark themes.

Actual result: 24 runs, 0 console errors, 0 page errors and 0 horizontal-overflow cases.

Screenshots and raw results:

- `frontend/tests/screenshots/phase-5/results.json`
- `frontend/tests/screenshots/phase-5/clean-light-390_square.png`
- `frontend/tests/screenshots/phase-5/clean-light-1440_settings.png`
- `frontend/tests/screenshots/phase-5/clean-dark-390_bookmarks.png`
- `frontend/tests/screenshots/phase-5/clean-dark-1440_post_3.png`

## Validation commands

- `npm run typecheck` — passed
- `npm run lint` — passed
- `npm test` — passed, 6 files / 19 tests
- `npm run build` — passed before browser verification

## Bookmark integration

Bookmark controls are now present on individual post details and every rendered conversation reply, using the same wallet/visitor-scoped local preference store as feed cards and the Bookmarks route. IDs remain strings to preserve bigint precision; retracted posts remain openable and display their placeholder while unavailable posts are skipped by the Bookmarks route.

Latest validation:

- `npm test` — passed, 6 files / 20 tests
- `npm run typecheck` — passed
- `npm run lint` — passed
- `npm run build` — passed with actual exit code `0`

No wallet prompts or blockchain transactions were used. Preferences remain local to the browser and are not synchronized across devices.

## Known limitations

Bookmark controls are currently present on feed cards; individual post-detail and reply bookmark controls still require wiring. Feed preference restoration is persisted in Settings but requires further route-level hydration work to automatically select the saved feed/view on first render. Reset preferences and explicit destructive replacement confirmation are not yet exposed as dedicated Settings actions.
