# Freeo Live Verification Checklist

Actual results are intentionally blank until performed with funded Testnet accounts. Use `PASS`, `FAIL`, `BLOCKED` or `NOT RUN`; attach screenshots and transaction hashes where applicable.

| ID | Preconditions and steps | Expected result | Actual result | Status | Evidence / hash |
|---|---|---|---|---|---|
| PUB-01 | Open `/welcome`, `/square`, `/discover` without a wallet | Public pages load without credentials or fixture fallback |  | NOT RUN |  |
| PUB-02 | Open a known profile and `/post/3` | Contract-backed profile/post data loads |  | NOT RUN |  |
| PUB-03 | Run `FREEO_READ_SOURCE_ACCOUNT=G... node scripts/freeo-reader.mjs post --id 3 --json` | Independent read returns current contract state |  | NOT RUN |  |
| PUB-04 | Use post verification on `/post/3` | Match/mismatch/RPC failure is reported honestly |  | NOT RUN |  |
| PUB-05 | Test mobile navigation at 390px | No overflow; navigation works |  | NOT RUN |  |
| WAL-01 | Connect Account A through Varial | Testnet address and registered handle appear |  | NOT RUN |  |
| WAL-02 | Disconnect, refresh, reconnect and switch A/B | State restores and stale profile data never appears |  | NOT RUN |  |
| WAL-03 | Select wrong wallet network | Mutations are blocked with clear guidance |  | NOT RUN |  |
| WAL-04 | Connect an unregistered account | Onboarding is offered; no mutation is submitted |  | NOT RUN |  |
| SOC-01 | Publish, reply, like/unlike, follow/unfollow | Each requires approval and confirmed execution |  | NOT RUN |  |
| SOC-02 | Bookmark, mute/block, retract own post | Local controls persist; retraction removes active content |  | NOT RUN |  |
| PAY-01 | Account A has a profile/post; connect B; use feed Appreciate | Correct A handle/address and 1 XLM are displayed |  | NOT RUN |  |
| PAY-02 | Repeat Appreciate from post detail, reply and public profile | Same service and recipient checks are used |  | NOT RUN |  |
| PAY-03 | B explicitly approves 1 XLM | Confirmed native Payment appears with actual hash |  | NOT RUN |  |
| PAY-04 | Inspect hash in Stellar Explorer and A balance | Destination and amount match; fees are separate |  | NOT RUN |  |
| PAY-05 | Reject wallet, wrong network, insufficient balance, self-payment | No payment success; draft/dialog remains safe |  | NOT RUN |  |
| PAY-06 | Double-click, close/reopen during pending, unknown confirmation | One submission at most; hash retained; no automatic retry |  | NOT RUN |  |
| REL-01 | Run production build and start it | App starts successfully |  | NOT RUN |  |
| REL-02 | Request `/preview` in production | HTTP 404 |  | NOT RUN |  |
| REL-03 | Inspect browser console and network at desktop/mobile | No critical runtime or RPC errors |  | NOT RUN |  |
