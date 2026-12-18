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

Für größere Umgebungen ergänzen Produkte auf Basis von WireGuard diese Funktionen um eine
zentrale Verwaltung mit Benutzeranmeldung. Für die Einwahl in ein Windows-Netzwerk mit
Benutzerkonten aus dem Active Directory bleiben SSTP oder IPSec über RRAS die
naheliegende Lösung mit Bordmitteln.

## Vergleich

|  | PPTP | SSTP | IPSec | WireGuard |
|---|---|---|---|---|
| Transport | TCP 1723 + GRE | TCP 443 | UDP 500/4500 + ESP | UDP, Port frei wählbar |
| Authentifizierung | Benutzername, Kennwort | Benutzer + Zertifikat | Zertifikat oder Pre-Shared Key | Key Pair je Gerät |
| Verfahren aushandelbar | ja | ja | ja | nein |
| Windows-Bordmittel | ja | ja | ja | nein (eigene Anwendung) |
| Sicherheit | unsicher | sicher | sicher | sicher |
