# Freeo RC1 Final Remediation Plan

No implementation changes are authorized by the RC1 audit brief. This plan prioritizes evidence and approval before any remediation.

## RC1 remediation completed

- Test-count discrepancy investigated: no meaningful test was lost; current coverage is 39 tests across 11 files.
- Appreciation payments now use a same-origin Web Lock keyed by network and sender where supported, with the existing in-tab lock as fallback. This is not exactly-once payment protection across devices or browser profiles.
- Vitest was upgraded to `4.1.12`; `@vitest/mocker` resolves to `4.1.12`, and both pnpm audits now pass with no known vulnerabilities.

## Phase 1 — Release evidence (must-fix)

1. Run `pnpm --dir frontend audit --prod --json` and full `pnpm audit --json` on CI/network-enabled host; resolve or explicitly accept applicable advisories. The RC1 retry was blocked by DNS.
2. Verify Vercel production variables and public `/square` reads without a wallet.
3. Record deployed source commit, contract ID, WASM hash, RPC/Horizon responses and browser console result.

Likely files: `docs/SECURITY_REVIEW.md`, `docs/RELEASE_CHECKLIST.md`, `audit/FINAL-RELEASE-DECISION.md`. Acceptance: fresh evidence attached and no unexplained production advisory or RPC mismatch.

## Phase 2 — Controlled demonstration

Run the live checklist with a fresh Chrome/Varial profile, then repeat the critical disconnected/public-browse paths on mobile and desktop. Acceptance: every required item is marked Verified, Failed, Not tested or Blocked with evidence; no live transaction is treated as successful before confirmation.

## Phase 3 — Operational acceptance

Confirm daily TTL inspection, funded maintenance operator procedure, inventory coverage and Testnet reset limitations. Acceptance: operator can inspect and dry-run without secrets, and a funded maintainer can execute only after explicit authorization.

## Optional post-hackathon work

Independent indexing, cross-tab mutation coordination, broader historical scans, contract behavior for missing archived timeline entries, third-party security review, and stronger proof/verification tooling.

