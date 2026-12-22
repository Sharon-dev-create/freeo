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

`--key-xdr` is a file containing one base64 XDR `ScVal` storage key per line. Blank lines and standalone comments are ignored; inline comments are also stripped defensively before validation. The utility validates each ScVal before constructing the CLI argument array and never submits commands unless both `--execute` and `CONFIRM_MAINTENANCE=YES` are explicitly supplied:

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

`--help` is configuration-free and exits 0. Extension targets must be strictly less than the configured maximum TTL, so the acceptance target is `3110399` when the network reports a maximum of `3110400`. The utility treats the contract instance, contract WASM, and persistent application entries as separate maintenance classes:

```bash
scripts/storage-maintenance plan-instance --contract "$FREEO_CONTRACT_ID" \
  --source "$MAINTENANCE_SOURCE" --ledgers 3110399
scripts/storage-maintenance plan-wasm --contract "$FREEO_CONTRACT_ID" \
  --source "$MAINTENANCE_SOURCE" --ledgers 3110399
scripts/storage-maintenance plan --contract "$FREEO_CONTRACT_ID" \
  --source "$MAINTENANCE_SOURCE" --key-xdr freeo-persistent-keys.xdr \
  --ledgers 3110399
```

These commands are dry-run plans. The instance command emits the CLI’s instance extension operation. WASM maintenance requires the deployed code hash obtained by inspection; the placeholder must be replaced only after that hash is verified. Persistent data uses `--key-xdr` entries and each generated command is independently inspectable.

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

### Generating the persistent key inventory

Use `scripts/storage-key-inventory.mjs`. It constructs `LedgerKey` XDR through the installed Stellar SDK and mirrors the exact Rust `Key` variants; it does not contain hand-written base64 values. Account arguments may be public `G...` addresses or local Stellar CLI aliases:

```bash
stellar keys address freeo-alice
stellar keys address freeo-bob
stellar keys address freeo-topgee

FREEO_KEY_OUTPUT=freeo-persistent-keys.xdr \
FREEO_KNOWN_POSTS=3 \
node scripts/storage-key-inventory.mjs freeo-alice freeo-bob freeo-topgee
```

The generator reports counts and writes one deduplicated base64 `ScVal` XDR per line. It includes `Profile` and `Following` for each supplied account, `Handle(alice|bob|topgee)`, `Post(1..FREEO_KNOWN_POSTS)`, and `Latest`. Likes require explicit owner/post pairs from confirmed protocol activity and are intentionally not guessed; add those pairs to the generator inventory before production maintenance. A failed alias lookup or RPC discovery must be treated as incomplete coverage, not as a missing ledger entry.

The generator itself is deterministic and read-only. `scripts/storage-key-inventory.test.sh` verifies exact category counts, valid base64 output and deduplication. It does not claim that the generated keys exist on-chain; inspect each key before planning maintenance.

Inspect the generated entries:

```bash
while IFS= read -r line; do
  [[ -z "$line" || "$line" == \#* ]] && continue
  key=${line%% #*}
  stellar ledger entry fetch contract-data --contract "$FREEO_CONTRACT_ID" \
    --key-xdr "$key" --network testnet --output json
done < freeo-persistent-keys.xdr
```

The authoritative Rust definition is `contracts/social/src/lib.rs`, enum `Key`: `Profile(Address)`, `Handle(String)`, `Following(Address)`, `Post(u64)`, `Latest`, and `Like(Address,u64)`. Operators must generate each persistent storage-key `ScVal` XDR with a Soroban SDK/XDR encoder using those exact variants and their exact types; this utility intentionally refuses to invent encodings. The inventory should contain:

- one `Profile(Address)` and one `Handle(String)` key for every registered profile;
- `Post(u64)` keys for every observed ID, including replies, plus `Latest`;
- `Following(Address)` for each account whose relationship list exists;
- `Like(Address,u64)` for each observed reaction state.

New entries are discovered from confirmed registration, publication, follow and reaction transaction results/events, and from periodic bounded timeline/profile scans. The operator appends the exact encoded key to the inventory, inspects its TTL, and adds it to the next bounded dry-run batch. There is no safe “scan every possible address/reaction” operation.

Operators should read current network settings before choosing a target TTL. Do not hard-code Protocol 30 lifetime values: validators can change limits and fees. Schedule inspection comfortably inside the minimum persistent lifetime, batch only within transaction footprint/resource limits, serialize jobs using the same source account, and re-read entries after successful operations.

## Restoration requirements and costs

- An archived persistent entry must be restored before it can be extended or used by a contract call.
- Restoration and extension require refundable resource fees/rent; simulation estimates can change with ledger state.
- One maintenance transaction carries one operation, so large inventories require many transactions and careful rate/fee budgeting.
- Instance and Wasm maintenance must be handled separately from application data where the CLI requires separate commands.
- If an entry was actually deleted rather than archived, restoration cannot recreate it. The utility therefore never infers restoration eligibility from a failed read alone.
- Public RPC endpoints may omit archived entries or return endpoint-specific errors; confirm state through a second trusted RPC before retrying a paid operation.

## Validation and safety

`stellar --version` reported Stellar CLI 30.1.0 / stellar-xdr 30.0.0. The live acceptance inspection reported maximum TTL `3,110,400`, minimum persistent TTL `120,960`, instance live-until ledger `6,438,770`, and WASM live-until ledger `6,438,768` (approximately 3.5 days remaining at inspection time). No extension or restoration transaction was submitted. `bash -n scripts/storage-maintenance` and `scripts/storage-maintenance.test.sh` passed; the tests cover configuration-free help, dry-run safety, explicit confirmation, batch limits and max-TTL-minus-one enforcement.

### Verified live maintenance closure

Operator evidence records direct Stellar CLI maintenance for contract `CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P`, WASM hash `26a6e99535de2c650a09941450b85e8b02075abb87060f2359a85e74d7258eb3`, transaction `b913ce0f2efb239349d479336af5da6e8640d6c8ed07502da1c40165a5e439ad`. Instance live-until `9488961`, WASM `9488964`, persistent storage `9489360`; 15 candidate keys, 14 extended, Alice's Following key missing, zero post-extension verification failures, and approximately 180 days remaining. This closes the observed maintenance run but does not provide indefinite availability. Future entries require daily inspection and manual funded maintenance; Testnet resets can remove all state.

After an explicitly authorized operation, verify each entry independently; do not infer success from transaction submission:

```bash
stellar ledger entry fetch contract-data --contract "$FREEO_CONTRACT_ID" \
  --key-xdr "$KEY_XDR" --network testnet --output json
stellar ledger entry fetch contract-data --contract "$FREEO_CONTRACT_ID" \
  --instance --network testnet --output json
stellar contract info hash --id "$FREEO_CONTRACT_ID" --network testnet
```

The current deployed contract source still lacks contract-native TTL maintenance, so long-term availability remains an operational responsibility. This utility does not add an administrator, centralized service, contract method, or automatic scheduler.
