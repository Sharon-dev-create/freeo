# Freeo Protocol v0.1 (draft)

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

Text is deliberately stored on-chain so this MVP has no separate content
availability layer. This makes publishing costly relative to off-chain signed
messages; do not store images, secrets, or personal sensitive data in posts.
Retraction clears active body state, not copies in historical ledgers or clients.
Clients should implement moderation/blocking/muting and reporting mechanisms.
Permissionless publishing entails spam and username squatting risk. There is no
automatic spam-prevention mechanism here beyond transaction fees and bounds.
No token contract, custody, or creator payment logic is implemented yet.

## Acceptance criteria

1. Alice and Bob register independently, duplicate handles are rejected.
2. Alice publishes a post, Bob replies, follows and likes.
3. Both identities, text, and the following list can be read via the direct CLI.
4. Another wallet cannot modify Alice's bio, publish as Alice, or retract Alice's post.
5. The primary web client can be closed; the independent client remains able to
   read and publish using the same contract ID.
6. Testnet deployment, transaction hashes, contract ID, and test logs are recorded.
