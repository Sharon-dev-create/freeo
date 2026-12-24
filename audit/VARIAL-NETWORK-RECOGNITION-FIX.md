# Varial Testnet recognition fix

## Confirmed root cause

The installed Varial SDK exposes `network` and `networkPassphrase` through
`getNetworkDetails()` and wallet-change events. Varial can identify Testnet as
`TESTNET`, while Freeo's configured value is lowercase `testnet`. The previous
comparison was literal, so a valid Testnet wallet could be classified as wrong
network. The passphrase remains an exact comparison.

## Changes

- `frontend/src/providers/wallet-state.ts` normalizes only the network identifier
  casing/whitespace and requires the exact Stellar Testnet passphrase.
- `frontend/src/providers/wallet-provider.tsx` logs safe network diagnostics when
  `NEXT_PUBLIC_FREEO_PAYMENT_DIAGNOSTICS=true`.
- Wallet-change events that omit `networkPassphrase` now call the supported
  `getNetworkDetails()` method before classification.
- `frontend/src/providers/wallet-provider.test.ts` covers uppercase/lowercase
  Testnet identifiers, incorrect passphrases and unknown network data.

## SDK findings

Installed `@stellar/varial-sdk` is `7.0.0`. Its definitions expose:

- `isConnected(): { isConnected }`
- `isAllowed(): { isAllowed }`
- `requestAccess(): { address }`
- `getNetwork(): { network, networkPassphrase }`
- `getNetworkDetails(): { network, networkPassphrase, networkUrl, sorobanRpcUrl? }`
- `WatchWalletChanges`, whose callback includes address, network and
  networkPassphrase in the installed implementation.

## Validation

- TypeScript: exit 0.
- ESLint: exit 0.
- Vitest: exit 0; 10 files, 37 tests passed.
- Production build: exit 0.
- `git diff --check`: exit 0.

No live wallet or transaction testing was performed here.

## Production configuration

```env
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
```

## Manual retest

On a fresh Chrome or Firefox profile, install and unlock Varial, open the
deployed Freeo site, select Testnet, then choose Connect Varial. Confirm the
composer shows the registered handle and no wrong-network warning. Switch to
Mainnet and back to Testnet, refresh, open a new tab, and switch accounts. The
provider must show unknown while network data is incomplete, wrong network only
for a confirmed mismatch, and restore the correct profile after Testnet is
confirmed. Brave and mobile WalletConnect require separate manual checks.
