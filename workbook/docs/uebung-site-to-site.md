# Übung: site to site mit WireGuard

In dieser Übung verbinden Sie die Router-VMs beider Arbeitsplätze direkt über einen
WireGuard-Tunnel. Danach erreichen sich die beiden host-only LANs gegenseitig, ohne dass
auf den Client-VMs ein VPN-Client aktiv ist (site to site).

In der „Übung: VPN mit WireGuard“ baute jede Client-VM einen eigenen Tunnel auf
(host to network). Bei site to site übernehmen die Router-VMs den Tunnel für das gesamte
host-only LAN. Die Client-VMs senden ihre Pakete wie gewohnt an ihr Standardgateway und
benötigen keine Konfiguration.

Die Übung wird paarweise durchgeführt und setzt die „Übung: VPN mit WireGuard“ voraus.
Beide Router-VMs werden gleichartig konfiguriert; jede ist zugleich „Server“ und
„Client“.

## Aufgaben

1. Bereiten Sie die Umgebung vor
2. Tragen Sie die Partner-Router-VM als Peer ein
3. Konfigurieren Sie die Firewall
4. Aktivieren Sie IP-Forwarding
5. Testen Sie die Verbindung
6. Interpretieren Sie die Ergebnisse

## 1. Bereiten Sie die Umgebung vor

### Ausgangszustand

Verwendet wird der Zustand am Ende der „Übung: VPN mit WireGuard“:

- Auf beiden Router-VMs ist der Tunnel `wg-server` eingerichtet und aktiv.
- Auf beiden Router-VMs besteht die Firewall-Regel „WireGuard – Port 51820 (UDP)“, sofern
  die Firewall der Router-VM aktiviert ist.
- Routing und RAS ist wie in der „Übung: Routing und NAT“ konfiguriert.

Deaktivieren Sie auf **beiden Client-VMs** den Tunnel aus der „Übung: VPN mit WireGuard“
(`wg-zu-A` bzw. `wg-zu-B`) mit „Deaktivieren“. Solange dieser Tunnel aktiv ist, leitet die
Client-VM Pakete an das host-only LAN des Partner-Arbeitsplatzes über den eigenen Tunnel
und nicht über die Router-VM.

### Netzwerkskizze

<!--@include: ./bilder/topologie-site-to-site.svg-->

Die Pakete der Client-VM B an die Client-VM A laufen unverschlüsselt an die Router-VM B.
Diese verschlüsselt sie und sendet sie als UDP-Pakete über das Kursnetzwerk an die
Router-VM A, die sie entschlüsselt und in das host-only LAN A weiterleitet. Die Antworten
nehmen denselben Weg in umgekehrter Richtung.

### Adressen festlegen

Die Übung verwendet ausschließlich Adressen aus der „Übung: VPN mit WireGuard“. Neu ist
nur die Zuordnung: Jede Router-VM erreicht die Tunnel-Adresse und das host-only LAN der
Partner-Router-VM über den Tunnel.

Wie in der „Übung: VPN mit WireGuard“ steht **X** für das letzte Oktett der Router-VM von
Arbeitsplatz A und **Y** für das letzte Oktett der Router-VM von Arbeitsplatz B. Die in
der Kopfzeile unter **A** und **B** eingetragenen Werte gelten auch auf dieser Seite.
<span class="xy-hint">Ohne Eintrag sind X und Y selbst zu ersetzen.</span>

| Wert | Arbeitsplatz A | Arbeitsplatz B |
|---|---|---|
| Router-VM, Adapter „WIFI“ (externe IP-Adresse) | 172.20.1.X | 172.20.1.Y |
| Tunnel-Adresse der Router-VM (`wg-server`) | 10.X.0.1 | 10.Y.0.1 |
| host-only LAN | 192.168.X.0/24 | 192.168.Y.0/24 |
| Client-VM | 192.168.X.10 | 192.168.Y.10 |

## 2. Tragen Sie die Partner-Router-VM als Peer ein

Die folgenden Schritte erfolgen auf **beiden Router-VMs**. Das Beispiel zeigt die
Konfiguration der Router-VM A.

Übermitteln Sie den Public Key Ihrer Router-VM an Ihre Übungspartnerin bzw. Ihren
Übungspartner. Es ist derselbe Public Key wie in der „Übung: VPN mit WireGuard“; er wird
in der WireGuard-Anwendung beim Tunnel `wg-server` unter „Öffentlicher Schlüssel“
angezeigt.

Wählen Sie in der WireGuard-Anwendung den Tunnel `wg-server` und „Bearbeiten“. Ergänzen
Sie die Konfiguration um einen zweiten Abschnitt `[Peer]`. Der vorhandene Abschnitt
`[Peer]` für die Partner-Client-VM bleibt unverändert.

```ini
[Interface]
PrivateKey = <unverändert>
Address = 10.X.0.1/24
ListenPort = 51820

[Peer]
# Partner-Client-VM aus der Übung: VPN mit WireGuard
PublicKey = <Public Key der Client-VM B>
AllowedIPs = 10.X.0.Y/32

[Peer]
# Partner-Router-VM
PublicKey = <Public Key der Router-VM B>
AllowedIPs = 10.Y.0.1/32, 192.168.Y.0/24
Endpoint = 172.20.1.Y:51820
```

| Eintrag | Bedeutung |
|---|---|
| `PublicKey` | Public Key der Partner-Router-VM |
| `AllowedIPs` | Tunnel-Adresse und host-only LAN der Partner-Router-VM: Pakete an diese Adressen sendet die Router-VM durch den Tunnel, Pakete von diesen Adressen nimmt sie aus dem Tunnel an |
| `Endpoint` | externe IP-Adresse und Port der Partner-Router-VM im Kursnetzwerk |

Die Router-VM B erhält die spiegelbildliche Konfiguration mit `AllowedIPs = 10.X.0.1/32,
192.168.X.0/24` und `Endpoint = 172.20.1.X:51820`.

Beide Router-VMs tragen sowohl einen `ListenPort` als auch einen `Endpoint`. Jede Seite
kann den Handshake einleiten; die Unterscheidung zwischen Server und Client entfällt.
Ein `PersistentKeepalive` ist nicht erforderlich, da zwischen den Router-VMs kein
NAT-Router liegt.

Die `AllowedIPs` der beiden Peers dürfen sich nicht überschneiden. Die Tunnel-Adresse der
Partner-Client-VM (10.X.0.Y/32) und die Adressen der Partner-Router-VM liegen in
getrennten Bereichen.

Speichern Sie die Konfiguration mit „Speichern“.

## 3. Konfigurieren Sie die Firewall

Die Pakete der Partner-Client-VM treffen jetzt mit deren LAN-Adresse als Source-Adresse
ein, auf Arbeitsplatz A also aus 192.168.Y.0/24, und nicht mehr mit einer Adresse aus dem
Tunnel-Netz.

### Client-VM: ICMP aus dem Partner-LAN

Öffnen Sie auf der Client-VM die Eigenschaften der Regel „Datei- und Druckerfreigabe
(Echoanforderung - ICMPv4 eingehend)“, die Sie in der „Übung: VPN mit WireGuard“
aktiviert haben. Fügen Sie auf der Registerkarte „Bereich“ unter „Remote-IP-Adresse“ über
„Hinzufügen…“ das host-only LAN des Partner-Arbeitsplatzes hinzu, auf Arbeitsplatz A also
192.168.Y.0/24. Unter Windows 11 gilt dies für jeden Eintrag der Regel.

### Router-VM: ICMP aus dem Partner-LAN

Ist die Firewall der Router-VM aktiviert, ergänzen Sie den Bereich der Regel „Datei- und
Druckerfreigabe (Echoanforderung - ICMPv4 eingehend)“ auf der Router-VM auf dieselbe
Weise. Fügen Sie hier zusätzlich die Tunnel-Adresse der Partner-Router-VM hinzu, auf
Arbeitsplatz A also 10.Y.0.1: Pings, die direkt auf der Partner-Router-VM ausgeführt
werden, tragen diese Adresse als Source-Adresse. Wurde die Firewall der Router-VM für alle
Netzwerke deaktiviert, entfällt dieser Schritt.

Die Regel „WireGuard – Port 51820 (UDP)“ besteht bereits und lässt auch die Pakete der
Partner-Router-VM zu.

## 4. Aktivieren Sie IP-Forwarding

Die Router-VM leitet jetzt in beide Richtungen weiter: Pakete aus dem eigenen host-only
LAN vom Adapter „LAN“ an den Adapter `wg-server`, und Pakete aus dem Tunnel vom Adapter
`wg-server` an den Adapter „LAN“.

Prüfen Sie auf **beiden Router-VMs** wie in der 6. Aufgabe der „Übung: VPN mit
WireGuard“ mit `netsh interface ipv4 show interface "wg-server"`, ob die Zeile
„Weiterleitung“ den Wert `enabled` zeigt, und aktivieren Sie das IP-Forwarding
andernfalls mit `netsh interface ipv4 set interface "wg-server" forwarding=enabled`.

Eine statische Route ist auf keiner Seite erforderlich. Für jeden Eintrag in `AllowedIPs`
trägt WireGuard eine Route über den Adapter `wg-server` in die Routingtabelle der
Router-VM ein. Die Client-VMs senden Pakete an fremde Netze ohnehin an ihr
Standardgateway, die eigene Router-VM.

## 5. Testen Sie die Verbindung

Führen Sie die Tests in einer CMD-Shell in der angegebenen Reihenfolge aus. Die Tests 1
und 2 erfolgen auf der **Router-VM**, die Tests 3 bis 5 auf der **Client-VM**.

| Test | VM | Befehl auf Arbeitsplatz B | Prüft |
|---|---|---|---|
| 1 | Router-VM | `ping 10.X.0.1` | Tunnel zwischen den Router-VMs, Keys, `Endpoint` |
| 2 | Router-VM | `ping 192.168.X.254` | Route in das Partner-LAN über den Tunnel |
| 3 | Client-VM | `ping 192.168.X.254` | Weiterleitung der eigenen Router-VM vom Adapter „LAN“ in den Tunnel |
| 4 | Client-VM | `ping 192.168.X.10` | IP-Forwarding der Partner-Router-VM, Firewall-Regel der Partner-Client-VM |
| 5 | Client-VM | `tracert -d 192.168.X.10` | Weg der Pakete |

Die Ausgabe von `tracert -d` zeigt drei Stationen: die eigene Router-VM
(192.168.Y.254), die Tunnel-Adresse der Partner-Router-VM (10.X.0.1) und das Ziel.
Das Kursnetzwerk erscheint nicht, da es nur die verschlüsselten UDP-Pakete transportiert.

In der WireGuard-Anwendung der Router-VM zeigt der Abschnitt „Teilnehmer“ beide Peers.
„Letzter Schlüsseltausch“ und „Übertragen“ des neuen Peers zeigen, ob Daten zwischen den
Router-VMs durch den Tunnel laufen.

### Fehlersuche

| Symptom | Mögliche Ursache |
|---|---|
| „Letzter Schlüsseltausch“ des neuen Peers bleibt leer | Public Keys der Router-VMs vertauscht oder unvollständig kopiert; `Endpoint` falsch; Konfiguration nur auf einer Router-VM ergänzt |
| Handshake erfolgt, Test 1 schlägt fehl | Tunnel-Adresse der eigenen Router-VM fehlt im Bereich der ICMP-Regel auf der Partner-Router-VM |
| Test 1 gelingt, Test 2 schlägt fehl | host-only LAN des Partner-Arbeitsplatzes fehlt in `AllowedIPs`; Bereich der ICMP-Regel auf der Partner-Router-VM nicht ergänzt |
| Test 2 gelingt, Test 3 schlägt fehl | „Weiterleitung“ des Adapters `wg-server` auf der eigenen Router-VM `disabled`; Tunnel `wg-zu-…` auf der Client-VM noch aktiv |
| Test 3 gelingt, Test 4 schlägt fehl | „Weiterleitung“ des Adapters `wg-server` auf der Partner-Router-VM `disabled`; Bereich der ICMP-Regel auf der Partner-Client-VM nicht ergänzt; eigenes host-only LAN fehlt in den `AllowedIPs` der Partner-Router-VM |

Zeigt `route print` auf der Router-VM keine Route für das Partner-LAN über den Adapter
`wg-server`, deaktivieren und aktivieren Sie den Tunnel und prüfen Sie anschließend die
„Weiterleitung“ des Adapters erneut.

## 6. Interpretieren Sie die Ergebnisse

Zeigen Sie auf der Router-VM mittels `route print` die Routingtabelle an. Aus welchen
Einträgen der Konfiguration stammen die Routen über den Adapter `wg-server`? Vergleichen
Sie mit der Routingtabelle der Client-VM: Warum enthält sie keine dieser Routen?

Welche Source-Adresse tragen die Pakete der Partner-Client-VM, wenn sie bei Ihrer
Client-VM eintreffen? Vergleichen Sie mit der „Übung: VPN mit WireGuard“ und begründen Sie,
warum die Firewall-Regel der Client-VM erneut angepasst werden musste.

Aktivieren Sie auf der Client-VM testweise wieder den Tunnel `wg-zu-…` und führen Sie
`tracert -d` auf die Partner-Client-VM erneut aus. Welchen Weg nehmen die Pakete jetzt,
und warum? Deaktivieren Sie den Tunnel anschließend wieder.

Ein dritter Arbeitsplatz soll mit beiden bestehenden Arbeitsplätzen über site to site
verbunden werden. Wie viele Abschnitte `[Peer]` sind auf jeder Router-VM einzutragen,
und wie viele wären es bei zehn Arbeitsplätzen, die alle direkt miteinander verbunden
sind? Vergleichen Sie mit dem Abschnitt „Skalierung“ auf der Seite
[WireGuard](./theorie#skalierung).
