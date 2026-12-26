# Freeo Soroban Contract Security Review

## RC1 audit addendum — 2026-12-25

The final release-readiness audit is recorded in [audit/FINAL-RELEASE-READINESS-AUDIT.md](../audit/FINAL-RELEASE-READINESS-AUDIT.md). The repository’s current automated checks pass, but this environment could not resolve the npm registry or Stellar RPC endpoints, so dependency advisories and live deployment/read-source accessibility were not freshly verified. The previous historical dependency results in this document must not be treated as a current audit. The RC1 decision is conditional for a controlled Testnet demonstration and remains no-go for unconditional public Testnet release until network-enabled audit and live acceptance evidence are recorded. No contract or frontend source was changed during the RC1 audit.

The RC1 remediation adds a Web Locks-based same-origin appreciation lock where supported, retaining the existing tab-local fallback. This reduces concurrent same-sender submissions across supported tabs but is not an exactly-once guarantee across devices, browser profiles or external clients. It does not change uncertain-confirmation handling or automatically resubmit transactions.

Date: 2026-12-21  
Scope: `contracts/social/src/lib.rs`, its native tests, deployment instructions, and protocol documentation.  
Contract source version: `freeo-social` 0.1.0, Soroban SDK 23.4.0.

This is an internal engineering review, not an independent professional audit. No production contract logic was changed, no transaction was submitted, and no redeployment was performed.

## Executive summary

The reviewed contract has explicit authorization on every state-changing public method. Profile ownership, immutable handles, post authorship, self-follow prevention, bounded following lists, bounded timeline pages, reply existence, and retracted-post reaction rules are enforced in source and covered by tests.

One confirmed operational finding requires action before a long-lived deployment: persistent entries are written but never extended or restored by the contract. Soroban persistent data can archive when its TTL expires. The protocol documentation already acknowledges this limitation, but the deployed MVP needs an external TTL maintenance/restoration process and monitoring. A missing post can also make a timeline scan fail because `load_post` returns `PostNotFound`.

## Findings

### F-01 — Persistent state has no TTL maintenance

- Severity: Medium (confirmed operational availability risk)
- Affected functions/source: all writes using `env.storage().persistent()` in `register` (lines 128–143), `update_bio` (157–159), `publish` (197–199), `retract` (218), `follow`/`unfollow` (263–265, 280–282), and `set_like` (305–310); reads in `require_profile`, `load_post`, `following`, and `latest` (86–109).
- Evidence: no `extend_ttl` call exists in the contract. Every profile, handle, post, following list, reaction, and `Latest` entry is persistent, but the source contains no maintenance entry point or TTL extension logic.
- Impact: after the active TTL expires, an entry may be archived. Profile resolution, handle resolution, post reads, or timeline pagination can return missing data or fail. `timeline` is especially sensitive because it calls `load_post` for every ID and returns `PostNotFound` on a missing entry instead of skipping/restoring it.
- Reproduction: the repository’s `docs/PROTOCOL.md` explicitly records that persistent entries have finite TTLs and that this skeleton has no TTL maintenance process. The official Stellar storage guidance states that persistent entries can archive and autonomous contracts should extend shared state; the test environment documents finite persistent-entry lifetimes. See [Stellar: keep contract data alive](https://developers.stellar.org/docs/build/guides/archival/keep-data-alive), [persistent storage](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/persisting-data), and [test environment defaults](https://developers.stellar.org/docs/build/guides/testing/test-environment).
- Recommended remediation: before production, operate a funded, monitored TTL extension/restoration process for the contract instance and all relevant persistent keys, or add a permissionless maintenance path after explicit design review. Define recovery behavior for archived posts and verify it on the target network. Do not treat TTL expiry as deletion or privacy protection.
- Status: confirmed limitation, already acknowledged in protocol documentation; not fixed because the request forbids production logic changes.

### F-02 — Timeline availability depends on every historical post entry

- Severity: Low (availability consequence of F-01)
- Affected function/source: `timeline` lines 230–245 and `load_post` lines 93–98.
- Evidence: the bounded loop unconditionally calls `load_post(&env, id)?`; any missing/archived ID aborts the whole page.
- Impact: one unavailable historical entry can prevent newer posts from being returned through the timeline, affecting public and following feeds. This is not an authorization bypass or state corruption issue.
- Reproduction: archive or otherwise remove any `Post(id)` entry in a test ledger, then call `timeline`; the call returns `Error::PostNotFound` at that ID.
- Recommended remediation: choose and document a restoration/archival policy. If missing entries must be tolerated, update the contract or an authoritative indexer to distinguish an archived record from an invalid ID and continue bounded scanning. This requires explicit protocol approval and is outside this review.
- Status: theoretical until an entry expires, then expected behavior from current source.

### F-03 — Contract state grows without a protocol-level retention policy

- Severity: Informational (accepted MVP limitation)
- Affected functions/source: `register`, `publish`, `follow`, and `set_like`; `Key` variants lines 58–67.
- Evidence: posts, profiles, handle mappings, relationship vectors, and per-owner/per-post reactions are written to persistent storage. Posts and handles are never deleted; each published post adds a new key. Following lists are bounded at 100 and timeline pages at 10, but total post/reaction/profile key count is not bounded.
- Impact: long-term storage rent and transaction resource costs can rise. Soroban transactions are metered across CPU, memory, ledger entries, bytes, and events; a transaction over a resource limit fails. See [Stellar resource limits](https://developers.stellar.org/docs/build/guides/fees/resource-limits).
- Recommended remediation: retain the MVP’s explicit bounds, monitor state/rent and resource footprints, and define a future archival/indexing strategy. Do not remove historical records without a separately approved protocol semantics.
- Status: accepted MVP trade-off, not a demonstrated exploit.

### F-04 — Whitespace-only posts are accepted by the contract

- Severity: Low (input-quality issue)
- Affected function/source: `publish`, lines 180–181.
- Evidence: the contract rejects only `body.is_empty()` and length over 280 bytes; it does not reject a nonempty string containing only whitespace.
- Impact: callers can publish visually empty posts, consuming storage and timeline space. This does not grant unauthorized access or corrupt ownership state.
- Recommended remediation: if the protocol requires rejection, add an explicitly approved contract rule. Until then, clients may reject blank-only input while treating the chain as authoritative.
- Status: confirmed behavior; protocol documentation already tells clients to prevent blank-only posts.

## Authorization review

All state-changing methods call `require_auth` for the account whose state they mutate: `register`, `update_bio`, `publish`, `retract`, `follow`, `unfollow`, and `set_like`. `retract` additionally compares the stored author with the caller (lines 212–215). `follow` requires both owner and target profiles, rejects self-follow, and mutates only the owner’s list. `set_like` requires the liker’s profile and loads the target post before changing only the `(owner, post_id)` key. No admin, pause, ban, upgrade, or privileged edit entry point is present.

The official authorization model confirms that `require_auth` causes the Soroban host to enforce authorization for the address in the invocation context: [Stellar authorization](https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization). The existing regression test `mutations_require_owner_authorization` and the added boundary test cover forged/unauthorized mutation attempts.

## State-integrity review

- Handle uniqueness is enforced by both `Profile(owner)` and `Handle(handle)` keys; handles are immutable because there is no handle-update method.
- Handles are 3–24 bytes, ASCII lowercase/digits/underscore, and must begin with a lowercase letter.
- Bio and post limits are byte limits (`String::len()`), matching protocol documentation.
- Post IDs use checked `u64` increment and return `Overflow` rather than wrapping.
- Replies must reference an existing post and cannot target a retracted post.
- Retraction is author-only, idempotent in effect, clears active body text, and retains the record/ID/retraction marker.
- Follow/unfollow prevents self-follow and duplicate additions; following is capped at 100.
- Likes are independently keyed by owner and post ID, require owner authorization/profile, and reject new likes on retracted posts. There are no aggregate counts to desynchronize.
- Timeline cursors are exclusive and page size is limited to 1–10.

## Privacy and architecture

The contract stores public handles, optional bios, public post text, timestamps, relationships, reaction presence, and wallet addresses on-chain. This is pseudonymous, not guaranteed anonymous; public posts and blockchain history remain observable. Retraction does not erase historical ledger copies. These properties are accurately described in `docs/PRODUCT_PHILOSOPHY.md` and `docs/PROTOCOL.md`.

There is no privileged role or upgrade mechanism in the reviewed source. Deployment instructions in `README.md` build `target/wasm32v1-none/release/freeo_social.wasm` and deploy it with the Stellar CLI. A deployed WASM hash and an independently retrieved on-chain artifact were not available in the repository, so source-to-deployed-WASM equivalence could not be verified in this review. The deployed contract ID, if used operationally, should be recorded alongside the exact source commit, WASM SHA-256, network, and deployment transaction.

## Regression validation

Added two deterministic tests in `contracts/social/src/test.rs` covering:

- unauthorized author/owner boundaries, non-ASCII handle rejection, bio byte limits, retracted-post like rejection, and retraction ownership;
- invalid timeline page sizes, self-follow prevention, and unregistered follow targets.

Actual commands and results:

- `cargo fmt --all -- --check` — passed.
- `cargo test --workspace` — passed: 6 tests, 0 failed; doc-tests: 0 tests, passed.
- `cargo build --release --target wasm32v1-none -p freeo-social` — passed, exit code 0; artifact path `target/wasm32v1-none/release/freeo_social.wasm`.

No production contract source, deployment, or live transaction was changed by this review. This document and the regression test additions are the only review outputs.

## Frontend and transaction-infrastructure review — 2026-12-21

### FE-01 — Duplicate mutation lock was scoped to service instances

- Severity: Medium (confirmed, fixed)
- Affected code: `frontend/src/lib/stellar/transaction.ts`.
- Evidence: `busy` was an instance field while UI controls construct separate `TransactionService` instances. Two controls could therefore pass the duplicate-submission guard concurrently.
- Remediation: replaced the instance-local flag with a module-level in-flight lock. Added a regression test using two service instances.

### FE-02 — Signed transaction source was not verified

- Severity: High (confirmed integrity gap, fixed)
- Affected code: `frontend/src/lib/stellar/transaction.ts`.
- Evidence: after wallet signing, the service decoded the transaction and submitted it without checking that its source account matched the account supplied by the caller.
- Impact: account switching or a wallet response inconsistent with the requested account could submit a transaction from a different source than the UI believed it was authorizing.
- Remediation: decoded signed transactions are now checked before submission; a source mismatch fails locally and is never sent to RPC.

### FE-03 — Wallet watcher could report connected on a changed network

- Severity: Medium (confirmed state-validation gap, fixed)
- Affected code: `frontend/src/providers/wallet-provider.tsx`.
- Evidence: wallet-change callbacks previously set `status` to `connected` whenever an address existed, without validating the changed network.
- Remediation: watcher updates now require the configured Testnet network and otherwise expose an error state. The initial wallet check also reports a wrong-network state instead of silently retaining an invalid connection.

### Reviewed controls and residual risks

- Transaction network passphrase is checked before account fetch, simulation, signing, and submission; contract arguments are built from typed `ContractArg` values rather than interpolated strings.
- Confirmation-unavailable results are surfaced with the transaction hash; the service does not automatically retry or resubmit, which avoids duplicate writes but requires user/operator lookup before retrying.
- Wallet-specific profile/reaction caches are keyed by address; preference storage is scoped by network, contract, and account/visitor. Account-change effects should continue to be tested in browser sessions because the provider and cache consumers are separate React effects.
- User-generated post text is rendered as React text with `whitespace-pre-wrap`/wrapping; no `dangerouslySetInnerHTML` usage was found. External transaction links are generated from a fixed `stellar.expert` origin with encoded hashes and use `target="_blank"` plus `rel="noreferrer"`. The wallet-install link is a fixed Varial origin.
- Preference import is size-limited, JSON-parsed, schema/version checked, normalized, and never includes wallet credentials. Export contains only preference fields. Malformed values are rejected or normalized to safe defaults; no secrets are read from `NEXT_PUBLIC_*` configuration.
- No live transaction was submitted. Dependency vulnerability scanning was not run because the repository has no configured audit script and external registry access was not used in this review; `package.json` pins the relevant Stellar SDK and wallet packages by semver ranges. Run `pnpm audit` in a network-enabled environment before release.

### Frontend validation

- `pnpm typecheck` — passed.
- `pnpm lint` — passed.
- `pnpm test` — passed: 6 files, 21 tests, 0 failures.
- `pnpm build` — passed with exit code 0; Next.js production build completed and generated all 15 routes.

Modified frontend files: `frontend/src/lib/stellar/transaction.ts`, `frontend/src/lib/stellar/transaction.test.ts`, and `frontend/src/providers/wallet-provider.tsx`. No contract logic, deployment, or live transaction was changed.

## Follow-up security checks — 2026-12-21

### Dependency audit

The authoritative frontend package manager is pnpm: `frontend/pnpm-lock.yaml` is lockfile version 9 and the project scripts are run with pnpm. `frontend/package-lock.json` also exists, but it is not the lockfile used for this review and should not be treated as authoritative until the project standardizes on one lockfile.

Registry-enabled `pnpm audit --json` reported 26 advisories across 383 installed dependency entries: 4 critical, 9 high, 13 moderate, and 1 low. The findings separate into:

- Production dependency paths: PostCSS nested under Next, TOML under `@stellar/stellar-sdk`, and semver under the wallet SDKs.
- Development-only paths: Vitest, Vite, esbuild, and related test tooling.

The production findings are real installed-version findings, but applicability differs. PostCSS and TOML are build/configuration/parser dependencies rather than code paths that process public post content in the browser. The dev-server and Vitest findings do not ship in the production bundle, but they matter if development tooling is exposed to untrusted networks. No forced upgrade was applied because the affected packages are transitive and broad upgrades could change Next/Stellar SDK behavior without compatibility testing. A dependency maintenance task should update Next/Stellar wallet SDKs and test tooling through normal release-compatible upgrades, then rerun the audit. The exact audit output was obtained with registry access and should be retained with release records.

### FE-04 — Prepared and signed transaction body integrity

- Severity: High (confirmed integrity gap, fixed)
- Affected code: `frontend/src/lib/stellar/transaction.ts`.
- Evidence: the service previously checked only the decoded signed source account. It did not compare the signed transaction body with the prepared transaction.
- Remediation: the service now computes the prepared transaction body hash and compares it with the decoded signed transaction hash before submission. Since the hash covers the transaction body, this verifies the source account, network-specific decoding context, contract invocation, arguments, sequence, fee, timeout and other transaction bounds. A mismatch is rejected locally.
- Regression coverage: altered signed-body hash test; `server.sendTransaction` is asserted not to run.

### Wallet switching and concurrency residual risks

- The module-level lock prevents duplicate submissions across `TransactionService` instances in one browser JavaScript context.
- It does not coordinate across browser tabs or windows. Cross-tab duplicate prevention remains an outstanding risk and would require a carefully designed `BroadcastChannel`/storage lease with crash expiry; it was not introduced in this MVP review.
- Network passphrase is checked at transaction start and the signed envelope is decoded using that passphrase. The wallet provider invalidates connected state when its watcher reports a different network.
- A wallet account switch after preparation but before signing is not silently accepted: the returned signed envelope must still match the requested source and body hash. A changed account that signs the same body is rejected.
- Confirmation `NOT_FOUND` remains a non-resubmitting uncertain state. The user must inspect the hash or retry deliberately; automatic resubmission is not performed.
- Concurrent transactions are serialized within the tab. Sequence conflicts from other tabs, devices, or external clients remain possible and are surfaced as transaction failures rather than retried automatically.

### Follow-up validation

- `pnpm audit --json` — completed with registry access; non-zero exit because advisories remain.
- `pnpm typecheck` — passed.
- `pnpm lint` — passed.
- `pnpm test` — passed: 6 files, 22 tests, 0 failures.
- `pnpm build` — passed, exit code 0; all 15 routes generated.
- `cargo fmt --all -- --check` — passed.
- `cargo test --workspace` — passed: 6 tests, 0 failures.
- `cargo build --release --target wasm32v1-none -p freeo-social` — passed, exit code 0.

The contract review remains complete as an internal review only; no independent professional audit is claimed. No contract logic, deployment, or live transaction was changed.

## Phase 6D dependency remediation — 2026-12-22

The supplied 27-advisory full report and 11-advisory production report were remediated with targeted pnpm workspace overrides and a compatible Vitest update. Fresh `pnpm audit --prod` passed with zero advisories. Fresh full `pnpm audit` retains three moderate development-only Vitest/`@vitest/mocker` advisories; these are not suppressed and are documented in `docs/DEPENDENCY_SECURITY.md`. Frozen install, TypeScript, ESLint, Vitest (24 tests), and production build all passed with exit code 0. No contract or live transaction was changed.

## Dependency remediation follow-up — 2026-12-22

The supplied `/tmp/freeo-audit.json` and `/tmp/freeo-production-audit.json` reports were mapped against `frontend/pnpm-lock.yaml`.

- Production chains were `next -> postcss@8.4.31`, `@stellar/stellar-sdk@14.6.1 -> toml@3.0.0`, and wallet SDKs -> `semver` (`7.7.1`/`7.8.4`).
- Development chains were `vitest@2.1.9 -> vite@5.4.21 -> esbuild@0.21.5`, plus `tinypool` and `@vitest/mocker`.
- Targeted remediation added workspace overrides for `postcss@8.5.35`, `toml@5.0.1`, `semver@7.8.6`, and `tinypool@2.1.2`.
- Vitest was updated to the minimum compatible patched line `3.2.7` (the requested `4.x` line was incompatible with this project’s existing Next.js JSX-preserve test transform).

Fresh registry-enabled results after remediation:

- `pnpm audit --prod` — passed with exit code 0; 0 info, low, moderate, high, or critical advisories.
- `pnpm audit` — exit code 1 with 3 remaining moderate development-only advisories for Vitest 3.2.7 and `@vitest/mocker` 3.2.7. These do not ship in the production bundle, but remain open until the test transform can be upgraded to the patched Vitest 4.1.11/4.1.12 line without breaking the existing suite.

Validation after the dependency changes:

- `pnpm install --frozen-lockfile` — passed.
- TypeScript — passed.
- ESLint — passed, with the pre-existing Next.js plugin detection warning.
- Vitest — passed: 7 files, 24 tests.
- Production build — passed, exit code 0; 15 routes generated.

No smart-contract logic, deployment, or live transaction was changed.

## Dependency security closure — 2026-12-26

Using pnpm and `frontend/pnpm-lock.yaml`, Vitest was upgraded narrowly from `3.2.7` to `4.1.12`; `@vitest/mocker` also resolves to `4.1.12`. Node.js was `v24.22.3`. No unrelated dependency, Stellar SDK or Varial SDK was upgraded.

Actual network-enabled results: `pnpm --dir frontend install --frozen-lockfile` exited 0; `pnpm --dir frontend audit --prod` exited 0 with no known vulnerabilities; full `pnpm --dir frontend audit` exited 0 with no known vulnerabilities. The supplied GHSA-82fw-gwwq-j7x9 and GHSA-qxg6-89mg-rqv8 findings are addressed by the patched Vitest/mocker line.

## Wallet regression stabilization — 2026-12-21

- Mutation controls now use the restored provider profile state for follow/unfollow and bio updates rather than treating an address alone as an authorized registered session.
- Wallet restoration now rejects stale profile responses after account changes through a request generation guard.
- The shared readiness predicate requires a non-null address, `connected` status, completed profile loading, and a registered profile. Wrong-network, initializing, idle, and cleared sessions are not mutation-ready.
- Added deterministic regression coverage for initialization, wrong network, missing profile, profile loading, connected registered state, and intentional disconnection.

Validation: `pnpm typecheck` passed; `pnpm lint` passed; `pnpm test` passed with 7 files and 24 tests; `pnpm build` passed with exit code 0 and 15 generated routes. No contract changes or live transactions were made.

The Phase 6C performance measurements and bounded-cache changes are documented in [docs/PERFORMANCE_REVIEW.md](PERFORMANCE_REVIEW.md).

## Phase 6E storage lifecycle management — 2026-12-22

The permissionless maintenance utility is implemented at `scripts/storage-maintenance`. It defaults to inspection/dry-run, requires an explicit source account and `CONFIRM_MAINTENANCE=YES` for submission, and enforces bounded batches. Deterministic safety tests passed. The utility does not add privileged contract logic or claim that all persistent keys can be enumerated.

The installed Stellar CLI is 30.1.0. A read-only Testnet inspection of the deployed contract was attempted with the public Soroban endpoint but returned `client error (Connect)` in this environment. TTL values and entry availability therefore remain unverified here and must be checked from a network-enabled operator environment before deployment. No live maintenance transaction was submitted.

## Phase 7A storage maintenance closure — 2026-12-22

Operator-provided live evidence confirms direct CLI maintenance: contract `CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P`, WASM hash `26a6e99535de2c650a09941450b85e8b02075abb87060f2359a85e74d7258eb3`, transaction `b913ce0f2efb239349d479336af5da6e8640d6c8ed07502da1c40165a5e439ad`. Instance live-until `9488961`, WASM `9488964`, persistent data `9489360`; 15 candidate keys, 14 extended, Alice's Following key missing, and zero post-extension verification failures. Approximate remaining TTL was 180 days. This is operator evidence and not a fresh independent RPC fetch in this environment.
