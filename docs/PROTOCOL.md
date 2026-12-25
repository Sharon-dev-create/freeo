# Freeo Protocol v0.1

Freeo is a provisional project name. The protocol, rather than a hosted website,
is the authoritative source for identity, text, relationships, and reactions.

## Trust model

- A user's Stellar address authorizes every mutation to that user's state.
- The contract has no admin, pause, user-ban, upgrade, or privileged edit interface.
- There is no required centralized API, database, or file gateway.
- Anyone who knows a deployed contract ID can read its state through compatible
  Stellar RPC infrastructure and implement their own client.
- The client must visibly identify the network and contract ID. Multiple
  deployments are distinct networks; do not pretend handles are globally unique.
- Stellar RPC, the chain, and account custody remain dependencies. Testnet is
  not permanent or production-grade. Account key loss/recovery depends on the
  underlying Stellar account; the protocol does not implement key recovery.

## Records

| Record | Primary key | Contents |
|---|---|---|
| Profile | Address | Owner, immutable handle, bio |
| Handle | Lowercase handle | Owns a unique name in this deployment |
| Post | Increasing u64 ID | Author, public text, timestamp, optional parent, retraction |
| Following | Owner | At most 100 other addresses |
| Reaction | Owner and post ID | Boolean presence |
| Latest | Singleton | Last published post ID |

Handles are 3–24 ASCII bytes, start with a lowercase letter, and contain lowercase
letters, digits and underscores. Bios are at most 160 bytes. Posts are 1–280
bytes (not Unicode characters). Clients should additionally prevent blank-only
posts, display byte limits accurately, and escape user-generated text.

## Interface

- register, update_bio, get_profile, resolve
- publish, get_post, retract, latest_id, timeline
- follow, unfollow, get_following, is_following
- set_like, is_liked

The deployed Testnet contract is `CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P`; the network passphrase is `Test SDF Network ; September 2015`. An independent client can call these methods through any compatible Soroban RPC by building a simulation transaction from a public source account. The repository's read-only example is:

```bash
FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs profile --handle alice
FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs profile --address G...
FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs post --id 3 --json
FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs timeline --limit 10
```

No wallet, private key, frontend server or database is required for these reads. `--source` is a public simulation account only. The independent reader supports profile, post and bounded timeline reads because those are the contract's public read interface; it does not invent transaction hashes or historical ledger metadata.

timeline(before, limit) returns at most ten descending posts. The cursor is
exclusive; omit it for the first page. Pass next_before back for the next page.
Retracted posts remain placeholders. Clients can hide them. Following-only feeds
filter timeline pages using the user's on-chain following list. This is adequate
for a demo, not efficient at scale. Future independent indexers may accelerate
feeds and derive reverse followers and reaction counts from events plus ledger
history, but must not be authoritative.

## Lifecycle and constraints

All records use persistent Soroban storage. Entries have finite active TTLs,
are subject to archival and require restoration/renewal at cost. This skeleton
does not implement a TTL maintenance process; verify restoration behavior against
your chosen RPC and CLI and add a permissionless renewal strategy before launch.
A page can fail if a required entry cannot be restored by the transaction path.
No data-retention or permanent-availability promise is made.

Freeo's storage maintenance utility is inspection-first and permissionless. It can plan extension/restoration for supplied exact storage keys, but it cannot enumerate arbitrary addresses or reaction pairs. The contract instance, WASM and persistent entries have separate lifetimes. Operators should inspect daily, maintain an independent inventory from confirmed protocol activity and fund maintenance operations. Testnet resets can remove state.

Text is deliberately stored on-chain so this MVP has no separate content
availability layer. This makes publishing costly relative to off-chain signed
messages; do not store images, secrets, or personal sensitive data in posts.
Retraction clears active body state, not copies in historical ledgers or clients.
Clients should implement moderation/blocking/muting and reporting mechanisms.
Permissionless publishing entails spam and username squatting risk. There is no
automatic spam-prevention mechanism here beyond transaction fees and bounds.
No token contract, custody, or creator payment logic is implemented yet.

## Direct appreciation payments

Appreciate is separate from the Freeo contract: it constructs a direct native
Stellar XLM Payment from the connected classic Stellar account to the author's
on-chain profile owner address. It does not create a token, platform commission,
payment database, public earnings counter, or post-specific memo. The recipient
must be a valid existing classic Stellar account. Varial approval is explicit;
the signed transaction is checked against the prepared transaction before
submission, and the UI reports success only after confirmed execution.

Amounts are converted to integer stroops and accept at most seven decimal
places. Payments and addresses are public and traceable; they are not anonymous.
Testnet XLM has no monetary value. A submitted transaction whose confirmation is
uncertain must be checked by its hash before attempting another payment.

Post appreciation uses the versioned memo `freeo:v1:p:<lowercase-base36-postId>`.
Clients may
derive post counts from confirmed Horizon transactions whose actual native XLM
payment operation reaches the post author. Payments without this memo are not
retroactively attributed, and profile-level payments do not count toward posts.
The encoding supports the entire unsigned 64-bit post ID range within Stellar's
28-byte text memo limit. Horizon history and availability limit this client-derived view; no earnings
totals or financial rankings are exposed.

## Acceptance criteria

1. Alice and Bob register independently, duplicate handles are rejected.
2. Alice publishes a post, Bob replies, follows and likes.
3. Both identities, text, and the following list can be read via the direct CLI.
4. Another wallet cannot modify Alice's bio, publish as Alice, or retract Alice's post.
5. The primary web client can be closed; the independent client remains able to
   read and publish using the same contract ID.
6. Testnet deployment, transaction hashes, contract ID, and test logs are recorded.

## Verification semantics

The post-detail page's “Verify on Stellar” control re-reads `get_post` directly through the configured RPC and compares ID, author, body, timestamp, reply parent and retraction flag with the displayed record. Results are explicitly `not checked`, `checking`, `record matches`, `record differs`, `record unavailable` or `verification failed`. A match demonstrates consistency with the queried contract state; it is not a cryptographic proof or identity verification. Public addresses and activity may be linkable. Freeo provides pseudonymity, not cryptographic anonymity.
