# Freeo

Freeo is a permissionless, pseudonymous social protocol interface for Stellar Testnet. It gives people wallet-owned accounts, chronological conversations and user-controlled local preferences without requiring real-world identity information.

Wallet accounts are public blockchain accounts: pseudonymous, not guaranteed anonymous. Public posts and transaction history remain observable on-chain.

## Features

- Public browsing without a wallet.
- Wallet profile registration with deterministic identicons.
- Soroban-backed profiles, posts, replies, follows, reactions and retraction.
- Chronological public and following feeds with bounded pagination.
- Local bookmarks, mute/block preferences, keyword filters and JSON portability.
- Responsive Open Square layouts, light/dark themes and Varial connectivity.
- Explicit wallet authorization, transaction simulation and confirmed-execution feedback.

Freeo has no verification badges, premium tiers, public popularity counts or engagement ranking systems. Unlike conventional social networks, protocol records remain public and permissionless while identity presentation, feed selection and local moderation remain user-controlled.

## Architecture and deployment

The Rust Soroban contract in `contracts/social/` owns profiles, handle mappings, posts, following relationships and reactions. The Next.js application in `frontend/` performs public Soroban RPC reads and requests authenticated mutations through Varial. No private key or seed phrase is required by or stored in the frontend.

- Network: Stellar Testnet
- Contract: `CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P`
- WASM hash: `26a6e99535de2c650a09941450b85e8b02075abb87060f2359a85e74d7258eb3`

## Local development

Requirements: Rust stable, Stellar CLI, Node.js and pnpm.

```bash
cargo fmt --all -- --check
cargo test --workspace --locked
cargo build --release --target wasm32v1-none -p freeo-social
cd frontend
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm exec eslint .
pnpm exec vitest run
pnpm build
pnpm dev
```

Use `frontend/.env.example` as the template for an ignored local environment file:

```text
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_FREEO_CONTRACT_ID=CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P
NEXT_PUBLIC_STELLAR_READ_SOURCE_ACCOUNT=<public funded Testnet address>
```

The read source account is public and must never be paired with a secret key in configuration.

## Storage maintenance

Maintenance is permissionless but requires a funded operator account to pay fees. Inspect and dry-run first:

```bash
scripts/storage-maintenance inspect --contract "$FREEO_CONTRACT_ID" --network testnet
node scripts/storage-key-inventory.mjs freeo-alice freeo-bob freeo-topgee
scripts/storage-maintenance plan --contract "$FREEO_CONTRACT_ID" \
  --source freeo-alice --key-xdr freeo-persistent-keys.xdr --ledgers 3110399
```

The wrapper never submits by default. See [docs/STORAGE_MAINTENANCE.md](docs/STORAGE_MAINTENANCE.md) for TTL, archival, inventory and restoration procedures.

## Security and limitations

Freeo has an internal security review, not an independent professional audit. Local preferences are not synchronized between devices. RPC availability, bounded client-side scans and Testnet resets limit continuity and scale. On-chain records may archive if TTL maintenance is neglected. Public blockchain records are not private and Freeo does not guarantee anonymity or indefinite availability.

## Vercel deployment

Use `frontend/` as the Vercel root, the Next.js preset, `pnpm install --frozen-lockfile` as the install command and `pnpm build` as the build command. Set the five public variables above. Verify `/welcome`, `/square`, `/discover`, `/profile`, `/post/[id]`, `/composer` and `/settings` after deployment, including public browsing without a wallet and Testnet RPC failure states. `/preview` is a development component preview and should be excluded or access-restricted by deployment policy.

See [docs/PRODUCT_PHILOSOPHY.md](docs/PRODUCT_PHILOSOPHY.md), [docs/PROTOCOL.md](docs/PROTOCOL.md), [docs/SECURITY_REVIEW.md](docs/SECURITY_REVIEW.md) and [docs/STORAGE_MAINTENANCE.md](docs/STORAGE_MAINTENANCE.md).
