# Decentralization and Privacy

| Component | Classification |
|---|---|
| Identity, profiles, posts, replies, follows, likes | On-chain Soroban |
| Bookmarks, mute/block, keyword filters, feed/view preferences | Client-local |
| Feed construction, discovery and search | Hybrid: client scans RPC data |
| Media, notifications, reporting, tipping | Not implemented |
| Frontend hosting and RPC endpoint | Centralized dependencies |

If the website disappears, users can retrieve protocol records with another Soroban client if they know the contract and RPC. An independent client can be built. The current contract has no admin/upgrade method visible in source, but deployment identity/WASM reproducibility still requires independent verification. RPC failure blocks the official UI; local preferences do not automatically travel.

The strongest defensible claim is “wallet-owned public social state on Soroban with an independently reproducible client,” not complete decentralization. Wallet addresses, posts, social edges and transaction histories are public and linkable. The system offers pseudonymity and optional disclosure, not cryptographic anonymity.
