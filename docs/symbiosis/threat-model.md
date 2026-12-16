# Symbiosis threat model and production gate

## Scope and trust

Protected assets are private identity keys, ephemeral accounts, per-peer ratchet states, plaintext, local trust decisions and availability of the vault. Participants trust the full-code comparison channel, their device and browser, the application-delivery origin, and the pinned build. The consumer build has no messaging server, key escrow, accounts, discovery or third-party analytics on the workspace route. School mode has a separate route and starts no operational vault or camera. Two paths on the same origin can share browser security authority, so school deployments use their own origin.

| Threat | Implemented protection | Remaining exposure |
| --- | --- | --- |
| Stolen individual message key | Olm has distinct per-message keys. | The corresponding message may be disclosed. |
| Stolen identity signing key | Separate signing and per-handshake ephemeral keys. Existing session keys live in independent state. | A stolen identity can sign fresh handshakes. Recover on a clean device and independently verify replacement keys. |
| Compromised session state | Independent Olm state per relationship, temporary prekeys, bounded skipped-key handling. | A stolen chain state exposes subsequent keys along that chain. Recovery requires fresh uncompromised DH material and loss of attacker access. Active impersonation and continual compromise require re-establishment. |
| Malicious QR/file | Size and kind checks, canonical schemas, a bounded in-memory assembler, local decode, escaped display, no automatic navigation. | Browser image decoders and exhausted memory remain risks. Images over 8 MB or decoded above 16 MP are rejected. |
| Impersonation, MITM, key substitution | Signed handshake records, proof of session possession, independent full-code confirmation, pinned known keys and an explicit reverify target. | Same aliases are possible. A dishonest confirmation channel defeats comparison. A fresh device needs a fresh trust decision. |
| Replay and invalid input | Expiring handshake IDs, a local replay window, consumed message keys and persistence only after successful authentication. | Older packets may report a generic authentication error. Old vault snapshots can undo replay state. |
| Concurrent operations and interrupted writes | Single strict IndexedDB transaction uses compare-and-swap on an authenticated revision. No output on conflict or abort. The last committed outgoing envelope is retained. | Browser/OS durability ultimately controls writes. A full origin-data restore can rewind both revision and state. After a restore, discard old sessions and verify fresh ones. |
| Lost and out-of-order messages | Within the binding’s retained receive chains and skipped-key windows. | Beyond the protocol limits, messages are unavailable. Retained skipped keys weaken backward protection for those specific messages. |
| Storage theft | Non-exportable browser key handles, AES-256-GCM encryption for stored Olm state and no localStorage secret vault or application recovery export. | The encryption key handle lives in the same browser profile. Privileged profile/OS access may expose secrets. There is no hardware-backed storage or erasure guarantee. |
| Unauthorised recovery, device theft | No recovery endpoint, backup, import or recovery QR. Replacement requires an explicit typed confirmation. | An unlocked device may let another person use the vault. Use your device’s OS lock. Device loss can make old conversations unrecoverable. |
| XSS and malicious updates | Scoped nonce CSP, no executable rendering of messages, same-origin connections, targeted camera permission, no referrer, no framing, no third-party runtime dependencies fetched for Symbiosis. | Another trusted script, extension, malicious application release or compromised existing service worker can still use keys or see plaintext. Security approval must include a review of shared-origin scripts and service-worker control. |
| Dependency compromise | Exact WASM binding pin and npm integrity, dependency inventory and an independent-review gate. | The shipped WASM is a third-party binary. Its tagged source lock reports vodozemac 0.10.0. It is within upstream GHSA-v27v-f96q-qhjq and requires a patched version or equivalent audited build before release. |
| Metadata leakage | Envelopes are portable and no B$S message transfer is required. | Transport operators can see traffic and timestamps. Handshake envelopes contain public aliases, device IDs and keys. Session identifiers and message size can link traffic. |
| Browser and endpoint memory | WASM objects are disposed after operations; plaintext is ephemeral UI state. | JS and browser memory cannot be reliably zeroized. Clipboard and external recipient copies are outside the vault. The frontend offers no secure deletion guarantee. |

## Protocol and implementation review

- Signal Double Ratchet provides the conceptual reference for conditional recovery and skipped keys. The official libsignal TypeScript package targets native Node tooling and was not selected for this browser preview.
- Matrix’s maintained vodozemac provides an audited implementation of Olm. The official Matrix WASM package exposes a Matrix state machine and was not used to emulate a Matrix server for this serverless transport.
- The preview uses `@kinsh/vodozemac-wasm@0.4.2` for low-level Olm v1 operations. The wrapper, pinned binary, custom envelope and handshake composition have not had an independent security review. The upstream audit does not cover this integration. Use test data only.
- The current binding uses the v1 Olm 64-bit authentication tag and supplies no public DH-step counter. The dashboard reports completed message operations and decorative stages only. Repeated sends without a fresh peer exchange do not demonstrate post-compromise recovery.
- The current design offers no automatic protection against restoration of the entire browser profile, rollback by trusted-origin code, or recovery after persistent compromise. There is no active-session backup. Offline use was designed for an open workspace after code and WASM have loaded. Offline reload and precaching of the security route are out of scope.

Sources

- [Matrix Olm specification](https://spec.matrix.org/latest/olm-megolm/olm/)
- [Signal Double Ratchet specification](https://signal.org/docs/specifications/doubleratchet/)
- [vodozemac audit and documentation](https://github.com/matrix-org/vodozemac)
- [Least Authority vodozemac audit](https://matrix.org/media/Least%20Authority%20-%20Matrix%20vodozemac%20Final%20Audit%20Report.pdf)
- [Upstream memory-zeroisation advisory](https://github.com/matrix-org/vodozemac/security/advisories/GHSA-v27v-f96q-qhjq)
- [WASM binding release lock](https://github.com/Meneleus/vodozemac-bindings/blob/v0.4.2/Cargo.lock)
- [Next.js nonce CSP guidance](https://nextjs.org/docs/app/guides/content-security-policy)
