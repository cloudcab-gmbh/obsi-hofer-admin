# Changelog

Alle für Nutzer relevanten Änderungen am Admin-Tool. Neueste Version zuerst. Versionen entsprechen den Git-Tags `vX.Y.Z-PROJ-N`.

## [1.18.1] – 2026-12-23 · PROJ-4 Storno setzt Bericht inaktiv
### Geändert
- Ein stornierter Prüfbericht wird jetzt zusätzlich inaktiv gesetzt. Damit blendet ihn auch die Canvas-App aus, ebenso alle Ansichten in „Tabellen“, die nur aktive Berichte zeigen. Im Admin-Tool erscheint er wie bisher als „storniert“.

## [1.18.0] – 2026-12-22 · PROJ-3 Charge
### Neu
- Auf der Detailseite eines Geräts gibt es neben „Lagerort“ das Feld „Charge“. Es lässt sich bearbeiten und fasst höchstens 25 Zeichen.

## [1.17.1] – 2026-12-22 · PROJ-3 Spaltenfilter
### Behoben
- Werden in einem Spaltenfilter alle Werte abgewählt, ist die Liste jetzt leer wie in Excel. Vorher blieben alle Geräte sichtbar, die Häkchen kamen zurück und „Filter entfernen“ liess sich nicht anklicken.

## [1.17.0] – 2026-12-22 · PROJ-3 Geräteliste
### Geändert
- Die Geräteliste zeigt dieselben Spalten wie das Prüfbericht-PDF: Lagerort, Artikel, Typ, Serien-Nr., Scancode, Hersteller, Herstelljahr, Erstgebrauch, Ablegereife, Zubehör und aus dem letzten Prüfbericht Geprüft, Prüfer, Prüfergebnis und Bemerkungen.
- Jede Spalte lässt sich per Klick auf den Kopf sortieren und wie in Excel nach Werten filtern. Die Filter bleiben bis zum Wechsel von Firma oder Standort erhalten und gelten auch für „Prüfberichte“ und „PDF generieren“. Das Lagerort-Feld oben entfällt, dafür gibt es den Filter in der Spalte.
- Die Liste nutzt die ganze Breite, der Spaltenkopf bleibt beim Scrollen stehen. Text in den Zeilen lässt sich markieren und kopieren, Strg-Klick öffnet ein Gerät in einem neuen Tab.
- Auf der Detailseite eines Geräts stehen die Prüfberichte auf breiten Bildschirmen neben den Gerätedaten.

## [1.16.7] – 2026-12-22 · PROJ-7 Unit-Tests unter Windows
Nur für den Entwickler, im Tool ändert sich nichts.
### Behoben
- `npm test` läuft wieder, auch wenn das Terminal im Laufwerk mit kleinem Buchstaben steht (z.B. `d:\`).

## [1.16.6] – 2026-12-22 · PROJ-7 Schrift und Prüfdatum im PDF
### Geändert
- Prüfbericht-PDF und Zeitnachweis-PDF sind jetzt in Calibri gesetzt. Technisch ist es Carlito, eine freie Schrift, die Calibri gleicht; im PDF-Viewer erscheint sie unter diesem Namen. Fett ist jetzt echtes Fett.
- Im Prüfbericht-PDF steht das Datum in der Spalte „Geprüft“ mit zweistelligem Jahr, z.B. 01.12.26.

## [1.16.5] – 2026-12-21 · PROJ-21 Offene Korrektur-Anfragen prüfen
Nur für den Entwickler, im Tool ändert sich nichts.
### Neu
- Hilfsskript `npm run abfrage:korrekturanfragen` (mit `-- --alle` auch erledigte): zeigt die Korrektur-Anfragen aus Dataverse mit Person, Tag, Status und Nachricht. Offene Anfragen, die älter als 30 Tage sind, werden als „abgelaufen“ markiert, weil der Flow dann nicht mehr auf „Erledigt“ wartet. Liest nur.

## [1.16.4] – 2026-12-03 · PROJ-19 Herkunft von Zeiteinträgen prüfen
Nur für den Entwickler, im Tool ändert sich nichts.
### Neu
- Hilfsskript `npm run abfrage:zeiteintraege -- <email> <von> [bis]`: zeigt die Zeiteinträge einer Person aus Dataverse mit Herkunft (SharePoint-Zeile oder direkt erfasst), Ersteller und Korrekturen im Tool. Damit lässt sich klären, woher sich überschneidende Einträge kommen. Liest nur.

## [1.16.3] – 2026-11-25 · PROJ-20 Zeitnachweis auf dem Handy
### Geändert
- Auf dem Handy bleibt beim seitlichen Wischen der Tabelle nur noch das Datum stehen. Die Zeiten wischen mit, so bleibt Platz für Ist, Soll und Gleitzeit.

## [1.16.2] – 2026-11-25 · PROJ-20 Zeitnachweis auf dem Handy
### Behoben
- Die Seite lässt sich auf dem Handy nicht mehr seitlich verschieben. Das galt für „Mein Zeitnachweis“ und die Zeiterfassung, auch bei grosser Schrift. Seitlich wischen lässt sich nur noch die Tabelle.
- Die Reiter der Zeiterfassung (Übersicht, Zeitnachweis, Personen …) lassen sich auf schmalen Bildschirmen seitlich wischen. Person und Monat stehen untereinander und passen in die Breite.

## [1.16.1] – 2026-11-22 · PROJ-13 Beschriftung arbeitsfreier Tage
### Geändert
- Tage, die laut Arbeitsmodell keine Arbeitstage sind (z.B. Sonntag), heissen im Zeitnachweis und im PDF jetzt „arbeitsfrei“ statt „frei“. So sind sie klar vom erfassten Eintrag „Frei“ unterscheidbar, den man löschen kann.

## [1.16.0] – 2026-11-22 · PROJ-22 Arbeitszeiten im Zeitnachweis ändern und löschen
Für Freigeber im Zeitnachweis (Zeiterfassung → Zeitnachweis).
### Neu
- Arbeitszeiten ändern: Ein Klick auf ein Zeitpaar öffnet „Eintrag bearbeiten“. Dort lassen sich Kommen, Gehen (auch nach Mitternacht) und die Bemerkung ändern. Damit lassen sich auch Korrektur-Anfragen direkt im Tool erledigen.
- Einträge löschen, auch Arbeitszeiten aus SharePoint: Sie zählen danach nirgends mehr und sind für Freigeber durchgestrichen sichtbar.
- Nachvollziehbar: Freigeber sehen „korrigiert … von … (vorher …)“ bzw. „gelöscht … von …“. Mitarbeitende sehen in „Mein Zeitnachweis“ und im PDF nur „korrigiert“.
### Geändert
- Im Tool korrigierte oder gelöschte Einträge werden vom täglichen Abgleich mit SharePoint nicht mehr überschrieben. „Gehen nachtragen“ ist im neuen Dialog aufgegangen.

## [1.15.0] – 2026-11-21 · PROJ-20 und PROJ-21 Mein Zeitnachweis mit Korrektur-Anfrage
Für Mitarbeitende mit der neuen Rolle „Mitarbeiter“.
### Neu
- „Mein Zeitnachweis“: Mitarbeitende sehen ihren eigenen Zeitnachweis Monat für Monat (nur lesen) und laden ihn als PDF herunter, auch auf dem Handy. Wer nur die Rolle Mitarbeiter hat, sieht ausschliesslich diese Seite.
- „Korrektur anfragen“: Für Tage im aktuellen und im vorherigen Monat schicken Mitarbeitende ihrem Vorgesetzten eine Korrektur-Anfrage. Er erhält sie in Teams und markiert sie dort als erledigt; ohne hinterlegten Vorgesetzten geht sie an Freigeber und Bearbeiter.
- Beim Tag steht „Korrektur angefragt (offen)“ bzw. „Korrektur erledigt“. Freigeber sehen im Zeitnachweis der Person alle Anfragen mit Text.
### Geändert
- Geräte, Prüfberichte und die Firmenauswahl stehen nur noch Bearbeitern und Freigebern zur Verfügung.

## [1.14.1] – 2026-11-13 · PROJ-13 Zeitnachweis pro Monat
### Geändert
- Zeitnachweis: In der Spalte „Zeiten“ stehen höchstens zwei Einträge nebeneinander, weitere Einträge desselben Tages folgen in einer neuen Zeile. Das PDF bleibt unverändert.

## [1.14.0] – 2026-11-12 · PROJ-19 Import der SharePoint-Zeiterfassung
Nur für den Entwickler (lokales Skript, keine Änderung in der Oberfläche).
### Neu
- Import-Skript übernimmt die SharePoint-Liste „Zeiterfassung“ aus einem CSV-Export nach Dataverse: zuerst ein Trockenlauf mit Bericht, dann Erstbefüllung, Ergänzen oder Nachführen der Bemerkung.
- Ein Tag mit Pause wird zu zwei Einträgen (Beginn bis Pause, Pause bis Ende). Endet der Tag mit dem Pausenstart, entsteht ein Eintrag bis zum Pausenstart. Unvollständige Zeilen werden weggelassen und im Bericht aufgeführt.
- Importierte Einträge tragen die SharePoint-ID und im ersten Eintrag des Tages die Bemerkung „aus SharePoint“. Der Zeitnachweis zeigt ab jetzt die echten Zeiten aus SharePoint.

## [1.13.0] – 2026-11-09 · PROJ-13 bis PROJ-18 Zeiterfassung
Nur für Freigeber.
### Neu
- Menüpunkt „Zeiterfassung“ mit den Reitern Übersicht, Zeitnachweis, Personen, Ferien und Feiertage.
- Personen (PROJ-14):
  - Alle Personen aus den Zeiteinträgen, mit Name, „nicht auswerten“ und Austritt.
  - Arbeitsmodell mit Versionen (Pensum, Arbeitstage, gültig ab).
  - Gleitzeit- und Ferien-Startsaldo am Stichtag sowie Ferienanspruch.
- Zeitnachweis (PROJ-13):
  - Pro Person und Monat Tag für Tag Kommen/Gehen, Ist, Soll, Abweichung, Gleitzeit, Essen und Bemerkungen.
  - Saldo Vormonat sowie Gleitzeit in Stunden und Tagen.
  - Feiertage, Krankheit und Komp. GLZ werden berücksichtigt.
  - Fehlendes „Gehen“ nachtragen, Einträge für einen Tag erfassen und einzelne Einträge löschen. Der Power-Automate-Flow rechnet die Totals danach neu.
- Ferien (PROJ-15):
  - Ferien von–bis erfassen (nur Tage mit Soll, halbe Tage möglich, mit Vorschau), umstellen und löschen.
  - Feriensaldo mit Anspruch × Pensum, Gutschrift am 1. Januar und Restferien-Übertrag.
  - Jahresübersicht aller Personen.
  - Kennzeichnung „Frei“.
- Zeitnachweis als PDF (PROJ-16): Download pro Person und Monat, A4 hoch, mit „Erstellt von“.
- Übersicht (PROJ-17):
  - Alle Mitarbeitenden eines Monats mit Gleitzeit, Ist/Soll, Abwesenheiten und Ferien.
  - Grafiken für Gleitzeit und Ferien.
  - Warnungen, z.B. kein Arbeitsmodell, offene Einträge, negativer Feriensaldo.
- Feiertage (PROJ-18): Pro Jahr übernehmen und pflegen, auch betriebliche und halbe Feiertage. Ohne Pflege gelten die gesetzlichen Feiertage Aargau.

## [1.12.2] – 2026-10-20 · PROJ-7 PDF-Export Prüfberichte (kundenspezifisches Template)
### Neu
- Vorbereitet: Das PDF kann unten rechts ein Visum (Unterschrift) tragen. Es ist noch ausgeschaltet; bis zur Freigabe ändert sich am PDF nichts.

## [1.12.1] – 2026-10-20 · PROJ-7 PDF-Export Prüfberichte (kundenspezifisches Template)
### Geändert
- Die Zeilen im PDF sind fest sortiert: nach Lagerort, dann Artikel, Typ, Serien-Nr. und Scancode.
- Die Fusszeile des PDF zeigt neu die Seitenzahl im Format „Seite X von Y“.
### Entfernt
- Das frühere Häkchen „Kundenportal“ pro Kontakt ist seit dem 11.10.2026 auch in Dataverse gelöscht; der Portalzugang wird nur noch pro Standort vergeben.

## [1.12.0] – 2026-10-11 · PROJ-12 Sync-Freigabe und -Verlauf pro Standort
### Neu
- Sync pro Standort ist aktiv (vom Kundenportal bestätigt am 11.10.2026): Freigeber übertragen gezielt einen Standort, die übrigen Standorte der Firma bleiben im Kundenportal unverändert.
- Wechselt ein Standort die Firma, genügt ein Standort-Lauf bei der neuen Firma.

## [1.11.1] – 2026-10-11 · PROJ-10 Standort als Arbeitskontext
### Geändert
- Bei Firmen mit mehreren Standorten steht im PDF-Kopf der volle Standort-Name statt Firmenname und Kurzname; bei Firmen mit einem Standort weiterhin der Firmenname.
- Das Logo im PDF-Kopf ist kleiner.

## [1.11.0] – 2026-10-09 · PROJ-12 Sync-Freigabe und -Verlauf pro Standort
### Neu
- Sync-Freigabe und Sync-Verlauf pro Standort vorbereitet; bis zur Aktivierung überträgt die Freigabe-Seite weiterhin die ganze Firma.

## [1.10.1] – 2026-10-09 · PROJ-11 Kundenportal-Zugang pro Standort
### Geändert
- Das Admin-Tool pflegt das alte Häkchen „Kundenportal“ pro Kontakt nicht mehr mit; das Kundenportal wertet nur noch die Zugänge pro Standort aus.

## [1.10.0] – 2026-10-09 · PROJ-11 Kundenportal-Zugang pro Standort
### Neu
- Freigeber vergeben den Kundenportal-Zugang neu pro Kontakt und Standort; bestehende Freigaben wurden übernommen.
### Behoben
- Sync und Sync-Verlauf bleiben auch für eine Firma ohne Standort nutzbar.

## [1.9.0] – 2026-10-08 · PROJ-10 Standort als Arbeitskontext
### Neu
- Auf der Startseite wird nach der Firma auch der Standort gewählt; Geräte, Prüfberichte und PDF beziehen sich auf diesen Standort.
- Bei Firmen mit genau einem Standort wird dieser automatisch gewählt.
- Das PDF wird im Ordner des Standorts abgelegt.
### Behoben
- Gleichnamige Firmen sind auf der Freigabe-Seite unterscheidbar.

## [1.8.2] – 2026-10-08 · PROJ-3 Geräte-Verwaltung
### Geändert
- Die Geräteliste ist standardmässig nach letzter Prüfung sortiert, die neueste zuerst.

## [1.8.1] – 2026-10-08 · PROJ-3 Geräte-Verwaltung
### Neu
- Die Anzahl der gefilterten Geräte wird über dem PDF-Button angezeigt.

## [1.8.0] – 2026-10-07 · PROJ-9 PDF-Export digital signieren (Firmen-Siegel)
### Neu
- Technische Grundlage für das digitale Signieren des PDF (Testmodus); im Produktivbetrieb ändert sich noch nichts, das PDF bleibt vorerst unsigniert.

## [1.7.1] – 2026-10-07 · PROJ-3 Geräte-Verwaltung
### Neu
- Die Geräteliste lässt sich per Klick auf die Spalten sortieren.
### Behoben
- Auf kleinen Bildschirmen klappt die Kopfzeile in ein Menü zusammen.
- Eine bereits übertragene Firma kann auch ohne freigegebene Kontakte erneut synchronisiert werden.

## [1.7.0] – 2026-10-07 · PROJ-6 Sync-Status/-Verlauf einsehen
### Neu
- Der Verlauf der Sync-Läufe pro Firma ist einsehbar: Zeitpunkt, Erfolg oder Fehler, Details aufklappbar.

## [1.6.0] – 2026-10-07 · PROJ-5 Sync-Freigabe pro Firma
### Neu
- Freigeber lösen den Sync zum Kundenportal gezielt für eine Firma aus, statt dass er automatisch nachts läuft.
- Der Menüpunkt dazu heisst „Freigabe“.

## [1.5.0] – 2026-10-06 · PROJ-8 Kundenportal-Zugang pro Kontakt (abgelöst durch PROJ-11)
### Neu
- Freigeber setzen pro Kontakt einer Firma das Häkchen „Kundenportal“, um ihm den Portalzugang zu geben oder zu entziehen.

## [1.4.0] – 2026-10-06 · PROJ-4 Prüfberichte-Verwaltung
### Neu
- Prüfberichte können erfasst, bearbeitet und storniert werden; stornierte Prüfberichte bleiben erhalten, sind aber nicht mehr bearbeitbar.
### Geändert
- Das PDF wird direkt erzeugt, im Stil der Excel-Vorlagen, mit Logo und OBSI-Hofer-Kontaktblock; die Firmen-Vorlage liegt jahresunabhängig unter festem Namen im Prüfberichte-Ordner.
- Beim Wechsel der Firma werden die Filter der Geräteliste zurückgesetzt.
### Behoben
- Wörter im PDF werden nicht mehr mitten im Wort umgebrochen, und Tabellenzeilen bleiben beim Seitenumbruch zusammen.

## [1.3.0] – 2026-10-06 · PROJ-7 PDF-Export Prüfberichte (kundenspezifisches Template)
### Neu
- Aus der Geräteliste lässt sich ein PDF-Prüfbericht nach der Vorlage der Firma erzeugen; es wird zum Download angeboten und im SharePoint-Jahresordner der Firma abgelegt.
- Die Geräteliste hat einen Filter nach Tagen seit der letzten Prüfung und eine Spalte mit der Bemerkung des Prüfberichts.
- Das Gerät-Formular ist kompakter angeordnet.

## [1.2.0] – 2026-10-05 · PROJ-3 Geräte-Verwaltung
### Neu
- Geräte der gewählten Firma anzeigen und bearbeiten, live in Dataverse.
- Die Firma wird einmal auf der Startseite gewählt und gilt für die ganze Sitzung.
- Die Geräteliste zeigt Kunden-ID und letzte Prüfung.

## [1.1.0] – 2026-10-05 · PROJ-2 Dataverse-Web-API-Anbindung
### Neu
- Anbindung an Dataverse als Grundlage für das Lesen und Speichern der Daten.

## [1.0.0] – 2026-10-05 · PROJ-1 Entra-ID-Login mit Rollen (Bearbeiter/Freigeber)
### Neu
- Anmeldung mit dem Microsoft-365-Firmenkonto; die Rolle Bearbeiter oder Freigeber bestimmt, was man im Tool tun darf.
