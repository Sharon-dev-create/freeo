# Freeo Final Release-Readiness Audit (RC1)

Date: 2026-12-25  
Audited commit: `c7e3fab22fc74228ccb7238e60e835dab5a8ba85c`  
Branch: `main`  
Working tree at audit start: clean (`main...origin/main`)

This is an internal engineering and hackathon-readiness review, not an independent professional security audit. No source code, contract, dependency, deployment, or transaction was changed during this audit.

## Executive verdict

**CONDITIONAL GO for a controlled Stellar Testnet demonstration.** The contract and frontend validation suites pass, wallet mutation guards and appreciation integrity checks are present, and the product can be demonstrated with a prepared Testnet environment. **NO-GO for an unconditional public Testnet release** until a network-enabled dependency audit, live production configuration/read verification, and the documented TTL operating process are independently confirmed. **NO-GO for Mainnet.**

The most important unresolved evidence gap is environmental: this audit could not resolve the npm registry or Stellar RPC DNS, so current dependency advisories and live deployment identity/readability were not freshly verified.

Dependency status was subsequently verified on 2026-12-26 from a network-enabled terminal: Vitest and `@vitest/mocker` now resolve to `4.1.12`; both pnpm audits returned exit 0 with no known vulnerabilities.

## RC1 remediation update — 2026-12-25

The historical 40-test claim was checked against the current tree and Git history. No missing test file or deleted meaningful assertion could be identified. The current suite contains 39 tests across 11 files; the appreciation memo work consolidated three older decimal-format assertions into two broader tests covering canonical base36, malformed input, full-u64 boundaries and the 28-byte limit. No meaningful security or functional coverage loss was found.

Appreciation execution now requests a Web Lock named by network and sender when `navigator.locks` is available. The existing module-level lock remains in place for same-tab/service-instance protection and as the fallback for unsupported browsers. Lock rejection never resubmits a transaction, and uncertain confirmation remains non-resubmitting. This is coordination, not an exactly-once guarantee across devices, browser profiles or external Stellar clients.

## Scope and architecture

The Soroban contract in `contracts/social/src/lib.rs` owns profiles, immutable handle mappings, posts/replies, following vectors, per-owner likes, and the latest post ID. The Next.js client in `frontend/` performs public Soroban reads, uses Varial for explicit authorized mutations, uses Horizon for native XLM appreciation, and stores bookmarks/mutes/blocks/filters locally.

## Verified capabilities

- Contract authorization covers registration, bio updates, publishing, retraction, follow/unfollow and likes through `require_auth`; retraction also checks stored authorship.
- Handles are unique and immutable; post IDs use checked `u64` increment; page sizes and following lists are bounded.
- Public browsing does not require a wallet. Wallet mutation readiness requires connected state, exact Testnet passphrase, completed profile restoration and a registered profile.
- Transaction service checks the prepared/signed body hash and source account before submission, has a tab-local duplicate lock, and surfaces uncertain confirmation without auto-resubmission.
- Native XLM appreciation uses Horizon, exact stroop conversion, recipient/profile validation, fixed explorer origin, optional post memo, and confirmed-payment success UI.
- Post appreciation memos use canonical lowercase base36 and exact `BigInt` arithmetic for the full unsigned `u64` range; current tests cover minimum, maximum and representative values.
- User text is rendered as React text; no `dangerouslySetInnerHTML` was found. External transaction links are fixed-origin links with encoded hashes and `rel="noreferrer"`.
- Local preferences are scoped to visitor/account/network/contract and do not export credentials.

## Findings

### RC1-P1-01 — Fresh dependency audit unavailable

- Severity: **P1 High**; blocks unconditional release, not a demonstrated production exploit.
- Evidence: `pnpm --dir frontend audit --prod --json` and full `pnpm audit --json` both failed with `ERR_PNPM_AUDIT_BAD_RESPONSE` because `registry.npmjs.org` DNS could not be resolved. Historical docs report a clean production audit after targeted remediation but that is not a current audit result.
- Impact: current advisory status cannot be independently established from this checkout/environment.
- Remediation: run both commands from CI or a network-enabled release host, retain JSON output, investigate every production advisory, and update `docs/SECURITY_REVIEW.md`.
- Effort: small, operational. Blocks public release until completed.

### RC1-P1-02 — Live deployment and Testnet read identity not freshly verified

- Severity: **P1 High** reliability/reproducibility blocker.
- Evidence: the configured values are in `frontend/src/lib/stellar/config.ts` and `frontend/.env.example`; this audit did not successfully resolve Soroban/Horizon endpoints. Local source-to-deployed commit/WASM equivalence and the public read account were not independently fetched.
- Impact: a passing local build does not prove `https://freeo.vercel.app` is using the intended contract, RPC, passphrase, or read source.
- Remediation: from a network-enabled host, verify `/welcome` and `/square` without a wallet, capture browser network/RPC responses, verify the read account and contract, and record deployment commit/WASM hash.
- Effort: small, operational. Blocks public release evidence.

### RC1-P2-01 — Persistent storage requires external TTL maintenance

- Severity: **P2 Medium**, confirmed operational limitation.
- Evidence: all contract writes use persistent storage and `lib.rs` contains no `extend_ttl` call. The accepted maintenance process and operator evidence are documented in `docs/STORAGE_MAINTENANCE.md` and `docs/SECURITY_REVIEW.md`.
- Impact: profiles, handles, posts, relationships, likes, `Latest`, instance and WASM can archive when TTL expires; timeline reads can fail on missing historical posts.
- Remediation: monitor and fund permissionless extension/restoration from an independent operator; inspect daily and retain the generated key inventory. This does not guarantee indefinite availability or survive a Testnet reset.
- Effort: ongoing operations. Does not block a controlled demo if explicitly accepted.

### RC1-P2-02 — Bounded client-side history scans are incomplete at scale

- Severity: **P2 Medium**, accepted MVP limitation.
- Evidence: following feeds and conversations derive from bounded timeline scans; appreciation counts scan bounded Horizon transaction pages and mark incomplete/unavailable states.
- Impact: older authors/replies/appreciations may not appear, and incomplete data must not be interpreted as zero.
- Remediation: retain honest incomplete states; consider independently operated indexing after the hackathon.

### RC1-P2-03 — Duplicate mutation protection is browser-context scoped

- Severity: **P2 Medium**, residual risk.
- Evidence: `frontend/src/lib/stellar/transaction.ts` uses a module-level in-flight lock. It serializes service instances in one tab, but does not coordinate separate tabs/devices or external clients.
- Impact: a user can still initiate competing transactions outside the tab lock; sequence conflicts are surfaced as failures and are not automatically retried.
- Remediation: keep deliberate no-auto-resubmit behavior; if cross-tab coordination is later added, use an expiring lease with careful crash recovery.

### RC1-P3-01 — Preview route remains part of the route table

- Severity: **P3 Low**.
- Evidence: `frontend/src/app/preview/page.tsx` calls `notFound()` in production, but the production build still reports `/preview` as a generated route.
- Impact: it is not a data fixture fallback, but deployment policy should decide whether the route should be excluded or access-restricted.
- Remediation: verify deployed production behavior and remove/restrict only if required; do not confuse route generation with public access.

### RC1-P4-01 — No independent professional audit or cryptographic proof layer

- Severity: **P4 Post-hackathon improvement**.
- Evidence: the repository provides internal tests and an independent RPC reader/verification interface, not a formal third-party audit or cryptographic proof system.
- Impact: judges/operators must rely on source, RPC and transaction explorer evidence.
- Remediation: obtain an independent review and/or stronger verification tooling if product scope requires it.

## Product, privacy and decentralization assessment

Identity, profiles, posts, replies, follows and likes are **on-chain**. Appreciation payments are **hybrid**: direct native XLM transactions are on-chain, while post attribution/counting depends on memo parsing and Horizon availability. Bookmarks, mutes, blocks, keyword filters and feed/view preferences are **client-local**. Discovery and following feeds are **hybrid**, depending on client scans plus Stellar RPC. Vercel hosts the UI; it is not the source of protocol truth.

Freeo is pseudonymous, not anonymous. Wallet addresses, public posts, timestamps, relationships, reactions and payment history can be observable and linkable. Retraction removes active contract content but does not erase historical ledger data. Local moderation affects this interface only.

## Automated validation

All commands below ran against this checkout and exited 0 unless noted:

| Command | Result |
|---|---|
| `cargo fmt --all -- --check` | pass |
| `cargo check --workspace --locked` | pass |
| `cargo clippy --workspace --locked -- -D warnings` | pass |
| `cargo test --workspace --locked` | pass, 6 tests |
| `cargo build --release --target wasm32v1-none -p freeo-social` | pass |
| `pnpm --dir frontend exec tsc --noEmit` | pass |
| `pnpm --dir frontend exec eslint .` | pass |
| `pnpm --dir frontend exec vitest run` | pass, 11 files / 39 tests |
| `pnpm --dir frontend build` | pass, exit 0, 15 routes |
| `git diff --check` | pass |
| `pnpm --dir frontend audit --prod` | pass, exit 0, no known vulnerabilities (2026-12-26) |
| `pnpm --dir frontend audit` | pass, exit 0, no known vulnerabilities (2026-12-26) |

## Scorecard (provisional internal assessment)

| Category | Score | Rationale |
|---|---:|---|
| Core functionality | 17/20 | Core social, wallet, publishing, replies, preferences and payments are implemented; live deployment evidence is pending. |
| Security and transaction integrity | 17/20 | Authorization, source/body checks and payment validation are strong; dependency audit and independent review remain open. |
| Innovation and differentiation | 13/15 | Permissionless pseudonymous social graph and verifiable appreciation are differentiated. |
| Stellar integration | 12/15 | Soroban and native XLM paths are real; live deployment/source equivalence and long-term storage operations need evidence. |
| User experience | 8/10 | Strong onboarding and feedback; fresh-device/live browser matrix still needs release evidence. |
| Code quality and testing | 8/10 | 39 frontend and 6 contract tests pass; coverage is meaningful but not comprehensive. |
| Documentation and reproducibility | 4/5 | Extensive protocol, storage and security docs; RC1 docs now add the remaining conditions. |
| Live demonstration readiness | 3/5 | Controlled demo is plausible, but production/RPC and dependency evidence are not current here. |
| **Total** | **82/100** | Internal score only; not an official hackathon score or outcome prediction. |

## Unverified live acceptance items

Fresh-device Varial installation/authorization, browser matrix, live profile registration, publishing, replies, follows, likes, appreciation transactions, post-level count persistence across devices, deployed RPC responses, and production console behavior were not performed in this audit. No live transaction was submitted.

