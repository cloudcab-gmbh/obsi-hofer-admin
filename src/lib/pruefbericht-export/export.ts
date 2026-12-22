import sharp from "sharp";
import type { ArtikelInfo, Geraet } from "@/lib/dataverse/geraete";
import { listArtikelByIds } from "@/lib/dataverse/geraete";
import { getAktuellstePruefberichteForGeraete, type Pruefbericht } from "@/lib/dataverse/pruefberichte";
import { SharePointError } from "@/lib/sharepoint/errors";
import { downloadKundenDatei, uploadKundenDatei } from "@/lib/sharepoint/kunden-drive";
import { erzeugePdf } from "./pdf-generator";
import { baueSignaturVermerk, ermittleSignaturKonfiguration } from "@/lib/pdf-signatur/konfiguration";
import { signierePdf } from "@/lib/pdf-signatur/signiere-pdf";
import { holeZeitstempel } from "@/lib/pdf-signatur/zeitstempel";
import type { ExportZeile } from "./feld-mapping";

export class ExportFehler extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExportFehler";
  }
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

/** Bereinigt einen Wert für die Verwendung als Datei-/Ordnernamen-Bestandteil (SharePoint verbietet u.a. / \\ : * ? " < > |). */
function bereinigeFuerDateinamen(wert: string): string {
  return wert.replace(/[\\/:*?"<>|]/g, "-").trim();
}

function heutigesDatum(): string {
  const heute = new Date();
  const jahr = heute.getFullYear();
  const monat = String(heute.getMonth() + 1).padStart(2, "0");
  const tag = String(heute.getDate()).padStart(2, "0");
  return `${jahr}-${monat}-${tag}`;
}

function buildDateiname(firmaName: string, standortName: string | null, lagerortFilter: string | null): string {
  const standort = standortName ? ` - ${bereinigeFuerDateinamen(standortName)}` : "";
  const zusatz = lagerortFilter ? ` - ${bereinigeFuerDateinamen(lagerortFilter)}` : "";
  return `${heutigesDatum()} Prüfbericht Absturzsicherungen - ${bereinigeFuerDateinamen(firmaName)}${standort}${zusatz}.pdf`;
}

// Live-Fund (2026-10-06): Dataverse liefert Datumsfelder als volle ISO-
// Zeitstempel ("2014-10-31T00:00:00Z"), die unformatiert roh im PDF
// erschienen. Wird als gültiges Datum erkannt → de-CH-Format (31.10.2014,
// gleiche Konvention wie formatDatum() im übrigen Tool); alles andere
// (z.B. ein bereits anders formatierter Legacy-Wert wie "01.2017")
// unverändert übernehmen, statt es fälschlich zu verwerfen.
//
// Herstelljahr/Erstgebrauch/Ablegereife sind fachlich nur monatsgenau
// (Nutzer-Vorgabe 2026-10-06) → nurMonat: "MM.YYYY" statt "TT.MM.YYYY".
function formatiereDatum(wert: string | null, nurMonat = false): string | null {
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

function zuExportZeile(geraet: Geraet, pruefbericht: Pruefbericht, artikel: ArtikelInfo | undefined): ExportZeile {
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
    geprueft: formatiereDatum(pruefbericht.pruefdatum),
    pruefer: pruefbericht.pruefer,
    pruefergebnis: pruefbericht.ergebnis,
    bemerkungen: pruefbericht.bemerkungen,
  };
}

const textVergleich = new Intl.Collator("de-CH", { numeric: true, sensitivity: "base" });
const SORTIER_FELDER = ["lagerort", "artikel", "typ", "serienummer", "barcode"] as const;

// Feste Reihenfolge der PDF-Zeilen (Nutzer-Vorgabe 2026-10-20), unabhängig von
// der Spaltensortierung der Geräteliste: Lagerort → Artikel → Typ → Serien-Nr.
// → Scancode. Leere Werte stehen pro Feld am Ende; bei vollem Gleichstand
// bleibt die übergebene Reihenfolge (stabile Sortierung).
export function sortiereExportZeilen(zeilen: ExportZeile[]): ExportZeile[] {
  return [...zeilen].sort((a, b) => {
    for (const feld of SORTIER_FELDER) {
      const wa = a[feld]?.trim() || null;
      const wb = b[feld]?.trim() || null;
      if (wa === wb) continue;
      if (wa === null) return 1;
      if (wb === null) return -1;
      const diff = textVergleich.compare(wa, wb);
      if (diff !== 0) return diff;
    }
    return 0;
  });
}

/**
 * Fester Dateiname der firmenspezifischen Vorlage, direkt im Ordner
 * `<Firma>/Prüfberichte/` (Nutzer-Entscheidung 2026-10-06): kein Jahresordner,
 * damit nicht jedes Jahr eine neue Vorlage abgelegt werden muss, und ein
 * fester Name statt "neueste .xlsx im Ordner", damit eine andere dort
 * gespeicherte Excel-Datei nicht versehentlich zur Vorlage wird.
 */
export const VORLAGEN_DATEINAME = "vorlage_pruefberichtraport.xlsx";

async function ladeVorlage(firmaOrdner: string): Promise<ArrayBuffer> {
  try {
    return await downloadKundenDatei(`${firmaOrdner}/Prüfberichte/${VORLAGEN_DATEINAME}`);
  } catch (error) {
    if (!(error instanceof SharePointError && error.category === "not_found")) throw error;
  }
  // Keine firmenspezifische Vorlage vorhanden — zentrale Standard-Vorlage
  // verwenden (siehe PROJ-7 Product Decisions).
  return downloadKundenDatei(requireEnv("SHAREPOINT_STANDARD_VORLAGE_PFAD"));
}

/** 80 pt Druckbreite im PDF bei 300 dpi ≈ 333 px. */
const VISUM_PIXEL_BREITE = 330;

/**
 * Visum (Unterschrift) für die Fusszeile, aus SharePoint statt aus dem Repo
 * (Nutzer-Entscheidung 2026-10-20: das Repo ist öffentlich, die Unterschrift
 * darf nicht hinein). Pfad relativ zur Bibliothek "Kunden" über
 * `SHAREPOINT_VISUM_PFAD`, z.B. "_PBVorlage/visumfabian.jpeg". Nicht gesetzt →
 * PDF ohne Visum. Gesetzt, aber nicht ladbar → Export bricht ab, damit nie
 * unbemerkt ein PDF ohne das erwartete Visum entsteht.
 */
async function ladeVisumDataUrl(): Promise<string | null> {
  const pfad = process.env.SHAREPOINT_VISUM_PFAD;
  if (!pfad) return null;
  const istPng = /\.png$/i.test(pfad);
  if (!istPng && !/\.jpe?g$/i.test(pfad)) {
    throw new Error(`SHAREPOINT_VISUM_PFAD muss auf eine .jpeg-, .jpg- oder .png-Datei zeigen: ${pfad}`);
  }
  let original: ArrayBuffer;
  try {
    original = await downloadKundenDatei(pfad);
  } catch (error) {
    if (error instanceof SharePointError && error.category === "not_found") {
      throw new ExportFehler(`Das Visum wurde in SharePoint nicht gefunden (Kunden/${pfad}).`);
    }
    throw error;
  }
  // Auf Druckqualität verkleinert (Nutzer-Entscheidung 2026-10-20): Wer das PDF
  // erhält, kann eingebettete Bilder herauskopieren — eine kleine Auflösung
  // sieht gedruckt gleich aus, taugt aber schlechter als Vorlage für Fälschungen.
  let verkleinert: Buffer;
  try {
    const bild = sharp(Buffer.from(original)).resize({ width: VISUM_PIXEL_BREITE, withoutEnlargement: true });
    verkleinert = await (istPng ? bild.png() : bild.jpeg({ quality: 85 })).toBuffer();
  } catch {
    throw new ExportFehler(`Das Visum in SharePoint ist keine gültige Bilddatei (Kunden/${pfad}).`);
  }
  return `data:${istPng ? "image/png" : "image/jpeg"};base64,${verkleinert.toString("base64")}`;
}

export interface GeneratePdfParams {
  firmaName: string;
  /**
   * PROJ-10: Standort-Kurzname, nur bei Firmen mit mehreren Standorten bzw.
   * gleichnamigen Firmen gesetzt — dann im Dateinamen, im Kopfbereich und als
   * Ablageordner "Standort <Name>". `null`: alles wie bisher.
   */
  standortName?: string | null;
  /** Voller Standort-Name für den Kopfbereich; fehlt → Kurzname. Nur wirksam mit `standortName`. */
  standortVollname?: string | null;
  geraete: Geraet[];
  lagerortFilter: string | null;
}

export interface GeneratePdfResult {
  pdfBuffer: Buffer;
  dateiname: string;
}

export async function generatePruefberichtPdf(params: GeneratePdfParams): Promise<GeneratePdfResult> {
  const { firmaName, geraete, lagerortFilter } = params;
  const standortName = params.standortName ?? null;
  if (geraete.length === 0) {
    throw new ExportFehler("Keine Geräte für diesen Export gefunden.");
  }
  // PROJ-9: zuerst, damit eine fehlerhafte Signatur-Einrichtung den Export
  // abbricht, bevor Dataverse/SharePoint überhaupt angefragt werden.
  const signatur = ermittleSignaturKonfiguration();

  const pruefberichte = await getAktuellstePruefberichteForGeraete(geraete.map((g) => g.id));
  const geraeteMitPruefbericht = geraete.filter((g) => pruefberichte.has(g.id));
  if (geraeteMitPruefbericht.length === 0) {
    throw new ExportFehler("Keine Geräte für diesen Export gefunden.");
  }

  const artikelIds = geraeteMitPruefbericht.map((g) => g.artikelId).filter((id): id is string => !!id);
  const artikelMap = await listArtikelByIds(artikelIds);

  const zeilen = sortiereExportZeilen(
    geraeteMitPruefbericht.map((geraet) =>
      zuExportZeile(
        geraet,
        // Vorhandensein bereits oben via `geraeteMitPruefbericht`-Filter sichergestellt.
        pruefberichte.get(geraet.id)!,
        geraet.artikelId ? artikelMap.get(geraet.artikelId) : undefined
      )
    )
  );

  const firmaOrdner = bereinigeFuerDateinamen(firmaName);
  // Archiv der erzeugten PDFs im Jahresordner. Mit Standort nach der
  // bestehenden SharePoint-Konvention der Mehr-Standort-Kunden (PROJ-10,
  // z.B. "Bilfinger …/Standort Pratteln/Prüfberichte/"): "<Firma>/Standort
  // <Name>/Prüfberichte/<Jahr>". Fehlende Ordner legt SharePoint beim
  // Hochladen über den Pfad selbst an.
  const standortOrdner = standortName ? `/Standort ${bereinigeFuerDateinamen(standortName)}` : "";
  const ordnerPfad = `${firmaOrdner}${standortOrdner}/Prüfberichte/${new Date().getFullYear()}`;

  // Vorlage bleibt pro Firma (PROJ-10 Product Decision).
  const [vorlageBuffer, visumDataUrl] = await Promise.all([ladeVorlage(firmaOrdner), ladeVisumDataUrl()]);
  const dateiname = buildDateiname(firmaName, standortName, lagerortFilter);
  const kopfOptionen = {
    ...(standortName ? { standortName: params.standortVollname || standortName } : {}),
    ...(visumDataUrl ? { visumDataUrl } : {}),
  };

  if (signatur.modus === "test") {
    // PROJ-9 Phase 1: Vermerk mit Test-Kennzeichnung, Signatur mit dem
    // Test-Zertifikat — und bewusst KEINE Ablage im SharePoint-Archiv, damit
    // Test-PDFs nie im echten Kundenarchiv landen. Schlägt das Signieren fehl,
    // wird der Fehler durchgereicht: nie ein unsigniertes PDF bei aktiver Signatur.
    const signierZeit = new Date();
    const unsigniert = await erzeugePdf(vorlageBuffer, zeilen, firmaName, {
      ...kopfOptionen,
      signaturVermerk: baueSignaturVermerk("test", signierZeit),
    });
    const pdfBuffer = await signierePdf(unsigniert, {
      schluessel: signatur.schluessel,
      zeitstempel: (signaturWert) => holeZeitstempel(signaturWert, signatur.zeitstempelUrl),
      grund: "TEST-Signatur – nicht gültig",
      signierZeit,
    });
    return { pdfBuffer, dateiname };
  }

  // Ohne Standort und ohne Visum exakt der bisherige Aufruf (drei Argumente).
  const pdfBuffer =
    Object.keys(kopfOptionen).length > 0
      ? await erzeugePdf(vorlageBuffer, zeilen, firmaName, kopfOptionen)
      : await erzeugePdf(vorlageBuffer, zeilen, firmaName);
  try {
    // QA BUG-3: Ein Fehler bei der zusätzlichen Archiv-Ablage darf dem
    // Bearbeiter nicht den bereits fertig generierten Download verwehren.
    // `uploadKundenDatei` erwartet einen ArrayBuffer; pdfmakes `getBuffer()`
    // liefert einen Node-`Buffer`, dessen zugrundeliegender ArrayBuffer bei
    // einem gepoolten Buffer grösser als die eigentlichen Daten sein kann —
    // deshalb explizit auf den tatsächlich belegten Bereich einschränken.
    const archivBuffer = pdfBuffer.buffer.slice(
      pdfBuffer.byteOffset,
      pdfBuffer.byteOffset + pdfBuffer.byteLength
    ) as ArrayBuffer;
    await uploadKundenDatei(`${ordnerPfad}/${dateiname}`, archivBuffer);
  } catch (error) {
    console.error(`PDF konnte nicht im Archiv abgelegt werden (${ordnerPfad}/${dateiname}):`, error);
  }

  return { pdfBuffer, dateiname };
}
