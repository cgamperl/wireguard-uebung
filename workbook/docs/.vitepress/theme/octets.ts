// Replaces the placeholders X and Y in the course addresses with the last
// octet of the two Router-VMs, e.g. 172.20.1.X -> 172.20.1.113 and
// 192.168.Y.0/24 -> 192.168.114.0/24. Copy buttons copy the replaced text.

export interface Octets {
  x: string
  y: string
}

// sessionStorage, not localStorage: course PCs are shared by several groups,
// and values from a previous course must not appear in a new browser session.
const STORAGE_KEY = 'wireguard-octets'

// An address starting with one of the course prefixes; every X or Y octet in
// it is a placeholder, e.g. 192.168.X.0/24 or 10.X.0.Y.
const PLACEHOLDER = /\b(?:172\.20\.1|192\.168|10)(?:\.(?:\d{1,3}|[XY])){1,3}\b/g
const OCTET = /\.([XY])(?=\.|$)/g

// "113", " 113 " -> "113"; anything outside 1..254 -> ""
export function normalize(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 3)
  const n = Number(digits)
  return digits !== '' && n >= 1 && n <= 254 ? String(n) : ''
}

// Original text of every node that has been replaced, so that a changed or
// cleared octet is applied to the original text again.
const originals = new WeakMap<Text, string>()

export function applyOctets(root: ParentNode, octets: Octets): void {
  const doc = (root as Node).ownerDocument ?? (root as Document)
  const walker = doc.createTreeWalker(root as Node, 4 /* NodeFilter.SHOW_TEXT */)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text
    const original = originals.get(node) ?? node.data
    if (!/[XY]/.test(original)) continue
    const next = original.replace(PLACEHOLDER, (address: string) =>
      address.replace(OCTET, (match, letter: string) => {
        const value = letter === 'X' ? octets.x : octets.y
        return value ? `.${value}` : match
      }),
    )
    if (next === original && !originals.has(node)) continue
    originals.set(node, original)
    if (node.data !== next) node.data = next
  }
}

export function loadOctets(): Octets {
  try {
    const params = new URLSearchParams(window.location.search)
    if (params.has('x') || params.has('y')) {
      return { x: normalize(params.get('x') ?? ''), y: normalize(params.get('y') ?? '') }
    }
    const stored = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? '{}')
    return { x: normalize(String(stored.x ?? '')), y: normalize(String(stored.y ?? '')) }
  } catch {
    return { x: '', y: '' }
  }
}

export function saveOctets(octets: Octets): void {
  try {
    if (octets.x || octets.y) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(octets))
    else window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // storage blocked: the values last until the page is closed
  }
}
