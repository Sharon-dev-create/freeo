# Phase 2 Deployment Readiness and End-to-End Reliability

Date: 2026-12-22

## Phase 1 closure

Phase 1 source remediation is preserved. The production preview guard remains in `frontend/src/app/preview/page.tsx`; public configuration is documented in `frontend/.env.example`; the audit reports are preserved. The requested remediation branch is active as `fix/hackathon-release-readiness`. No contract ABI, deployment or live transaction was changed.

The prior frozen install and audit limitations remain environmental: pnpm store locking was read-only and registry access timed out. No new advisory result is fabricated here.

## Files modified in Phase 2

- `frontend/src/components/feed/feed-page.tsx` — replaced `location.reload()` after confirmed publication with a scoped `refreshKey` state update that re-runs the active public/following read.
- `audit/PHASE-2-REMEDIATION.md` — this report.

The composer still clears its draft only after `TransactionService` returns a confirmed result. Failed, rejected or uncertain transactions preserve the draft. The refresh does not navigate, so wallet state, theme, feed preference, view mode, scroll context and unrelated route state are not reset. Existing post IDs remain React keys, preventing duplicate entries within the refreshed result.

## Deployment configuration assessment

Vercel root: `frontend/`. Framework: Next.js. Install: `pnpm install --frozen-lockfile`. Build: `pnpm build`. Required public variables:

```text
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_FREEO_CONTRACT_ID=CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P
NEXT_PUBLIC_STELLAR_READ_SOURCE_ACCOUNT=<public funded Testnet account>
```

The frontend has no private signing-key variable. Public reads require the configured read-source account and fail explicitly when absent; no sample-data fallback exists. Contract ABI calls are implemented through the deployed contract methods used by `read-client.ts` and `transaction.ts`. Actual Vercel environment values and live contract compatibility require owner/deployment access and were not independently verified here.

## Post-publication refresh

Before: `Composer` called `location.reload()` through the Square callback. After: `FeedPage` increments `refreshKey`; its existing effect re-reads the selected feed and applies the same preferences and profile resolution. This is a targeted state refresh, not an optimistic success state. Transaction confirmation remains the only point at which the draft is cleared and refresh begins.

## End-to-end matrix

| Flow | Status | Evidence/limitation |
|---|---|---|
| Public browsing without wallet | NOT RUN | requires live RPC/browser |
| Timeline loading | NOT RUN | unit RPC mocks/build only |
| Profiles/post details | NOT RUN | source/build only |
| Connect/disconnect | NOT RUN | wallet approval/browser required |
| Wrong network | NOT RUN | deterministic provider tests exist |
| Profile lookup/retry | PASS in unit coverage | profile-cache recovery test; live browser not run |
| Registration | BLOCKED | requires owner wallet approval |
| Publishing | BLOCKED | requires owner wallet approval |
| Replies | BLOCKED | requires owner wallet approval |
| Follow/unfollow | BLOCKED | requires owner wallet approval |
| Like/unlike | BLOCKED | requires owner wallet approval |
| Bookmarks/mute/block | NOT RUN | local browser interaction not run |
| Confirmation/failure handling | PASS in unit coverage | transaction tests; live wallet not run |
| Account switching | PASS in provider logic/tests | live wallet switching not run |
| Mobile navigation/theme | NOT RUN | browser socket unavailable |
| RPC failure recovery | PASS in unit coverage | mocked failures; live outage not run |
| Production `/preview` 404 | BLOCKED | production server socket creation denied by sandbox |

Browser automation and a local production HTTP server were unavailable: the sandbox returned `listen EPERM` when `next start` attempted to bind port 3100. `pnpm start` is also not defined; the reproducible command is `cd frontend && pnpm exec next start -p 3100` in a normal local environment.

## Judge-ready manual checklist

1. Open `/welcome` and `/square` without a wallet; confirm real posts load.
2. Open `/preview`; confirm HTTP 404 in production.
3. Connect Varial on Stellar Testnet and confirm the registered handle appears.
4. Switch to a wrong network and confirm mutation controls remain disabled.
5. Register a new profile, only with explicit wallet approval.
6. Publish and confirm the transaction hash, then verify the new post appears without a full-page reload.
7. Test reply, follow/unfollow and like/unlike with explicit approval.
8. Test bookmarks, mute/block, mobile navigation and themes.
9. Reject a signature and confirm drafts remain.
10. Disconnect, reconnect and switch accounts; confirm profile state changes correctly.
11. Simulate RPC failure and confirm a clear error without fixture data.

## Validation

| Command | Result |
|---|---|
| `pnpm --dir frontend exec tsc --noEmit` | exit 0 |
| `pnpm --dir frontend exec eslint .` | exit 0 |
| `pnpm --dir frontend exec vitest run` | exit 0; 8 files, 25 tests |
| `pnpm --dir frontend build` | exit 0; 15 routes |
| `pnpm start` | exit 1; no start script |
| `cd frontend && pnpm exec next start -p 3100` | exit 1; sandbox `listen EPERM` |

Rust validation remained green from Phase 1: format, check, Clippy, 6 contract tests and release WASM build all exited 0. No new source-level Rust changes were made.

## Remaining blockers and verdict

- Owner must verify Vercel Production environment variables and live contract compatibility.
- Owner must run the live/browser smoke checklist in a normal networked environment.
- Dependency audit still needs a writable pnpm store and registry access.
- No wallet-authorized transaction was submitted during this phase.

**Phase 2 is ready for review, not final deployment approval.** The post-publication reload blocker is fixed and locally build-validated; end-to-end production verification remains pending.
