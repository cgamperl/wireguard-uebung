import { readFileSync } from 'node:fs'
import { defineConfig, type DefaultTheme } from 'vitepress'

// Same rules as the VitePress default slugify; set explicitly below so that
// the sidebar anchors and the heading ids cannot drift apart.
const slugify = (s: string) =>
  s.normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\u0000-\u001f]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\;:"'“”‘’„<>,.?/]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()

// One sidebar group per page; its entries are the page's headings at `level`.
function page(text: string, file: string, level: 2 | 3): DefaultTheme.SidebarItem {
  const md = readFileSync(new URL(`../${file}.md`, import.meta.url), 'utf-8')
  const prefix = '#'.repeat(level) + ' '
  let fence = false
  const items: DefaultTheme.SidebarItem[] = []
  for (const line of md.split('\n')) {
    if (line.trimStart().startsWith('```')) fence = !fence
    if (fence || !line.startsWith(prefix)) continue
    const heading = line.slice(prefix.length).replace(/[`*]/g, '').trim()
    items.push({ text: heading, link: `/${file}#${slugify(heading)}` })
  }
  return { text, link: `/${file}`, collapsed: true, items }
}

export default defineConfig({
  lang: 'de-DE',
  title: 'VPN mit WireGuard',
  description: 'Netzwerkadministrator, Modul 4 – Internetanbindung: VPN mit WireGuard',
  base: '/wireguard-uebung/',
  cleanUrls: true,
  lastUpdated: false,
  markdown: {
    anchor: { slugify },
  },
  themeConfig: {
    sidebar: [
      { text: 'Start', link: '/' },
      page('WireGuard', 'theorie', 2),
      page('Übung: VPN mit WireGuard', 'uebung', 2),
      page('Übung: site to site mit WireGuard', 'uebung-site-to-site', 2),
      page('Zusammenfassung und Lernzielkontrolle', 'abschluss', 2),
    ],
    outline: { level: [2, 3], label: 'Auf dieser Seite' },
    docFooter: { prev: 'Zurück', next: 'Weiter' },
    darkModeSwitchLabel: 'Darstellung',
    lightModeSwitchTitle: 'Helles Design',
    darkModeSwitchTitle: 'Dunkles Design',
    sidebarMenuLabel: 'Menü',
    returnToTopLabel: 'Nach oben',
    langMenuLabel: 'Sprache',
    notFound: { title: 'Seite nicht gefunden', quote: '', linkText: 'Zur Startseite' },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Suchen', buttonAriaLabel: 'Suchen' },
          modal: {
            noResultsText: 'Keine Ergebnisse für',
            resetButtonTitle: 'Suche zurücksetzen',
            footer: { selectText: 'auswählen', navigateText: 'navigieren', closeText: 'schließen' },
          },
        },
      },
    },
  },
})
