# Freeo

Freeo is a pseudonymous, permissionless social interface built on Stellar Testnet. It gives people wallet-owned identities, chronological public conversations, independently verifiable posts, and direct XLM appreciation without requiring a real-world identity.

**Live app:** [freeo.vercel.app](https://freeo.vercel.app) · **Public example:** [post 1](https://freeo.vercel.app/post/1) · **Network:** Stellar Testnet

> Freeo provides pseudonymity, not anonymity. Wallet addresses, posts, payments, and transaction history are public blockchain records.

## Why Freeo

Most social platforms make identity, ranking, moderation, and monetization dependent on a company-controlled database. Freeo explores a smaller, user-controlled alternative for people who want to publish under a wallet-owned pseudonym and keep the social record independently readable.

- **Target users:** pseudonymous communities, builders, artists, and experimenters who value public identity over platform accounts.
- **Value proposition:** browse without a wallet; publish and interact when ready; verify a post directly against Soroban; send appreciation directly to an author’s Stellar account.
- **Product boundary:** a focused Testnet MVP, not a production social network or a claim of permanent decentralized storage.

## Working product · 30%

The live Next.js client reads public state from Soroban RPC. A connected Varial wallet authorizes mutations on Stellar Testnet.

### Product walkthrough

| Public browsing | On-chain post | Discover | Profile |
|---|---|---|---|
| ![Freeo chronological Square feed](docs/readme-assets/freeo-square.png) | ![Freeo post detail with verification](docs/readme-assets/freeo-post.png) | ![Freeo public author discovery](docs/readme-assets/freeo-discover.png) | ![Freeo wallet-owned profile](docs/readme-assets/freeo-profile.png) |

Implemented experience includes public browsing without a wallet; wallet-owned profiles with deterministic identicons; chronological public and following feeds with bounded pagination; on-chain publishing, replies, follows, likes, and author-only retraction; direct post verification via `get_post`; direct native XLM appreciation; and browser-local bookmarks, mute/block preferences, keyword filters, and view settings.

### On-chain versus browser-local

| On Stellar / Soroban | In the browser only |
|---|---|
| Profiles, handles, bios, posts, replies, retractions | Bookmarks and view preferences |
| Following relationships and like presence | Mute/block lists and keyword filters |
| Wallet authorization and confirmed mutations | UI cache and feed filtering |
| Direct XLM appreciation payment and public history | No local preference synchronization between devices |

Appreciation is separate from the social contract: it is a direct native XLM payment, not a Freeo token, escrow, commission, earnings database, or custody system. Post attribution is client-derived from confirmed Horizon payment history and the memo `freeo:v1:p:<lowercase-base36-postId>`.

## Innovation · 25%

Freeo combines a familiar social interaction model with a narrow trust model: a Stellar address owns the pseudonymous profile; public visitors can read the same contract state without a wallet; the feed is chronological rather than popularity-ranked; a user can re-read a post directly from Soroban; and appreciation goes directly from a wallet to the author.

The contract has no admin, pause, ban, upgrade, or privileged edit interface. This does not eliminate Stellar RPC, wallet, storage TTL, or Testnet dependencies.

### System architecture

```mermaid
flowchart LR
  Visitor[Public visitor] --> UI[Next.js Freeo client]
  Wallet[Varial wallet] --> UI
  UI -->|read / simulate| RPC[Stellar Testnet Soroban RPC]
  UI -->|authorized contract calls| Wallet
  Wallet -->|signed transactions| RPC
  RPC --> Contract[freeo-social Soroban contract]
  UI -->|confirmed payment history| Horizon[Stellar Testnet Horizon]
  Horizon --> XLM[Direct native XLM payment]
  Browser[(Browser local storage)] --> UI
```

Editable source: [`docs/diagrams/system-architecture.mmd`](docs/diagrams/system-architecture.mmd).

### Appreciation transaction flow

```mermaid
sequenceDiagram
  participant F as Freeo client
  participant V as Varial wallet
  participant S as Stellar Testnet
  participant R as Author address
  F->>F: Build native XLM payment + memo freeo:v1:p:1
  F->>V: Request explicit approval
  V->>V: Sign prepared transaction
  V->>F: Return signed transaction
  F->>S: Submit and wait for confirmation
  S->>R: Transfer XLM
  S-->>F: Confirmed transaction hash
  F->>S: Read payment history for post attribution
```

Editable source: [`docs/diagrams/appreciation-flow.mmd`](docs/diagrams/appreciation-flow.mmd).

## Market fit · 25%

Freeo is aimed at communities that want public, portable identity and transparent interaction without conventional social-account registration. The MVP focuses on short-form public conversation plus direct appreciation rather than reproducing every feature of a large social network. No adoption, retention, revenue, or user-study claims are made here.

## Code quality · 20%

The repository separates the Rust Soroban contract from the Next.js client, includes unit tests and frozen lockfiles, and preserves security, protocol, performance, accessibility, and release documentation in [`docs/`](docs/) and [`audit/`](audit/).

```text
contracts/social/   Rust + Soroban contract
frontend/           Next.js client, wallet integration, RPC reads, local preferences
scripts/            Independent reader and storage-maintenance utilities
docs/               Protocol, security, operations, and review documentation
audit/              Release and hackathon evidence
```

## Independently verifiable Testnet evidence

- Contract: [`CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P`](https://stellar.expert/explorer/testnet/contract/CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P)
- Public post: [`freeo.vercel.app/post/1`](https://freeo.vercel.app/post/1)
- Confirmed appreciation: [Stellar Expert transaction](https://stellar.expert/explorer/testnet/tx/3e1de6746215447b4872a137e72dfe5129ba54550b5604a1ae1210ab0534adad)
- Independently verified payment: successful native XLM payment of `5.0000000` XLM to `GAD5M4VIOFJ4EA6F3QKP4DXXZH2NOEYDWJOT2NJULIIMPR7XMN6UJGIZ`.
- Explorer memo `ZnJlZW86djE6cDox` is Base64 for `freeo:v1:p:1`.

This is Testnet evidence only: Testnet XLM has no monetary value, payments are public, and Horizon availability affects client-derived appreciation counts.

## Run locally

### Prerequisites

- Node.js and pnpm
- Rust stable and the Stellar CLI
- A public funded Stellar Testnet account for read-only Soroban simulations
- A compatible Varial wallet for mutations

### Clone and install

```bash
git clone https://github.com/Sharon-dev-create/freeo.git
cd freeo
cp frontend/.env.example frontend/.env.local
cd frontend
pnpm install --frozen-lockfile
```

Set every variable from [`frontend/.env.example`](frontend/.env.example):

```text
NEXT_PUBLIC_STELLAR_NETWORK=testnet
NEXT_PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org
NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
NEXT_PUBLIC_FREEO_CONTRACT_ID=CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P
NEXT_PUBLIC_STELLAR_READ_SOURCE_ACCOUNT=<public funded Testnet address>
NEXT_PUBLIC_FREEO_PAYMENT_DIAGNOSTICS=false
```

The read source account is public and simulation-only. Never put a secret key or seed phrase in frontend configuration.

### Start and validate

```bash
cd frontend
pnpm dev
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

### Build and test the contract

```bash
cargo fmt --all -- --check
cargo test --workspace --locked
cargo build --release --target wasm32v1-none -p freeo-social
```

### Independent contract reader

The reader needs no website, wallet, private key, or database. Supply a public simulation account:

```bash
FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs post --id 1 --json
FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs profile --handle alice
FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs timeline --limit 10
```

See [`docs/PROTOCOL.md`](docs/PROTOCOL.md) for the read model and bounded pagination behavior.

### Vercel

Use `frontend/` as the project root with the Next.js preset. Use `pnpm install --frozen-lockfile` and `pnpm build`. Configure all seven public variables above. After deployment, verify `/welcome`, `/square`, `/discover`, `/profile`, `/post/1`, `/composer`, and `/settings`, including wallet-free browsing and RPC failure states. `/preview` is development-only and should remain excluded or access-restricted.

## Limitations and security disclosures

- Stellar Testnet can reset; Testnet XLM has no monetary value.
- Soroban entries have finite TTLs and may require operational restoration/renewal.
- Public on-chain text and activity are observable; do not post secrets or sensitive data.
- Retraction clears active body state but cannot erase historical ledger copies or third-party captures.
- The MVP has bounded scans, no indexer, no spam-prevention system, and no cryptographic anonymity.
- Browser-local preferences are not synchronized between devices.
- The repository contains an internal security review, not an independent professional audit.

Read [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md), [`docs/PROTOCOL.md`](docs/PROTOCOL.md), [`docs/STORAGE_MAINTENANCE.md`](docs/STORAGE_MAINTENANCE.md), and [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md) before operating a deployment.

## License

No `LICENSE` file is currently present. Licensing remains a submission decision for the repository owner; no license has been added without approval.
