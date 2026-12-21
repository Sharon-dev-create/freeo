# Freeo Phase 6C Performance Review

Date: 2026-12-21. This is an MVP performance review; no contract logic or deployment was changed.

## Baseline and repeat measurements

Production build measurements from `pnpm build`:

| Measure | Before | After |
|---|---:|---:|
| Largest route first-load JS (`/square`) | 379 kB | 379 kB |
| Shared first-load JS | 103 kB | 103 kB |
| Static routes generated | 15 | 15 |
| Compiled production build | passed | passed |
| Browser HTTP timing | unavailable | unavailable |

The repository does not contain a Lighthouse result or repeatable RPC telemetry capture. Attempts to start the local dev server and measure `curl` timings were blocked by the execution environment (`Operation not permitted` when opening the local socket), so no page-load latency or Lighthouse number is claimed. RPC latency is endpoint- and network-dependent and must be captured in a real browser session against the configured Testnet RPC.

## Changes made

- Profile request failures now evict the profile cache entry, preventing one transient RPC failure from becoming a permanent cached rejection.
- Following-list reads now deduplicate concurrent requests per wallet and remove the entry after settlement. This retains request coalescing without serving stale relationship data after a confirmed follow/unfollow.
- Existing reaction/profile cache keying and transaction duplicate protection were preserved.

## RPC and rendering observations

- Profile resolution is already coalesced by address through `profile-cache.ts`; feed author resolution uses `Promise.all` over the deduplicated cache.
- Reaction reads are deduplicated and keyed by network, contract, viewer and post ID.
- Following feed scans are bounded by `maxPages` and page size 10, filters locally, de-duplicates by lossless post ID, and reports incomplete history.
- Conversation discovery is bounded but remains a client-side global timeline scan.
- Bookmarks are browser-local and do not generate RPC requests; bookmarked post data is fetched from the contract when displayed.
- The feed still performs a full route reload after publishing. This is a known rendering inefficiency, retained outside this focused optimization because coordinated feed invalidation must preserve existing mutation behavior.
- Wallet and theme providers are client-side and can cause route-level client bundles; fonts are local package imports, not external font requests.

## Scalability limitations

- Global timeline pagination is O(number of scanned pages) and becomes increasingly expensive for sparse or old content.
- Following feeds scan global timeline pages and filter by followed addresses in the browser.
- Profile history and replies have no dedicated contract indexes and rely on bounded timeline scans, so history may be incomplete.
- Browser-local caches are per tab and per browser context; they are not shared across devices or tabs and are invalidated only by application events.
- RPC availability, latency, rate limits, and archival state are external dependencies. Failures are surfaced as errors; fixtures are not substituted.

Future scalability should use independently operated, reconstructible indexing infrastructure while retaining the contract as the authoritative source. No indexer or centralized service was added in this phase.

## Validation

- `pnpm typecheck` — passed.
- `pnpm lint` — passed.
- `pnpm test` — passed: 6 files, 22 tests, 0 failures.
- `pnpm build` — passed with exit code 0; 15 routes generated.

No smart contract, deployment, or visual design changes were made.
