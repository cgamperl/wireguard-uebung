# Übung: VPN mit WireGuard

In dieser Übung konfigurieren Sie die Router-VM als WireGuard-Server. Die Client-VM Ihrer
Übungspartnerin bzw. Ihres Übungspartners verbindet sich über das Kursnetzwerk mit diesem
Server und greift über den Tunnel auf Ihr host-only LAN zu (host to network).

In der „Übung: Routing und NAT“ schlug der Ping auf die interne IP-Adresse der Client-VM
einer anderen Teilnehmerin bzw. eines anderen Teilnehmers fehl. Nach dieser Übung ist
genau diese Adresse über den VPN-Tunnel erreichbar.

Die Übung wird paarweise durchgeführt. Beide Arbeitsplätze übernehmen beide Rollen: Die
eigene Router-VM dient als Server für die Client-VM der Übungspartnerin bzw. des
Übungspartners, die eigene Client-VM verbindet sich mit deren bzw. dessen Router-VM.

## Aufgaben

1. Bereiten Sie die Umgebung vor
2. Installieren Sie WireGuard
3. Richten Sie den WireGuard-Server ein
4. Richten Sie den WireGuard-Client ein
5. Konfigurieren Sie die Firewall
6. Aktivieren Sie IP-Forwarding ins host-only LAN
7. Testen Sie die Verbindung
8. Interpretieren Sie die Ergebnisse

## 1. Bereiten Sie die Umgebung vor

### Ausgangszustand

Für diese Übung werden die Router-VM und die Client-VM aus der „Übung: Routing und NAT“
verwendet. Auf der Router-VM muss Routing und RAS so konfiguriert sein wie am Ende jener
Übung: „Benutzerdefinierte Konfiguration“ mit „NAT“ und „LAN-Routing“, NAT auf der
Schnittstelle „WIFI“.

Wurde die „Übung: VPN“ mit PPTP bereits durchgeführt, ist Routing und RAS stattdessen als
„VPN-Zugriff und NAT“ konfiguriert. Dabei können statische Paketfilter auf der
Schnittstelle „WIFI“ aktiv sein, die ausschließlich VPN-Verkehr zulassen und WireGuard
blockieren. Entfernen Sie in diesem Fall die Konfiguration mit „Routing und RAS
deaktivieren“ und richten Sie Routing und RAS erneut ein, wie in der „Übung: Routing und
NAT“ in den Aufgaben 4 und 7 beschrieben.

### Netzwerkskizze

<!--@include: ./bilder/topologie.svg-->

Die Skizze zeigt eine Richtung: Client-VM B verbindet sich mit Router-VM A und greift auf
Client-VM A zu. Die Gegenrichtung (Client-VM A zu Router-VM B) wird mit vertauschten
Werten auf dieselbe Weise eingerichtet.

Die Tunnel-Pakete der Client-VM B laufen als gewöhnliche UDP-Pakete über die NAT der
Router-VM B in das Kursnetzwerk und von dort an die externe IP-Adresse 172.20.1.X der
Router-VM A.

### Adressen festlegen

Das Tunnel-Netz Ihres WireGuard-Servers wird nach derselben Regel gebildet wie Ihr
host-only LAN: Das letzte Oktett der IP-Adresse Ihrer Router-VM im Kursnetzwerk bestimmt
das Subnetz. Bei der IP-Adresse 172.20.1.**113** lautet das Tunnel-Netz 10.**113**.0.0/24.

In dieser Übung steht **X** für das letzte Oktett der Router-VM von Arbeitsplatz A und
**Y** für das letzte Oktett der Router-VM von Arbeitsplatz B.

Legen Sie gemeinsam mit Ihrer Übungspartnerin bzw. Ihrem Übungspartner fest, welcher
Arbeitsplatz A und welcher B ist, und tragen Sie beide Oktette oben in der Kopfzeile in
die Felder **A** und **B** ein. Die Seite setzt die Werte dann in alle Adressen,
Konfigurationen, Befehle und Netzwerkskizzen ein, auch beim Kopieren. Die Werte bleiben
erhalten, bis der Browser geschlossen wird. <span class="xy-hint">Ohne Eintrag sind X und Y in allen Adressen
selbst durch die Werte Ihrer Arbeitsplätze zu ersetzen.</span>

Die Tunnel-Adresse einer Client-VM wird nach derselben Regel gebildet: Das Netz stammt
vom Server, das letzte Oktett von der Router-VM des eigenen Arbeitsplatzes. Die Client-VM
von Arbeitsplatz B erhält im Tunnel-Netz der Router-VM A daher die Adresse 10.X.0.Y.
Dadurch bleiben die Tunnel-Adressen eindeutig, auch wenn sich mehrere Client-VMs mit
derselben Router-VM verbinden; jede Client-VM erhält dort einen eigenen Abschnitt
`[Peer]`.

| Wert | Arbeitsplatz A | Arbeitsplatz B |
|---|---|---|
| Router-VM, Adapter „WIFI“ (externe IP-Adresse) | 172.20.1.X | 172.20.1.Y |
| Router-VM, Adapter „LAN“ (interne IP-Adresse) | 192.168.X.254 | 192.168.Y.254 |
| Client-VM | 192.168.X.10 | 192.168.Y.10 |
| host-only LAN | 192.168.X.0/24 | 192.168.Y.0/24 |
| Tunnel-Netz des eigenen Servers | 10.X.0.0/24 | 10.Y.0.0/24 |
| Tunnel-Adresse des eigenen Servers | 10.X.0.1 | 10.Y.0.1 |
| Tunnel-Adresse der Partner-Client-VM | 10.X.0.Y | 10.Y.0.X |

## 2. Installieren Sie WireGuard

Laden Sie das Installationspaket für Windows von
[wireguard.com/install](https://www.wireguard.com/install/) herunter, oder verwenden Sie
das von Ihrem Trainer bereitgestellte Paket. Installieren Sie WireGuard sowohl auf der
Router-VM als auch auf der Client-VM. Die Installation erfordert Administratorrechte.

Nach der Installation startet die Anwendung und erscheint als Symbol im
Infobereich der Taskleiste.

## 3. Richten Sie den WireGuard-Server ein

Die folgenden Schritte erfolgen auf der **Router-VM**.

### Key Pair erzeugen

Öffnen Sie WireGuard und wählen Sie neben der Schaltfläche „Tunnel hinzufügen“ den
Eintrag „Einen leeren Tunnel hinzufügen…“. Der Dialog „Einen neuen Tunnel erstellen“
enthält bereits einen Abschnitt `[Interface]` mit einem neu erzeugten Private Key.
Der zugehörige Public Key wird oberhalb der Konfiguration unter „Öffentlicher
Schlüssel“ angezeigt.

Geben Sie dem Tunnel den Namen `wg-server`. Unter diesem Namen legt Windows den
Netzwerkadapter des Tunnels an.

Übermitteln Sie den Public Key der Router-VM an Ihre Übungspartnerin bzw.
Ihren Übungspartner. Ein Public Key kann über einen beliebigen Weg
weitergegeben werden, etwa per Chat oder als Textdatei auf einer Freigabe. Der Private
Key wird nicht weitergegeben.

### Konfiguration eintragen

Ergänzen Sie die Konfiguration. Die Zeile `PrivateKey` bleibt unverändert; den
Public Key der Partner-Client-VM erhalten Sie in der 4. Aufgabe von Ihrer
Übungspartnerin bzw. Ihrem Übungspartner.

```ini
[Interface]
PrivateKey = <automatisch erzeugt>
Address = 10.X.0.1/24
ListenPort = 51820

[Peer]
PublicKey = <Public Key der Client-VM B>
AllowedIPs = 10.X.0.Y/32
```

| Eintrag | Bedeutung |
|---|---|
| `Address` | Tunnel-Adresse der Router-VM mit Maske des Tunnel-Netzes |
| `ListenPort` | UDP-Port, auf dem die Router-VM eingehende Verbindungen annimmt |
| `PublicKey` | Public Key des Peers, der sich verbinden darf |
| `AllowedIPs` | ausschließlich die Tunnel-Adresse dieses Peers |

Ein Eintrag `Endpoint` fehlt auf dem Server absichtlich: Die Router-VM baut keine
Verbindung auf, sondern übernimmt die Source-Adresse des ersten gültigen Pakets der
Client-VM.

Speichern Sie die Konfiguration und aktivieren Sie den Tunnel mit „Aktivieren“. Der
Status wechselt auf „Aktiv“. Solange sich keine Client-VM verbunden hat, zeigt der
Abschnitt „Teilnehmer“ keinen Wert für „Letzter Schlüsseltausch“.

## 4. Richten Sie den WireGuard-Client ein

Die folgenden Schritte erfolgen auf der **Client-VM** und richten die Verbindung zur
Router-VM Ihrer Übungspartnerin bzw. Ihres Übungspartners ein. Das Beispiel zeigt die
Werte der Client-VM B, die sich mit der Router-VM A verbindet.

Legen Sie wie in der 3. Aufgabe einen leeren Tunnel an und geben Sie ihm den Namen
`wg-zu-A` (bzw. den Buchstaben des Partner-Arbeitsplatzes). Übermitteln Sie den
angezeigten Public Key an Ihre Übungspartnerin bzw. Ihren Übungspartner, die
bzw. der ihn auf der eigenen Router-VM unter `[Peer]` einträgt.

```ini
[Interface]
PrivateKey = <automatisch erzeugt>
Address = 10.X.0.Y/24

[Peer]
PublicKey = <Public Key der Router-VM A>
AllowedIPs = 10.X.0.0/24, 192.168.X.0/24
Endpoint = 172.20.1.X:51820
PersistentKeepalive = 25
```

| Eintrag | Bedeutung |
|---|---|
| `Address` | Tunnel-Adresse der Client-VM: Netz des Servers, letztes Oktett der eigenen Router-VM |
| `AllowedIPs` | Tunnel-Netz und host-only LAN des Partner-Arbeitsplatzes: Diese Netze werden über den Tunnel erreicht |
| `Endpoint` | externe IP-Adresse und Port der Partner-Router-VM im Kursnetzwerk |
| `PersistentKeepalive` | Keepalive-Paket alle 25 Sekunden, hält den NAT-Eintrag der eigenen Router-VM aufrecht |

Speichern Sie die Konfiguration, aktivieren Sie den Tunnel aber erst nach der 5. Aufgabe.

## 5. Konfigurieren Sie die Firewall

Die Windows Defender Firewall verhindert die Verbindung an bis zu drei Stellen. Alle
Regeln werden in der Verwaltungskonsole „Windows Defender Firewall mit erweiterter
Sicherheit“ eingerichtet, wie in der „Übung: Windows Defender Firewall“ beschrieben
(Netzwerk- und Interneteinstellungen, Windows-Firewall, „Erweiterte Einstellungen“).

Wurde die Firewall der Router-VM wie in der „Übung: Routing und NAT“ für alle Netzwerke
deaktiviert, entfallen die beiden Regeln für die Router-VM. Die Regel für die Client-VM
ist in jedem Fall erforderlich.

### Router-VM: manuelle Regel für WireGuard

WireGuard legt bei der Installation keine Firewall-Regel für den `ListenPort` an.
Eingehende UDP-Pakete an Port 51820 werden ohne eigene Regel verworfen.

Erstellen Sie unter „Eingehende Regeln“ über „Neue Regel…“ im Aktionsmenü eine
Zulassungsregel:

| Schritt im Assistenten | Auswahl |
|---|---|
| Regeltyp | „Port“ |
| Protokolle und Ports | „UDP“, „Bestimmte lokale Ports“: 51820 |
| Aktion | „Verbindung zulassen“ |
| Profil | alle Profile |
| Name | „WireGuard – Port 51820 (UDP)“ |

### Router-VM: ICMP über den Tunnel

Windows ordnet den Adapter `wg-server` beim Aktivieren des Tunnels dem Profil
„Öffentliches Netzwerk“ zu. Unter „Firewall- & Netzwerkschutz“ ist das Profil danach als
„(aktiv)“ gekennzeichnet. Ohne passende Regel bleibt ein Ping auf die Tunnel-Adresse der
Router-VM daher unbeantwortet.

Aktivieren Sie unter „Eingehende Regeln“ die Zulassungsregel „Datei- und
Druckerfreigabe (Echoanforderung - ICMPv4 eingehend)“ mit einem Rechtsklick und
„Aktivieren“.

### Client-VM: ICMP aus dem Tunnel-Netz

Die eigene Client-VM ist das Ziel, auf das die Partner-Client-VM über den Tunnel
zugreift. Deren Pakete treffen mit einer Source-Adresse aus dem Tunnel-Netz ein, also aus
einem fremden Netz.

Aktivieren Sie auch auf der Client-VM die Regel „Datei- und Druckerfreigabe
(Echoanforderung - ICMPv4 eingehend)“. Unter Windows 11 existiert diese Regel je Profil
einmal; aktivieren Sie alle Einträge. Kontrollieren Sie anschließend in den
Eigenschaften jedes Eintrags die Registerkarte „Bereich“: Ist unter „Remote-IP-Adresse“
nur „Lokales Subnetz“ eingetragen, beantwortet die Client-VM keine Pings aus dem
Tunnel-Netz. Fügen Sie in diesem Fall über „Hinzufügen…“ das Tunnel-Netz des eigenen
Servers hinzu, auf Arbeitsplatz A also 10.X.0.0/24.

Aktivieren Sie anschließend auf der Client-VM den Tunnel aus der 4. Aufgabe.

## 6. Aktivieren Sie IP-Forwarding ins host-only LAN

Damit die Partner-Client-VM nicht nur die Router-VM, sondern auch das host-only LAN
dahinter erreicht, muss die Router-VM Pakete vom Adapter `wg-server` an den Adapter „LAN“
weiterleiten (IP-Forwarding). Ob ein Adapter weiterleitet, legt Windows je Adapter fest.

Routing und RAS verwaltet nur die Adapter „WIFI“ und „LAN“. Den Adapter `wg-server` bietet
Routing und RAS nicht als Schnittstelle an; er erscheint weder unter „IPv4“, „Allgemein“
noch im Dialog „Neue Schnittstelle…“. Das IP-Forwarding des Adapters wird daher in einer
CMD-Shell geprüft.

Zeigen Sie auf der **Router-VM** bei aktivem Tunnel die Einstellungen des Adapters an:

```
netsh interface ipv4 show interface "wg-server"
```

Die Zeile „Weiterleitung“ muss den Wert `enabled` zeigen. Zeigt sie `disabled`, aktivieren
Sie das IP-Forwarding in einer CMD-Shell mit Administratorrechten:

```
netsh interface ipv4 set interface "wg-server" forwarding=enabled
```

Eine Rückroute ist nicht erforderlich: Die Client-VM im host-only LAN sendet ihre
Antworten an Adressen aus dem Tunnel-Netz an ihr Standardgateway, die Router-VM. Die
Router-VM kennt das Tunnel-Netz über den Adapter `wg-server` und stellt die Antwort durch
den Tunnel zu. Die Pakete erreichen die Client-VM mit ihrer ursprünglichen Source-Adresse
aus dem Tunnel-Netz; es findet kein Source NAT statt, da NAT nur auf der Schnittstelle
„WIFI“ aktiv ist.

## 7. Testen Sie die Verbindung

Führen Sie die Tests auf der **Client-VM** in der angegebenen Reihenfolge in einer
CMD-Shell aus. Jeder Test prüft einen weiteren Abschnitt des Weges; schlägt ein Test
fehl, liegt die Ursache in dem Abschnitt, der hinzugekommen ist.

| Test | Befehl auf Client-VM B | Prüft |
|---|---|---|
| 1 | `ping 172.20.1.X` | externe IP-Adresse der Partner-Router-VM, erreichbar über die eigene NAT |
| 2 | `ping 10.X.0.1` | Tunnel, Keys und Firewall-Regeln der Partner-Router-VM |
| 3 | `ping 192.168.X.254` | interne IP-Adresse der Partner-Router-VM, Route über den Tunnel |
| 4 | `ping 192.168.X.10` | interne IP-Adresse der Partner-Client-VM, IP-Forwarding der Partner-Router-VM |
| 5 | `tracert -d 192.168.X.10` | Weg der Pakete |

Die Ausgabe von `tracert -d` zeigt zwei Stationen: zuerst die Tunnel-Adresse der
Partner-Router-VM (10.X.0.1), danach das Ziel. Die eigene Router-VM und das
Kursnetzwerk erscheinen nicht, da sie nur die verschlüsselten UDP-Pakete transportieren.

Den Zustand des Tunnels zeigt auf beiden Seiten die WireGuard-Anwendung: Im Abschnitt
„Teilnehmer“ des aktiven Tunnels zeigen „Letzter Schlüsseltausch“ und „Übertragen“, ob
und wie viele Daten durch den Tunnel laufen.

### Fehlersuche

| Symptom | Mögliche Ursache |
|---|---|
| „Letzter Schlüsseltausch“ bleibt leer | Firewall-Regel für UDP 51820 fehlt; `Endpoint` falsch; Public Keys vertauscht oder unvollständig kopiert; statische Paketfilter von Routing und RAS auf der Schnittstelle „WIFI“ |
| Handshake erfolgt, Test 2 schlägt fehl | ICMP-Regel auf der Router-VM fehlt; `AllowedIPs` auf dem Server enthält nicht die Tunnel-Adresse der Client-VM |
| Test 2 gelingt, Test 3 schlägt fehl | host-only LAN des Partner-Arbeitsplatzes fehlt in `AllowedIPs` der Client-VM |
| Test 3 gelingt, Test 4 schlägt fehl | „Weiterleitung“ des Adapters `wg-server` auf der Partner-Router-VM `disabled`; Bereich der ICMP-Regel auf der Partner-Client-VM auf „Lokales Subnetz“ beschränkt |

## 8. Interpretieren Sie die Ergebnisse

Zeigen Sie bei aktivem Tunnel die Routingtabelle Ihrer Client-VM mittels `route print`
in einer CMD-Shell an. Was hat sich gegenüber dem „Normalzustand“ ohne Tunnel verändert,
und aus welchen Einträgen der Konfiguration stammen die neuen Routen?

Zeigen Sie mittels `ipconfig /all` die bestehenden Adapter an. Was fällt Ihnen in Bezug
auf Adapternamen, Subnetzmaske, Standardgateway und DHCP des Tunnel-Adapters auf?
Vergleichen Sie das Ergebnis mit der VPN-Verbindung aus der „Übung: VPN“ mit PPTP.

Führen Sie den Befehl `tracert -d 192.168.X.10` zusätzlich mit deaktiviertem Tunnel
aus. Vergleichen Sie das Ergebnis mit dem `tracert` aus der „Übung: Routing und NAT“:
Warum erreicht die Client-VM das host-only LAN des Partner-Arbeitsplatzes nur über den
Tunnel?

Ersetzen Sie auf der Client-VM testweise den Eintrag `AllowedIPs` durch `10.X.0.0/24`
und wiederholen Sie die Tests 3 und 4. Welche Funktion von `AllowedIPs` zeigt das
Ergebnis?

Ersetzen Sie auf der Router-VM testweise den Eintrag `AllowedIPs` des Peers durch
`10.X.0.99/32`. Der Handshake findet weiterhin statt, Test 2 schlägt aber fehl.
Welche Funktion von `AllowedIPs` zeigt dieses Ergebnis? Stellen Sie anschließend beide
Konfigurationen wieder her.
