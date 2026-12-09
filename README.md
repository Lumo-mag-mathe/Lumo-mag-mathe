# MatheQuest Core 0.3 – Organic Adventure Edition

Lern- und Spielplattform für Kopfrechnen (Klasse 5–10, Schwerpunkt Jg. 8) mit drei gleichwertigen Lernpfaden und dem Adventure Runner „Der magische Wald“.

## Öffnen

- **Einfach:** `mathequest-core-0.3.html` doppelklicken. Eine einzige Datei, kein Server, kein Internet nötig.
- **Modular (für die Weiterentwicklung):** Ordner `mathequest/`, darin `index.html`. Läuft ebenfalls per Doppelklick.
- **Als App installieren (PWA, offline):** nur, wenn der Ordner über **https** bereitgestellt wird (z. B. GitHub Pages, Schulserver). Per Doppelklick oder im Artefakt-Fenster gibt es keinen Service Worker.

## Neu in 0.3 (gegenüber 0.2)

**Abenteuer**
- Neue organische Optik: geschichteter Wald mit Parallax, Lichtstrahlen, Nebel, Wasser, Wasserfall, bewegtes Gras, Glühwürmchen. Keine Neon-Optik mehr.
- Eigene Spielfigur **Lumo** (runder Moosgeist mit Blattspross): Lauf-, Sprung- und Landeanimation, Blinzeln, Freude beim Sammeln, Erschrecken bei Kollision.
- 5 handgestaltete Level mit eigener Strecke: Lichtung der Glühpilze (Sprung, variable Höhe) · Wurzelpfad (Doppelsprung, Stufen, Dornen) · Bach der Seerosen (Wasser, Seerosen) · Schwebende Blätter (bewegliche Plattformen) · Herz des Waldes (alles kombiniert).
- Variable Sprunghöhe (kurz tippen / länger halten), Doppelsprung (ab Level 2), Sprungpuffer (0,13 s), Kulanzzeit an Kanten (0,10 s), Kontrollpunkte (Laternenblumen), Zielportal.
- Je Level ein versteckter Glühsamen. Sterne: 1 = Ziel, 2 = mind. die Hälfte der Kristalle, 3 = alle. Kriterien stehen vor dem Start.
- Fehler kosten nichts: Neustart am Kontrollpunkt, keine Coins, keine XP verloren.
- Automatische Pause bei Tab-/App-Wechsel, Esc/Pause-Symbol, Vollbild (wenn möglich), Hinweis auf Querformat.

**Mathe**
- Neuer, getrennter Generator für die 15 Themen aus 0.2, je 3 Stufen, mit Rechenweg und typischen Fehlerfallen.
- 5 Hilfestufen: Denkimpuls → Bild (Zahlenstrahl, Punktefeld, Stellenwerttafel, Bruchstreifen, Prozentstreifen, Vorzeichenregel, Rechenreihenfolge) → Schritte (letzter Schritt selbst) → ähnliche Beispielaufgabe → neue Aufgabe selbst probieren.
- Mit Hilfe gelöst = volle Belohnung. „Lösung ansehen“ zählt nicht als gelöst; danach folgt eine ähnliche Aufgabe.
- Brüche mit getrennten Feldern für Zähler und Nenner; gleichwertige Brüche werden akzeptiert, mit Hinweis auf die gekürzte Form.
- Eingabe: Komma und Punkt, „−“-Taste für Tablets, € und % werden ignoriert. „1.000“ ist mehrdeutig und wird nachgefragt statt gewertet.
- Einfaches adaptives Lernen: Stufe steigt nach 4 von 5 sicheren Lösungen, sinkt nach mehreren Misserfolgen. Fehlermuster erscheinen erst ab 3 verschiedenen Aufgaben. „Gemischt“ wählt Übungsbedarf etwas häufiger.

**Behobene Fehler aus 0.2**
- Tipp-Stufe 2 zeigte das Ergebnis, trotzdem gab es volle Belohnung.
- „Grundrechenarten“ im Grundkurs erzeugte teils ungewollt negative Ergebnisse; Aufgaben mit · 1 und : 1.
- Brüche konnten nur als Text „a/b“ eingegeben werden; „1.000“ wurde als 1 gewertet.
- Hilfe-Stufe 3 tauschte die Aufgabe ohne Erklärung aus.
- „Daten löschen“ nutzte ein Browser-Dialogfenster (in manchen Umgebungen blockiert); jetzt eigener Dialog mit Sicherungshinweis.
- Level waren nur schnellere/längere Kopien.

**Speicherung**
- Neuer Schlüssel `mathequest-core-03`, Spielstände aus `mathequest-core-02` und `-01` werden beim ersten Start übernommen (Coins, XP, Statistik, Tagesziel, bezahlte Level, Sterne, Skins). Alte Daten bleiben als Sicherung liegen.
- Beschädigte Daten werden gesichert und repariert. Export als Datei oder Text, Import aus Datei oder Text, Zurücksetzen mit Rückfrage.

**Einstellungen:** Soundeffekte (selbst erzeugt, Standard aus), Animationen reduzieren, Grafikqualität, Spieltempo „ruhig“, Schriftgröße, Lernpfad.

## Prüfstand

| Bereich | implementiert | automatisiert geprüft | praktisch getestet |
|---|---|---|---|
| Aufgabengenerator, 15 Themen × 3 Stufen | ja | ja: 18 000 Aufgaben unabhängig nachgerechnet, Lösungsweg endet mit Ergebnis, Zahlengrenzen je Pfad | Stichproben im Browser |
| Antwortprüfung (Komma, Punkt, Minus, €, %, Brüche) | ja | ja: 25 Einzeltests + jede generierte Lösung in 4 Schreibweisen | Chrome |
| Lernhilfen 5 Stufen | ja | nein (Inhalt nur durch Sichtprüfung) | Chrome, Sichtprüfung |
| Coins, XP, Tagesziel, Serie, Missionskosten | ja | ja: 29 Tests (u. a. kein Doppelabzug) | Chrome |
| Speichern, Migration 0.1/0.2, Reparatur, Export/Import | ja | ja: 27 Tests | Chrome (Migration 0.2) |
| Sprungphysik, Puffer, Kulanz, Kollision | ja | ja: 7 Tests | Chrome (Maus, Leertaste, Touch-Simulation) |
| Erreichbarkeit: Ziele, alle Kristalle, Glühsamen, Kontrollpunkte | ja | ja: Such-Bot spielt alle 5 Level, auch von jedem Kontrollpunkt zu 4 Zeitpunkten | nur Anfang von Level 1 und 2 |
| Grafik, Animationen | ja | – | Screenshots Desktop und Handy (simuliert) |
| Ton | ja | – | **nicht** (Testumgebung ohne Lautsprecher) |
| Offline/PWA | vorbereitet | – | **nicht** |
| Safari, Firefox, echte iPads/Android | – | – | **nicht** |

Testlauf: `node tests/run.js` (Node 18+, ca. 3 Minuten). Einzelne Teile: `node tests/run.js math|storage|rewards|levels`.
Einzeldatei neu bauen: `node build/build.js`.

## Testanleitung für die Praxis (ca. 15 Minuten)

1. Datei auf einem Schul-iPad in Safari öffnen. Lernpfad wählen.
2. Fünf Aufgaben lösen, eine davon absichtlich falsch: Kommt eine freundliche Rückmeldung? Hilfe bis Stufe 4 durchklicken: Sind Bild und Schritte verständlich?
3. Eine Bruchaufgabe mit ungekürztem Ergebnis eingeben (z. B. 4/6 statt 2/3).
4. Nach 5 Aufgaben (50 Coins) unter „Abenteuer“ Level 1 freischalten und spielen: kurz tippen vs. lange halten. Läuft es flüssig? Absichtlich anstoßen: Neustart am Kontrollpunkt?
5. Während des Spiels die App wechseln: Ist das Spiel pausiert?
6. Einstellungen: Ton einschalten, „Animationen reduzieren“, „Grafik niedrig“ testen.
7. Spielstand als Text kopieren, zurücksetzen, wieder einfügen.
8. Wenn vorhanden: im selben Browser vorher Core 0.2 genutzt? Dann prüfen, ob Coins und Sterne übernommen wurden.

Bitte notieren: Gerät, Browser, was hakte, welche Aufgaben unklar waren.

## Bekannte Einschränkungen

- Nicht auf echten Geräten, nicht in Safari/Firefox getestet. Leistung auf älteren iPads unbekannt (Einstellung „Grafik niedrig“ hilft voraussichtlich).
- Der Bot hat perfektes Timing. Ob die Level für Kinder angenehm schwer sind, zeigt erst die Praxis.
- Die Sterne aus 0.2 wurden übernommen, obwohl die Level neu gestaltet sind. Übernommene Themen starten auf Stufe 1.
- Die Restspielzeit aus Core 0.1 (Zeitmodus) wird gespeichert, ist aber nicht nutzbar; der Zeitmodus ist nicht enthalten.
- Im Artefakt-Fenster: Datei-Download kann blockiert sein (dann „Als Text kopieren“), Speichern ist dort evtl. nicht dauerhaft.
- Keine Musik, nur Soundeffekte. Kein Lehrkraftbereich, keine weiteren Welten (Karte zeigt sie als „in Planung“).
- Barrierefreiheit orientiert sich an WCAG 2.2 AA (Kontraste, Tastatur, Beschriftungen), ein Audit fand nicht statt.

## Struktur

```
index.html            Einstieg (modular)
css/style.css         Gestaltung
js/config.js          zentrale Werte (Belohnungen, Preise, Physik)
js/math/              format, generator, validator, hints
js/learn/learn.js     Lernstand, Stufen, Fehlermuster
js/core/              storage (Speichern/Migration), rewards (Coins, XP, Shop, Erfolge)
js/game/              levels, engine (Logik), renderer (Grafik), runner (Schleife/Eingabe), audio
js/ui/app.js          Oberfläche
tests/                automatisierte Tests
build/build.js        erzeugt die Einzeldatei
```
