# Self-hosted fonts for the legacy static toys

The standalone Geometry Sound and MOSS60 HTML pages used to `@import`
stylesheets from `fonts.googleapis.com`, which then fetched files from
`fonts.gstatic.com`. Those requests sent every visitor's IP address to
Google, and they required the Content Security Policy to allow those
hosts.

The Latin WOFF2 files below are served from this origin instead. They
were copied from the `@fontsource/*` 5.3.0 packages, which redistribute
the official upstream fonts. Each family is licensed under the SIL Open
Font License 1.1. The full licence, including copyright notices and any
Reserved Font Names, is in `LICENSE` in that family's folder. The fonts
have not been modified.

| Folder | Family | Weights | Upstream | Used by |
|---|---|---|---|---|
| `inter/` | Inter | 300, 400, 600 | https://github.com/rsms/inter | geometry-sound.html |
| `cinzel/` | Cinzel | 400, 700 | https://github.com/NDISCOVER/Cinzel | geometry-sound.html |
| `orbitron/` | Orbitron | 400, 500, 700, 900 | https://github.com/theleagueof/orbitron | moss60.html, moss60-enhanced.html, moss60-ultimate.html |
| `share-tech-mono/` | Share Tech Mono | 400 | https://github.com/google/fonts/tree/main/ofl/sharetechmono | moss60.html, moss60-enhanced.html, moss60-ultimate.html |
| `jetbrains-mono/` | JetBrains Mono | 400, 500 | https://github.com/JetBrains/JetBrainsMono | moss60.html |

`legacy-toys.css` declares `@font-face` rules for every cut above. Browsers
only download a file when a page actually uses that family and weight.

If you replace a file, keep its OFL licence alongside it and update this
table.
