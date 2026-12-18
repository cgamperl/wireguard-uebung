# WireGuard

WireGuard ist ein VPN-Protokoll, das seit 2020 (Linux-Kernel 5.6) Bestandteil des
Linux-Kernels ist und für Windows, macOS, iOS, Android und BSD als eigener Client
verfügbar ist. Unter Windows stellt die Anwendung *WireGuard for Windows* sowohl die
Client- als auch die Serverfunktion bereit; der Datenverkehr läuft über den
Kernel-Treiber *WireGuardNT*. Routing und RAS (RRAS) unterstützt WireGuard nicht.

- Transport ausschließlich über UDP, auf einem frei wählbaren Port (üblich: 51820)
- fest vorgegebene, moderne Kryptografie ohne Aushandlung von Verfahren
- Authentifizierung über Key Pairs statt über Zertifikate oder Kennwörter
- „Cryptokey Routing“: die erlaubten IP-Adressen eines Peers steuern Routing und Filterung
- nutzbar für host to host, host to network und site to site

## Peers statt Server und Client

WireGuard unterscheidet technisch nicht zwischen Server und Client. Jeder Endpunkt ist
ein *Peer* mit einem eigenen Key Pair. Als „Server“ wird üblicherweise der Peer
bezeichnet, der auf einem festen UDP-Port auf eingehende Verbindungen wartet
(`ListenPort`) und unter einer bekannten Adresse erreichbar ist. Als „Client“ wird der
Peer bezeichnet, der die Adresse des Servers kennt (`Endpoint`) und die Verbindung
aufbaut.

## Kryptografie

WireGuard bietet keine Auswahl von Verschlüsselungsverfahren. Alle Peers verwenden
dieselbe Kombination:

| Aufgabe | Verfahren |
|---|---|
| Key Exchange | Curve25519 (Elliptic Curve Diffie-Hellman) |
| Authenticated Encryption (AEAD) | ChaCha20-Poly1305 |
| Hash-Funktion | BLAKE2s |
| Handshake | Noise Protocol Framework |

Da keine Verfahren ausgehandelt werden, entfällt die Angriffsfläche, die bei IPSec und
SSL/TLS durch das Erzwingen schwächerer Verfahren entsteht (Downgrade Attack). Wird
eines der Verfahren unsicher, erfordert der Wechsel eine neue Protokollversion auf allen
Peers.

## Keys und Authentifizierung

Jeder Peer erzeugt ein Key Pair aus Private Key und Public Key. Der
Private Key verlässt den Peer nicht. Der Public Key wird dem
Gegenüber übermittelt und dort in der Konfiguration eingetragen. Ein Peer akzeptiert
ausschließlich Pakete, die mit dem Private Key eines ihm bekannten Peers
authentifiziert sind.

Das Verfahren entspricht der Public-Key-Authentifizierung bei SSH. Eine PKI mit
Certificate Authority (CA), Zertifikatslaufzeiten und Certificate Revocation Lists (CRL) ist nicht erforderlich.
Daraus folgt umgekehrt: Ein abhanden gekommener Private Key wird gesperrt, indem
der zugehörige Public Key aus der Konfiguration aller Gegenstellen entfernt
wird.

Optional kann zusätzlich ein *Pre-Shared Key* je Peer-Paar konfiguriert werden. Er
ergänzt die Verschlüsselung um eine symmetrische Komponente.

### Session Keys und Perfect Forward Secrecy

Das Key Pair aus der Konfiguration (*Static Key*) dient ausschließlich der
Authentifizierung. Die Nutzdaten werden mit *Session Keys* verschlüsselt, die bei jedem
Handshake neu entstehen:

- Bei jedem Handshake erzeugen beide Peers zusätzlich ein neues, kurzlebiges Key Pair
  (*Ephemeral Key*). Aus Diffie-Hellman-Berechnungen über Static Keys und Ephemeral Keys
  leiten beide Seiten die Session Keys ab. Der Private Key des Ephemeral Key Pair wird
  unmittelbar danach verworfen.
- Ein Handshake wird nach zwei Minuten erneuert, sofern Daten übertragen werden. Ein
  Session Key wird nach spätestens drei Minuten nicht mehr akzeptiert und aus dem Speicher
  gelöscht. In der WireGuard-Anwendung ist „Letzter Schlüsseltausch“ bei laufendem
  Datenverkehr daher nie älter als etwa zwei Minuten.
- Bleibt die Antwort auf einen Handshake aus, wiederholt WireGuard ihn alle fünf Sekunden,
  jeweils mit einem neuen Ephemeral Key. Wiederholte Einträge „Sending handshake
  initiation“ im Protokoll zeigen daher, dass die Gegenstelle den Handshake nicht
  beantwortet: Das Paket erreicht sie nicht (Firewall, `Endpoint`), oder sie verwirft es,
  weil der Public Key des Absenders nicht als Peer eingetragen ist.

Daraus folgt *Perfect Forward Secrecy*: Wird der Private Key eines Peers nachträglich
bekannt, lässt sich zuvor aufgezeichneter Datenverkehr dennoch nicht entschlüsseln, da
die dafür nötigen Ephemeral Keys nicht mehr existieren. Ein kompromittierter Session Key
betrifft höchstens wenige Minuten Datenverkehr.

## Cryptokey Routing

Für jeden Peer wird eine Liste erlaubter IP-Adressbereiche konfiguriert (`AllowedIPs`).
Diese Liste wirkt in beide Richtungen:

- **Ausgehend** bestimmt sie, an welchen Peer ein Paket verschlüsselt gesendet wird.
  Unter Windows trägt WireGuard für jeden Eintrag eine Route über den Tunnel-Adapter in
  die Routingtabelle ein.
- **Eingehend** verwirft der Peer jedes entschlüsselte Paket, dessen Source-Adresse
  nicht in den `AllowedIPs` des sendenden Peers liegt.

Auf einem Server steht daher für jeden Client typischerweise genau dessen Tunnel-Adresse
mit der Maske /32. Auf einem Client stehen die Netze, die über den Tunnel erreicht
werden sollen. Der Eintrag `0.0.0.0/0` leitet den gesamten IPv4-Verkehr durch den Tunnel
(*Full Tunnel*); unter Windows bietet die Anwendung in diesem Fall die Option
„Blockiere Verkehr außerhalb des Tunnels (Not-Aus)“ an. Einzelne Netze ergeben einen
*Split Tunnel*.

### Beispiel: Server mit mehreren Peers

Ein Server bedient beliebig viele Peers über eine einzige Schnittstelle. Alle Peers
teilen sich Private Key, Tunnel-Adresse und `ListenPort` des Servers; jeder Peer erhält
einen eigenen Abschnitt `[Peer]`. Das folgende Beispiel zeigt eine Router-VM mit der
IP-Adresse 172.20.1.200 als Server für drei Clients mit den Adressen 172.20.1.201 bis
172.20.1.203. Tunnel-Netz und Tunnel-Adressen folgen der Oktett-Regel der Übungen.

```ini
[Interface]
PrivateKey = <Private Key des Servers>
Address = 10.200.0.1/24
ListenPort = 51820

[Peer]
# Client 172.20.1.201
PublicKey = <Public Key Client 201>
AllowedIPs = 10.200.0.201/32

[Peer]
# Client 172.20.1.202
PublicKey = <Public Key Client 202>
AllowedIPs = 10.200.0.202/32

[Peer]
# Client 172.20.1.203
PublicKey = <Public Key Client 203>
AllowedIPs = 10.200.0.203/32
```

Die Konfiguration jedes Clients enthält genau einen Abschnitt `[Peer]` für den Server und
unterscheidet sich nur in der Zeile `Address`, hier für den Client 172.20.1.202:

```ini
[Interface]
PrivateKey = <Private Key des Clients>
Address = 10.200.0.202/24

[Peer]
PublicKey = <Public Key des Servers>
AllowedIPs = 10.200.0.0/24, 192.168.200.0/24
Endpoint = 172.20.1.200:51820
PersistentKeepalive = 25
```

- **Zuordnung eingehend:** Ein Handshake wird dem Peer zugeordnet, dessen Public Key
  passt. Source-Adresse und Source-Port des Clients spielen dafür keine Rolle; der
  Server benötigt daher keinen Eintrag `Endpoint`.
- **Zuordnung ausgehend:** Ein Paket an 10.200.0.202 sendet der Server verschlüsselt an
  den Client 172.20.1.202, weil diese Adresse in dessen `AllowedIPs` liegt. Bei mehreren
  passenden Einträgen gilt der spezifischste.
- **Keine Überschneidung:** Die `AllowedIPs` verschiedener Peers dürfen sich nicht
  überschneiden. Tragen zwei Peers denselben Bereich ein, gilt er nur für den zuletzt
  eingelesenen Peer; der andere Peer verliert ihn ohne Fehlermeldung.
- **Verkehr zwischen Clients:** Enthalten die `AllowedIPs` der Clients das gesamte
  Tunnel-Netz 10.200.0.0/24, erreichen sich die Clients gegenseitig über den Server
  (Hub-and-Spoke). Voraussetzung ist IP-Forwarding auf dem Tunnel-Adapter des Servers.
  Sollen die Clients nur den Server und dessen LAN erreichen, lautet der Eintrag auf den
  Clients `AllowedIPs = 10.200.0.1/32, 192.168.200.0/24`.
- **Änderungen:** Ein neuer Peer wird auf dem Server als weiterer Abschnitt `[Peer]`
  ergänzt; die Firewall-Regel für den `ListenPort` gilt für alle Peers. Beim Speichern
  startet die Anwendung den Tunnel neu, bestehende Verbindungen bauen sich mit einem
  neuen Handshake wieder auf.

## Verhalten im Netzwerk

- WireGuard beantwortet keine Pakete, die nicht von einem bekannten Peer stammen. Ein
  Portscan kann den UDP-Port eines WireGuard-Servers nicht von einem geschlossenen Port
  unterscheiden.
- Ohne Nutzdaten sendet WireGuard keine Pakete. Liegt ein Client hinter einem NAT-Router,
  verfällt dessen NAT-Eintrag nach einer Zeit ohne Verkehr. Die Option
  `PersistentKeepalive` sendet in festen Abständen ein leeres Paket und hält den Eintrag
  aufrecht.
- Wechselt ein Client seine öffentliche IP-Adresse (z.B. von WLAN auf Mobilfunk), sendet
  der Server an die neue Adresse, sobald ein authentifiziertes Paket von dort eintrifft
  (*Roaming*). Die Verbindung muss nicht neu aufgebaut werden.

## Grenzen

WireGuard beschränkt sich auf den verschlüsselten Tunnel. Folgende Funktionen sind nicht
Teil des Protokolls:

- **Keine Benutzerverwaltung:** Die Authentifizierung erfolgt je Gerät über das
  Key Pair, nicht je Benutzer über Kennwort, RADIUS oder LDAP. Eine
  Multi-Factor Authentication (MFA) ist nicht vorgesehen.
- **Keine dynamische Adressvergabe:** Die Tunnel-Adresse jedes Clients wird statisch in
  dessen Konfiguration und in der Konfiguration des Servers eingetragen. DHCP über den
  Tunnel gibt es nicht.
- **Keine Verteilung der Konfiguration:** Keys und Konfigurationsdateien müssen auf
  einem eigenen, sicheren Weg zu den Clients gelangen.
- **Kein Routing-Protokoll:** Die `AllowedIPs` sind statisch. Ein automatischer Wechsel
  auf einen zweiten Server bei Ausfall ist nicht vorgesehen.

## Skalierung

WireGuard skaliert technisch gut, administrativ dagegen schlecht: Das Protokoll
verarbeitet hohe Datenraten und viele Peers, die manuelle Pflege von Keys und
Konfigurationen wird mit wachsender Zahl an Peers jedoch aufwendig.

### Leistung

- WireGuard ist im Kernel implementiert (Linux-Kernel, WireGuardNT unter Windows). Ver-
  und Entschlüsselung werden auf alle CPU-Kerne verteilt.
- ChaCha20-Poly1305 benötigt keine Hardwarebeschleunigung wie AES und erreicht daher
  auch auf kleinen Routern und Mobilgeräten hohe Datenraten.
- Der Code-Umfang ist mit rund 4.000 Zeilen im Linux-Kernel gering; er ist damit
  wesentlich leichter zu prüfen als die Implementierungen von IPSec oder OpenVPN.

### Anzahl der Peers

- Eine Schnittstelle kann mehrere Tausend Peers verwalten. Eingehende Pakete ordnet
  WireGuard über einen Index im Header direkt dem Peer zu, ausgehende Pakete über eine
  Suche nach dem längsten passenden Präfix in den `AllowedIPs`.
- Inaktive Peers erzeugen keinen Datenverkehr und belegen nur wenige Bytes Speicher.
  Ohne `PersistentKeepalive` sendet ein Peer nur, wenn Nutzdaten anfallen.
- Ein Handshake benötigt einen Round Trip und wird alle zwei Minuten erneuert. Bei hoher
  Last schützt ein Cookie-Mechanismus den Server vor einer Überlastung durch gefälschte
  Handshakes.

### Topologie

| | Hub-and-Spoke | Full Mesh |
|---|---|---|
| Aufbau | ein zentraler Server, alle Clients verbinden sich mit ihm | jeder Peer ist mit jedem anderen verbunden |
| Abschnitte `[Peer]` bei n Teilnehmern | n auf dem Server, 1 je Client | n − 1 je Peer |
| Anzahl der Tunnel | n | n · (n − 1) / 2 |
| Beispiel 10 Teilnehmer | 10 Tunnel | 45 Tunnel |
| Beispiel 50 Teilnehmer | 50 Tunnel | 1.225 Tunnel |
| Nachteil | Server ist Single Point of Failure; Verkehr zwischen Clients läuft über den Server | Aufwand für Keys und Konfiguration wächst quadratisch |

Die „Übung: VPN mit WireGuard“ verwendet Hub-and-Spoke mit je einem Client; in der
„Übung: site to site mit WireGuard“ sind die beiden Router-VMs als kleinstes Full Mesh
verbunden.

### Verwaltung

Die unter „Grenzen“ genannten Einschränkungen wachsen mit der Zahl der Peers: Jeder neue
Peer muss bei allen Gegenstellen eingetragen werden, und das Sperren eines Zugangs
erfordert eine Änderung auf allen Gegenstellen.

Für größere Umgebungen trennen Produkte auf Basis von WireGuard die Verwaltung
(*Control Plane*) vom verschlüsselten Datenverkehr (*Data Plane*). WireGuard übernimmt
nur den Datenverkehr; ein zentraler Dienst verteilt die Public Keys und Konfigurationen
automatisch, meldet Benutzer über einen Identity Provider mit Multi-Factor
Authentication (MFA) an und vermittelt direkte Verbindungen zwischen Peers auch durch
NAT-Router hindurch. Beispiele sind Tailscale, Headscale (Open Source), NetBird und
Firezone.

Für die Einwahl in ein Windows-Netzwerk mit Benutzerkonten aus dem Active Directory
bleiben SSTP oder IPSec über RRAS die naheliegende Lösung mit Bordmitteln.

## Vergleich

|  | PPTP | SSTP | IPSec | WireGuard |
|---|---|---|---|---|
| Transport | TCP 1723 + GRE | TCP 443 | UDP 500/4500 + ESP | UDP, Port frei wählbar |
| Authentifizierung | Benutzername, Kennwort | Benutzer + Zertifikat | Zertifikat oder Pre-Shared Key | Key Pair je Gerät |
| Verfahren aushandelbar | ja | ja | ja | nein |
| Windows-Bordmittel | ja | ja | ja | nein (eigene Anwendung) |
| Sicherheit | unsicher | sicher | sicher | sicher |
