# Functionality Matrix

| Feature | Status | Persistence/decentralization | Wallet | Tests/live evidence |
|---|---|---|---|---|
| Welcome/landing | VERIFIED | frontend | no | build |
| Public timeline | IMPLEMENTED BUT UNVERIFIED | on-chain reads | no | mocked RPC tests |
| Wallet connect/disconnect | IMPLEMENTED BUT UNVERIFIED | wallet session | yes | provider tests |
| Registration | IMPLEMENTED BUT UNVERIFIED | Soroban persistent | yes | contract tests, mocked frontend |
| Profile view/edit | IMPLEMENTED BUT UNVERIFIED | Soroban persistent | edit: yes | build/tests |
| Posts/replies | IMPLEMENTED BUT UNVERIFIED | Soroban persistent | yes | contract tests |
| Likes | IMPLEMENTED BUT UNVERIFIED | Soroban persistent | yes | cache/contract tests |
| Follow/unfollow | IMPLEMENTED BUT UNVERIFIED | Soroban persistent | yes | contract tests |
| Following feed | PARTIAL | client-filtered on-chain reads | read: yes | mocked pagination tests |
| Bookmarks | VERIFIED as client-local | browser-local | no | preference tests |
| Discover/search | PARTIAL | RPC profile/timeline reads | no for read | build |
| Activity/notifications | NOT IMPLEMENTED as protocol notifications | route exists; no notification index | no | no dedicated coverage |
| Settings/theme | VERIFIED client-local | browser-local | no | preference tests |
| Media uploads | NOT IMPLEMENTED | none | no | none |
| Mute/block/filter | IMPLEMENTED client-local | browser-local | no | preference tests |
| Reporting | NOT IMPLEMENTED | none | no | none |
| Retraction | IMPLEMENTED BUT UNVERIFIED | Soroban persistent | yes | contract/control tests |
| Tipping | NOT IMPLEMENTED | none | yes if added | none |
| Idea Mode | NOT IMPLEMENTED | none | no | none |
| Delegated authorization | NOT IMPLEMENTED | none | future | none |
