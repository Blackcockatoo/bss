# Symbiosis verification and release checklist

Starting source is `c01889075b05f69ca8454f2d3fbdf28fdc91dd79` on GitHub and the verified production source for both active Vercel projects. Experimental development uses `feature/project-symbiosis`. Verify the exact current branch and Vercel deployment revision before using any test result.

## Verified result

- The Next.js production-mode build passed. Targeted ESLint and all 73 tests across six suites passed, including existing MetaPet and MOSS60 coverage.
- With Chromium 158 desktop emulation of Pixel 7 and iPhone 13, two browser contexts completed a verified handshake in about 1.5 seconds including automated form interactions. Test viewports were 412 px and 390 px, and neither had horizontal overflow. This is desktop emulation and does not establish handset performance.
- The browser smoke passed conventional and printable artwork PNG round-trips, denied camera permission, persistence across reload, replay refusal, plaintext clearing, offline encryption in an already-loaded workspace and school sandbox isolation. It checked 89 browser requests for sample plaintext and envelopes.
- Verified Vercel previews for the tested application revision [01862f9](https://github.com/Blackcockatoo/bss/commit/01862f9e1c8919672b115253383b9b7f7f710d85) are the [consumer workspace](https://bss-l8cw-mqzfcr3yo-tom-s-projects-6a215d3d.vercel.app/pet/symbiosis) and [classroom lab](https://bss-g6wflw70h-tom-s-projects-6a215d3d.vercel.app/schools/field/play/symbiosis). Both returned HTTP 200. Camera and WebAssembly permissions were scoped to the experimental consumer route.

## Automated and physical-device coverage

| Case | Coverage |
| --- | --- |
| Two independent participants, matching fingerprints, Unicode, reply | Independent test vaults in automated protocol tests. Browser smoke uses two isolated Chromium contexts. |
| Third party cannot decrypt, tampering, replays, expiry | Protocol tests. Browser smoke tests replay through the UI. |
| Evolving state, isolation and out-of-order delivery | Protocol tests cover distinct ciphertext operations, bidirectional exchanges and a skipped-key case and a public ratchet-key change after a two-way exchange. No claim of extracting keys or proving cryptographic properties empirically. |
| Failed inputs and interrupted writes | Protocol tests cover a failed authenticated receive, competing commits, an injected persistence failure before commit and safe retry. A power-loss or physical crash test remains open. |
| Identity change and explicit replacement | Protocol tests. |
| Reload, camera denial, QR image import, plaintext clearing, no message egress | Browser smoke. The local fixture uses an exported conventional PNG. |
| School separation | School route/browser smoke and proxy regression tests. No operational identity UI, vault creation, camera or user-content controls in the classroom module. |
| Handset interoperability and print | Physical iPhone Safari and mid-range Android Chrome testing remains open. Emulation measures viewport behaviour and a file-based scan only. |
| Independent review and protocol test vectors | Pending. The upstream binding publication includes Megolm vectors, which do not exercise this Olm workflow. Add an independent upstream Olm vector and adapter interoperability check before promotion. |

Manual test matrix for a reviewer

1. Test a protected consumer preview with two separate iOS Safari and Android Chrome devices. Verify a camera-scanned invitation, response, confirmation, receipt and message across the devices in both directions. Repeat with denied camera permission, permission restored, a QR image, native sharing and torch where the OS offers it.
2. Print QR images and artwork. Verify the quiet zone, dense QR payload, first and last multi-part frames and out-of-order scanning at realistic screen brightness and print size.
3. Try disrupted storage by closing the tab during a write and testing two concurrent tabs. Check that either the previous state or the new state survives. Verify that any visible output came from the latter.
4. In a separate disposable test profile, clear site data and confirm that the prior relationship cannot decrypt. Verify no values appear in request URLs, bodies, console output or analytics. Validate that denied camera permission never blocks paste or image import.
5. Include reduced motion, screen reader, keyboard navigation, zoom, small screens and native share. Collect time-to-workspace, scan latency and battery/CPU observations on actual devices.

## Production sequence

1. Replace or rebuild the pinned Olm binding with an upstream release that resolves the applicable memory advisory. Verify release provenance, repeat the compatibility and failure tests, and update the SBOM.
2. Independently review the handshake composition, cryptographic wrapper, concurrency and storage model, CSP, shared-origin service worker and dependencies. Define the policy for browser snapshot rollback and use of unsupported devices.
3. Complete physical-device verification, Olm vectors and interop, failure injection and accessibility review. Record the exact build reviewed.
4. Obtain explicit release approval before enabling operational mode for a production consumer deployment. Keep the classroom route educational. Stage and verify a production build with its actual settings, then promote the tested build with a recorded rollback target.
