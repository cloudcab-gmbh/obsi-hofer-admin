import { describe, it, expect } from "vitest";
import type { ArtikelInfo, Geraet } from "@/lib/dataverse/geraete";
import type { Pruefbericht } from "@/lib/dataverse/pruefberichte";
import {
  aktuellstePruefberichte,
  baueGeraeteZeile,
  einzigerGefilterterLagerort,
  filtereZeilen,
  GERAETE_SPALTEN,
  gewaehlteWerte,
  gueltigeTage,
  hatWirksameFilter,
  sortiereZeilen,
  spaltenFilterAusAuswahl,
  STANDARD_GERAETE_SORTIERUNG,
  werteDerSpalte,
  wirksameSpaltenFilter,
  type GeraeteListenFilter,
  type GeraeteZeile,
} from "./geraete-liste";

function geraet(overrides: Partial<Geraet> = {}): Geraet {
  return {
    id: "g",
    name: null,
    serienummer: null,
    barcode: null,
    charge: null,
    status: null,
    letztePruefung: null,
    ablegereife: null,
    herstelljahr: null,
    erstgebrauch: null,
    standortId: "s1",
    artikelId: null,
    lagerort: null,
    pruefer: null,
    zubehoer: null,
    bemerkungen: null,
    kundenId: null,
    ...overrides,
  };
}

function bericht(overrides: Partial<Pruefbericht> = {}): Pruefbericht {
  return {
    id: "pb",
    geraetId: "g",
    pruefdatum: "2026-12-01T00:00:00Z",
    ergebnis: "Freigabe",
    pruefer: "Meier",
    bemerkungen: "i.O.",
    storniert: false,
    ...overrides,
  };
}

const ARTIKEL: ArtikelInfo = {
  id: "a",
  bezeichnung: "Auffanggurt",
  hersteller: "Petzl",
  typ: "XL",
  dimension: "10 mm",
  norm: null,
};

const LEER: GeraeteListenFilter = { suche: "", letztePruefungTage: "", spaltenFilter: {} };

function zeile(id: string, werte: Partial<GeraeteZeile["werte"]> = {}, extra: Partial<GeraeteZeile> = {}): GeraeteZeile {
  const alle = Object.fromEntries(GERAETE_SPALTEN.map(({ key }) => [key, ""])) as GeraeteZeile["werte"];
  return { id, name: null, kundenId: null, letztePruefung: null, werte: { ...alle, ...werte }, datumsWerte: {}, ...extra };
}

const ids = (zeilen: GeraeteZeile[]) => zeilen.map((z) => z.id);

describe("GERAETE_SPALTEN", () => {
  it("lists the 14 columns of the standard report template in its order", () => {
    expect(GERAETE_SPALTEN.map((s) => s.titel)).toEqual([
      "Lagerort",
      "Artikel",
      "Typ",
      "Serien-Nr.",
      "Scancode",
      "Hersteller",
      "Herstelljahr",
      "Erstgebrauch",
      "Ablegereife",
      "Zubehör",
      "Geprüft",
      "Prüfer",
      "Prüfergebnis",
      "Bemerkungen",
    ]);
  });
});

describe("baueGeraeteZeile", () => {
  it("shows the same values and formats as the PDF", () => {
    const z = baueGeraeteZeile(
      geraet({
        id: "g1",
        name: "Gurt 7",
        kundenId: "KD-7",
        lagerort: "Trakt 1",
        serienummer: "SN-1",
        barcode: "BC-1",
        herstelljahr: "2020-03-01T00:00:00Z",
        erstgebrauch: "2021-04-01T00:00:00Z",
        ablegereife: "2030-05-01T00:00:00Z",
        zubehoer: "Karabiner",
      }),
      bericht({ pruefdatum: "2026-12-01T00:00:00Z" }),
      ARTIKEL
    );
    expect(z.werte).toEqual({
      lagerort: "Trakt 1",
      artikel: "Auffanggurt",
      typ: "XL",
      serienummer: "SN-1",
      barcode: "BC-1",
      hersteller: "Petzl",
      herstelljahr: "03.2020",
      erstgebrauch: "04.2021",
      ablegereife: "05.2030",
      zubehoer: "Karabiner",
      geprueft: "01.12.26",
      pruefer: "Meier",
      pruefergebnis: "Freigabe",
      bemerkungen: "i.O.",
    });
    expect(z.datumsWerte.geprueft).toBe(Date.parse("2026-12-01T00:00:00Z"));
    expect(z.datumsWerte.herstelljahr).toBe(Date.parse("2020-03-01T00:00:00Z"));
    expect(z).toMatchObject({ id: "g1", name: "Gurt 7", kundenId: "KD-7" });
  });

  it("leaves the inspection columns empty for a device without a report", () => {
    const z = baueGeraeteZeile(geraet({ lagerort: "Trakt 1" }), undefined, undefined);
    expect(z.werte).toMatchObject({ lagerort: "Trakt 1", geprueft: "", pruefer: "", pruefergebnis: "", bemerkungen: "", artikel: "" });
    expect(z.datumsWerte).toEqual({});
  });

  it("keeps legacy text dates as text without a sort date", () => {
    const z = baueGeraeteZeile(geraet({ herstelljahr: "01.2017" }), undefined, undefined);
    expect(z.werte.herstelljahr).toBe("01.2017");
    expect(z.datumsWerte.herstelljahr).toBeUndefined();
  });
});

describe("aktuellstePruefberichte", () => {
  it("takes the first non-cancelled report per device from a list sorted by date descending", () => {
    const map = aktuellstePruefberichte([
      bericht({ id: "storno", geraetId: "g1", storniert: true }),
      bericht({ id: "neu", geraetId: "g1" }),
      bericht({ id: "alt", geraetId: "g1" }),
      bericht({ id: "nur-storno", geraetId: "g2", storniert: true }),
    ]);
    expect(map.get("g1")?.id).toBe("neu");
    expect(map.has("g2")).toBe(false);
  });
});

describe("werteDerSpalte", () => {
  it("returns distinct values in natural Swiss order with empty cells last", () => {
    const zeilen = [zeile("a", { lagerort: "Trakt 10" }), zeile("b"), zeile("c", { lagerort: "Trakt 2" }), zeile("d", { lagerort: "Trakt 2" })];
    expect(werteDerSpalte(zeilen, "lagerort")).toEqual(["Trakt 2", "Trakt 10", ""]);
  });
});

describe("filtereZeilen", () => {
  const ZEILEN = [
    zeile("a", { lagerort: "Lager A", typ: "XL", bemerkungen: "Naht prüfen" }, { name: "Gurt 1", kundenId: "KD-1" }),
    zeile("b", { lagerort: "Lager B", typ: "L" }, { name: "Seil 2" }),
    zeile("c", { lagerort: "", typ: "XL" }, { name: "Seil 3" }),
  ];

  it("keeps everything without a filter", () => {
    expect(ids(filtereZeilen(ZEILEN, LEER))).toEqual(["a", "b", "c"]);
  });

  it("filters a column by chosen values, including empty cells", () => {
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, spaltenFilter: { lagerort: { modus: "nur", werte: ["Lager A", ""] } } }))).toEqual(["a", "c"]);
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, spaltenFilter: { lagerort: { modus: "ohne", werte: ["Lager A"] } } }))).toEqual(["b", "c"]);
  });

  it("combines several column filters (AND)", () => {
    const spaltenFilter = { typ: { modus: "nur" as const, werte: ["XL"] }, lagerort: { modus: "nur" as const, werte: ["Lager A", "Lager B"] } };
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, spaltenFilter }))).toEqual(["a"]);
  });

  it("searches all columns plus device name and customer id, case-insensitive", () => {
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, suche: "naht" }))).toEqual(["a"]);
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, suche: "SEIL" }))).toEqual(["b", "c"]);
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, suche: "kd-1" }))).toEqual(["a"]);
  });

  it("filters by days since the last inspection; devices without inspection drop out", () => {
    const heute = new Date("2026-12-22T12:00:00Z");
    const zeilen = [
      zeile("neu", {}, { letztePruefung: "2026-12-20T00:00:00Z" }),
      zeile("alt", {}, { letztePruefung: "2026-11-01T00:00:00Z" }),
      zeile("nie"),
    ];
    expect(ids(filtereZeilen(zeilen, { ...LEER, letztePruefungTage: "7" }, heute))).toEqual(["neu"]);
    expect(ids(filtereZeilen(zeilen, { ...LEER, letztePruefungTage: "abc" }, heute))).toEqual(["neu", "alt", "nie"]);
  });

  it("ignores chosen values that no longer occur instead of forcing an empty list", () => {
    const spaltenFilter = { lagerort: { modus: "nur" as const, werte: ["Weg"] } };
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, spaltenFilter }))).toEqual(["a", "b", "c"]);
    expect(wirksameSpaltenFilter(ZEILEN, spaltenFilter)).toEqual({});
  });

  it("shows no devices when every value of a column is deselected", () => {
    const spaltenFilter = { lagerort: spaltenFilterAusAuswahl(new Set(), ["A", "B", ""])! };
    expect(spaltenFilter.lagerort).toEqual({ modus: "nur", werte: [] });
    expect(ids(filtereZeilen(ZEILEN, { ...LEER, spaltenFilter }))).toEqual([]);
    expect(wirksameSpaltenFilter(ZEILEN, spaltenFilter)).toEqual(spaltenFilter);
    expect(hatWirksameFilter(ZEILEN, { ...LEER, spaltenFilter })).toBe(true);
  });
});

describe("gueltigeTage", () => {
  it("accepts positive numbers only", () => {
    expect(gueltigeTage("7")).toBe(7);
    for (const wert of ["", " ", "0", "-3", "abc"]) expect(gueltigeTage(wert)).toBeNull();
  });
});

describe("hatWirksameFilter", () => {
  const ZEILEN = [zeile("a", { typ: "XL" }), zeile("b", { typ: "L" })];

  it("is true for search, valid days or a column filter that applies", () => {
    expect(hatWirksameFilter(ZEILEN, LEER)).toBe(false);
    expect(hatWirksameFilter(ZEILEN, { ...LEER, suche: "  " })).toBe(false);
    expect(hatWirksameFilter(ZEILEN, { ...LEER, suche: "x" })).toBe(true);
    expect(hatWirksameFilter(ZEILEN, { ...LEER, letztePruefungTage: "7" })).toBe(true);
    expect(hatWirksameFilter(ZEILEN, { ...LEER, spaltenFilter: { typ: { modus: "nur", werte: ["XL"] } } })).toBe(true);
  });

  it("ignores a days value of 0 or garbage (QA BUG-6)", () => {
    expect(hatWirksameFilter(ZEILEN, { ...LEER, letztePruefungTage: "0" })).toBe(false);
    expect(hatWirksameFilter(ZEILEN, { ...LEER, letztePruefungTage: "abc" })).toBe(false);
  });

  it("ignores column filters whose values no longer occur (QA BUG-5)", () => {
    expect(hatWirksameFilter(ZEILEN, { ...LEER, spaltenFilter: { typ: { modus: "nur", werte: ["XXL"] } } })).toBe(false);
  });
});

describe("spaltenFilterAusAuswahl / gewaehlteWerte", () => {
  const ALLE = ["A", "B", "C", "D", ""];

  it("returns no filter when everything is chosen", () => {
    expect(spaltenFilterAusAuswahl(new Set(ALLE), ALLE)).toBeUndefined();
  });

  it("stores the shorter form: chosen values or deselected values", () => {
    expect(spaltenFilterAusAuswahl(new Set(["A"]), ALLE)).toEqual({ modus: "nur", werte: ["A"] });
    expect(spaltenFilterAusAuswahl(new Set(["A", "B", "C", ""]), ALLE)).toEqual({ modus: "ohne", werte: ["D"] });
  });

  it("round-trips the chosen values", () => {
    const gewaehlt = new Set(["B", ""]);
    expect(gewaehlteWerte(spaltenFilterAusAuswahl(gewaehlt, ALLE), ALLE)).toEqual(gewaehlt);
    expect(gewaehlteWerte(undefined, ALLE)).toEqual(new Set(ALLE));
  });
});

describe("einzigerGefilterterLagerort", () => {
  const ZEILEN = [zeile("a", { lagerort: "Lager A" }), zeile("b", { lagerort: "Lager B" }), zeile("c")];

  it("names the Lagerort only when the Lagerort filter lets exactly one non-empty value through", () => {
    expect(einzigerGefilterterLagerort(ZEILEN, {})).toBeNull();
    expect(einzigerGefilterterLagerort(ZEILEN, { lagerort: { modus: "nur", werte: ["Lager A"] } })).toBe("Lager A");
    expect(einzigerGefilterterLagerort(ZEILEN, { lagerort: { modus: "ohne", werte: ["Lager A", ""] } })).toBe("Lager B");
    expect(einzigerGefilterterLagerort(ZEILEN, { lagerort: { modus: "nur", werte: ["Lager A", "Lager B"] } })).toBeNull();
    expect(einzigerGefilterterLagerort(ZEILEN, { lagerort: { modus: "nur", werte: [""] } })).toBeNull();
  });
});

describe("sortiereZeilen", () => {
  it("sorts text naturally in both directions, empty values always last", () => {
    const zeilen = [zeile("t10", { lagerort: "Trakt 10" }), zeile("leer"), zeile("t2", { lagerort: "trakt 2" })];
    expect(ids(sortiereZeilen(zeilen, { spalte: "lagerort", richtung: "asc" }))).toEqual(["t2", "t10", "leer"]);
    expect(ids(sortiereZeilen(zeilen, { spalte: "lagerort", richtung: "desc" }))).toEqual(["t10", "t2", "leer"]);
  });

  it("sorts date columns by the real date, not the displayed text", () => {
    const zeilen = [
      zeile("2025", { geprueft: "31.12.25" }, { datumsWerte: { geprueft: Date.parse("2025-12-31") } }),
      zeile("2026", { geprueft: "01.01.26" }, { datumsWerte: { geprueft: Date.parse("2026-01-01") } }),
      zeile("nie"),
    ];
    expect(ids(sortiereZeilen(zeilen, { spalte: "geprueft", richtung: "asc" }))).toEqual(["2025", "2026", "nie"]);
    expect(ids(sortiereZeilen(zeilen, STANDARD_GERAETE_SORTIERUNG))).toEqual(["2026", "2025", "nie"]);
  });

  it("keeps the incoming order on ties", () => {
    const zeilen = [zeile("x", { typ: "XL" }), zeile("y", { typ: "XL" })];
    expect(ids(sortiereZeilen(zeilen, { spalte: "typ", richtung: "desc" }))).toEqual(["x", "y"]);
  });
});
