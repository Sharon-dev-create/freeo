# Post appreciation counts

## Architecture

Post-specific appreciation transactions now use the versioned text memo
`freeo:v1:p:<postId>`. The memo is checked against Stellar's 28-byte text-memo
limit and preserves post IDs as `bigint`. Profile-level appreciation has no
post memo and is intentionally excluded from post counts. The highest
theoretical u64 IDs do not fit this literal decimal format; current IDs do. A
future compact versioned encoding requires protocol approval, and oversized IDs
are rejected without truncation.

Counts are derived from confirmed Horizon transaction records and their actual
operations. A transaction qualifies only when it is successful, has a valid
Freeo memo, contains a positive native XLM payment to the authoritative post
author, and is not self-funded by the recipient. Transaction hashes are counted
once. Existing payments without a valid memo are not attributed retroactively.

## Synchronization and limits

The browser groups requests by recipient, deduplicates identical in-flight
requests and scans bounded Horizon pages. Results are marked unavailable or
incomplete rather than presenting partial data as authoritative. Counts are
not stored in localStorage and are not backed by a centralized database.

The current UI count is integrated into feed cards. Post-detail and reply
surfaces use the shared appreciation control and should pass their post ID when
the memo/count path is exercised. Horizon availability, pagination bounds and
Testnet history retention remain operational limitations.

## Security

The memo is included before signing, so existing signed-transaction hash
integrity validation protects it. Failed, rejected, pending and uncertain
transactions do not increment counts. Externally constructed transactions with
the valid memo format may qualify, but Freeo cannot claim they originated from
the Freeo interface.

## Validation

- TypeScript: passed.
- ESLint: passed.
- Vitest: 40 tests passed.
- Production build: passed.
- `git diff --check`: passed.

No live transactions were submitted.
