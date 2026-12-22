# PROJ-3: Geräte-Verwaltung

## Status: Deployed
**Created:** 2026-10-05
**Last Updated:** 2026-12-22 (Umbau der Geräteliste deployt, siehe „Nachtrag-Deployment (2026-12-22)“)

## Dependencies
- Requires: PROJ-1 (Entra-ID-Login mit Rollen) — für eingeloggte Nutzer mit Rolle Bearbeiter/Freigeber
- Requires: PROJ-2 (Dataverse-Web-API-Anbindung) — für Lesen/Schreiben der Gerätedaten

## User Stories
- Als Bearbeiter möchte ich zuerst eine Firma auswählen und danach nur deren Geräte sehen (über alle Standorte dieser Firma hinweg), damit ich nicht durch die Geräte aller Kunden suchen muss.
- Als Bearbeiter möchte ich innerhalb einer Firma zusätzlich nach Standort filtern können (falls die Firma mehrere hat), damit ich gezielt die Geräte einer bestimmten Niederlassung finde.
- Als Bearbeiter möchte ich innerhalb einer Firma nach Gerätename/Barcode/Seriennummer suchen und nach Lagerort filtern können, damit ich ein bestimmtes Gerät schnell finde.
- Als Bearbeiter möchte ich die Stammdaten eines Geräts (Name, Barcode, Seriennummer, Lagerort, Bemerkungen, Zubehör, Herstelljahr, Erstgebrauch, Ablegereife) bearbeiten können, damit die Daten korrekt und aktuell bleiben.
- Als Bearbeiter möchte ich den aktuellen Prüfstatus eines Geräts einsehen können, auch wenn ich ihn hier nicht ändern kann, damit ich weiss, ob eine Prüfung ansteht.
- Als Freigeber möchte ich dieselben Geräte-Verwaltungsfunktionen nutzen können wie ein Bearbeiter, da sich die Rollen hier nicht unterscheiden.
- *(Refine 2026-12-22)* Als Bearbeiter möchte ich in der Geräteliste dieselben Spalten sehen wie im Prüfbericht-PDF, damit ich schon vor dem Export sehe, was im Bericht stehen wird.
- *(Refine 2026-12-22)* Als Bearbeiter möchte ich jede Spalte der Geräteliste sortieren und wie in Excel nach ihren Werten filtern können, damit ich genau die Geräte zusammenstelle, die ich prüfen oder exportieren will.

## Out of Scope
- **Neuanlage neuer Geräte** — bewusste Abweichung vom ursprünglichen PRD-Eintrag, siehe Product Decisions; neue Geräte entstehen weiterhin direkt in Dataverse/Dynamics
- Löschen von Geräten — konsistent mit der PRD-Philosophie, keine Fachdaten echt zu löschen; "Ablegereife" dient bereits als Marker für ausser Betrieb genommene Geräte
- Bearbeitung der Prüfungs-Felder (letzte Prüfung, Betriebsmittelstatus, Prüfer) — gehört exklusiv zu PROJ-4 (Prüfberichte-Verwaltung), hier nur read-only angezeigt
- Ändern der Artikel-Verknüpfung eines Geräts — bei Anlage (ausserhalb dieses Tools) einmalig gesetzt, danach fix
- Ändern der Standort-/Firma-Zuordnung eines Geräts — ebenfalls fix nach Anlage (ein Gerät hängt technisch am Standort, der Standort an der Firma — siehe Tech Design)
- Verwaltung von Standorten selbst (Anlegen/Bearbeiten/Löschen) — Standorte sind Stammdaten wie Firmen/Kontakte/Artikel, bleiben read-only (PRD Non-Goal)
- Konfliktschutz bei gleichzeitiger Bearbeitung (optimistic locking) — bewusst nicht, Last-Write-Wins; konsistent mit PROJ-2 Product Decisions
- Datums-Plausibilitätsprüfung (z.B. Ablegereife muss nach Erstgebrauch liegen) — bewusst nicht für den ersten Wurf
- Pagination/"Mehr laden" in der Geräteliste — bei erwarteter Firmengrösse (wenige Dutzend bis ~200 Geräte) nicht nötig; PROJ-2s Paging-Mechanismus bleibt vorerst ungenutzt
- Bulk-Bearbeitung mehrerer Geräte gleichzeitig
- Bearbeitung von Artikel-Stammdaten selbst — bleiben read-only (PRD Non-Goal)
- *(Refine 2026-12-22)* Spalten der Geräteliste aus der Excel-Vorlage der jeweiligen Firma lesen — die Liste zeigt immer den festen Standardsatz, auch wenn die Vorlage einer Firma andere Spalten hat
- *(Refine 2026-12-22)* Spalten ein-/ausblenden oder umordnen durch den Nutzer
- *(Refine 2026-12-22)* Datumsbereichs-Filter (von/bis) in den Spaltenfiltern — für "kürzlich geprüft" bleibt der Filter "Letzte Prüfung (Tage)"
- **Bearbeitung des Gerätenamens** — *Nachtrag 2026-10-05, beim ersten echten Test festgestellt:* `bmvcc_geraetename` ist in Dataverse ein automatisch generiertes Feld, kein frei vergebener Name; wird daher nur noch read-only angezeigt (siehe Product Decisions)

## Acceptance Criteria

**Format:** Angenommen [Vorbedingung] / Wenn [Aktion] / Dann [Ergebnis]

- [ ] Angenommen ein Bearbeiter oder Freigeber hat noch keine Firma ausgewählt, wenn er `/geraete` öffnet, dann sieht er einen Hinweis mit Link zur Firma-Auswahl auf `/start` statt einer Geräteliste
- [ ] Angenommen ein Bearbeiter wählt auf `/start` eine Firma aus, wenn er danach `/geraete` öffnet (auch in einer späteren Sitzung, innerhalb von 30 Tagen), dann bleibt die Auswahl erhalten, ohne erneut gewählt werden zu müssen
- [ ] Angenommen eine Firma wurde ausgewählt, wenn die Geräteliste lädt, dann werden ausschliesslich Geräte dieser Firma (über alle ihre Standorte hinweg) angezeigt
- [ ] Angenommen eine ausgewählte Firma hat mehr als einen Standort, wenn die Geräteliste angezeigt wird, dann steht ein Standort-Filter zur Verfügung und der Standort wird pro Gerät in der Liste angezeigt
- [ ] Angenommen eine ausgewählte Firma hat nur einen Standort, wenn die Geräteliste angezeigt wird, dann wird kein Standort-Filter angezeigt (nicht nötig)
- [ ] Angenommen eine Firma mit Geräten ist ausgewählt, wenn der Nutzer einen Suchbegriff eingibt, der zu Gerätename/Barcode/Seriennummer passt, dann werden nur die passenden Geräte angezeigt *(erweitert durch den Umbau 2026-12-22: Suche über alle Spalten)*
- [ ] ~~Angenommen eine Firma mit Geräten ist ausgewählt, wenn der Nutzer einen Lagerort-Filter wählt, dann werden nur Geräte an diesem Lagerort angezeigt~~ *(abgelöst 2026-12-22 durch den Spaltenfilter "Lagerort", siehe Umbau Geräteliste)*
- [ ] Angenommen eine ausgewählte Firma hat keine Geräte, wenn die Liste geladen wird, dann wird ein klarer Hinweis ("Keine Geräte gefunden") statt einer leeren Fläche angezeigt
- [ ] Angenommen ein Bearbeiter öffnet ein Gerät, wenn die Detailansicht lädt, dann werden alle Stammdaten sowie die Prüfungs-Felder (read-only) angezeigt
- [ ] Angenommen ein Bearbeiter ändert ein oder mehrere editierbare Stammdatenfelder, wenn er speichert, dann werden die Änderungen in Dataverse übernommen
- [ ] Angenommen Dataverse ist beim Speichern nicht erreichbar, wenn der Bearbeiter speichert, dann wird eine verständliche Fehlermeldung angezeigt und die eingegebenen Änderungen bleiben im Formular erhalten
- [ ] Angenommen ein Bearbeiter betrachtet das Bearbeitungsformular, wenn er den Gerätenamen, die Artikel-Verknüpfung, Standort- oder Firma-Zuordnung ändern möchte, dann sind diese Felder nicht editierbar (read-only/ausgegraut)

## Edge Cases
- Zwei Bearbeiter öffnen und speichern dasselbe Gerät gleichzeitig → Last-Write-Wins, keine Warnung (siehe Product Decisions)
- Ein Gerät wird von einem anderen Prozess (z.B. Dataverse-Sync oder PROJ-4) geändert, während ein Bearbeiter es gerade offen hat → beim Speichern wird einfach überschrieben (kein Konfliktschutz, s.o.)
- Firma hat sehr viele Geräte (~200) → komplette Liste wird geladen, keine Pagination nötig (siehe Open Questions für den Fall, dass sich das ändert)
- Nutzer navigiert direkt zu einem Gerät (z.B. über ein altes Lesezeichen), ohne vorher eine Firma gewählt zu haben → siehe Open Questions
- Firma-Dropdown bei vielen Firmen → durchsuchbare Auswahl (Combobox) statt einfacher Dropdown-Liste

## Technical Requirements (optional)
- Alle Lese-/Schreibzugriffe laufen über die generischen Funktionen aus PROJ-2 (`getRecord`, `listRecords`, `updateRecord`)
- Zugriff nur für eingeloggte Nutzer mit Rolle Bearbeiter oder Freigeber (PROJ-1)

## Umbau Geräteliste (Refine 2026-12-22)
*Gebaut 2026-12-22 (lokal, siehe Implementation Notes), noch nicht deployt. Ersetzt Spalten, Lagerort-Dropdown und Spaltenkopf-Sortierung der heutigen Liste; Firma/Standort-Kontext, Detailseite und Bearbeitung bleiben unverändert.*

**Spalten (fest, in dieser Reihenfolge = Standard-Vorlage `Kunden/_PBVorlage`):**
Lagerort · Artikel · Typ · Serien-Nr. · Scancode · Hersteller · Herstelljahr · Erstgebrauch · Ablegereife · Zubehör · Geprüft · Prüfer · Prüfergebnis · Bemerkungen

- Inhalte und Formate wie im PDF (`zuExportZeile` in `src/lib/pruefbericht-export/export.ts`): Artikel/Typ/Hersteller aus dem Artikel; Geprüft, Prüfer, Prüfergebnis und Bemerkungen aus dem aktuellsten aktiven Prüfbericht des Geräts; Herstelljahr, Erstgebrauch, Ablegereife als `MM.JJJJ`, Geprüft als `TT.MM.JJ`.
- Die heutigen Spalten "Gerät", "Kunden-ID", "Barcode", "Letzte Prüfung", "Status" und "PB_Bemerkung" entfallen; ihre Inhalte stecken, ausser Gerätename und Kunden-ID, in den neuen Spalten (Scancode = Barcode, Geprüft = Letzte Prüfung, Prüfergebnis = Status, Bemerkungen = PB_Bemerkung).

### Acceptance Criteria (Umbau)
- [ ] Angenommen ein Standort mit Geräten ist gewählt, wenn die Geräteliste lädt, dann zeigt sie genau die 14 Spalten oben in dieser Reihenfolge, unabhängig von der Excel-Vorlage der Firma
- [ ] Angenommen ein Gerät hat noch keinen aktiven Prüfbericht, wenn die Liste lädt, dann erscheint es trotzdem, mit leeren Zellen bei Geprüft, Prüfer, Prüfergebnis und Bemerkungen
- [ ] Angenommen die Liste ist sichtbar, wenn der Nutzer auf eine Zeile klickt (oder sie per Tastatur aktiviert), dann öffnet sich die Detailseite des Geräts — die Zeile ist der einzige Weg dorthin, weil es keine Spalte "Gerät" mehr gibt
- [ ] Angenommen die Liste ist sichtbar, wenn der Nutzer auf einen beliebigen der 14 Spaltenköpfe klickt, dann wird nach dieser Spalte aufsteigend sortiert, bei weiterem Klick absteigend; ein Pfeil zeigt die aktive Sortierung
- [ ] Angenommen nach einer Datumsspalte (Herstelljahr, Erstgebrauch, Ablegereife, Geprüft) wird sortiert, dann chronologisch, nicht nach dem angezeigten Text; Text- und Zahlenwerte natürlich ("Trakt 2" vor "Trakt 10"), leere Werte am Ende
- [ ] Angenommen der Nutzer hat nichts sortiert, dann gilt weiterhin "Geprüft" absteigend als Standard (zuletzt geprüfte zuerst, Geräte ohne Prüfung am Ende)
- [ ] Angenommen die Liste ist sichtbar, wenn der Nutzer das Filter-Symbol einer Spalte öffnet, dann sieht er alle in dieser Spalte vorkommenden Werte (sortiert, mit "(Leer)" für leere Zellen) mit Häkchen, ein Suchfeld zum Eingrenzen der Werte sowie "Alle auswählen" und "Filter entfernen"
- [ ] Angenommen der Nutzer wählt in einem Spaltenfilter einen oder mehrere Werte, dann zeigt die Liste nur Geräte mit einem dieser Werte; mehrere Spaltenfilter wirken zusammen (UND)
- [ ] Angenommen ein Spaltenfilter ist aktiv, dann ist das am Filter-Symbol der Spalte deutlich erkennbar, und ein Knopf "Alle Filter zurücksetzen" ist sichtbar
- [ ] Angenommen der Nutzer tippt in die Suche über der Liste, dann werden alle 14 Spalten sowie Gerätename und Kunden-ID durchsucht
- [ ] Angenommen der Filter "Letzte Prüfung (Tage)" ist gesetzt, dann wirkt er wie bisher zusätzlich zu Suche und Spaltenfiltern; das Lagerort-Dropdown gibt es nicht mehr
- [ ] Angenommen Filter und Sortierung sind gesetzt, wenn der Nutzer zu "Prüfberichte" wechselt oder später zurückkehrt, dann bleiben sie erhalten (session-weit wie heute); beim Wechsel von Firma oder Standort werden sie zurückgesetzt
- [ ] Angenommen Suche oder Spaltenfilter sind gesetzt, wenn der Nutzer "Prüfberichte" öffnet, dann sieht er dort nur die Geräte, die auch die Geräteliste zeigt (alle Spaltenfilter, Suche und "Letzte Prüfung (Tage)")
- [ ] Angenommen Filter sind gesetzt, wenn der Nutzer "PDF generieren" klickt, dann enthält das PDF genau die gefilterten Geräte (Anzahl über dem Knopf wie heute); ist im Spaltenfilter "Lagerort" genau ein Wert gewählt, trägt der Dateiname wie bisher dessen Namen
- [ ] Angenommen das Display ist schmal (Handy/Tablet), dann lässt sich die Tabelle seitlich wischen, ohne dass die ganze Seite seitlich verrutscht

### Edge Cases (Umbau)
- Spaltenfilter-Werte, die nach einer Datenänderung nicht mehr vorkommen, werden ignoriert statt eine leere Liste zu erzwingen; im Filter erscheinen sie nicht mehr
- Viele Werte in einer Spalte (z.B. Scancode bei ~200 Geräten): Wertliste scrollt, das Suchfeld im Filter grenzt ein
- Zellen mit Zeilenumbrüchen (Bemerkungen, Serien-Nr.) werden vollständig angezeigt; im Filter als ein Wert
- Speichergrenze des Filter-Cookies (~4 KB): sehr viele gewählte Werte dürfen die Seite nicht brechen — Lösung in `/architecture`
- Spaltenfilter-Werte gelten als Text des angezeigten Werts (z.B. Geprüft "01.12.26"), damit Filter und Anzeige übereinstimmen

## Open Questions
- [x] Wie werden viele gewählte Filterwerte session-weit gespeichert, ohne die Cookie-Grenze zu sprengen? → Kompakt im bestehenden Filter-Cookie, pro Spalte die kürzere Form (gewählte oder ausgeschlossene Werte); passt es trotzdem nicht, gilt der Filter nur bis zum Verlassen der Seite, mit Hinweis (siehe Tech Design Umbau, 2026-12-22)
- [ ] Falls sich die Annahme "wenige Dutzend bis ~200 Geräte pro Firma" als falsch herausstellt, muss Pagination nachgerüstet werden — PROJ-2 unterstützt das bereits (Paging-Cursor), die UI müsste dann ergänzt werden

## Decision Log

### Product Decisions
| Decision | Rationale | Date |
|----------|-----------|------|
| Keine Neuanlage von Geräten in PROJ-3 (Abweichung vom ursprünglichen PRD-Eintrag) | Neue Geräte entstehen weiterhin ausserhalb des Tools, direkt in Dataverse/Dynamics; PROJ-3 deckt das Tagesgeschäft (Stammdaten/Status pflegen) ab | 2026-10-05 |
| Prüfungs-Felder (letzte Prüfung, Status, Prüfer) sind in PROJ-3 nur lesend | Sauberer Schnitt nach Single Responsibility: diese Felder werden ausschliesslich über das Anlegen eines Prüfberichts in PROJ-4 gesetzt, analog zum (dort allerdings vermischten) Verhalten der bestehenden Power App | 2026-10-05 |
| Artikel-Verknüpfung und Standort-/Firma-Zuordnung sind nach Anlage unveränderlich | Verhindert versehentliches Verschieben von Geräten zwischen Kunden oder Austauschen der Artikel-Referenz | 2026-10-05 |
| Innerhalb einer Firma zusätzlich nach Standort filterbar, Standort pro Gerät angezeigt | Beim Architektur-Review festgestellt: ein Gerät hängt technisch am Standort, nicht direkt an der Firma (siehe Tech Design) — eine Firma mit mehreren Standorten (Niederlassungen) braucht daher eine feinere Filterung als nur "Firma" | 2026-10-05 |
| Pflicht: Firma zuerst auswählen, bevor Geräte geladen werden | Dieses Tool zeigt (anders als das Kundenportal) Geräte über alle Firmen hinweg — ohne Firma-Zwang müsste eine unübersichtlich grosse Gesamtliste geladen werden | 2026-10-05 |
| Volltextsuche + Lagerort-Filter innerhalb der Firma | Übernommen aus der bewährten Legacy-App-UX, ohne deren Status-Tabs (da Status hier nur read-only ist) | 2026-10-05 |
| ~~Nur Gerätename ist Pflichtfeld~~ → Gerätename ist read-only, keine Pflichtfelder mehr; keine Datums-Plausibilitätsprüfung | *Korrigiert 2026-10-05 beim ersten echten Test:* `bmvcc_geraetename` ist ein automatisch generiertes Dataverse-Feld, nicht frei editierbar — alle verbleibenden Stammdatenfelder bleiben optional, analog zum bisherigen freien Umgang in der Legacy-App | 2026-10-05 |
| Last-Write-Wins bei gleichzeitiger Bearbeitung, kein Konfliktschutz | Konsistent mit der PROJ-2-Entscheidung; bei wenigen gleichzeitigen internen Nutzern ein unwahrscheinliches Szenario | 2026-10-05 |
| Keine Pagination in der Geräteliste | Erwartete Firmengrösse (wenige Dutzend bis ~200 Geräte) macht das Laden der kompletten Liste praktikabel | 2026-10-05 |
| Kein Löschen von Geräten | Konsistent mit der PRD-Philosophie, keine Fachdaten echt zu löschen; Ablegereife dient bereits als "ausser Betrieb"-Marker | 2026-10-05 |
| Bearbeiter und Freigeber werden bei der Geräte-Verwaltung gleich behandelt | Die Rollenunterscheidung aus dem PRD betrifft nur die Sync-Freigabe (PROJ-5), nicht die Datenpflege | 2026-10-05 |
| Geräteliste zeigt den festen Spaltensatz der Standard-Prüfbericht-Vorlage (14 Spalten), nicht die Vorlage der jeweiligen Firma | Schnell und ohne SharePoint beim Laden der Liste; gleich für alle Firmen (Nutzer-Entscheid) | 2026-12-22 |
| Nur der Standardsatz, keine Spalten "Gerät", "Kunden-ID", "Status"; Detailseite per Klick auf die Zeile | Liste soll dem Bericht entsprechen; Status steckt in "Prüfergebnis", Kunden-ID bleibt über die Suche auffindbar (Nutzer-Entscheid) | 2026-12-22 |
| Spaltenfilter wie in Excel: Werteliste mit Häkchen und Suchfeld pro Spalte | Vertraut aus Excel, erlaubt mehrere Werte je Spalte; Textfeld-Filterzeile wäre bei 14 Spalten zu eng (Nutzer-Entscheid) | 2026-12-22 |
| Suche und "Letzte Prüfung (Tage)" bleiben, Lagerort-Dropdown entfällt | Lagerort ist jetzt Spaltenfilter; Suche bleibt für schnelles Finden (jetzt über alle Spalten); eine Datums-Werteliste ersetzt den Tage-Filter nicht sinnvoll (Nutzer-Entscheid) | 2026-12-22 |
| Alle Filter der Geräteliste gelten auch auf "Prüfberichte" (PROJ-4) | Gleiche Geräteauswahl auf beiden Seiten wie bisher beim Lagerort (Nutzer-Entscheid) | 2026-12-22 |
| Geräte ohne Prüfbericht erscheinen in der Liste mit leeren Prüfspalten | Die Liste ist zur Pflege aller Geräte da; das PDF schliesst nie geprüfte Geräte weiterhin aus (PROJ-7) | 2026-12-22 |

### Technical Decisions
<!-- Added by /architecture -->
| Decision | Rationale | Date |
|----------|-----------|------|
| Server Actions statt eigener API-Routen | Nur dieses Frontend konsumiert die Daten; kein eigener REST-Layer nötig, direkter Aufruf der PROJ-2-Funktionen | 2026-10-05 |
| Zweistufiges Laden: erst Standorte der Firma, dann deren Geräte | Die Dataverse-Verknüpfung läuft über den Standort, nicht direkt über die Firma (beim Architektur-Review anhand der verifizierten Feldnamen im Kundenportal-Repo festgestellt) | 2026-10-05 |
| Standort-Filter/-Spalte nur bei Firmen mit mehr als einem Standort sichtbar | Vermeidet unnötige UI bei der grossen Mehrheit der Firmen mit nur einem Standort | 2026-10-05 |
| Suche/Lagerort-/Standort-Filter clientseitig auf der geladenen Firma-Liste statt serverseitig pro Eingabe | Erwartete Firmengrösse (≤~200 Geräte) macht das praktikabel; sofortiges Ergebnis ohne Server-Rundtrip | 2026-10-05 |
| Eigene Route `/geraete/[id]` statt Dialog für die Bearbeitung | Genug Felder für einen Dialog zu eng; direkt verlinkbar | 2026-10-05 |
| Direkter Aufruf einer Geräte-Detailseite ohne vorherige Firma-Auswahl erlaubt | Firma-Auswahl auf der Listenseite ist Navigationshilfe, kein Zugriffs-Gate; Detailseite lädt das Gerät direkt per ID | 2026-10-05 |
| Formular-Validierung mit Zod + react-hook-form | Projekt-Konvention, bereits vorhandene Abhängigkeiten | 2026-10-05 |
| Neue shadcn-Komponenten `command`/`popover` für die Firma-Combobox | Bisher nur eine einfache `select`-Komponente installiert, die bei vielen Firmen nicht durchsuchbar wäre | 2026-10-05 |
| Umbau: Die Zeilen der Geräteliste entstehen mit derselben Zeilen-Logik wie das PDF (gemeinsamer Baustein statt Kopie) | Liste und Bericht zeigen garantiert dieselben Werte und Formate; eine Änderung am Bericht (z.B. Datumsformat) wirkt automatisch auch in der Liste | 2026-12-22 |
| Umbau: Pro Zeile werden Anzeigetext und Sortierwert getrennt geführt | Datumsspalten zeigen "01.12.26", sortieren aber chronologisch; Filter arbeiten auf dem Anzeigetext, damit Filterliste und Tabelle übereinstimmen | 2026-12-22 |
| Umbau: Filtern und Sortieren bleiben clientseitig auf der geladenen Standort-Liste | Bewährt seit Oktober; bei ≤~200 Geräten sofortige Reaktion ohne Server-Rundtrip | 2026-12-22 |
| Umbau: Filter-Logik als reine Funktion in `src/lib`, von Geräteliste (Browser) und Prüfberichte-Seite (Server) gemeinsam genutzt | Beide Seiten filtern garantiert gleich; Helfer, die Server-Komponenten aufrufen, gehören nicht in Client-Dateien (Projektregel) | 2026-12-22 |
| Umbau: Spaltenfilter im bestehenden Filter-Cookie, pro Spalte die kürzere Form (gewählte oder ausgeschlossene Werte); bei Überlauf nur für die laufende Seite mit Hinweis | Keine neue Speicherung nötig (PRD: keine eigene Datenbank); deckt den Normalfall ab und bricht im Extremfall die Seite nicht | 2026-12-22 |
| Umbau: Alte Cookies mit Lagerort-Auswahl werden in einen Lagerort-Spaltenfilter übernommen | Wer heute einen Lagerort gewählt hat, verliert ihn beim Update nicht | 2026-12-22 |
| Umbau: Excel-Filter aus vorhandenen shadcn-Bausteinen (Popover, Command, Checkbox), keine Tabellen-Bibliothek | Alles bereits installiert; eine Bibliothek wie TanStack Table wäre für 14 Spalten und ≤200 Zeilen mehr Umbau als Nutzen | 2026-12-22 |
| Umbau: Seite für die Geräteliste breiter (volle Breite statt 5xl), Tabelle seitlich wischbar | 14 Spalten passen nicht in die bisherige Breite; gleiches Muster wie der Zeitnachweis auf dem Handy | 2026-12-22 |

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### A) Component Structure
```
Geräte-Seite (/geraete)
+-- Firma-Auswahl (durchsuchbare Combobox, Pflicht-Einstieg)
+-- Geräteliste (erst sichtbar nach Firma-Auswahl)
|   +-- Standort-Filter (Dropdown, nur sichtbar wenn die Firma >1 Standort hat)
|   +-- Suchfeld (Gerätename / Barcode / Seriennummer)
|   +-- Lagerort-Filter (Dropdown, Optionen aus den geladenen Geräten abgeleitet)
|   +-- Tabelle (Name, Barcode, Standort, Lagerort, Status-Badge)
|   +-- Leerer-Zustand-Hinweis ("Keine Geräte für diese Firma gefunden")
+-- Geräte-Detailseite (/geraete/[id])
    +-- Stammdaten-Formular (editierbar: Name, Barcode, Seriennummer, Lagerort,
    |   Bemerkungen, Zubehör, Herstelljahr, Erstgebrauch, Ablegereife)
    +-- Prüfstatus-Bereich (read-only: Status-Badge, letzte Prüfung, Prüfer)
    +-- Artikel-Info (read-only)
    +-- Standort- & Firma-Zugehörigkeit (read-only)
    +-- Speichern-Button + Fehlermeldungs-Bereich (bei Dataverse-Fehlern)
```

### B) Data Model (plain language)
Kein eigenes Datenmodell — alle Daten kommen live aus Dataverse über die generischen Funktionen aus PROJ-2, nichts wird zwischengespeichert. Wichtig für das Verständnis: **ein Gerät gehört technisch zu einem Standort, nicht direkt zu einer Firma — eine Firma kann mehrere Standorte (Niederlassungen) haben.**
- **Firma-Auswahl:** Liste der Firmen wird aus Dataverse gelesen (nur lesend, keine eigene Firma-Verwaltung — siehe PRD Non-Goal)
- **Standorte einer Firma:** Werden nach der Firma-Auswahl nachgeladen, um daraus die zugehörigen Geräte zu bestimmen und — falls mehr als einer existiert — den Standort-Filter zu befüllen
- **Geräteliste:** Alle Geräte aller Standorte der ausgewählten Firma werden in einem Rutsch geladen (siehe Product Decision "keine Pagination")
- **Gerät-Detail:** Stammdaten (editierbar) + Prüfstatus/Artikel/Standort/Firma (read-only, aus verknüpften Dataverse-Datensätzen)

### C) Tech Decisions
- **Server Actions statt eigener API-Routen:** Laden der Firmenliste, Standorte, Geräteliste und Speichern erfolgen über Next.js Server Actions, die direkt die PROJ-2-Funktionen (`listRecords`, `getRecord`, `updateRecord`) aufrufen. Kein eigener REST-Layer nötig, da nur dieses eine Frontend die Daten konsumiert — konsistent mit PROJ-2s Design als reine Server-Bibliothek.
- **Geräte einer Firma werden in zwei Schritten geladen:** Erst werden die Standorte der ausgewählten Firma gelesen, dann die Geräte, die zu einem dieser Standorte gehören (da die Verknüpfung in Dataverse über den Standort läuft, nicht direkt über die Firma). Für eine Firma mit typischerweise sehr wenigen Standorten ist das ein vertretbarer zusätzlicher Lesevorgang.
- **Standort-Filter/-Spalte nur sichtbar, wenn die Firma mehr als einen Standort hat:** Vermeidet unnötige UI bei der grossen Mehrheit der Firmen mit nur einem Standort.
- **Suche/Lagerort-/Standort-Filter laufen clientseitig auf der bereits geladenen Firma-Liste, nicht pro Tastendruck gegen Dataverse:** Da pro Firma nur wenige Dutzend bis ~200 Geräte erwartet werden (Product Decision "keine Pagination"), wird die komplette Liste einmal geladen und Suche/Filter direkt im Browser angewendet — sofortiges Ergebnis ohne Server-Rundtrip pro Eingabe, analog zum bewährten Verhalten der Legacy-App. Die Lagerort-Filter-Optionen werden aus den geladenen Geräten abgeleitet (keine separate Dataverse-Abfrage).
- **Eigene Detailseite (`/geraete/[id]`) statt Dialog/Modal:** Genug Felder, dass ein Dialog zu eng würde; eine eigene Route ist zudem direkt verlinkbar/mit Browser-Zurück navigierbar.
- **Direkter Aufruf einer Geräte-Detailseite ohne vorherige Firma-Auswahl ist erlaubt** *(löst die offene Frage aus der Spec)*: Die Detailseite lädt das Gerät über seine ID direkt per `getRecord` und zeigt dessen Standort-/Firma-Zugehörigkeit (durch Nachladen der jeweiligen Datensätze) als Kontext an — die Firma-Auswahl auf der Listen-Seite ist reine Navigationshilfe, kein Zugriffs-Gate.
- **Formular-Validierung mit Zod + react-hook-form** (bereits Projekt-Abhängigkeiten): keine Pflichtfelder mehr, da Gerätename inzwischen read-only ist (siehe Product Decisions).
- **Gerätename wird read-only in der Info-Karte angezeigt, nicht mehr als Formularfeld** *(Korrektur 2026-10-05)*: automatisch generiertes Dataverse-Feld, daher aus dem editierbaren Formular entfernt und nicht mehr Teil des an `updateGeraetStammdaten` übergebenen Payloads.
- **Bei Speicherfehlern bleibt der Formular-Zustand erhalten** und die aus PROJ-2 kommende Fehlerkategorie (`DataverseError`) wird in eine verständliche Meldung übersetzt — kein automatisches Zurücksetzen oder erneutes Laden des Formulars.
- **Kein eigener Zwischenspeicher/Cache:** Jeder Seitenaufruf lädt frisch von Dataverse, passend zum PRD-Grundsatz "live lesen, keine eigene Datenhaltung".

### D) Dependencies
- `command` und `popover` (shadcn/ui) — Bausteine für die durchsuchbare Firma-Combobox, bisher nicht installiert (`npx shadcn@latest add command popover`)
- Keine neuen npm-Pakete über das shadcn-CLI hinaus — Formular-Validierung (`zod`, `react-hook-form`) ist bereits vorhanden

## Implementation Notes (Frontend)

Umgesetzt (UI + Server Actions in einem Schritt, kein separater `/backend`-Durchlauf nötig — PROJ-2 ist bereits die Backend-Schicht, hier kamen keine neuen API-Routen/Tabellen hinzu):

- `src/lib/dataverse/geraete.ts` — domänenspezifische Funktionen auf Basis von PROJ-2 (`listFirmen`, `listStandorteForFirma`, `listGeraeteForStandorte`, `getGeraet`, `getFirma`, `getStandort`, `getArtikel`, `updateGeraetStammdaten`); mappt rohe Dataverse-Feldnamen auf ein `Geraet`/`Firma`/`Standort`/`ArtikelInfo`-Objekt
- `src/app/(protected)/geraete/actions.ts` — Server Action `saveGeraetStammdaten` mit Zod-Validierung (nur `name` Pflichtfeld, siehe Spec), übersetzt `DataverseError` in eine Nutzer-Meldung
- `src/components/firma-combobox.tsx` — durchsuchbare Firma-Auswahl (shadcn `command`+`popover`, neu installiert)
- `src/components/geraete-liste.tsx` — Geräte-Tabelle mit clientseitiger Suche/Lagerort-/Standort-Filterung (Standort-Filter/-Spalte nur bei >1 Standort sichtbar)
- `src/components/geraet-form.tsx` — Bearbeitungsformular (react-hook-form + zod), zeigt Status/Prüfung/Prüfer/Firma/Standort/Artikel read-only
- `src/lib/status-badge.ts` — 1:1 aus dem Kundenportal-Repo übernommene Status→Badge-Farbe-Zuordnung
- `src/app/(protected)/geraete/page.tsx`, `src/app/(protected)/geraete/[id]/page.tsx` — die beiden Routen

**Sicherheitsfix während der Umsetzung:** `firmaId` kommt direkt aus einem URL-Query-Parameter und wurde vor dem Einbau in `listStandorteForFirma` unquotiert in den OData-`$filter` eingesetzt — ohne Prüfung wäre das eine OData-Injection-Lücke gewesen (ein präparierter Wert hätte zusätzliche Filterbedingungen einschleusen können). Jetzt wird `firmaId` (und jede `standortId`) vor Verwendung gegen ein striktes GUID-Pattern geprüft.

**Offene Verifikationspunkte gegen die echte Dataverse-Umgebung** (konnten in dieser Umgebung nicht gegen echte Daten getestet werden, siehe PROJ-2 QA-Hinweis):
- Feldname `bmvcc_erstgebrauch`: stammt nur aus der Legacy-Power-App-Quelle (`docs/legacy-power-app/`), nicht aus dem gegen die echte Umgebung verifizierten Sync-Job-Mapping (das Feld wird dort nicht benötigt und daher nicht synct)
- **Überholt (2026-10-06, siehe Nachtrag unten):** Feldname `bmvcc_notitzen` für "Bemerkungen": laut verifiziertem Sync-Job-Mapping korrekt (`src/lib/sync/jobs.ts` im Kundenportal-Repo, Kommentar "Verified against the real environment on 2026-09-16") — widerspricht der Legacy-Power-App-YAML, die stattdessen `bmvcc_bemerkungen` verwendet; hier wurde bewusst der verifizierten Quelle gefolgt
- OData-Filtersyntax für Lookup-Gleichheit (`_bmvcc_standort_value eq <guid ohne Anführungszeichen>`) ist Standard-Dataverse-Konvention, aber nicht gegen die echte Umgebung getestet

**Nicht möglich in dieser Umgebung:** Ein echter Login-Test (Entra-ID-SSO) oder ein Abgleich gegen echte Dataverse-Daten — der Build läuft sauber durch und `/geraete`, `/geraete/[id]` leiten unauthentifiziert korrekt zu `/login` weiter (per Smoke-Test gegen den laufenden Dev-Server geprüft), aber die eigentliche Funktionalität (Firma auswählen, Geräte sehen, speichern) muss vom Nutzer im Browser mit echtem Login verifiziert werden.

**Produktions-Incident beim ersten echten Test (2026-10-05):** Beim ersten Öffnen von `/geraete` mit echtem Login kam `Keine ausreichende Berechtigung ... missing prvReadbmvcc_firma privilege`. Ursache: Die in PROJ-2 eingerichtete Security Role des Applikationsbenutzers deckte bewusst nur Geräte und Prüfberichte ab (siehe PROJ-2 Product Decisions) — Firma, Standort und Artikel waren dort nicht vorgesehen, weil PROJ-2 zum Zeitpunkt seiner Umsetzung diesen Bedarf noch nicht kannte. Behoben durch Ergänzen von Read-Rechten auf Firma (`bmvcc_firma`), Standort (`bmvcc_organizationlocation`) und Artikel (`bmvcc_artikel`) in derselben Security Role (siehe PROJ-2 Technical Requirements). Vom Nutzer bestätigt: funktioniert jetzt.

**Bug gefunden beim ersten echten Test (2026-10-05):** "Herstelljahr" wurde als reines Textfeld angezeigt statt als Kalender-Datum wie Erstgebrauch/Ablegereife. Nutzer bestätigt: `bmvcc_herstelljahr` ist in Dataverse ebenfalls ein Datumsfeld — `GeraetForm` entsprechend korrigiert (`type="date"`, analog zu den anderen beiden).

**Folgebug (2026-10-05):** Nach der Umstellung zeigte das Herstelljahr-Feld keinen Wert mehr an. Ursache: `bmvcc_herstelljahr` liefert offenbar einen vollen ISO-Zeitstempel (z.B. `2020-03-14T23:00:00Z`) statt eines reinen Datums — `<input type="date">` akzeptiert nur exakt `YYYY-MM-DD` und bleibt bei allem anderen leer. Behoben durch eine `toDateInputValue()`-Hilfsfunktion in `GeraetForm`, die bei allen drei Datumsfeldern (Herstelljahr, Erstgebrauch, Ablegereife) nur die ersten 10 Zeichen verwendet — vorsorglich auch bei den beiden bereits funktionierenden Feldern angewendet, falls sie zufällig denselben Zeitstempel-Fall nur in bestimmten Datensätzen zeigen.

**UX-Lücke gefunden beim ersten echten Test (2026-10-05):** Die Detailseite hatte keinen Weg zurück zur Geräteliste — der Nutzer musste die Firma jedes Mal neu auswählen. Behoben: Der Link von der Liste zur Detailseite trägt jetzt `?firmaId=` mit, und die Detailseite zeigt oben einen "Zurück zur Liste"-Link, der dorthin zurückführt. Bei einem direkten Aufruf der Detailseite ohne diesen Query-Parameter (z.B. über ein Lesezeichen) wird ersatzweise die über das Gerät aufgelöste Firma verwendet — nur wenn gar keine Firma ermittelbar ist, führt der Link zur leeren Firma-Auswahl.

**Nachtrag (2026-10-05, Nutzerwunsch):** Zusätzlich zum Link oben auf der Seite gibt es jetzt auch einen "Zurück"-Button direkt neben "Speichern" am Ende des Formulars (derselbe Ziel-Link) — vermeidet Hochscrollen nach dem Ausfüllen des Formulars.

**Bug gefunden beim ersten echten Test (2026-10-05):** Die Firma-Suche in der Combobox zeigte bei einer Eingabe wie "reha" weiterhin offensichtlich nicht passende Firmen an, der gesuchte Eintrag war erst nach Scrollen sichtbar. Ursache: `cmdk`s eingebaute Fuzzy-Suche vergibt bei vielen ähnlich langen Firmennamen auch unpassenden Treffern oft einen Score > 0 und blendet sie dadurch nicht aus. Behoben, indem `Command` auf `shouldFilter={false}` gesetzt und stattdessen selbst eine einfache, vorhersagbare Teilstring-Suche (case-insensitive `includes()`) über die Firmenliste gelegt wurde.

**Architektur-Nachtrag (2026-10-05, Nutzerwunsch):** Die Firma-Auswahl wurde von `/geraete` auf `/start` verschoben und von einer pro-Seitenaufruf-Auswahl (`?firmaId=`-Query-Parameter) zu einer **global für die Session geltenden "aktuellen Firma"** umgebaut — gilt ab sofort auch als Grundlage für künftige Features wie PROJ-4 (Prüfberichte), ohne dass dort erneut ausgewählt werden muss:
- Neu: `src/lib/firma-session.ts` — `getCurrentFirmaId()`/`setCurrentFirmaId()`, hinterlegt die Auswahl in einem httpOnly-Cookie (`aktuelle_firma_id`, 30 Tage gültig)
- `/start` zeigt jetzt die Firma-Combobox (inkl. "Weiter zu Geräte"-Button, wenn bereits eine Firma gewählt ist)
- `/geraete` liest die Firma nicht mehr aus der URL, sondern aus der Session; ohne gewählte Firma erscheint ein Hinweis mit Link zu `/start`
- `AppHeader` zeigt die aktuell gewählte Firma als Link zu `/start` (zum Wechseln), damit der (unsichtbare) Session-Zustand für den Nutzer jederzeit erkennbar bleibt
- Die Detailseiten-Navigation (`/geraete/[id]`, "Zurück zur Liste") braucht dadurch keinen `?firmaId=`-Parameter mehr — vereinfacht auf einen festen Link zu `/geraete`

Betrifft Component-Structure/Data-Model/Tech-Decisions im Tech-Design-Abschnitt dieser Spec nur indirekt (dort weiterhin als "Firma-Auswahl" beschrieben, jetzt auf `/start` statt `/geraete` verortet) — keine separate Überarbeitung dieser Abschnitte, da die fachliche Absicht (Firma vor Geräte-Zugriff festlegen) unverändert bleibt.

**Nachtrag (2026-10-05, Nutzerwunsch):** `bmvcc_kundenid` ("Kunden-eigene Gerätebezeichnung", bereits aus dem Kundenportal-Repo als PROJ-7-Zusatzspalte bekannt, dort aber ausdrücklich *nicht* für die Firma-Zuordnung verwendet) ergänzt:
- Neue Spalte "Kunden-ID" in der Geräteliste, auch Teil der Volltextsuche
- Neues editierbares Feld "Kunden-eigene Gerätebezeichnung" im Stammdaten-Formular (damit Bearbeiter es im Kundenauftrag anpassen können)
- Stammdaten-Set der Spec dadurch implizit erweitert — ergänzt in `GERAET_SELECT`/`Geraet`/`GeraetStammdatenInput` in `src/lib/dataverse/geraete.ts`

**Nachtrag (2026-10-05, Nutzerwunsch):** Zusätzliche Spalte "Letzte Prüfung" in der Geräteliste, direkt hinter "Lagerort" — bisher nur im Detail-Formular read-only sichtbar, jetzt auch in der Liste auf einen Blick erkennbar. Dafür `formatDatum()` aus `geraet-form.tsx` in ein gemeinsames `src/lib/format.ts` extrahiert, um Duplikation zu vermeiden.

**Layout-Nachtrag (2026-10-05, Nutzerwunsch):** Stammdaten-Formular kompakter angeordnet — Barcode und Seriennummer sowie Herstelljahr/Erstgebrauch/Ablegereife stehen jetzt jeweils nebeneinander in einer schmaleren Reihe (Grid, auf Mobile weiterhin untereinander gestapelt) statt als volle Breite untereinander. Zubehör wurde ausserdem hinter die Datumsfelder verschoben (Reihenfolge jetzt: Barcode/Seriennummer, Lagerort, Herstelljahr/Erstgebrauch/Ablegereife, Zubehör, Bemerkungen, Kunden-ID).

**Architektur-Nachtrag (2026-10-05, Nutzerwunsch, betrifft auch PROJ-4):** Der Geräteliste-Filter (Suche/Lagerort/Standort) gilt jetzt session-weit, analog zur Firma-Auswahl — neues `src/lib/geraete-filter-session.ts` (Cookie, 30 Tage) sowie eine gemeinsame reine Filter-Funktion `matchesGeraeteFilter()` in `src/lib/dataverse/geraete.ts`. `GeraeteListe` initialisiert sich daraus und schreibt Änderungen verzögert (400ms) zurück. Grund für die Verschiebung: Die firmenweite Prüfberichte-Übersicht (PROJ-4) übernimmt denselben Filter, damit der Nutzer nicht doppelt filtern muss (siehe PROJ-4 Implementation Notes).

**Nachtrag (2026-10-05, Nutzerwunsch):** Zusätzlicher Filter "Letzte Prüfung (Tage)" in der Geräteliste — zeigt nur Geräte, deren letzte Prüfung höchstens N Tage zurückliegt (Zahlenfeld, leer = keine Einschränkung, Platzhalter schlägt 7 Tage vor; standardmässig AUS, konsistent mit den übrigen Filtern). Geräte ohne jemals erfasste Prüfung werden bei aktivem Filter ausgeblendet. Teil des session-weiten Filters und damit auch in der PROJ-4-Übersicht wirksam.

**Nachtrag (2026-10-06, Nutzerwunsch):** Beim Wechsel der Firma werden die Geräteliste-Filter (Suche, Lagerort, Standort, Letzte Prüfung) zurückgesetzt — Lagerorte/Standorte sind firmenspezifisch, ein übernommener Filter hätte bei der neuen Firma eine leere oder falsche Liste gezeigt. `setCurrentFirmaId()` (`firma-session.ts`) löscht das Filter-Cookie über das neue `clearGeraeteFilterState()`, wenn sich die Firma tatsächlich ändert (gleiche Firma erneut gewählt → Filter bleibt). Zusätzlich erhalten `GeraeteListe` und `PruefberichteUebersicht` `key={firmaId}`, damit ihr Client-State beim Firmenwechsel neu aus dem (jetzt leeren) Filter aufgebaut wird statt die alten Werte zu behalten. Tests in `firma-session.test.ts`.

**Nachtrag (2026-10-05, Nutzerwunsch):** Zusätzliche Spalte "PB_Bemerkung" in der Geräteliste, direkt hinter "Status" — zeigt die Bemerkung des jeweils aktuellsten aktiven Prüfberichts (PROJ-4) je Gerät. Neue Funktion `getAktuelleBemerkungenForGeraete()` in `src/lib/dataverse/pruefberichte.ts`, holt alle betroffenen Prüfberichte gebatcht statt pro Gerät einzeln (nutzt die bereits vorhandene Chunking-Logik von `listPruefberichteForGeraete`).

**Nachtrag (2026-10-07, Nutzerwunsch):** Die Geräteliste ist nach Spalten sortierbar. Ein Klick auf einen Spaltenkopf sortiert aufsteigend, jeder weitere Klick kehrt die Richtung um; ein Pfeil-Icon zeigt die aktive Sortierung (`aria-sort` für Screenreader). Sortierbar sind alle Spalten: Gerät, Kunden-ID, Barcode, Standort, Lagerort, Letzte Prüfung (nach Datum), Status und PB_Bemerkung. Die Sortierung läuft clientseitig auf der bereits geladenen Liste (keine zusätzlichen Dataverse-Abfragen) über die reine Funktion `sortiereGeraete()` in `src/lib/dataverse/geraete.ts`: Texte case-insensitiv und zahlenbewusst (`KD-2` vor `KD-10`), leere Werte unabhängig von der Richtung immer am Ende, bei Gleichstand bleibt die Ausgangsreihenfolge (Gerätename aufsteigend). Ohne gewählte Sortierung gilt wie bisher diese Ausgangsreihenfolge.
- **Session-weit gespeichert:** Die Sortierung ist Teil des Filter-Cookies (`geraete-filter-session.ts`, neues Feld `sortierung`, ungültige/fehlende Werte → keine Sortierung) und wird damit wie der Filter beim Firmenwechsel zurückgesetzt.
- **PDF-Export übernimmt die Reihenfolge:** `generatePdfAction` lädt die Geräte weiterhin firma-gescoped frisch aus Dataverse (QA BUG-1), ordnet sie aber jetzt in der Reihenfolge der vom Client übergebenen IDs an (vorher: Dataverse-Reihenfolge nach Gerätename). Doppelte IDs werden ignoriert.
- Tests: `geraete.test.ts` (`sortiereGeraete`), `geraete-filter-session.test.ts`, `actions.test.ts` (Reihenfolge im PDF).

**Nachtrag (2026-10-08, Nutzerwunsch):** Über dem Button "PDF generieren" steht zentriert, klein, fett und in normaler Textfarbe die Anzahl der aktuell gefilterten Geräte — ohne wirksamen Filter "120 Geräte" (bzw. "1 Gerät"), sonst "42 von 120 Geräten"; genau diese Geräte gehen in den PDF-Export. Zahl mit `aria-live="polite"` für Screenreader; die Filterzeile ist dafür unten ausgerichtet (`sm:items-end`), damit Eingabefelder und Button auf einer Linie bleiben. Zuerst im Seitentitel umgesetzt, auf Nutzerwunsch noch vor dem Deployment an den Button verschoben (Titel wieder unverändert in `page.tsx`). Neue Hilfsfunktion `formatGeraeteAnzahl()` in `src/lib/format.ts`; Tests in `format.test.ts` und neu `src/components/geraete-liste.test.tsx` (Suche, Tage-Filter, gespeicherter Filter, Anzahl).

**Nachtrag (2026-10-08, Nutzerwunsch):** Standard-Sortierung der Geräteliste ist jetzt **"Letzte Prüfung" absteigend** (zuletzt geprüfte Geräte zuerst, Geräte ohne Prüfung am Ende; bei gleichem Datum Gerätename aufsteigend) statt Gerätename aufsteigend. Gilt, solange keine andere Spalte gewählt ist, sowie nach einem Firmenwechsel (Filter-Cookie wird dort geleert) und für ältere Cookies ohne bzw. mit `sortierung: null`. Es gibt damit immer eine aktive Sortierung (Pfeil an "Letzte Prüfung"); ein Klick auf diese Spalte kehrt die Richtung um. Konstante `STANDARD_GERAETE_SORTIERUNG` in `src/lib/dataverse/geraete.ts`, `GeraeteFilterState.sortierung` ist nicht mehr nullable. **Folge für den PDF-Export:** Da das PDF die Reihenfolge der Liste übernimmt, ist auch das PDF standardmässig nach letzter Prüfung absteigend sortiert. Tests in `geraete-filter-session.test.ts` und `geraete-liste.test.tsx`.

## QA Test Results

**Tested:** 2026-10-05
**Tester:** QA Engineer (AI), aufbauend auf einer ausgiebigen Live-Testrunde des Nutzers selbst (echter Login, echte Dataverse-Daten)
**Hinweis zur Testmethode:** Der Nutzer hat diese Runde bereits selbst live im Browser mit echten Daten getestet und dabei 7 echte Bugs/Lücken gefunden, die alle noch während der Testrunde behoben wurden (siehe Implementation Notes für Details zu jedem einzelnen). Diese QA-Runde ergänzt das um Code-Review, einen Security-Audit und automatisierte Tests für den bisher ungetesteten Code (`geraete.ts`, `actions.ts`, `firma-session.ts`); ein zusätzlicher manueller Playwright-E2E-Durchlauf ist in dieser Umgebung weiterhin nicht möglich (kein echter Entra-Login/keine echten Dataverse-Daten hier verfügbar).

### Acceptance Criteria Status
Alle 12 Acceptance Criteria erfüllt — die meisten direkt vom Nutzer live bestätigt ("funktioniert", "alles ok"), die übrigen (Standort-Filter-Sichtbarkeits-Schwelle bei genau einem vs. mehreren Standorten, Lagerort-Filter, Leer-Zustände) per Code-Review verifiziert.

- [x] Hinweis + Link zu `/start` ohne gewählte Firma
- [x] Firma-Auswahl bleibt über die Session erhalten (Cookie, 30 Tage) — vom Nutzer bestätigt
- [x] Geräteliste zeigt ausschliesslich Geräte der gewählten Firma über alle Standorte hinweg
- [x] Standort-Filter/-Spalte nur bei >1 Standort sichtbar (Code-Review: `standorte.length > 1`)
- [x] Kein Standort-Filter bei genau einem Standort (Code-Review, derselbe Schalter)
- [x] Suche nach Gerätename/Barcode/Seriennummer (und zusätzlich Kunden-ID, siehe Nachtrag) funktioniert
- [x] Lagerort-Filter funktioniert (Code-Review: korrekt aus geladenen Geräten abgeleitet)
- [x] "Keine Geräte gefunden"-Hinweis bei leerer gefilterter/ungefilterter Liste
- [x] Detailansicht zeigt Stammdaten + read-only Prüfungs-Felder — vom Nutzer bestätigt
- [x] Speichern übernimmt Änderungen in Dataverse — vom Nutzer bestätigt
- [x] Verständliche Fehlermeldung + Datenerhalt bei Speicherfehler (Code-Review: `register()` ist unkontrolliert, kein `reset()` im Fehlerfall — Werte bleiben im Formular)
- [x] Gerätename/Artikel/Standort/Firma read-only — vom Nutzer bestätigt (Gerätename-Korrektur war einer der 7 Bugs dieser Runde)

### Edge Cases Status
- [x] Last-Write-Wins bei gleichzeitiger Bearbeitung (Code-Review: kein Konfliktschutz implementiert, wie geplant)
- [x] Firma mit bis zu ~200 Geräten: komplette Liste wird geladen, clientseitig gefiltert (Code-Review)
- [x] Direkter Aufruf einer Geräte-Detailseite ohne vorherige Firma-Auswahl funktioniert weiterhin (lädt über die ID, unabhängig von der Session-Firma)
- [x] Firma-Dropdown durchsuchbar (nach Bugfix: eigene Teilstring-Suche statt cmdk-Fuzzy-Suche)

### Security Audit Results (Red Team / Code Review)
- [x] Zugriff auf alle `/geraete`-Routen nur für eingeloggte Nutzer mit Rolle Bearbeiter/Freigeber (proxy.ts-Gate aus PROJ-1, unverändert)
- [x] Keine Rollen-Differenzierung nötig/vorhanden (Bearbeiter = Freigeber für diese Funktion, wie in Product Decisions festgelegt)
- [x] OData-Injection über `firmaId`/`standortId` verhindert (GUID-Validierung in `geraete.ts`, bereits während der Umsetzung gefunden und behoben, jetzt zusätzlich per Unit-Test abgesichert)
- [x] `id`-Routenparameter der Detailseite wird über PROJ-2s `getRecord`-GUID-Validierung abgesichert
- [x] Keine XSS-Angriffsfläche: alle Werte werden über React-JSX ausgegeben (automatisches Escaping), kein `dangerouslySetInnerHTML`
- [x] Session-Cookie (`aktuelle_firma_id`) ist `httpOnly`, `sameSite=lax`, `secure` in Produktion, enthält keine sensiblen Daten (nur eine Firma-GUID)
- [x] Keine Secrets im Client-Bundle (Dataverse-Zugangsdaten bleiben vollständig in PROJ-2 serverseitig)
- [ ] BUG: siehe BUG-1 (Low) — mehrfache redundante Dataverse-Aufrufe für dieselbe Firma pro Seitenaufruf

### Bugs Found

#### BUG-1: Redundante `getFirma`-Aufrufe bei jedem `/start`-Aufruf
- **Severity:** Low
- **Steps to Reproduce:**
  1. `/start` lädt selbst `getFirma(currentFirmaId)` für den "Weiter zu Geräte"-Button
  2. `AppHeader` (wird auf jeder geschützten Seite gerendert, auch auf `/start` selbst) lädt unabhängig davon erneut `getFirma(currentFirmaId)` für die Kopfzeilen-Anzeige
  3. Erwartet: Die aktuelle Firma wird pro Seitenaufruf einmal geladen
  4. Tatsächlich: Ein Aufruf von `/start` löst zwei identische Dataverse-Anfragen aus; jede andere Seite mit `AppHeader` löst zusätzlich zu ihrem eigenen Bedarf eine weitere `getFirma`-Anfrage aus
- **Priority:** Nice to have (bei diesem internen, wenig frequentierten Tool kein praktisches Problem, aber ein einfacher Optimierungspunkt für später, z.B. Firma-Name direkt im Cookie mitführen statt bei jedem Aufruf nachzuladen)

#### BUG-2: Keine Begrenzung der OR-Filter-Kette bei sehr vielen Standorten einer Firma
- **Severity:** Low
- **Steps to Reproduce:**
  1. `listGeraeteForStandorte()` baut für jede Firma eine OData-`$filter`-Kette mit einer OR-Bedingung pro Standort
  2. Erwartet: Auch bei ungewöhnlich vielen Standorten einer Firma funktioniert die Abfrage zuverlässig
  3. Tatsächlich: Bei sehr vielen Standorten (deutlich mehr als in der Praxis erwartet) könnte die resultierende Filter-/URL-Länge an Dataverse-Grenzen stossen — kein Safeguard vorhanden
- **Priority:** Nice to have (unrealistisch bei der erwarteten Firmenstruktur; falls doch relevant, späterer Wechsel auf eine `Containsvalues`-Funktion oder mehrere Teilabfragen)

### Summary
- **Acceptance Criteria:** 12/12 erfüllt
- **Bugs Found während dieser QA-Runde:** 2 total (0 critical, 0 high, 0 medium, 2 low) — beide "Nice to have", nicht blockierend
- **Zusätzlich während der Live-Testrunde des Nutzers gefunden und bereits behoben (siehe Implementation Notes):** 7 (Zurück-Navigation fehlte, Herstelljahr-Feldtyp, Datums-Zeitstempel-Truncation, Firma-Suche, Gerätename-read-only, Firma-Auswahl-Architektur, Kunden-ID-Feld — keines davon mehr offen)
- **Security:** Keine offenen Findings ausser den zwei Low-Priority-Nice-to-haves oben
- **Neue Unit-Tests:** 22 (`geraete.test.ts`, `actions.test.ts`, `firma-session.test.ts`) — Testsuite insgesamt jetzt 62/62 grün
- **Production Ready:** YES
- **Recommendation:** Freigegeben für `/deploy`. BUG-1/BUG-2 können bei Gelegenheit nachgezogen werden, sind aber kein Hindernis.

## Deployment

- **Production URL:** https://obsi-hofer-admin.vercel.app (`/geraete`, `/start`)
- **Deployed:** 2026-10-05
- **Tag:** `v1.2.0-PROJ-3`
- **Keine neuen Umgebungsvariablen** — nutzt dieselben Dataverse-Zugangsdaten wie PROJ-2
- **Verifikation:** Produktions-Build erfolgreich; `/geraete` und `/start` antworten unauthentifiziert korrekt mit 307 → `/login` (keine Regression). Die eigentliche Funktionalität wurde bereits während der Entwicklung vom Nutzer live im Browser mit echtem Login und echten Dataverse-Daten über mehrere Testrunden verifiziert (siehe Implementation Notes).

**Nachtrag (2026-10-06, Live-Fund beim Nutzer-Test):** "Bemerkungen" im Gerät-Formular zeigte keine Daten. Per lesender Dataverse-Abfrage verifiziert: `bmvcc_equipmentrecord` hat zwei befüllte Spalten — `bmvcc_bemerkungen` (380 Geräte, echte, teils mehrzeilige Bemerkungen, z.B. "Gerät Bj: 12-2025↵Gerät Snr: …") und `bmvcc_notitzen` (402 Geräte, kurze Kennungen wie "105 Akra", "A020-030"). Die frühere Entscheidung für `bmvcc_notitzen` (Sync-Job-Mapping des Kundenportals) war für dieses Formular falsch; die Legacy-Power-App lag mit `bmvcc_bemerkungen` richtig. Nutzer-Entscheidung: "Bemerkungen" liest/schreibt jetzt `bmvcc_bemerkungen`; `bmvcc_notitzen` wird im Admin-Tool nicht mehr angezeigt und bleibt in Dataverse unverändert. Zubehör und Bemerkungen sind jetzt mehrzeilige Felder (shadcn `Textarea`, neu installiert), damit Zeilenumbrüche angezeigt und bearbeitet werden können. **Hinweis Cross-Repo:** der Sync im Kundenportal-Repo mappt weiterhin `bmvcc_notitzen` als "Bemerkungen" — dort separat zu prüfen.

**Nachtrag-Deployment (2026-10-07): Sortierbare Geräteliste** (siehe Implementation Notes, Nachtrag 2026-10-07)
- **Commit:** `8c8c0bb`, **Tag:** `v1.7.1-PROJ-3`
- **Keine neuen Umgebungsvariablen**
- **Verifikation:** Lokaler Produktions-Build, Lint und alle Unit-Tests erfolgreich; Vercel-Production-Build „Ready“; `/geraete` antwortet unauthentifiziert weiterhin mit 307 → `/login`. Kein eigener `/qa`-Lauf für diesen kleinen Nachtrag (durch Unit-Tests abgedeckt); Funktionstest im Browser durch den Nutzer.

**Nachtrag-Deployment (2026-10-08): Anzahl gefilterter Geräte über "PDF generieren"** (siehe Implementation Notes, Nachtrag 2026-10-08)
- **Commit:** `7de28f3`, **Tag:** `v1.8.1-PROJ-3`
- **Keine neuen Umgebungsvariablen**
- **Verifikation:** Lokaler Produktions-Build und alle 330 Unit-Tests erfolgreich; Vercel-Production-Build "Ready"; `/geraete` antwortet unauthentifiziert weiterhin mit 307 → `/login`. Darstellung vom Nutzer lokal abgestimmt (zentriert, fett, normale Textfarbe).

**Nachtrag-Deployment (2026-10-08): Standard-Sortierung "Letzte Prüfung" absteigend** (siehe Implementation Notes, Nachtrag 2026-10-08)
- **Commit:** `743906a`, **Tag:** `v1.8.2-PROJ-3`
- **Keine neuen Umgebungsvariablen**
- **Verifikation:** Lokaler Produktions-Build und alle 332 Unit-Tests erfolgreich; Vercel-Production-Build "Ready"; `/geraete` antwortet unauthentifiziert weiterhin mit 307 → `/login`.

**Nachtrag-Deployment (2026-12-22): Umbau Geräteliste** (siehe „Umbau Geräteliste“, Tech Design, Implementation Notes und QA Test Results unten)
- **Tag:** `v1.17.0-PROJ-3`
- **Keine neuen Umgebungsvariablen**, keine Dataverse-Änderung
- **Verifikation:** Lokaler Produktions-Build, Lint, Typprüfung und alle 873 Unit-Tests erfolgreich. Klickverhalten (Text markieren, Doppelklick, Strg-Klick) vom Nutzer im Browser bestätigt. Handy-Ansicht mit echten Daten weiterhin nicht geprüft.

**Nachtrag-Deployment (2026-12-22): Spaltenfilter „Alle abwählen“** (Live-Fund des Nutzers nach v1.17.0)
- **Fehler:** Wurden in einer Spalte alle Werte abgewählt, entstand der Filter „nur“ ohne Werte. Die Regel „nicht mehr vorkommende Werte ignorieren“ hat ihn verworfen: alle Geräte blieben sichtbar, die Häkchen kamen zurück, „Filter entfernen“ blieb deaktiviert.
- **Korrektur:** „nur“ ohne jeden Wert gilt als bewusst alles abgewählt und wirkt (leere Liste, Filter aktiv, „Filter entfernen“ klickbar). Nicht mehr vorkommende Werte werden weiterhin ignoriert. 2 neue Tests, 875 Unit-Tests grün.
- **Tag:** `v1.17.1-PROJ-3`, vom Nutzer lokal bestätigt.

**Nachtrag (2026-12-22): Feld „Charge“ auf der Detailseite** (Wunsch des Nutzers)
- Neue Dataverse-Spalte `bmvcc_charge` (Text, max. 25 Zeichen, vom Nutzer am 2026-12-22 angelegt, kein Spaltenschutz) wird auf der Detailseite neben „Lagerort“ angezeigt und lässt sich bearbeiten. Eingabe und Speichern sind auf 25 Zeichen begrenzt.
- Nicht in der Geräteliste und nicht im Prüfbericht-PDF (nicht gewünscht). Der Kundenportal-Sync kennt die Spalte nicht.
- **Tag:** `v1.18.0-PROJ-3`, vom Nutzer lokal geprüft (Eintragen, Speichern, Neuladen).

## Tech Design: Umbau Geräteliste (Solution Architect, 2026-12-22)

### A) Component Structure
```
Geräte-Seite (/geraete) — jetzt volle Seitenbreite
+-- Werkzeugzeile
|   +-- Suche (alle 14 Spalten + Gerätename + Kunden-ID)
|   +-- "Letzte Prüfung (Tage)" (wie bisher)
|   +-- "Alle Filter zurücksetzen" (nur sichtbar, wenn ein Filter aktiv ist)
|   +-- Geräte-Anzahl + "PDF generieren" (wie bisher)
|   +-- Hinweis, falls die Filter zu umfangreich zum Merken sind
+-- Tabelle (seitlich wischbar)
|   +-- Spaltenkopf × 14
|   |   +-- Titel = Sortier-Knopf (Pfeil zeigt Richtung)
|   |   +-- Filter-Symbol (hervorgehoben, wenn aktiv) → öffnet Filter-Fenster
|   |       +-- Suchfeld für Werte
|   |       +-- Werteliste mit Häkchen, inkl. "(Leer)"
|   |       +-- "Alle auswählen" / "Filter entfernen"
|   +-- Zeile je Gerät (Klick oder Enter → Detailseite)
|       +-- Prüfergebnis als farbiges Abzeichen (grün / rot / orange wie im PDF)
+-- Leere Zustände: "Keine Geräte für diesen Standort" / "Keine Geräte gefunden"

Prüfberichte-Seite (/pruefberichte)
+-- Hinweis "Eingeschränkt auf den Filter der Geräteliste" — gilt jetzt für alle Filter
```

### B) Data Model (plain language)
Keine Änderung in Dataverse, nichts Neues gespeichert ausser dem erweiterten Filter-Cookie.

**Eine Zeile der Geräteliste** (beim Laden der Seite auf dem Server gebaut):
- Geräte-ID (für Detailseite und PDF), Gerätename und Kunden-ID (nur für die Suche)
- Je Spalte ein Anzeigetext — genau wie im PDF, aus Gerät, Artikel und aktuellstem aktivem Prüfbericht
- Je Spalte ein Sortierwert — bei Datumsspalten das echte Datum, sonst der Text
- Geräte ohne Prüfbericht: Prüfspalten leer

Geladen wird wie heute für den aktuellen Standort, plus die Artikeldaten (eine zusätzliche, gebündelte Abfrage). Die bisherige Abfrage der Bemerkungen wird durch die des ganzen aktuellsten Prüfberichts ersetzt, die der PDF-Export schon nutzt.

**Filter-Cookie** (wie heute 30 Tage, beim Firmen-/Standortwechsel geleert):
- Suche, "Letzte Prüfung (Tage)", Sortierung (jetzt eine der 14 Spalten)
- Neu: pro gefilterter Spalte die gewählten Werte — oder, wenn kürzer, die abgewählten
- Passt das nicht in die Cookie-Grenze: Spaltenfilter gelten nur bis zum Verlassen der Seite, die Seite zeigt das an
- Alte Cookies: Lagerort-Auswahl wird zum Lagerort-Spaltenfilter, alte Sortierspalten fallen auf den Standard ("Geprüft" absteigend) zurück

### C) Tech Decisions
- **Gleiche Zeilen-Logik wie das PDF:** Die Umrechnung Gerät + Artikel + Prüfbericht → Zeile wird aus dem PDF-Export herausgelöst und von beiden genutzt. So kann die Liste nie etwas anderes zeigen als der Bericht.
- **Anzeigetext und Sortierwert getrennt:** Die Tabelle zeigt "01.12.26", sortiert aber nach dem echten Datum. Filter vergleichen den Anzeigetext — was im Filter-Fenster steht, steht auch in der Zelle.
- **Filtern und Sortieren im Browser:** wie bisher; die ganze Standort-Liste ist ohnehin geladen. Sortiert wird mit den Schweizer Regeln des PDF ("Trakt 2" vor "Trakt 10"), leere Werte immer am Ende.
- **Eine gemeinsame Filter-Funktion:** Die Geräteliste (im Browser) und die Prüfberichte-Seite (auf dem Server) nutzen dieselbe reine Funktion in `src/lib`. Die Prüfberichte-Seite baut dafür dieselben Zeilen; den aktuellsten Prüfbericht kann sie aus den ohnehin geladenen Berichten ableiten, neu ist nur die Artikel-Abfrage.
- **PDF unverändert im Kern:** Der Knopf schickt wie heute die IDs der gefilterten Geräte. Den Lagerort-Zusatz im Dateinamen gibt die Liste nur mit, wenn im Lagerort-Filter genau ein Wert gewählt ist. Die Sicherheitsprüfung (nur Geräte des eigenen Standorts) bleibt.
- **Bausteine statt Bibliothek:** Das Filter-Fenster entsteht aus den vorhandenen shadcn-Teilen Popover, Command (Suchliste) und Checkbox, die Tabelle bleibt die shadcn-Tabelle.
- **Zeile als Link:** Die ganze Zeile öffnet die Detailseite; per Tastatur erreichbar (Tab + Enter) und für Screenreader als Link angesagt.
- **Breite und Handy:** Die Seite nutzt die volle Breite; auf schmalen Bildschirmen wischt nur die Tabelle seitlich, nicht die Seite.
- **Abgelöst:** Lagerort-Dropdown und die bisherigen Sortier-/Filterfunktionen der alten Spalten werden entfernt; ihre Tests werden auf die neuen Funktionen umgestellt.

### D) Dependencies
- Keine neuen Pakete. Genutzt werden bereits installierte shadcn-Komponenten: `popover`, `command`, `checkbox`, `table`, `badge`, `button`, `input`.

### E) Betroffene Bereiche (Überblick)
- Geräteliste und Geräte-Seite (PROJ-3) — Hauptumbau
- Prüfberichte-Seite (PROJ-4) — filtert mit der gemeinsamen Funktion
- PDF-Export (PROJ-7) — gibt seine Zeilen-Logik frei, Verhalten unverändert
- Filter-Cookie — erweitert, mit Übernahme alter Werte

## Implementation Notes: Umbau Geräteliste (Frontend, 2026-12-22)
Lokal gebaut, noch nicht committet/deployt. Kein `/backend` nötig: keine neue Dataverse-Abfrage, nur bestehende Funktionen.

- **Gemeinsame Zeilen-Logik:** `src/lib/pruefbericht-export/zeile.ts` (`baueExportZeile`, `formatiereDatum`) aus `export.ts` herausgelöst; PDF und Liste nutzen sie. Ohne Prüfbericht bleiben die Prüffelder leer (nur in der Liste möglich).
- **Liste als reine Funktionen:** `src/lib/geraete-liste.ts` — `GERAETE_SPALTEN` (14 Spalten), `baueGeraeteZeile` (Anzeigetext + Sortier-Zeitstempel der Datumsspalten), `filtereZeilen` (Spaltenfilter UND, Suche über alle Spalten + Gerätename + Kunden-ID, "Letzte Prüfung (Tage)" wie bisher auf dem Gerätefeld), `wirksameSpaltenFilter` (verschwundene Werte ignorieren), `sortiereZeilen` (Datum chronologisch, Text de-CH natürlich, leer am Ende, stabil), `spaltenFilterAusAuswahl` (kürzere Form "nur"/"ohne"), `einzigerGefilterterLagerort` (PDF-Dateiname), `aktuellstePruefberichte`.
- **Laden:** `src/lib/geraete-liste-laden.ts` (`ladeGeraeteZeilen`) — Geräte des Standorts + aktuellster aktiver Prüfbericht + Artikel (gebündelt, parallel). Die Prüfberichte-Seite übergibt den aktuellsten Bericht aus den ohnehin geladenen Berichten, lädt also nur die Artikel zusätzlich.
- **UI:** `src/components/geraete-liste.tsx` neu (14 Spalten, Sortierknopf + Filter je Kopf, Zeile per Klick/Enter → Detailseite, Gerätename als Tooltip und Screenreader-Label, Prüfergebnis als Badge, Artikel/Zubehör/Bemerkungen umbrechend, "Alle Filter zurücksetzen", Hinweis bei zu grossem Filter); `src/components/spalten-filter.tsx` neu (Popover + Command + Checkbox: Suchfeld, "Alle auswählen/abwählen" für die sichtbaren Werte, "(Leer)", "Filter entfernen", wirkt sofort). Seite `/geraete` jetzt `max-w-[1600px]`; die Tabelle scrollt seitlich in ihrem Container.
- **Filter-Cookie:** `geraete-filter-session.ts` speichert `spaltenFilter` statt `lagerort`; alter `lagerort` → Lagerort-Spaltenfilter; alte Sortierspalten → Standard "Geprüft" absteigend. Über ~3800 Zeichen (URL-kodiert) werden die Spaltenfilter weggelassen, `setGeraeteFilterState` meldet `spaltenFilterGespeichert: false`.
- **Prüfberichte-Seite (PROJ-4):** filtert mit `filtereZeilen` (alle Filter inkl. Suche); Hinweis gilt jetzt für jeden aktiven Filter. Die Suche wird nicht mehr ins eigene Suchfeld der Übersicht übernommen, da sie nun schon die Geräte einschränkt (sonst hätte z.B. eine Lagerort-Suche dort alle Berichte ausgeblendet).
- **Entfernt:** `matchesGeraeteFilter`, `sortiereGeraete`, `GERAETE_SORT_SPALTEN` (in `geraete.ts`), `getAktuelleBemerkungenForGeraete` (Tests auf `getAktuellstePruefberichteForGeraete` umgestellt), Lagerort-Dropdown.
- **Tests:** neu `src/lib/geraete-liste.test.ts`, neu geschrieben `geraete-liste.test.tsx` und `geraete-filter-session.test.ts`. 864 Unit-Tests, Typecheck, Lint und Production-Build grün.
- **Anpassungen nach Browser-Test des Nutzers (2026-12-22, lokal):**
  - Geräteliste nutzt die volle Fensterbreite (statt max. 1600 px), Zellen mit engerem Innenabstand (`px-2`); Mindestbreite Artikel/Zubehör `min-w-32`, Bemerkungen `min-w-48`.
  - Tabellenhöhe auf das Fenster begrenzt (`sm:max-h-[calc(100dvh-15rem)]`, Handy `max-h-[75dvh]`): Die Tabelle scrollt in sich, Kopfzeile bleibt stehen (sticky), die seitliche Bildlaufleiste ist ohne Herunterscrollen sichtbar.
  - Detailseite `/geraete/[id]`: ab 1024 px Gerät links, Prüfberichte rechts daneben (bisher darunter), Seite bis 1280 px breit; Gerätename steht in der linken Spalte auf Höhe der Kopfzeile "Prüfberichte", damit beide Karten gleich hoch beginnen; "Prüfberichte" jetzt 20 px wie der Gerätename. Ausnahme: Bei stornierten Berichten schiebt "Auch stornierte anzeigen" die Tabelle um eine Zeile nach unten.
- Vom Nutzer im Browser mit echten Daten geprüft und freigegeben (2026-12-22). **Offen:** `/qa`, danach Deploy.

---

## QA Test Results: Umbau Geräteliste (2026-12-22)

**Tested:** 2026-12-22
**App URL:** http://localhost:3000
**Tester:** QA Engineer (AI), Darstellung mit echten Daten durch den Nutzer

**Testumfang und Grenzen:** Der Microsoft-Login lässt sich nicht automatisiert durchspielen (wie bei PROJ-4/PROJ-22). Geprüft wurde daher mit Unit-Tests (Logik und Komponente), Code-Review, E2E-Tests des Zugriffsschutzes und dem Browser-Test des Nutzers (Desktop, Chrome/Edge, Standort mit echten Daten). **Nicht geprüft:** Firefox, Safari, Handy 375 px und Tablet 768 px mit echten Daten.

### Acceptance Criteria Status (Umbau)
- [x] AC-1 14 Spalten in Vorlagen-Reihenfolge, unabhängig von der Firmenvorlage — Unit-Test (Spaltenköpfe), Nutzer im Browser
- [x] AC-2 Gerät ohne Prüfbericht mit leeren Prüfspalten — Unit-Test `baueGeraeteZeile`
- [x] AC-3 Zeile per Klick/Enter → Detailseite — Komponententest; siehe aber BUG-3 (Textauswahl) und BUG-4 (neuer Tab)
- [x] AC-4 Jede Spalte sortierbar, Pfeil zeigt Richtung — Komponententest, `aria-sort`
- [x] AC-5 Datumsspalten chronologisch, Text natürlich, leer am Ende — Unit-Tests `sortiereZeilen`
- [x] AC-6 Standard "Geprüft" absteigend — Unit- und Komponententest
- [x] AC-7 Filter-Fenster mit allen Werten, "(Leer)", Suchfeld, "Alle auswählen", "Filter entfernen" — Komponententest, Nutzer im Browser
- [x] AC-8 Mehrere Werte je Spalte, Spalten UND-verknüpft — Unit-Tests `filtereZeilen`
- [x] AC-9 Aktiver Filter am Symbol erkennbar, "Alle Filter zurücksetzen" sichtbar — Komponententest; siehe BUG-5 (Symbol "aktiv" ohne Wirkung)
- [x] AC-10 Suche über alle Spalten + Gerätename + Kunden-ID — Unit- und Komponententest
- [x] AC-11 "Letzte Prüfung (Tage)" wirkt zusätzlich, Lagerort-Dropdown entfernt — Unit- und Komponententest
- [x] AC-12 Filter session-weit, beim Firmen-/Standortwechsel zurückgesetzt — Cookie-Tests; Zurücksetzen über das unveränderte `clearGeraeteFilterState` in `firma-session.ts`
- [x] AC-13 Prüfberichte-Seite zeigt dieselben Geräte — gleiche Funktion `filtereZeilen` (Unit-Tests); per Code-Review, nicht im Browser bestätigt
- [x] AC-14 PDF mit genau den gefilterten Geräten, Lagerort im Dateinamen nur bei genau einem — Komponenten- und Unit-Tests
- [ ] AC-15 Schmales Display: nur die Tabelle wischt seitlich — umgesetzt (`min-w-0`, Scroll-Container, Höhe begrenzt), **auf dem Handy nicht geprüft**

### Edge Cases Status (Umbau)
- [x] Nicht mehr vorkommende Filterwerte werden ignoriert (Unit-Test) — aber unklare Anzeige, siehe BUG-5
- [x] Viele Werte: Liste scrollt (max. 300 px), Suchfeld grenzt ein
- [x] Zeilenumbrüche in Bemerkungen/Serien-Nr. werden vollständig angezeigt (`whitespace-pre-line`/`whitespace-pre`)
- [x] Cookie-Grenze: Spaltenfilter werden weggelassen, Hinweis erscheint (Unit- und Komponententest)
- [x] Filter vergleichen den Anzeigetext (Unit-Test)
- [x] Zusätzlich: alte Cookies (Lagerort, alte Sortierspalten) werden übernommen bzw. auf Standard gesetzt (Unit-Tests)
- [x] Zusätzlich: Prüfberichte-Seite lädt jetzt die Berichte aller Geräte des Standorts vor dem Filtern — höchstens 500 je 20 Geräte, wie bisher ohne Filter
- [ ] Zusätzlich: "Letzte Prüfung (Tage)" mit 0 oder ungültigem Wert gilt als aktiver Filter, siehe BUG-6

### Security Audit Results
- [x] Authentication: `/geraete`, `/geraete/[id]` und eine gefälschte Server-Aktion ohne Sitzung landen bei `/login` (E2E, Chromium + Mobile Safari)
- [x] Authorization: `generatePdfAction` prüft weiterhin die Rolle und lädt nur Geräte des eigenen Standorts; die Client-IDs bestimmen nur die Auswahl. Nur-Mitarbeitende leitet der Proxy auf jeder anderen Seite um
- [x] `setGeraeteFilterState` prüft keine Rolle, setzt aber nur das eigene httpOnly-Cookie des Aufrufers — kein Risiko
- [x] Input validation: Cookie-Inhalt wird beim Lesen geprüft (bekannte Spalten, Modus, nur Text-Werte), sonst verworfen; Werte dienen nur dem Vergleich. Anzeige über React, kein HTML-Einschleusen
- [x] Lagerort für den Dateinamen kommt vom Client, wird wie bisher bereinigt (`bereinigeFuerDateinamen`) — unverändert gegenüber vorher
- [x] Keine neuen Daten im Browser: Zeilen enthalten nur, was das PDF ohnehin zeigt, plus Gerätename/Kunden-ID wie bisher
- [x] Rate limiting: keine neue Schreib-Aktion; das Filter-Cookie wird verzögert (400 ms) geschrieben

### Regression
- [x] Alle 864 Unit-Tests grün; alle 52 bestehenden E2E-Tests grün (Chromium + Mobile Safari), dazu 6 neue PROJ-3-Tests
- [x] PDF-Export (PROJ-7): Zeilen-Logik nur verschoben (`zeile.ts`), Export-Tests unverändert grün
- [x] Prüfberichte-Seite (PROJ-4): Hinweis gilt für jeden Filter; die Suche füllt das eigene Suchfeld der Übersicht nicht mehr vor (bewusst, siehe Implementation Notes)

### Bugs Found

#### BUG-3: Text in einer Zeile markieren öffnet das Gerät
- **Severity:** Medium
- **Steps to Reproduce:**
  1. `/geraete` öffnen
  2. Mit der Maus einen Scancode oder eine Seriennummer markieren (ziehen oder Doppelklick), um ihn zu kopieren
  3. Expected: Text ist markiert, Seite bleibt
  4. Actual: Beim Loslassen löst der Klick auf die Zeile die Navigation zur Detailseite aus (Klick-Handler auf der ganzen Zeile)
- **Gefunden:** Code-Review (Verhalten von `click` nach Markieren), nicht im Browser bestätigt
- **Priority:** Fix before deployment (Kopieren von Codes ist Alltag)
- **Status:** ✅ Behoben (2026-12-22) — ein einfacher Klick wartet 250 ms, ob ein Doppelklick folgt, und navigiert nur, wenn danach kein Text markiert ist

#### BUG-4: Gerät lässt sich nicht mehr in neuem Tab öffnen
- **Severity:** Low
- **Steps to Reproduce:**
  1. `/geraete` öffnen
  2. Ctrl-Klick oder Mittelklick auf eine Zeile
  3. Expected: Detailseite in neuem Tab (vorher über den Link "Gerät" möglich)
  4. Actual: Öffnet im selben Tab bzw. gar nicht (Mittelklick); kein echter Link mehr
- **Priority:** Fix before deployment (zusammen mit BUG-3 lösbar)
- **Status:** ✅ Behoben (2026-12-22) — echter Link in der ersten Zelle (Lagerort); Ctrl-/Cmd-Klick und Mittelklick irgendwo in der Zeile öffnen einen neuen Tab

#### BUG-5: Filter mit verschwundenem Wert zeigt "aktiv", wirkt aber nicht
- **Severity:** Low
- **Steps to Reproduce:**
  1. Im Spaltenfilter "Lagerort" nur "Trakt 1" wählen
  2. Beim einzigen Gerät in Trakt 1 den Lagerort auf "Trakt 2" ändern, zurück zur Liste
  3. Expected: Filter wirkt nicht mehr und sieht auch nicht mehr aktiv aus
  4. Actual: Liste zeigt alle Geräte (richtig), aber das Symbol heisst "Filter Lagerort (aktiv)", kein Wert ist angehakt, "Alle Filter zurücksetzen" und auf "Prüfberichte" der Hinweis "Eingeschränkt …" erscheinen (per Komponententest bestätigt)
- **Priority:** Nice to have
- **Status:** ✅ Behoben (2026-12-22) — Symbol, "Alle Filter zurücksetzen" und Prüfberichte-Hinweis richten sich nach den wirksamen Filtern (`hatWirksameFilter`, `wirksameSpaltenFilter`)

#### BUG-6: "Letzte Prüfung (Tage)" mit 0 oder ungültigem Wert gilt als aktiver Filter
- **Severity:** Low
- **Steps to Reproduce:**
  1. In "Letzte Prüfung (Tage)" 0 eingeben
  2. Expected: kein Filter aktiv
  3. Actual: Liste ungefiltert (richtig), aber "Alle Filter zurücksetzen" und der Prüfberichte-Hinweis erscheinen (per Komponententest bestätigt)
- **Priority:** Nice to have
- **Status:** ✅ Behoben (2026-12-22) — `gueltigeTage()`: 0, negative und ungültige Werte zählen nicht als Filter

#### BUG-7: Screenreader liest bei den Zeilen nur "Gerät … öffnen"
- **Severity:** Low
- **Steps to Reproduce:**
  1. Liste mit Screenreader durchgehen
  2. Expected: Zellinhalte werden vorgelesen, Zeile ist als Link erkennbar
  3. Actual: `aria-label` auf der Zeile ersetzt deren Namen; ob die Zellen trotzdem gelesen werden, hängt vom Screenreader ab
- **Gefunden:** Code-Review
- **Priority:** Nice to have (zusammen mit BUG-3/4 lösbar, z.B. echter Link in einer Zelle)
- **Status:** ✅ Behoben (2026-12-22) — Zeile ohne `aria-label`/`tabIndex`, die Zellen werden normal gelesen; der Link heisst "<Lagerort> – Gerät <Name> öffnen". Fokus per Tastatur zeigt einen Rahmen um die ganze Zeile (`has-[a:focus-visible]`)

### Summary
- **Acceptance Criteria:** 14/15 bestanden, 1 nicht geprüft (Handy)
- **Bugs Found:** 5 total (0 critical, 0 high, 1 medium, 4 low) — alle behoben am 2026-12-22 (9 neue Tests, 873 Unit-Tests grün)
- **Security:** Pass
- **Production Ready:** YES — Empfehlung: Klickverhalten (Markieren, neuer Tab) und Handy-Ansicht vor dem Deploy kurz im Browser prüfen
