# Project Symbiosis

Blue $nake Studio · MetaPet · Living Identity. Evolving Encryption.

The consumer workspace is an **experimental, test-data-only preview**. The classroom edition uses fixed scenarios and disposable teaching keys. Production domains require a separate release decision.

## Two-device walkthrough

1. Open `/pet/symbiosis` on two browsers or separate browser profiles. In **My Identity**, choose public aliases. The same browser profile and origin share one identity.
2. In **The Handshake**, Blue creates an invitation. Amber imports it and returns a response. Blue imports the response.
3. Compare every group of the displayed code directly or over a trusted call. Choose the comparison method on both screens. If the codes differ, cancel the handshake.
4. Blue confirms the match and sends the confirmation. Amber imports it, verifies the code and returns the receipt. Blue imports the receipt. Both devices now have a relationship in **Relationship Garden**.
5. Choose the relationship in **Encrypt**, enter a test message and encrypt locally. Share the resulting envelope as text, a QR image or a `.bssym` file. The latest outgoing envelope can be shared again after a reload. Send every numbered QR image for a multi-part message.
6. In **Decrypt**, import or paste the envelope and select **Authenticate and decrypt**. Clear the plaintext when finished. Closing the module clears its plaintext display. Imported text and links display as inert text.
7. Reverify an existing relationship from its Garden card. An unexpected new key is rejected for that relationship. Compare with your contact independently before intentionally pairing a replacement device as a new relationship.

An ordinary QR is readable by anyone. Artwork surrounds a separate, machine-readable QR. The expiry clock comes from the participating devices. The recipient may keep their own copies after you archive, block or delete a relationship. The vault has no recovery or active-session export. Clearing browser data or losing the device requires a new identity and new handshakes.

## Developer integration

- `src/lib/symbiosis/envelope.ts` validates canonical wire data and computes separated public hashes. Consumers may import this module independently.
- `src/lib/symbiosis/protocol.ts` exports `createSymbiosis(vault?, clock?)`. Use the returned API for local identity, handshake, message and relationship operations. Treat returned values as immutable. Handle `SymbiosisError` for expected input, trust or state failures. Do not implement a transport by exporting storage records or using the WASM session directly.
- `src/lib/symbiosis/vault.ts` defines the adapter contract. The default IndexedDB implementation encrypts a single versioned record and compares the revision atomically within its write transaction. An alternative adapter must return an independently mutable snapshot, commit all state with a single durable compare-and-swap, and fail closed on mismatch. Never present a ciphertext after a failed commit.
- `src/lib/symbiosis/qr.ts` creates conventional QR frames and validates reassembly. Import text or a finished reassembly into the SDK. Keep transport-specific handling out of the vault.
- For Frankston or BLKCK2.com, initially transport opaque text or files between people who already have the session on the same Symbiosis origin. Each website origin owns separate browser storage. A new integration should establish its own identities or use an explicitly reviewed bridge. There is no server inbox, hosted drop location, discovery, identity sync or global SDK distribution.
- Follow the versioned [envelope specification](envelope-v1.md) and [threat model](threat-model.md). The wrapper and the native bindings require independent review before any sensitive use.

## Run, deploy and roll back

Run `npm ci`, then `npm run build`. To test locally using production CSP, run `SYMBIOSIS_LOCAL_TEST=1 npm run start -- --port 3373`. Run `npx vitest run src/lib/symbiosis/protocol.test.ts middleware.test.ts` and `node scripts/symbiosis-browser-smoke.mjs`. Set `SYMBIOSIS_CHROMIUM` to the local Chromium executable when the Playwright browser bundle is absent.

The preview branch is `feature/project-symbiosis`. Vercel’s Git integration builds **bss-l8cw** for the consumer preview and **bss** for school. Consumer operational access requires the server-side Vercel preview environment and the consumer project’s generated URL prefix. The school project and Field Mode expose the dedicated sandbox. Production Vercel deployments disable operational mode. A user-controlled request header cannot enable it; the proxy overwrites that header.

For rollback of a preview, deploy a prior approved branch commit or cancel the preview. A code-level rollback can revert the feature commit without migrating MetaPet saves. Symbiosis vault data is origin-local and remains in the browser until deleted. A later approved release should verify cleanup and any incompatible state migration separately, stage a Vercel production build, run the complete test programme on that build, then use Vercel’s production promotion controls with explicit release approval. Record and retain the previous assigned deployment for rollback.
