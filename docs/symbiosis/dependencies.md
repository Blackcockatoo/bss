# Symbiosis dependency and licence register

| Runtime package | Locked version | Licence |
| --- | --- | --- |
| @kinsh/vodozemac-wasm | 0.4.2 | Apache-2.0 |
| qrcode | 1.5.4 | MIT |
| jsqr | 1.4.0 | Apache-2.0 |
| zod | 4.6.7 | MIT |
| next | 16.4.6 | MIT |
| react | 19.2.3 | MIT |
| react-dom | 19.2.3 | MIT |
| lucide-react | 0.553.0 | ISC |
| vodozemac (embedded Rust source dependency) | 0.10.0 | Apache-2.0 |

The [CycloneDX SBOM](sbom.cdx.json) includes the scoped npm dependency closure and the Rust packages reported by the binding’s v0.4.2 Cargo.lock. Rust entries are a source-lock inventory, which can include crates for other targets. The npm package lock records the binary distribution integrity. Verify the exact compiled feature set and Rust transitive licensing from a reproducible build before release. The monorepo’s complete npm dependency inventory is in the root package-lock.json.
