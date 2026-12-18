# VPN mit WireGuard

Ergänzung zum Skriptum *Netzwerkadministrator – Internetanbindung*, Teil 3: Remote Access:
Theorie, Übung und Lernzielkontrolle zu WireGuard unter Windows.

Published at https://cgamperl.github.io/wireguard-uebung/

## Structure

| Path | Content |
|---|---|
| `workbook/docs/index.md` | Start page |
| `workbook/docs/theorie.md` | Theory section „WireGuard“ |
| `workbook/docs/uebung.md` | Exercise „Übung: VPN mit WireGuard“ (host to network) |
| `workbook/docs/uebung-site-to-site.md` | Exercise „Übung: site to site mit WireGuard“ |
| `workbook/docs/abschluss.md` | Zusammenfassung and Lernzielkontrolle |
| `workbook/docs/bilder/` | Diagrams and screenshots |
| `workbook/docs/.vitepress/` | VitePress configuration and theme (green brand colour) |

The sidebar is generated from the `##` headings of each page.

## Octet fields

The fields **A** and **B** in the header (`workbook/docs/.vitepress/theme/OctetInput.vue`,
`octets.ts`) hold the last octet of the two Router-VMs. They replace every `X` and `Y`
octet in addresses that start with `172.20.1.`, `192.168.` or `10.`, e.g. `192.168.X.0/24`
or the client tunnel address `10.X.0.Y`, including code blocks, what the copy buttons
copy, and the network diagrams.

- Write placeholders only in that form; a bare `X` elsewhere is not replaced.
- The diagrams in `bilder/` are inlined with `<!--@include: …-->` so that their text can be
  replaced. Keep them free of blank lines, otherwise Markdown ends the SVG block early.
- The values are kept in the browser's sessionStorage, i.e. until the browser is closed.
  Course PCs are shared, so a new group never sees the previous group's values.
  `?x=113&y=114` in the URL sets them as well.
- Elements with the class `xy-hint` are hidden once both values are set.

## Local preview

```bash
cd workbook
npm ci
npm run dev
```

## Deployment

Every push to `main` that touches `workbook/` runs `.github/workflows/workbook.yaml`,
which builds the site with VitePress and deploys it to GitHub Pages. The Pages source
of the repository must be set to "GitHub Actions".
