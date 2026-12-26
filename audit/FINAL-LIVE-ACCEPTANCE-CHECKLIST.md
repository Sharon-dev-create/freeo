# Freeo RC1 Live Acceptance Checklist

Environment: Stellar Testnet; expected passphrase `Test SDF Network ; September 2015`; no live transaction was submitted during the RC1 audit. Appreciation duplicate coordination now uses Web Locks where supported; verify unsupported-browser fallback manually.

| Area | Expected result | Status in RC1 audit | Evidence to retain |
|---|---|---|---|
| Fresh Chrome + Varial install | Install/unlock/connect guidance works | Not tested | screen recording + console |
| First authorization | Explicit approval opens; rejection is clear | Not tested | wallet prompt + app state |
| Testnet recognition | Exact passphrase accepted; Mainnet blocked | Automated tests verified; live not tested | network response |
| Profile registration | Confirmed ledger execution before success | Not tested live | tx hash + explorer |
| Public browsing | `/welcome` and `/square` work disconnected | Not tested live | screenshots + RPC response |
| Publishing | Draft, authorization, confirmation and refresh work | Not tested live | tx hash + screenshot |
| Reply/conversation | Parent/reply navigation and bounded history states work | Not tested live | screenshots |
| Follow/unfollow | Confirmed mutation and feed refresh | Not tested live | tx hash + before/after |
| Like/unlike | Confirmed state without public count | Not tested live | screenshot |
| Appreciation from post | Success modal, memo and explorer link | Not tested live | tx hash + memo + recipient |
| Appreciation count | Confirmed memo payment counted; incomplete history not zero | Not tested live | Horizon response |
| Profile appreciation | No post attribution memo | Not tested live | transaction memo |
| Account switching | Profile/cache state follows active wallet | Not tested live | screenshots |
| Wrong network | Mutations blocked with actionable message | Automated tests verified; live not tested | wallet network response |
| Mobile layout | No overflow, usable controls | Not tested live | 390px screenshot |
| Production route audit | No runtime/page/console errors | Not tested live | browser report |
| Cross-tab appreciation attempt | Second same-origin tab is refused while first is pending; no auto-resubmit | Not tested live | two-tab recording |

Required accounts: a funded Testnet wallet with an existing Freeo profile, a separate test wallet where available, and a public read source account. Never share seed phrases or private keys.

## Remaining blockers

- Fresh registry audit.
- Fresh production/Vercel and Testnet RPC verification.
- Live manual acceptance matrix.

