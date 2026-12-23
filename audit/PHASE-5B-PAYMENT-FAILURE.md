# Phase 5B — Live Appreciation Payment Failure Investigation

## Reproduction

The reported `/post/1` payment from `@topgee` to `@bob` for 2 XLM displayed
`The Stellar request could not be completed.` No live transaction was submitted
by this investigation.

## Confirmed root cause

The payment implementation constructed a classic Stellar `Operation.payment`
but submitted it through the Soroban RPC server in `payment.ts` using
`sendTransaction` and Soroban transaction polling. Soroban RPC is used correctly
for Freeo contract simulation/read calls, but native classic payments require
Horizon account loading, fee retrieval, transaction submission and transaction
lookup. The generic `friendlyStellarError` mapping then hid the transport/API
failure behind the observed message.

## Fix

`AppreciationService` now uses:

- Soroban RPC indirectly through `getProfile` for authoritative Freeo profile resolution.
- Horizon Testnet for `loadAccount`, `fetchBaseFee`, `submitTransaction` and transaction lookup.
- The configured `NEXT_PUBLIC_STELLAR_HORIZON_URL`, defaulting to
  `https://horizon-testnet.stellar.org`.

Varial's installed SDK exposes `signTransaction(transactionXdr, options)` and
returns `signedTxXdr`, `signerAddress` and optional `error`; this matches the
existing integration. Classic payment signing is supported by the installed
SDK. No Soroban contract authorization is used for appreciation payments.

## Preserved protections

- Contract-backed recipient profile and owner revalidation.
- Valid classic Stellar address and self-payment checks.
- Sender and recipient account loading.
- Dynamic Horizon base fee.
- Integer stroop arithmetic.
- Explicit Varial approval.
- Signed transaction hash and signer checks.
- Duplicate in-flight protection.
- Confirmed-only success.
- Hash-preserving uncertain confirmation state.

## Validation

- `pnpm --dir frontend exec tsc --noEmit` — exit 0.
- `pnpm --dir frontend exec eslint .` — exit 0.
- `pnpm --dir frontend exec vitest run` — exit 0; 10 files, 36 tests passed.
- `pnpm --dir frontend build` — exit 0.
- `git diff --check` — exit 0.

The tests are mocked/deterministic. No live Testnet payment was submitted.

## Remaining limitations

The existing payment tests cover arithmetic and recipient safety but do not yet
construct every mutated signed XDR field requested by the Phase 5B brief. A
controlled two-account Testnet retest is still required. The generic error mapper
also remains for unrelated legacy paths; payment-specific stage diagnostics can
be improved further after capturing the next real browser response.

## Manual retest

Set `NEXT_PUBLIC_STELLAR_HORIZON_URL=https://horizon-testnet.stellar.org` in the
Vercel Production environment, redeploy, then use two funded Testnet accounts:

1. Account A owns `@bob` and has a registered profile.
2. Account B connects as `@topgee` and opens `/post/1`.
3. Select Appreciate, confirm `@bob` and the full destination address.
4. Select 2 XLM and explicitly approve Varial.
5. Confirm the UI waits for Horizon confirmation and displays the actual hash.
6. Inspect the hash in Stellar Explorer and compare Account A's balance.
7. Repeat rejection, wrong-network, insufficient-funds and duplicate-click tests.

Verdict: **ready for controlled Testnet retesting**, not live payment approval or
public financial release approval.

## Targeted production diagnostics

The reported CSP `eval()` warning is not used by the payment code; no
`unsafe-eval` relaxation was added. Set
`NEXT_PUBLIC_FREEO_PAYMENT_DIAGNOSTICS=true` only on a temporary diagnostic
deployment. The service then emits stage names and safe error class/messages for
recipient lookup, account lookup, fee retrieval, construction, signing and
submission. It never logs private keys, wallet credentials or signed XDR.
