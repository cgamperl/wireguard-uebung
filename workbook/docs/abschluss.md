# Zusammenfassung und Lernzielkontrolle

## Zusammenfassung

| | host to host | host to network | site to site |
|---|---|---|---|
| SSTP | ● | ● | |
| IPSec | | | ● |
| WireGuard | ● | ● | ● |
| proprietäre Implementationen | ● | ● | ● |

SSTP eignet sich mit Benutzerkonten aus dem Active Directory für die Einwahl einzelner
Clients, IPSec ist der Standard für Standortverbindungen zwischen Firewalls und Routern
unterschiedlicher Hersteller. WireGuard deckt alle drei Varianten ab, benötigt unter
Windows aber eine eigene Anwendung und verwaltet Zugänge je Gerät über Keys statt
je Benutzer.

---

## Lernzielkontrolle

**Aufgabe 1**

Welche der folgenden Aussagen treffen auf WireGuard zu (☒ kreuzen Sie alle zutreffenden
an)?

- ☐ WireGuard verwendet TCP-Port 1723.
- ☐ WireGuard überträgt Daten ausschließlich über UDP.
- ☐ WireGuard setzt eine PKI mit Certificate Authority (CA) voraus.
- ☐ Jeder Peer besitzt ein Key Pair aus Private Key und Public Key.
- ☐ Client und Server handeln das Verschlüsselungsverfahren beim Verbindungsaufbau aus.
- ☐ WireGuard kann mit Routing und RAS unter Windows Server eingerichtet werden.
- ☐ WireGuard weist Clients ihre Tunnel-Adresse per DHCP zu.

**Aufgabe 2**

Auf einem WireGuard-Server sind zwei Clients als Peers eingetragen. Bei beiden Peers
steht `AllowedIPs = 10.113.0.0/24`. Welches Problem entsteht, und wie lautet die korrekte
Konfiguration?

**Aufgabe 3**

Ein Client hinter einem NAT-Router verliert nach einigen Minuten ohne Datenverkehr die
Erreichbarkeit vom Server aus. Welcher Eintrag behebt das Problem, und auf welchem Peer
wird er gesetzt?

**Aufgabe 4**

Ein Laptop, auf dem ein WireGuard-Client eingerichtet ist, geht verloren.
Welche Maßnahme sperrt den Zugang dieses Geräts?

**Aufgabe 5**

Zwei Standorte sind über site to site mit WireGuard verbunden. Warum ist auf den
Arbeitsplätzen in den Standort-Netzen kein WireGuard erforderlich, und welche Einträge in
den `AllowedIPs` der beiden Router legen fest, welche Netze sich erreichen?

**Aufgabe 6**

Sechs Standorte sollen jeweils direkt miteinander über WireGuard verbunden werden (Full
Mesh). Wie viele Tunnel entstehen, und wie viele Abschnitte `[Peer]` enthält die
Konfiguration jedes Routers?
