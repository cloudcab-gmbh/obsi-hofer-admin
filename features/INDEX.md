# Feature Index

> Central tracking for all features. Updated by skills automatically.

## Status Legend
- **Roadmap** - `/init` done, feature identified in feature map, no spec file yet
- **Planned** - `/write-spec` done, full spec written, architecture not yet designed
- **Architected** - `/architecture` done, tech design approved, ready to build
- **In Progress** - `/frontend` or `/backend` active or completed, not yet in QA
- **In Review** - `/qa` active, testing in progress
- **Approved** - `/qa` passed, no critical/high bugs, ready to deploy
- **Deployed** - `/deploy` done, live in production

## Features

| ID | Feature | Status | Spec | Created |
|----|---------|--------|------|---------|
| PROJ-1 | Entra-ID-Login mit Rollen (Bearbeiter/Freigeber) | Deployed | [Spec](../features/PROJ-1-entra-id-login.md) | 2026-09-25 |
| PROJ-2 | Dataverse-Web-API-Anbindung | Deployed | [Spec](../features/PROJ-2-dataverse-web-api-anbindung.md) | 2026-09-25 |
| PROJ-3 | Geräte-Verwaltung | Deployed | [Spec](../features/PROJ-3-geraete-verwaltung.md) | 2026-09-25 |
| PROJ-4 | Prüfberichte-Verwaltung | Deployed | [Spec](../features/PROJ-4-pruefberichte-verwaltung.md) | 2026-09-25 |
| PROJ-5 | Sync-Freigabe pro Firma | Deployed | [Spec](../features/PROJ-5-sync-freigabe-pro-firma.md) | 2026-09-25 |
| PROJ-6 | Sync-Status/-Verlauf einsehen | Deployed | [Spec](../features/PROJ-6-sync-status-verlauf.md) | 2026-09-25 |
| PROJ-7 | PDF-Export Prüfberichte (kundenspezifisches Template) | Deployed | [Spec](../features/PROJ-7-pdf-export-pruefberichte.md) | 2026-10-05 |
| PROJ-8 | Kundenportal-Zugang pro Kontakt (abgelöst durch PROJ-11) | Deployed | [Spec](../features/PROJ-8-kundenportal-zugang-pro-kontakt.md) | 2026-10-06 |
| PROJ-9 | PDF-Export digital signieren (Firmen-Siegel) | Approved | [Spec](../features/PROJ-9-pdf-export-digital-signieren.md) | 2026-10-07 |
| PROJ-10 | Standort als Arbeitskontext | Deployed | [Spec](../features/PROJ-10-standort-als-arbeitskontext.md) | 2026-10-08 |
| PROJ-11 | Kundenportal-Zugang pro Standort | Deployed | [Spec](../features/PROJ-11-kundenportal-zugang-pro-standort.md) | 2026-10-08 |
| PROJ-12 | Sync-Freigabe und -Verlauf pro Standort | Deployed | [Spec](../features/PROJ-12-sync-freigabe-und-verlauf-pro-standort.md) | 2026-10-08 |
| PROJ-13 | Zeitnachweis pro Monat | Deployed | [Spec](../features/PROJ-13-zeitnachweis-pro-monat.md) | 2026-10-26 |
| PROJ-14 | Arbeitsmodell pro Person (Pensum, Arbeitstage, Gleitzeit-Startsaldo) | Deployed | [Spec](../features/PROJ-14-arbeitsmodell-pro-person.md) | 2026-10-26 |
| PROJ-15 | Ferien erfassen und Feriensaldo | Deployed | [Spec](../features/PROJ-15-ferien-erfassen-und-feriensaldo.md) | 2026-10-26 |
| PROJ-16 | Zeitnachweis als PDF | Deployed | [Spec](../features/PROJ-16-zeitnachweis-als-pdf.md) | 2026-10-26 |
| PROJ-17 | Zeiterfassung-Übersicht (Dashboard) | Deployed | [Spec](../features/PROJ-17-zeiterfassung-uebersicht.md) | 2026-10-27 |
| PROJ-18 | Feiertage im Tool pflegen | Deployed | [Spec](../features/PROJ-18-feiertage-pflegen.md) | 2026-10-27 |
| PROJ-19 | Import der SharePoint-Zeiterfassung | Deployed | [Spec](../features/PROJ-19-import-sharepoint-zeiterfassung.md) | 2026-11-09 |
| PROJ-20 | Eigener Zeitnachweis für Mitarbeitende | Deployed | [Spec](../features/PROJ-20-eigener-zeitnachweis-mitarbeitende.md) | 2026-11-21 |
| PROJ-21 | Korrektur-Anfrage an den Vorgesetzten | Deployed | [Spec](../features/PROJ-21-korrektur-anfrage-vorgesetzter.md) | 2026-11-21 |
| PROJ-22 | Arbeitszeiten im Zeitnachweis ändern und löschen | Deployed | [Spec](../features/PROJ-22-arbeitszeiten-aendern-und-loeschen.md) | 2026-11-21 |

<!-- Add features above this line -->

## Next Available ID: PROJ-23

## Dependencies (für /write-spec)
- PROJ-3 Umbau Geräteliste (Refine 2026-12-22, Architektur 2026-12-22, Frontend gebaut und vom Nutzer im Browser geprüft 2026-12-22, QA 2026-12-22: 5 Bugs gefunden und behoben, Production Ready — bereit für /deploy): Spalten wie Prüfbericht-PDF, alle sortier- und filterbar; betrifft PROJ-4 (Filter gilt auch auf „Prüfberichte“) und PROJ-7 (PDF übernimmt die gefilterten Geräte) — keine Dataverse-Änderung
- PROJ-1: None
- PROJ-2: None
- PROJ-3: Requires PROJ-1, PROJ-2
- PROJ-4: Requires PROJ-1, PROJ-2, PROJ-3 (Prüfbericht gehört zu einem Gerät)
- PROJ-5: Requires PROJ-1, PROJ-2, PROJ-8 (Sync erst möglich, wenn mind. ein Kontakt freigegeben ist) — zusätzlich Cross-Repo-Abhängigkeit: Firma-Filter-Erweiterung des Sync-Endpoints im Kundenportal-Repo, der dort auch nur freigegebene Kontakte übernimmt (separates Projekt, dort separat einzuplanen) **— Cross-Repo-Teil erledigt 2026-10-07 (dort PROJ-12 + PROJ-13 deployt).**
- PROJ-6: Requires PROJ-5 (+ PROJ-1, PROJ-2) — Dataverse: neue Tabelle für Sync-Läufe (vom Nutzer anzulegen), Rechte Erstellen/Lesen/Anfügen für den App-Benutzer
- PROJ-7: Requires PROJ-3, PROJ-4 (braucht Geräte- und Prüfbericht-Daten als Quelle für den PDF-Export)
- PROJ-8: Requires PROJ-1, PROJ-2 — Dataverse-Rechte: Lesen auf `bmvcc_relation`, Schreiben auf `bmvcc_kontakt` (beide erteilt und verifiziert). Häkchen `bmvcc_kundenportal` abgebaut 2026-10-11 (Spalte gelöscht); auf `bmvcc_kontakt` nur noch Lesen + Anfügen an (verifiziert)
- PROJ-9: Requires PROJ-7 (signiert das dort erzeugte PDF) — Phase 1: keine externe Abhängigkeit (Test-Zertifikat + Gratis-Zeitstempel, nur lokal/Preview); Phase 2 extern: Zertifikat einer von Adobe anerkannten Zertifizierungsstelle + Signierdienst mit API (kostenpflichtig, Anbieterwahl offen)
- PROJ-10: Requires PROJ-3, PROJ-4, PROJ-7 (Geräte, Prüfberichte und PDF beziehen sich künftig auf den gewählten Standort) — Dataverse: bestehende Beziehungen Firma → Standort (1:n) → Geräte (1:n), keine Schemaänderung
- PROJ-11: Requires PROJ-1, PROJ-8, PROJ-10 — Dataverse: neue Zuordnung "Kundenportal-Zugang" Kontakt ↔ Standort (existiert heute nicht, vom Nutzer anzulegen, Form in /architecture) + Rechte; Cross-Repo: Kundenportal schränkt pro Standort ein (dort separat einzuplanen, Admin-Tool kann vorher live gehen)
- PROJ-12: Requires PROJ-5, PROJ-6, PROJ-10, PROJ-11 — Cross-Repo: Standort-Filter im Sync-Endpoint des Kundenportal-Repos; Dataverse: Spalte "Standort" in der Tabelle der Sync-Läufe. Hinweis Kundenportal (2026-10-09): Wechselt ein Standort die Firma, wirkt ein Zugang zu ihm erst wieder, wenn die neue Firma synchronisiert ist **— Cross-Repo-Teil erledigt 2026-10-11 (dort PROJ-16 deployt); bei Firmenwechsel genügt ein Standort-Lauf bei der neuen Firma.**
- PROJ-13: Requires PROJ-1, PROJ-2, PROJ-14 (Personenliste, Soll, Gleitzeit-Startsaldo); optional PROJ-15 (Ferientage) — Dataverse: Lesen auf `bmvcc_timetrackingentry` für den App-Benutzer (heute 403). Grundlage: [docs/zeiterfassung-ausgangslage.md](../docs/zeiterfassung-ausgangslage.md)
- PROJ-14: Requires PROJ-1, PROJ-2 — Dataverse: Lesen auf `bmvcc_timetrackingentry` (erteilt), Ablage für Arbeitsmodell, Name und Startsaldo (existiert noch nicht, Form in /architecture)
- PROJ-15: Requires PROJ-1, PROJ-2, PROJ-13, PROJ-14 (Pensum für den Ferienanspruch) — Dataverse: Aktivitätstyp 3 = Ferien und 4 = Frei angelegt (2026-10-27); Felder für Ferienanspruch und Ferien-Startsaldo an der Person (Form in /architecture)
- PROJ-16: Requires PROJ-13 (Berechnung), Muster: PDF-Export aus PROJ-7
- PROJ-17: Requires PROJ-1, PROJ-13, PROJ-14, PROJ-15 (gleiche Rechenregeln) — nur lesend, keine Dataverse-Änderung
- PROJ-18: Requires PROJ-1, PROJ-13; betrifft PROJ-15, PROJ-17 — Dataverse: Tabellen "Feiertagsjahr" und "Feiertag" (vom Nutzer anzulegen, siehe Tech Design)
- PROJ-19: Requires PROJ-2, PROJ-13; betrifft PROJ-14, PROJ-15, PROJ-17 — Dataverse: Erstellen und Löschen auf `bmvcc_timetrackingentry` (vorhanden, vor dem Lauf prüfen); extern: Tagestotal-Flow während des Imports aus, danach übernimmt ein Flow des Nutzers neue/geänderte SharePoint-Einträge
- PROJ-20: Requires PROJ-1 (Login/Rollen), PROJ-13 (Zeitnachweis); optional PROJ-16 (PDF); betrifft PROJ-14, PROJ-15 — extern: App-Rolle „Mitarbeiter“ in Entra ID anlegen und zuweisen (Nutzer)
- PROJ-21: Requires PROJ-20 (Mein Zeitnachweis), PROJ-13 (Anzeige für Freigeber) — Dataverse: neue Tabelle für Korrektur-Anfragen (vom Nutzer anzulegen, Form in /architecture); extern: Power-Automate-Flow des Nutzers (Manager aus Entra ID, Teams-Karte mit „Erledigt“). PROJ-20 geht erst zusammen mit PROJ-21 live (Nutzer-Entscheid 2026-11-21)
- PROJ-22: Requires PROJ-1, PROJ-13; betrifft PROJ-15, PROJ-16, PROJ-17, PROJ-19, PROJ-20, PROJ-21 — Dataverse: Markierungen auf den Zeiteinträgen (Form in /architecture, vom Nutzer anzulegen); extern: täglicher SharePoint-Flow lässt im Tool korrigierte/gelöschte Einträge aus (Nutzer). PROJ-20/21 gehen vorher live

## Empfohlene Baureihenfolge
1. PROJ-1 und PROJ-2 parallel (beide unabhängig, beide Grundlage für alles Weitere)
2. PROJ-3 (Geräte-Verwaltung)
3. PROJ-4 (Prüfberichte-Verwaltung, baut auf Geräte auf)
4. PROJ-8 (Kundenportal-Zugang pro Kontakt), danach PROJ-5 (Sync-Freigabe pro Firma) — beide auf `/sync-freigabe`; vorher/parallel: Firma-Filter und Kontakt-Freigabe-Auswertung im Kundenportal-Repo umsetzen
5. PROJ-6 (Sync-Status/-Verlauf, P1, kann auch später folgen)
6. PROJ-7 (PDF-Export, kann unabhängig von PROJ-5/6 jederzeit nach PROJ-4 gebaut werden)
7. PROJ-9 (PDF-Export digital signieren, P0) — als Nächstes; Phase 1 mit Test-Zertifikat sofort möglich, parallel Anbieter/Zertifikat für Phase 2 wählen
8. PROJ-10 (Standort als Arbeitskontext, P1) — nur dieses Repo, sofort machbar; danach PROJ-11 und PROJ-12, sobald die Fragen zu Dataverse (Kontakt ↔ Standort) und zum Kundenportal-Sync geklärt sind
9. Zeiterfassung: PROJ-14 (Arbeitsmodell) → PROJ-13 (Zeitnachweis) → PROJ-15 (Ferien) → PROJ-17 (Übersicht, vom Nutzer vorgezogen) → PROJ-16 (PDF). Nutzer-Vorgabe 2026-10-26: erst alles lokal testen, kein Deploy vorher
10. PROJ-19 (Import der SharePoint-Zeiterfassung) — Erstbefüllung von Dataverse aus der weiterlaufenden SharePoint-Liste
11. PROJ-20 (Eigener Zeitnachweis für Mitarbeitende) — nur lesen, Zugang über neue Entra-Rolle „Mitarbeiter“
12. PROJ-21 (Korrektur-Anfrage an den Vorgesetzten) — vor dem Go-live von PROJ-20; beide gemeinsam deployen
13. PROJ-22 (Arbeitszeiten im Zeitnachweis ändern und löschen) — nach dem Go-live von PROJ-20/21
