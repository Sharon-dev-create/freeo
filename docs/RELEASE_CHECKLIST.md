# Freeo Release Readiness Checklist

## RC1 status — 2026-12-25

See [audit/FINAL-RELEASE-DECISION.md](../audit/FINAL-RELEASE-DECISION.md) and [audit/FINAL-RELEASE-READINESS-AUDIT.md](../audit/FINAL-RELEASE-READINESS-AUDIT.md) for the current evidence-based decision. Local Rust/frontend validation passed at RC1, but a fresh registry audit and live Vercel/Testnet verification were blocked by DNS/network availability. Therefore this checklist remains **CONDITIONAL GO for a controlled Testnet demonstration** and **NO-GO for unconditional public Testnet deployment** until those checks are completed.

RC1 remediation status: the 39-test/40-test discrepancy was investigated with no meaningful coverage loss identified. Appreciation execution now uses Web Locks across supported same-origin tabs, with a documented fallback and no exactly-once claim.

Dependency security was remediated on 2026-12-26: Vitest `4.1.12` and `@vitest/mocker@4.1.12` are locked. Frozen install, production audit and full audit all exited 0 with no known vulnerabilities.

Date: 2026-12-21  
Recommendation: **NO-GO for public Testnet deployment until the blockers below are resolved or explicitly accepted.**

## Completed checks

- [x] Rust formatting: `cargo fmt --all -- --check` passed, exit code 0.
- [x] Rust tests: `cargo test --workspace` passed, 6 tests and 0 failures; doc-tests passed with 0 tests.
- [x] Frontend TypeScript: `pnpm --dir frontend typecheck` passed, exit code 0.
- [x] Frontend ESLint: `pnpm --dir frontend lint` passed, exit code 0.
- [x] Frontend Vitest: `pnpm --dir frontend test` passed, 7 files and 24 tests.
- [x] Production build: `pnpm --dir frontend build` passed, exit code 0; 15 routes generated.
- [x] Contract authorization and state-integrity review documented in `docs/SECURITY_REVIEW.md`.
- [x] Signed transaction source, network decoding context, and prepared/signed transaction body hash are checked before submission.
- [x] Wallet network validation and stale account/profile response protection are implemented.
- [x] Public configuration defaults target Stellar Testnet and the recorded Freeo contract ID.
- [x] No tracked `.env` files, private keys, seed phrases, or wallet credentials were found. `frontend/.env.local` is ignored.
- [x] Development build output and `node_modules` are ignored.
- [x] Preview route is a development component preview and is not a production fixture fallback; verify deployment policy before exposing it publicly.

## Vercel deployment preparation

Use `frontend/` as the Vercel project root.

- Framework preset: **Next.js**
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm build`
- Node/package manager: use the repository’s pnpm lockfile, `frontend/pnpm-lock.yaml` (lockfile version 9).
- Required environment variables:

  - `NEXT_PUBLIC_STELLAR_NETWORK=testnet`
  - `NEXT_PUBLIC_STELLAR_RPC_URL=https://soroban-testnet.stellar.org`
  - `NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE=Test SDF Network ; September 2015`
  - `NEXT_PUBLIC_FREEO_CONTRACT_ID=CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P`
  - `NEXT_PUBLIC_STELLAR_READ_SOURCE_ACCOUNT=<funded public Testnet address>`

  The read source account is public and must never be accompanied by a secret key or seed phrase.

- Expected routes: `/welcome`, `/square`, `/discover`, `/activity`, `/bookmarks`, `/composer`, `/onboarding`, `/profile`, `/profile/[handle]`, `/post/[id]`, `/settings`, and `/preview`.
- Post-deployment verification: confirm `/welcome` and `/square` load, public contract reads return real data, `/composer` remains blocked without a registered Testnet wallet, wrong-network state blocks mutations, profile restoration works after refresh, and no browser console/runtime errors occur.

## Outstanding blockers and risks

### Dependency remediation status

Production dependency audit is clean after targeted overrides: `pnpm audit --prod` passed with exit code 0 and zero advisories. Full `pnpm audit` retains three moderate development-only Vitest/`@vitest/mocker` advisories because the patched Vitest 4 line is incompatible with the current JSX-preserve test transform. See `docs/DEPENDENCY_SECURITY.md`.

### Blocker R-01 — Contract TTL maintenance

Severity: Medium. Contract persistent entries are not extended/restored by the contract. Profiles, handles, posts, relationships, reactions, and the latest-post key can archive after TTL expiry. A funded and monitored operational TTL extension/restoration process is required for a durable deployment. Details are in `docs/SECURITY_REVIEW.md` finding F-01.

Phase 6E is closed operationally based on supplied live evidence: direct CLI maintenance transaction `b913ce0f2efb239349d479336af5da6e8640d6c8ed07502da1c40165a5e439ad`; instance `9488961`, WASM `9488964`, persistent data `9489360`; 15 candidate keys, 14 extended, Alice's Following key missing, and zero verification failures. The wrapper passed deterministic/dry-run tests. Limited discovery coverage, daily inspection, funded manual maintenance and Testnet reset risk remain documented limitations.

### Blocker R-02 — Dependency advisories

Severity: High/Critical operational risk. The last completed registry-enabled `pnpm audit --json` reported 26 advisories: 4 critical, 9 high, 13 moderate, and 1 low. Findings include production dependency paths through PostCSS, TOML, and semver, plus development-only Vitest/Vite/esbuild findings. No blind upgrades were applied. The current audit command could not complete again in this environment because the registry permission review timed out. Re-run `pnpm audit --json` in CI or a network-enabled release environment and update dependencies through compatibility-tested changes.

### Blocker R-03 — Live Testnet reachability and deployment identity

Severity: Medium. DNS resolution for both `horizon-testnet.stellar.org` and `soroban-testnet.stellar.org` failed in this environment, so the configured public read source account and contract accessibility could not be live-verified here. The repository also lacks a recorded deployed WASM hash/source commit/deployment transaction proving that the deployed contract matches the audited source. Verify these externally before release.

### Accepted limitations

- Browser-local preference/cache state is not synchronized across tabs or devices.
- Following feeds, profile history, and conversations rely on bounded client-side timeline scans.
- Transaction uncertainty does not auto-resubmit; operators/users must inspect the transaction hash.
- Public on-chain data is pseudonymous and observable, not guaranteed anonymous.
- This is an internal engineering review, not an independent professional security audit.

## Repository hygiene

The worktree contains pre-existing user changes and generated `frontend/tsconfig.tsbuildinfo`; no cleanup or deletion was performed. Existing approved screenshots and verification documentation were preserved. No commit or push was made.
