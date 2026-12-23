# Varial onboarding remediation

## Confirmed root cause

The provider detected installation with `isConnected()` but never checked the
official `isAllowed()` state. It also collapsed unavailable, locked and
unauthorized states into `idle`, while wallet-change callbacks discarded the
network passphrase. Fresh devices therefore had no actionable distinction
between “install Varial”, “unlock Varial” and “approve Freeo”.

The official Varial SDK 7.0.0 schema was verified from the installed type
definitions and documentation: `isConnected()` returns installation status,
`isAllowed()` returns app authorization, `requestAccess()` explicitly requests
authorization and returns the public address, and `getNetworkDetails()` returns
`network` plus `networkPassphrase`.

## Changes

- `frontend/src/providers/wallet-provider.tsx`
  - Uses `isAllowed()` during restoration.
  - Preserves `networkPassphrase` through account/network watchers.
  - Uses exact network and passphrase validation.
  - Distinguishes unavailable, locked, unauthorized and unknown-network states.
  - Retains stale-request protection and profile lookup after validation.
- `frontend/src/providers/wallet-state.ts`
  - Added wallet states and deterministic network classifier.
- `frontend/src/components/wallet/wallet-control.tsx`
  - Added actionable Install, Unlock, Approve, Retry and network guidance.
- `frontend/src/components/posts/composer.tsx`
  - Displays explicit unknown-network messaging.
- `frontend/src/providers/wallet-provider.test.ts`
  - Added exact Testnet, Mainnet rejection and unknown-network coverage.

## Fresh-device behavior

1. No extension: clear installation guidance and official Varial link.
2. Installed but unauthorized: explicit Connect/Approve action invokes
   `requestAccess()` only after user interaction.
3. Installed but locked: clear unlock/retry guidance; no indefinite loading.
4. Authorized: address, exact Testnet network and contract profile restore.
5. Network/account changes: watcher carries both identifier and passphrase;
   stale profile responses are ignored.

## Browser compatibility

The integration uses the documented `@stellar/varial-sdk` API and does not use
`window.varial`. Desktop Chrome and Firefox still require manual extension
verification. Brave extension permissions and mobile WalletConnect behavior are
not verified in this environment.

## Validation

- TypeScript: exit 0.
- ESLint: exit 0.
- Vitest: exit 0; 10 files, 37 tests passed.
- Production build: exit 0.
- `git diff --check`: exit 0.

No live wallet authorization, transaction or contract change was performed.
