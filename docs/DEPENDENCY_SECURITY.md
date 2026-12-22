# Freeo Dependency Security Remediation

Date: 2026-12-22

## Before state

The supplied `/tmp/freeo-audit.json` reported 27 advisories: 4 critical, 9 high, 13 moderate, and 1 low. The supplied production report `/tmp/freeo-production-audit.json` reported 11 advisories: 8 high and 3 moderate.

The authoritative package manager is pnpm and the authoritative lockfile is `frontend/pnpm-lock.yaml`. Findings mapped to these chains:

- Production: `next -> postcss@8.4.31`; `@stellar/stellar-sdk@14.6.1 -> toml@3.0.0`; `@stellar/freighter-api`/`@stellar/varial-sdk` -> vulnerable semver versions.
- Development: `vitest@2.1.9 -> vite@5.4.21 -> esbuild@0.21.5`, `tinypool@1.1.1`, and `@vitest/mocker`.

## Remediation

Targeted workspace overrides were added in `frontend/pnpm-workspace.yaml`:

| Package | Remediated version | Reason |
|---|---:|---|
| postcss | 8.5.35 | patched Next.js transitive PostCSS findings |
| toml | 5.0.1 | patched parser recursion, prototype pollution and DoS findings in Stellar SDK chain |
| semver | 7.8.6 | patched ReDoS in wallet SDK chains |
| tinypool | 2.1.2 | patched development worker prototype-pollution/RCE findings |

Vitest was upgraded from 2.1.9 to 3.2.7, the minimum compatible patched line for the critical Vitest tooling findings. Vitest 4.1.x was tested conceptually but was not selected because it broke the existing Next.js `jsx: preserve` test transform. No Stellar SDK, Varial SDK, Next.js runtime, contract, or UI architecture was changed.

## After state

Fresh registry-enabled audits after the lockfile update:

- `pnpm audit --prod` — exit code 0; 0 advisories across all severities.
- `pnpm audit` — exit code 1; 3 moderate development-only advisories remain for Vitest 3.2.7 and `@vitest/mocker` 3.2.7, whose patched versions require Vitest 4.1.11/4.1.12. They are not included in the production bundle and do not affect wallet, XDR, RPC, or runtime application code.

These remaining advisories are not suppressed. They remain explicitly documented because the compatible test-tooling upgrade requires a separate JSX/Vitest migration decision.

## Validation

- `pnpm install --frozen-lockfile` — passed, exit code 0.
- `pnpm audit` — exit code 1, with only the 3 documented dev advisories.
- `pnpm audit --prod` — passed, exit code 0.
- `pnpm exec tsc --noEmit` — passed, exit code 0.
- `pnpm exec eslint .` — passed, exit code 0.
- `pnpm exec vitest run` — passed, exit code 0; 7 files, 24 tests.
- `pnpm build` — passed, exit code 0; 15 routes generated.

## Recommendation

**Production dependency security: GO.** The production audit is clean.  
**Overall dependency security: CONDITIONAL GO.** Development-only moderate findings remain and should be addressed before exposing test tooling to untrusted networks. They do not block the production Next.js bundle based on the clean `pnpm audit --prod` result.
