# Experimental Symbiosis envelope v1

## Wire

`bss-symbiosis:1.olm-v1-p256.<payload>`, where payload is unpadded, canonical Base64url of strict UTF-8 JSON. The version, suite and JSON field order are normative. Integers are JSON safe nonnegative milliseconds since the Unix epoch. Arrays below describe JSON property order. JSON uses JavaScript-compatible UTF-8 serialisation with no added whitespace. Unknown properties and alternate canonical encodings are rejected. Surrounding transport whitespace is stripped.

| Kind | Ordered fields after kind |
| --- | --- |
| identity | identity, sig |
| invite | id, identity, ephemeral, issued, expires, sig |
| response | id, invitation, identity, ephemeral, prekey, sig |
| confirm | id, transcript, cipher, sig |
| receipt | id, transcript, cipher, sig |
| message | session, cipher |
| verification | fingerprint |

Public identity fields are `device,alias,signingKey,created`. Device and handshake IDs are 16 cryptographically random bytes encoded in Base64url. Aliases are trimmed, 1–40 UTF-16 code units and exclude control/format characters. Signing keys are uncompressed SEC1 P-256 points. Signatures are 64-byte WebCrypto ECDSA P-256/SHA-256 P1363 (fixed-width concatenated r and s). The public keys and signatures use unpadded Base64url. Sign UTF-8 JSON of the array `["bss-symbiosis:",1,"olm-v1-p256","signature",unsigned]`, where unsigned is the canonical object without sig.

`ephemeral` and `prekey` are library-provided unpadded standard Base64 Curve25519 public keys for the chosen session. `cipher` is `{type,body}` with type 0 for the Olm prekey frame or 1 for a normal frame. Body is the unpadded, standard Base64 Olm encoding. Olm v1 uses the published ratchet with AES-256-CBC and truncated HMAC-SHA-256. The binding performs cryptographic authentication. The B$S wire format interoperates with matching Symbiosis builds and has no Matrix or Signal messaging compatibility.

## Handshake and routing

- The initiator signs a 15-minute invitation with an independent ephemeral Olm account public key. The responder signs the response with their own ephemeral Olm public key and a one-time prekey from that account. A response binds the complete canonical invitation envelope.
- Compute an invitation hash with SHA-256 over UTF-8 `BSS Symbiosis v1 invitation\0` followed by the canonical invite wire string. The response’s invitation field is the unpadded Base64url digest.
- Compute the transcript hash with the same convention using scope `transcript` and UTF-8 canonical JSON array `[unsignedInvite,unsignedResponse]`. Use 128 bits in eight groups of four uppercase hexadecimal digits for human comparison. Compare all groups through a trusted channel. P-256 proof of possession alone does not identify a real person.
- After local comparison, the initiator sends a signed confirm with Olm prekey ciphertext of UTF-8 JSON `["bss-symbiosis",1,"confirm",transcript]`. The responder verifies the signature, contiguity with the pending handshake, originating ephemeral key and encrypted transcript. After local comparison the responder sends a signed receipt containing normal Olm ciphertext of the corresponding array with `"receipt"`. The initiator verifies the receipt before establishing their side.
- The message session field equals the invitation ID. Only that established ciphertext context is tried. Altering the routing field cannot make the ciphertext authenticate in another independent session. Routing identifiers and QR fragments remain public.
- `verification` contains the full public fingerprint using digest scope `identity` and canonical JSON array `[device,signingKey]`. It is display material for comparison, with no trust or key import side effects.
- Public art uses the full public fingerprint/transcript or SHA-256 scope `artwork` of an already shareable envelope. It never samples a secret key, session pickle or plaintext.

Maximum message plaintext is 4,096 UTF-8 bytes. Maximum import is 12,000 characters for this ASCII format. The QR renderer uses level M error correction and four-module margins. For long encrypted messages, each part is `bss-symbiosis-part:1.<multipart-digest>.<part-number>.<total>.<slice>`. Indices are one-based. ASCII slices have at most 1,200 characters, and every nonfinal slice has exactly 1,200. The digest uses SHA-256 with scope `multipart` and the full canonical message envelope. Parts can arrive in any order. A reader retains up to three incomplete sequences in memory and validates the reassembled envelope before opening it. The fragment digest validates reconstruction. Olm authenticates the reassembled ciphertext.
