# Freeo Storage Maintenance

Freeo uses Soroban persistent storage for profiles, handle mappings, posts, the `Latest` singleton, following lists, and per-owner/post reactions. The deployed contract has no TTL extension entry point; maintenance is therefore permissionless at the ledger-operation level and is paid by the operator’s source account. The contract instance and its Wasm code are separate Soroban entries and also require lifecycle maintenance.

## Current Protocol 30 behavior

Under Protocol 30, persistent entries are archived when their TTL expires rather than deleted immediately. They can be restored to active state with a `RestoreFootprintOp`; TTL extension alone does not restore an archived entry. `ExtendFootprintTTLOp` extends entries in the transaction’s read-only footprint. Soroban maintenance transactions can contain only one operation, so extension and restoration must be planned separately. See the official Stellar documentation: [keep contract data alive](https://developers.stellar.org/docs/build/guides/archival/keep-data-alive), [restore archived contract data](https://developers.stellar.org/docs/tools/cli/cookbook/restore-contract-storage), and [Extend Footprint TTL / Restore Footprint](https://developers.stellar.org/docs/learn/fundamentals/transactions/list-of-operations).

## Utility

Use [`scripts/storage-maintenance`](../scripts/storage-maintenance). It is inspection/dry-run by default:

```bash
scripts/storage-maintenance inspect --contract "$FREEO_CONTRACT_ID" --network testnet
scripts/storage-maintenance plan --contract "$FREEO_CONTRACT_ID" --source keeper \
  --key-xdr freeo-keys.xdr.txt --ledgers 3110399
scripts/storage-maintenance restore --contract "$FREEO_CONTRACT_ID" --source keeper \
  --key-xdr archived-keys.xdr.txt
```

`--key-xdr` is a file containing one base64 XDR ledger key per line. Blank lines and comments are ignored. The utility prints commands and never submits them unless both `--execute` and `CONFIRM_MAINTENANCE=YES` are explicitly supplied:

```bash
CONFIRM_MAINTENANCE=YES scripts/storage-maintenance restore \
  --contract "$FREEO_CONTRACT_ID" --source keeper \
  --key-xdr archived-keys.xdr.txt --execute
```

For a non-default RPC endpoint, provide both its URL and the matching network passphrase:

```bash
scripts/storage-maintenance inspect --contract "$FREEO_CONTRACT_ID" \
  --rpc-url https://soroban-testnet.stellar.org \
  --network-passphrase 'Test SDF Network ; September 2015'
```

`--batch-size` defaults to 25 and bounds every planning or execution batch. The utility accepts explicit key XDR because Soroban does not provide an application-level iterator for all contract keys; it will not guess an unbounded key range.

The source account only pays the network and rent fees. It is not an administrator and does not receive authority over Freeo state. Any Stellar account can submit a valid TTL extension operation for contract entries; the operator must fund its own source account and protect its normal account credentials.

## Inventory and TTL policy

The contract key categories are:

| Category | Ledger key | Inventory source |
|---|---|---|
| Profile | `Profile(Address)` | registered wallet inventory |
| Handle | `Handle(String)` | profile inventory and resolved handles |
| Post/reply | `Post(u64)` | published ID range, verified against reads |
| Global ID | `Latest` | contract instance data inventory |
| Following | `Following(Address)` | registered wallet inventory |
| Reaction | `Like(Address,u64)` | independent reaction inventory; not derivable from aggregate counters |
| Contract instance | instance entry | `stellar ledger entry fetch ... --instance` |
| Contract Wasm | code hash entry | `stellar contract info hash --id ...` and code fetch |

The utility deliberately does not claim to enumerate every application key. RPC/CLI inspection can fetch a supplied key or the instance/code entries, but the contract exposes no key iterator and reaction keys cannot be reconstructed from public aggregates. Operators need an independent append-only inventory of registered addresses, handles, post IDs, and observed reactions. A missing inventory entry must not be treated as proof that the ledger entry was deleted.

Operators should read current network settings before choosing a target TTL. Do not hard-code Protocol 30 lifetime values: validators can change limits and fees. Schedule inspection comfortably inside the minimum persistent lifetime, batch only within transaction footprint/resource limits, serialize jobs using the same source account, and re-read entries after successful operations.

## Restoration requirements and costs

- An archived persistent entry must be restored before it can be extended or used by a contract call.
- Restoration and extension require refundable resource fees/rent; simulation estimates can change with ledger state.
- One maintenance transaction carries one operation, so large inventories require many transactions and careful rate/fee budgeting.
- Instance and Wasm maintenance must be handled separately from application data where the CLI requires separate commands.
- If an entry was actually deleted rather than archived, restoration cannot recreate it. The utility therefore never infers restoration eligibility from a failed read alone.
- Public RPC endpoints may omit archived entries or return endpoint-specific errors; confirm state through a second trusted RPC before retrying a paid operation.

## Validation and safety

`stellar --version` reported Stellar CLI 30.1.0 / stellar-xdr 30.0.0. `bash -n scripts/storage-maintenance` passed. `scripts/storage-maintenance.test.sh` passed, covering dry-run safety, explicit confirmation, batch limits and invalid configuration. A read-only inspection was attempted for the deployed contract `CC7ZWG...7X3P` using `https://soroban-testnet.stellar.org`; the CLI returned `client error (Connect)` in this environment, so no ledger, TTL or contract-code result is claimed. No maintenance transaction was submitted during this work.

The current deployed contract source still lacks contract-native TTL maintenance, so long-term availability remains an operational responsibility. This utility does not add an administrator, centralized service, contract method, or automatic scheduler.
