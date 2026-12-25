# Appreciate manual Testnet verification

This procedure requires two funded Stellar Testnet accounts and explicit Varial
approval. It must not be run against a mainnet wallet or without reviewing the
recipient and amount in the wallet prompt.

1. Connect Account A, register a Freeo profile and publish a post. Independently
   record Account A's public address and profile handle.
2. Disconnect and connect Account B. Open the Square, the post detail page and
   Account A's public profile. Each active post/profile entry should expose the
   Appreciate action; Account A's own post/profile must not expose it to A.
3. Select Appreciate as B. Confirm the displayed handle, full recipient address
   inspection, `1 XLM`, Stellar Testnet and the public-traceability disclosure.
4. Click Send appreciation and explicitly approve the Varial request. Wait for
   confirmed execution; a signature or submission hash alone is not success.
5. Open the displayed transaction hash in Stellar Explorer and verify the native
   XLM Payment destination and amount. Compare A's balance before and after,
   accounting for fees and unrelated transactions.
6. Confirm there are no public earnings, payment totals or feed-ranking changes.

Negative checks: reject the Varial prompt; try an insufficient B balance; switch
to another network; attempt a self-payment; click Send repeatedly; and simulate
an uncertain confirmation. The UI must preserve the hash and warn against a
second payment rather than reconstructing or resubmitting automatically.

The automated suite uses mocked wallet/RPC dependencies and does not constitute
live payment verification. Testnet XLM has no monetary value. Payments and
addresses are public and traceable, not anonymous.

For post-count verification, confirm the submitted transaction contains
`freeo:v1:p:<lowercase-base36-postId>`, then verify the native payment operation reaches the post
author. A successful profile-level payment has no post memo and must not change
any post count. Existing payments without a valid memo are not counted.
