# Repository and Architecture

## Inventory

- Rust workspace: `contracts/social`, Soroban SDK `23.4.0`.
- Frontend: Next.js `15.5.31`, React `19.3.1`, TypeScript, Tailwind, Vitest `3.2.7`.
- Wallet SDKs: `@stellar/varial-sdk` `7.0.0`; Freighter dependency present.
- Authoritative frontend lockfile: `frontend/pnpm-lock.yaml`; Rust lockfile: `Cargo.lock`.
- Public configuration: `frontend/.env.example`; no tracked `.env` or credential files found.
- Routes: welcome, square, discover, activity, bookmarks, composer, onboarding, profiles, posts, settings and preview.

## Data flow

```mermaid
flowchart LR
  Browser[Next.js client] --> Provider[WalletProvider]
  Browser --> Read[Stellar SDK read-client]
  Provider --> Varial[Varial wallet authorization]
  Read --> RPC[Soroban RPC Testnet]
  Varial --> Tx[TransactionService]
  Tx --> RPC
  RPC --> Contract[Freeo Soroban contract]
  Contract --> Storage[Persistent contract storage]
  Browser --> Local[Browser-local preferences/cache]
```

Public reads build simulation transactions using a configured public source account. Mutations use the connected wallet address, simulate/prepare, request wallet authorization, submit and poll confirmation. Local preference state never becomes protocol state.

## Hygiene findings

No secret values were exposed in the audit output. A license file was not found. The public `/preview` route is compiled and reachable unless deployment policy excludes it. See `audit/12-submission-readiness.md`.
