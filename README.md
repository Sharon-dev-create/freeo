# Freeo (working name)

A protocol-first decentralized microblogging MVP on Stellar / Soroban.

**Status:** initial contract source, native tests, protocol draft, and independent
Stellar CLI client. This is not a deployed application. The Rust toolchain and
Stellar CLI were unavailable in the authoring environment, so the first action
is to compile and test locally. No wallet credentials or funds are included.

## Start locally

Requirements: Rust stable with Cargo, Stellar CLI, and internet access to Rust
dependencies and Stellar Testnet. See https://developers.stellar.org/docs/.
The SDK is pinned to 23.4.0 as a conservative initial baseline; verify that the
installed CLI and network support it. Generate and commit Cargo.lock after the
first successful dependency resolution.

```bash
rustup target add wasm32v1-none
cargo fmt --all
cargo test --workspace
cargo build --release --target wasm32v1-none -p freeo-social
```

The expected WASM path is
`target/wasm32v1-none/release/freeo_social.wasm`.

## Deploy to Testnet once tests pass

Use new Testnet-only identities. Never export private keys into the repository.
These commands create funded test accounts (not mainnet accounts).

```bash
stellar keys generate freeo-alice --network testnet --fund
stellar keys generate freeo-bob --network testnet --fund
stellar contract deploy --wasm target/wasm32v1-none/release/freeo_social.wasm \
  --source-account freeo-alice --network testnet
```

Copy the returned contract ID into your shell:

```bash
export FREEO_CONTRACT_ID='C...'
export FREEO_ACCOUNT=freeo-alice
ALICE=$(stellar keys address freeo-alice)
BOB=$(stellar keys address freeo-bob)

scripts/freeo register --owner "$ALICE" --handle alice --bio "First Freeo user"
scripts/freeo publish --author "$ALICE" --body "Hello Stellar"

export FREEO_ACCOUNT=freeo-bob
scripts/freeo register --owner "$BOB" --handle bob --bio "Second Freeo user"
scripts/freeo follow --owner "$BOB" --target "$ALICE"
scripts/freeo publish --author "$BOB" --body "Open networks matter" --reply_to 1
scripts/freeo set_like --owner "$BOB" --id 1 --liked true
scripts/freeo timeline --limit 10
scripts/freeo get_following --owner "$BOB"
scripts/freeo get_profile --owner "$ALICE"
```

CLI argument parsing may differ by version; inspect
`scripts/freeo publish --help` and the other function help if needed.
Use the actual post ID from the publish response rather than 1 if testing
an existing deployment. Read calls use the same public contract interface.

## What's next

1. Run tests and inspect resource footprint; fix compiler or CLI compatibility
   issues before proceeding.
2. Deploy to Stellar Testnet; verify the commands above against real RPC.
3. Generate TypeScript bindings with Stellar CLI for the committed contract.
4. Build the original Freeo Next.js interface with Freighter wallet integration,
   profile, global and following timelines, post composer, replies and reactions.
5. Add a client-only mute/block mechanism, XLM tips via wallet payments,
   TTL/restoration checks, and an independent-client shutdown demo.

See [protocol specification](docs/PROTOCOL.md) for invariants and trade-offs.
