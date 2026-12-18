# VPN mit WireGuard

Ergänzung zum Skriptum *Netzwerkadministrator – Internetanbindung*, Teil 3: Remote Access:
Theorie, Übung und Lernzielkontrolle zu WireGuard unter Windows.

Published at https://cgamperl.github.io/wireguard-uebung/

## Structure

| Path | Content |
|---|---|
| `workbook/docs/index.md` | Start page |
| `workbook/docs/theorie.md` | Theory section „WireGuard“ |
| `workbook/docs/uebung.md` | Exercise „Übung: VPN mit WireGuard“ |
| `workbook/docs/abschluss.md` | Zusammenfassung and Lernzielkontrolle |
| `workbook/docs/bilder/` | Diagrams and screenshots |
| `workbook/docs/.vitepress/` | VitePress configuration and theme (green brand colour) |

The sidebar is generated from the `##` headings of each page.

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
