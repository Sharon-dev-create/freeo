# Phase 4 — Direct Stellar Appreciation Payments

## Architecture

Appreciate uses a direct native XLM `Payment` operation between classic Stellar
accounts. It is separate from the Freeo Soroban contract and has no platform
fee, token, custody layer, public payment counter or post memo. Profile owners
are contract-backed Stellar addresses; the payment service validates the
recipient address and rejects self-payments before construction.

Amounts are parsed into integer stroops without floating point arithmetic.
Varial signs only after the network and source account are checked. The returned
transaction must have the same transaction hash as the prepared transaction;
only then is it submitted. Success is reported only after confirmed execution.

## Implemented

- Appreciate action on active feed post cards.
- Preset amounts of 1, 5 and 10 XLM plus custom amounts.
- Exact decimal validation, seven-decimal precision limit and zero/overflow rejection.
- Explicit wallet approval, duplicate-submission protection and confirmation-unknown state.
- Recipient, network, privacy and Testnet disclosures.
- Explorer link after a transaction hash exists.

## Validation

- `pnpm --dir frontend exec tsc --noEmit` — exit 0.
- `pnpm --dir frontend exec eslint .` — exit 0.
- `pnpm --dir frontend exec vitest run` — exit 0; 10 files, 36 tests passed.
- `pnpm --dir frontend build` — exit 0.

The tests are deterministic and do not submit live payments. Manual Testnet
verification remains required: use two funded accounts, confirm the recipient
address and amount in Varial, inspect the confirmed hash independently, and
verify the recipient balance. Also test rejection, insufficient funds, wrong
network, account switching, duplicate clicks and uncertain confirmation.

## Limitations

The feature currently supports native XLM only. It does not support contract
accounts, assets, custodial recovery, payment history or automatic retry. Live
wallet authorization was not performed by this implementation session.
