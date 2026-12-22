import type { ArtikelInfo, Geraet } from "@/lib/dataverse/geraete";
import type { Pruefbericht } from "@/lib/dataverse/pruefberichte";
import { baueExportZeile } from "@/lib/pruefbericht-export/zeile";

// Geräteliste (PROJ-3, Umbau 2026-12-22): Spalten wie das Prüfbericht-PDF,
// jede Spalte sortier- und filterbar. Reine Funktionen — genutzt von der
// Liste im Browser und von der Prüfberichte-Seite (PROJ-4) auf dem Server,
// damit beide dieselben Geräte zeigen.

/** Fester Spaltensatz der Standard-Prüfbericht-Vorlage, in deren Reihenfolge. */
export const GERAETE_SPALTEN = [
  { key: "lagerort", titel: "Lagerort" },
  { key: "artikel", titel: "Artikel" },
  { key: "typ", titel: "Typ" },
  { key: "serienummer", titel: "Serien-Nr." },
  { key: "barcode", titel: "Scancode" },
  { key: "hersteller", titel: "Hersteller" },
  { key: "herstelljahr", titel: "Herstelljahr" },
  { key: "erstgebrauch", titel: "Erstgebrauch" },
  { key: "ablegereife", titel: "Ablegereife" },
  { key: "zubehoer", titel: "Zubehör" },
  { key: "geprueft", titel: "Geprüft" },
  { key: "pruefer", titel: "Prüfer" },
  { key: "pruefergebnis", titel: "Prüfergebnis" },
  { key: "bemerkungen", titel: "Bemerkungen" },
] as const;

export type SpaltenKey = (typeof GERAETE_SPALTEN)[number]["key"];
export const SPALTEN_KEYS: readonly SpaltenKey[] = GERAETE_SPALTEN.map((s) => s.key);

export function istSpaltenKey(wert: unknown): wert is SpaltenKey {
  return typeof wert === "string" && (SPALTEN_KEYS as readonly string[]).includes(wert);
}

export interface GeraeteZeile {
  id: string;
  /** Nicht als Spalte sichtbar, aber durchsuchbar. */
  name: string | null;
  kundenId: string | null;
  /** Grundlage für den Filter "Letzte Prüfung (Tage)" (wie bisher das Gerätefeld). */
  letztePruefung: string | null;
  /** Anzeigetext je Spalte, wie im PDF; "" = leer. */
  werte: Record<SpaltenKey, string>;
  /** Sortierwert (Zeitstempel) der Datumsspalten, sofern das Datum lesbar ist. */
  datumsWerte: Partial<Record<SpaltenKey, number>>;
}

function zeitstempel(iso: string | null | undefined): number | undefined {
  if (!iso) return undefined;
  const zeit = new Date(iso).getTime();
  return Number.isNaN(zeit) ? undefined : zeit;
}

export function baueGeraeteZeile(
  geraet: Geraet,
  pruefbericht: Pruefbericht | undefined,
  artikel: ArtikelInfo | undefined
): GeraeteZeile {
  const exportZeile = baueExportZeile(geraet, pruefbericht, artikel);
  const werte = Object.fromEntries(SPALTEN_KEYS.map((key) => [key, exportZeile[key] ?? ""])) as Record<
    SpaltenKey,
    string
  >;
  const datumsWerte: Partial<Record<SpaltenKey, number>> = {};
  const datumsQuellen: [SpaltenKey, string | null | undefined][] = [
    ["herstelljahr", geraet.herstelljahr],
    ["erstgebrauch", geraet.erstgebrauch],
    ["ablegereife", geraet.ablegereife],
    ["geprueft", pruefbericht?.pruefdatum],
  ];
  for (const [key, iso] of datumsQuellen) {
    const zeit = zeitstempel(iso);
    if (zeit !== undefined) datumsWerte[key] = zeit;
  }
  return {
    id: geraet.id,
    name: geraet.name,
    kundenId: geraet.kundenId,
    letztePruefung: geraet.letztePruefung,
    werte,
    datumsWerte,
  };
}

/**
 * Aktuellster aktiver Prüfbericht je Gerät aus einer nach Prüfdatum absteigend
 * sortierten Liste (wie `listPruefberichteForGeraete` sie liefert) —
 * dieselbe Regel wie `getAktuellstePruefberichteForGeraete`.
 */
export function aktuellstePruefberichte(berichte: Pruefbericht[]): Map<string, Pruefbericht> {
  const aktuellste = new Map<string, Pruefbericht>();
  for (const bericht of berichte) {
    if (!bericht.storniert && !aktuellste.has(bericht.geraetId)) aktuellste.set(bericht.geraetId, bericht);
  }
  return aktuellste;
}

// ---------- Filter ----------

/**
 * Filter einer Spalte. Gespeichert wird die kürzere Form: entweder die
 * gewählten Werte ("nur") oder die abgewählten ("ohne"). "" steht für leere Zellen.
 */
export interface SpaltenFilter {
  modus: "nur" | "ohne";
  werte: string[];
}

export type SpaltenFilterMap = Partial<Record<SpaltenKey, SpaltenFilter>>;

export interface GeraeteListenFilter {
  suche: string;
  /** Leerstring = keine Einschränkung; sonst nur Geräte, deren letzte Prüfung höchstens so viele Tage zurückliegt. */
  letztePruefungTage: string;
  spaltenFilter: SpaltenFilterMap;
}

const textVergleich = new Intl.Collator("de-CH", { numeric: true, sensitivity: "base" });

/** Alle Werte einer Spalte, sortiert wie die Tabelle; leere Zellen ("") am Ende. */
export function werteDerSpalte(zeilen: GeraeteZeile[], key: SpaltenKey): string[] {
  const werte = new Set(zeilen.map((z) => z.werte[key]));
  const mitInhalt = [...werte].filter((w) => w !== "").sort((a, b) => textVergleich.compare(a, b));
  return werte.has("") ? [...mitInhalt, ""] : mitInhalt;
}

export function wertPasst(filter: SpaltenFilter | undefined, wert: string): boolean {
  if (!filter) return true;
  return filter.modus === "nur" ? filter.werte.includes(wert) : !filter.werte.includes(wert);
}

/**
 * Filter, die tatsächlich wirken: Werte, die in der Liste nicht mehr
 * vorkommen, werden ignoriert. Bleibt bei "nur" kein vorhandener Wert übrig,
 * fällt der Filter weg, statt eine leere Liste zu erzwingen. Ausnahme: "nur"
 * ohne jeden Wert heisst, alle Werte wurden abgewählt; der Filter wirkt dann
 * und die Liste ist leer, wie in Excel.
 */
export function wirksameSpaltenFilter(zeilen: GeraeteZeile[], spaltenFilter: SpaltenFilterMap): SpaltenFilterMap {
  const wirksam: SpaltenFilterMap = {};
  for (const key of SPALTEN_KEYS) {
    const filter = spaltenFilter[key];
    if (!filter) continue;
    const vorhanden = new Set(zeilen.map((z) => z.werte[key]));
    if (filter.modus === "nur" && filter.werte.length === 0) {
      wirksam[key] = { modus: "nur", werte: [] };
      continue;
    }
    const werte = filter.werte.filter((w) => vorhanden.has(w));
    if (werte.length === 0) continue;
    wirksam[key] = { modus: filter.modus, werte };
  }
  return wirksam;
}

/** Anzahl Tage des Filters "Letzte Prüfung (Tage)", oder `null`, wenn leer, 0 oder ungültig (wirkt dann nicht). */
export function gueltigeTage(wert: string): number | null {
  const tage = Number(wert);
  return wert.trim() && Number.isFinite(tage) && tage > 0 ? tage : null;
}

/**
 * Ob ein Filter tatsächlich etwas einschränkt (QA BUG-5/6, 2026-12-22): Spaltenfilter
 * mit nicht mehr vorkommenden Werten und ein ungültiger Tage-Wert zählen nicht.
 * Steuert "Alle Filter zurücksetzen" und den Hinweis auf der Prüfberichte-Seite.
 */
export function hatWirksameFilter(zeilen: GeraeteZeile[], filter: GeraeteListenFilter): boolean {
  return Boolean(
    filter.suche.trim() ||
      gueltigeTage(filter.letztePruefungTage) !== null ||
      Object.keys(wirksameSpaltenFilter(zeilen, filter.spaltenFilter)).length > 0
  );
}

export function filtereZeilen(zeilen: GeraeteZeile[], filter: GeraeteListenFilter, heute = new Date()): GeraeteZeile[] {
  const spaltenFilter = wirksameSpaltenFilter(zeilen, filter.spaltenFilter);
  const suchbegriff = filter.suche.trim().toLowerCase();
  const tage = gueltigeTage(filter.letztePruefungTage);
  const stichtag = tage !== null ? new Date(heute.getTime() - tage * 24 * 60 * 60 * 1000) : null;

  return zeilen.filter((zeile) => {
    for (const key of SPALTEN_KEYS) {
      if (!wertPasst(spaltenFilter[key], zeile.werte[key])) return false;
    }
    if (stichtag) {
      if (!zeile.letztePruefung || new Date(zeile.letztePruefung) < stichtag) return false;
    }
    if (!suchbegriff) return true;
    return [...SPALTEN_KEYS.map((key) => zeile.werte[key]), zeile.name, zeile.kundenId].some((w) =>
      w?.toLowerCase().includes(suchbegriff)
    );
  });
}

/**
 * Neuer Spaltenfilter aus den gewählten Werten, in der kürzeren Form.
 * Alles gewählt → kein Filter (`undefined`).
 */
export function spaltenFilterAusAuswahl(gewaehlt: Set<string>, alleWerte: string[]): SpaltenFilter | undefined {
  const abgewaehlt = alleWerte.filter((w) => !gewaehlt.has(w));
  if (abgewaehlt.length === 0) return undefined;
  const nur = alleWerte.filter((w) => gewaehlt.has(w));
  return nur.length <= abgewaehlt.length ? { modus: "nur", werte: nur } : { modus: "ohne", werte: abgewaehlt };
}

/** Gewählte Werte einer Spalte (alle Werte, die der Filter durchlässt). */
export function gewaehlteWerte(filter: SpaltenFilter | undefined, alleWerte: string[]): Set<string> {
  return new Set(alleWerte.filter((w) => wertPasst(filter, w)));
}

/**
 * Lagerort für den PDF-Dateinamen: nur wenn der Lagerort-Filter aktiv ist und
 * genau ein (nicht leerer) Lagerort durchkommt.
 */
export function einzigerGefilterterLagerort(zeilen: GeraeteZeile[], spaltenFilter: SpaltenFilterMap): string | null {
  const filter = wirksameSpaltenFilter(zeilen, spaltenFilter).lagerort;
  if (!filter) return null;
  const durchgelassen = werteDerSpalte(zeilen, "lagerort").filter((w) => wertPasst(filter, w));
  return durchgelassen.length === 1 && durchgelassen[0] !== "" ? durchgelassen[0] : null;
}

// ---------- Sortierung ----------

export type SortRichtung = "asc" | "desc";

export interface GeraeteSortierung {
  spalte: SpaltenKey;
  richtung: SortRichtung;
}

/** Standard (Nutzerwunsch 2026-10-08, beim Umbau übernommen): zuletzt geprüfte Geräte zuerst. */
export const STANDARD_GERAETE_SORTIERUNG: GeraeteSortierung = { spalte: "geprueft", richtung: "desc" };

/**
 * Datumsspalten nach dem echten Datum, alles andere nach Schweizer Regeln
 * ("Trakt 2" vor "Trakt 10"). Leere Werte stehen unabhängig von der Richtung
 * am Ende; bei Gleichstand bleibt die übergebene Reihenfolge.
 */
export function sortiereZeilen(zeilen: GeraeteZeile[], sortierung: GeraeteSortierung): GeraeteZeile[] {
  const { spalte } = sortierung;
  const faktor = sortierung.richtung === "asc" ? 1 : -1;
  const wert = (z: GeraeteZeile): number | string | null => z.datumsWerte[spalte] ?? (z.werte[spalte] || null);

  return zeilen
    .map((z) => ({ z, w: wert(z) }))
    .sort((a, b) => {
      if (a.w === null || b.w === null) return a.w === b.w ? 0 : a.w === null ? 1 : -1;
      let diff: number;
      if (typeof a.w === "number" && typeof b.w === "number") diff = a.w - b.w;
      else if (typeof a.w === "number") diff = -1;
      else if (typeof b.w === "number") diff = 1;
      else diff = textVergleich.compare(a.w, b.w);
      return diff * faktor;
    })
    .map(({ z }) => z);
}
