# Smart Contract Security Audit

Scope: `contracts/social/src/lib.rs`, lines cited below. This is an internal review, not an independent professional audit.

## Findings

### SC-01 — Persistent storage TTL is operational, not contract-managed

Severity: Medium; submission blocker: conditional. `persistent()` storage is used for all application state (`lib.rs:128-143`, `197-200`, `263-265`, `305-310`) without contract-side `extend_ttl`. Entries can archive. The project has a permissionless maintenance wrapper and recorded live maintenance, but inventory coverage is incomplete and requires daily inspection.

### SC-02 — Timeline reads are O(number of posts scanned)

Severity: Medium; blocker: no for demo, yes for scale. `timeline` walks descending IDs and loads each post (`lib.rs:230-245`). Missing/archived IDs can make a page fail. This is bounded by `MAX_PAGE=10`, but global scans and following-feed client filtering remain expensive.

### SC-03 — Following vector is bounded at 100 but write cost grows with list size

Severity: Low/Medium; blocker: no. `follow` copies and rewrites the vector (`lib.rs:255-265`) and caps it at `MAX_FOLLOWING=100`.

## Positive controls

- Every state mutation calls `require_auth`: registration, bio, publish, retract, follow, unfollow and like (`lib.rs:123`, `151`, `178`, `211`, `249`, `273`, `299`).
- Profile ownership and handle uniqueness are checked (`lib.rs:131-143`); handles are lowercase ASCII letters/digits/underscore and 3–24 bytes (`69-83`).
- Reply parents are loaded and retracted parents rejected (`183-187`).
- Post IDs use checked addition (`188`).
- Retraction checks author ownership and preserves a retracted record (`210-221`).
- Self-follow, duplicate follow and following limits are handled (`252-261`).
- Like state is per owner/post and aggregate counters are absent (`297-315`).
- No administrative role or upgrade entry point appears in the contract source.

## Privacy

Post bodies and wallet addresses are public ledger data. Retraction clears active body state but historical ledger records may remain. This provides pseudonymity, not cryptographic anonymity.
