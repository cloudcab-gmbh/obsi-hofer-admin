import type { ArtikelInfo, Geraet } from "@/lib/dataverse/geraete";
import type { Pruefbericht } from "@/lib/dataverse/pruefberichte";
import type { ExportZeile } from "./feld-mapping";

// Zeile eines Geräts, wie sie im Prüfbericht-PDF (PROJ-7) und in der
// Geräteliste (PROJ-3, Umbau 2026-12-22) erscheint. Reine Funktion ohne
// Server-Abhängigkeiten, damit beide dieselben Werte und Formate zeigen.

// Live-Fund (2026-10-06): Dataverse liefert Datumsfelder als volle ISO-
// Zeitstempel ("2014-10-31T00:00:00Z"), die unformatiert roh im PDF
// erschienen. Wird als gültiges Datum erkannt → Schweizer Format; alles
// andere (z.B. ein bereits anders formatierter Legacy-Wert wie "01.2017")
// unverändert übernehmen, statt es fälschlich zu verwerfen.
//
// Herstelljahr/Erstgebrauch/Ablegereife sind fachlich nur monatsgenau
// (Nutzer-Vorgabe 2026-10-06) → nurMonat: "MM.YYYY" statt "TT.MM.JJ".
export function formatiereDatum(wert: string | null, nurMonat = false): string | null {
  if (!wert) return null;
  const datum = new Date(wert);
  if (Number.isNaN(datum.getTime())) return wert;
  // UTC-Getter statt toLocaleDateString(): Dataverse liefert reine
  // Kalenderdaten als Mitternacht-UTC-Zeitstempel — mit lokalen Gettern
  // könnte der Servertimezone das Datum je nach Offset auf den Vor-/Folgetag
  // verschieben, und toLocaleDateString füllte einstellige Tage/Monate
  // inkonsistent nicht mit führender Null auf ("3.3.2026" statt "03.03.2026").
  const tag = String(datum.getUTCDate()).padStart(2, "0");
  const monat = String(datum.getUTCMonth() + 1).padStart(2, "0");
  if (nurMonat) return `${monat}.${datum.getUTCFullYear()}`;
  // Prüfdatum ("Geprüft") mit zweistelligem Jahr (Nutzer-Vorgabe 2026-12-22).
  const jahr2 = String(datum.getUTCFullYear() % 100).padStart(2, "0");
  return `${tag}.${monat}.${jahr2}`;
}

/** Ohne Prüfbericht (nur in der Geräteliste möglich) bleiben die Prüffelder leer. */
export function baueExportZeile(
  geraet: Geraet,
  pruefbericht: Pruefbericht | undefined,
  artikel: ArtikelInfo | undefined
): ExportZeile {
  return {
    lagerort: geraet.lagerort,
    invNr: geraet.name,
    artikel: artikel?.bezeichnung ?? null,
    typ: artikel?.typ ?? null,
    dimension: artikel?.dimension ?? null,
    serienummer: geraet.serienummer,
    barcode: geraet.barcode,
    hersteller: artikel?.hersteller ?? null,
    herstelljahr: formatiereDatum(geraet.herstelljahr, true),
    erstgebrauch: formatiereDatum(geraet.erstgebrauch, true),
    ablegereife: formatiereDatum(geraet.ablegereife, true),
    zubehoer: geraet.zubehoer,
    kundenId: geraet.kundenId,
    geprueft: formatiereDatum(pruefbericht?.pruefdatum ?? null),
    pruefer: pruefbericht?.pruefer ?? null,
    pruefergebnis: pruefbericht?.ergebnis ?? null,
    bemerkungen: pruefbericht?.bemerkungen ?? null,
  };
}
