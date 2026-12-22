import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import sharp from "sharp";
import type { Geraet } from "@/lib/dataverse/geraete";
import type { Pruefbericht } from "@/lib/dataverse/pruefberichte";
import type { ExportZeile } from "./feld-mapping";

const listArtikelByIdsMock = vi.fn();
vi.mock("@/lib/dataverse/geraete", () => ({ listArtikelByIds: (...args: unknown[]) => listArtikelByIdsMock(...args) }));

const getAktuellstePruefberichteForGeraeteMock = vi.fn();
vi.mock("@/lib/dataverse/pruefberichte", () => ({
  getAktuellstePruefberichteForGeraete: (...args: unknown[]) => getAktuellstePruefberichteForGeraeteMock(...args),
}));

const downloadKundenDateiMock = vi.fn();
const uploadKundenDateiMock = vi.fn();
vi.mock("@/lib/sharepoint/kunden-drive", () => ({
  downloadKundenDatei: (...args: unknown[]) => downloadKundenDateiMock(...args),
  uploadKundenDatei: (...args: unknown[]) => uploadKundenDateiMock(...args),
}));

const erzeugePdfMock = vi.fn();
vi.mock("./pdf-generator", () => ({ erzeugePdf: (...args: unknown[]) => erzeugePdfMock(...args) }));

const ermittleSignaturKonfigurationMock = vi.fn();
vi.mock("@/lib/pdf-signatur/konfiguration", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pdf-signatur/konfiguration")>()),
  ermittleSignaturKonfiguration: () => ermittleSignaturKonfigurationMock(),
}));
const signierePdfMock = vi.fn();
vi.mock("@/lib/pdf-signatur/signiere-pdf", () => ({ signierePdf: (...args: unknown[]) => signierePdfMock(...args) }));
const holeZeitstempelMock = vi.fn();
vi.mock("@/lib/pdf-signatur/zeitstempel", () => ({ holeZeitstempel: (...args: unknown[]) => holeZeitstempelMock(...args) }));

import { generatePruefberichtPdf, ExportFehler, sortiereExportZeilen } from "./export";
import { SignaturFehler } from "@/lib/pdf-signatur/konfiguration";
import { SharePointError } from "@/lib/sharepoint/errors";

function geraet(overrides: Partial<Geraet> = {}): Geraet {
  return {
    id: "g1",
    name: "13229",
    serienummer: null,
    barcode: null,
    charge: null,
    status: null,
    letztePruefung: null,
    ablegereife: null,
    herstelljahr: null,
    erstgebrauch: null,
    standortId: null,
    artikelId: null,
    lagerort: "Trakt 1",
    pruefer: null,
    zubehoer: null,
    bemerkungen: null,
    kundenId: null,
    ...overrides,
  };
}

function pruefbericht(overrides: Partial<Pruefbericht> = {}): Pruefbericht {
  return {
    id: "pb1",
    geraetId: "g1",
    pruefdatum: "2026-04-27",
    ergebnis: "Freigabe",
    pruefer: "sabi",
    bemerkungen: null,
    storniert: false,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("SHAREPOINT_STANDARD_VORLAGE_PFAD", "_Standardvorlage/Pruefberichtraport.xlsx");
  // Ohne Visum, unabhängig von einer lokalen .env.local.
  vi.stubEnv("SHAREPOINT_VISUM_PFAD", "");
  listArtikelByIdsMock.mockResolvedValue(new Map());
  erzeugePdfMock.mockResolvedValue(Buffer.from([1, 2, 3]));
  uploadKundenDateiMock.mockResolvedValue("item-id");
  ermittleSignaturKonfigurationMock.mockReturnValue({ modus: "aus" });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("generatePruefberichtPdf", () => {
  it("throws an ExportFehler and makes no SharePoint calls when the Geräte list is empty", async () => {
    await expect(generatePruefberichtPdf({ firmaName: "Firma", geraete: [], lagerortFilter: null })).rejects.toBeInstanceOf(
      ExportFehler
    );
    expect(downloadKundenDateiMock).not.toHaveBeenCalled();
  });

  it("excludes a Gerät without an active Prüfbericht and throws when none remain", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map());

    await expect(
      generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null })
    ).rejects.toBeInstanceOf(ExportFehler);
  });

  it("uses the firma's vorlage_pruefberichtraport.xlsx directly in its Prüfberichte folder (no year folder)", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    const firmaVorlage = new ArrayBuffer(3);
    downloadKundenDateiMock.mockResolvedValue(firmaVorlage);

    await generatePruefberichtPdf({ firmaName: "Rehaklinik Bellikon", geraete: [geraet()], lagerortFilter: null });

    expect(downloadKundenDateiMock).toHaveBeenCalledTimes(1);
    expect(downloadKundenDateiMock).toHaveBeenCalledWith("Rehaklinik Bellikon/Prüfberichte/vorlage_pruefberichtraport.xlsx");
    expect(erzeugePdfMock).toHaveBeenCalledWith(firmaVorlage, expect.any(Array), "Rehaklinik Bellikon");
  });

  it("falls back to the central Standard-Vorlage when the firma has no vorlage_pruefberichtraport.xlsx", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    const standardVorlage = new ArrayBuffer(5);
    downloadKundenDateiMock
      .mockRejectedValueOnce(new SharePointError("not_found", "nicht gefunden"))
      .mockResolvedValueOnce(standardVorlage);

    await generatePruefberichtPdf({ firmaName: "Neue Firma", geraete: [geraet()], lagerortFilter: null });

    expect(downloadKundenDateiMock).toHaveBeenLastCalledWith("_Standardvorlage/Pruefberichtraport.xlsx");
    expect(erzeugePdfMock).toHaveBeenCalledWith(standardVorlage, expect.any(Array), "Neue Firma");
  });

  it("does not silently fall back to the Standard-Vorlage on other SharePoint errors (e.g. missing permission)", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    downloadKundenDateiMock.mockRejectedValueOnce(new SharePointError("permission_denied", "kein Zugriff"));

    await expect(
      generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null })
    ).rejects.toBeInstanceOf(SharePointError);
    expect(downloadKundenDateiMock).toHaveBeenCalledTimes(1);
  });

  it("generates the PDF directly from the template buffer and archives it in SharePoint", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    const vorlageBuffer = new ArrayBuffer(3);
    downloadKundenDateiMock.mockResolvedValue(vorlageBuffer);

    const jahr = new Date().getFullYear();
    const result = await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

    expect(erzeugePdfMock).toHaveBeenCalledWith(vorlageBuffer, expect.any(Array), "Firma");
    expect(uploadKundenDateiMock).toHaveBeenCalledTimes(1);
    const [archivPfad, archivInhalt] = uploadKundenDateiMock.mock.calls[0];
    expect(archivPfad).toBe(`Firma/Prüfberichte/${jahr}/${result.dateiname}`);
    expect(new Uint8Array(archivInhalt)).toEqual(new Uint8Array(result.pdfBuffer));
  });

  it("propagates an error from PDF generation without archiving anything", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));
    erzeugePdfMock.mockRejectedValue(new Error("PDF-Generierung fehlgeschlagen"));

    await expect(generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null })).rejects.toThrow();

    expect(uploadKundenDateiMock).not.toHaveBeenCalled();
  });

  // QA BUG-3: ein Fehler bei der zusätzlichen Archiv-Ablage darf den Download nicht verhindern.
  it("still returns the generated PDF when archiving the final file in SharePoint fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));
    uploadKundenDateiMock.mockRejectedValue(new Error("Archiv-Upload fehlgeschlagen"));

    const result = await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

    expect(result.pdfBuffer).toBeInstanceOf(Buffer);
  });

  it("includes the active Lagerort filter in the final filename, and saves it in the year folder", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

    const result = await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: "Trakt 4" });

    expect(result.dateiname).toContain(" - Trakt 4.pdf");
    const [finalPfad] = uploadKundenDateiMock.mock.calls[0];
    expect(finalPfad).toContain(result.dateiname);
  });

  it("omits the filename suffix entirely when no Lagerort filter is active", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

    const result = await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

    expect(result.dateiname.endsWith(" - Firma.pdf")).toBe(true);
  });

  // Live-Fund (2026-10-06): Dataverse liefert Datumsfelder als volle ISO-
  // Zeitstempel ("2014-10-31T00:00:00Z"), die unformatiert roh im PDF
  // erschienen statt als lesbares Datum.
  it("formats ISO date fields (device dates as MM.YYYY, Prüfdatum as DD.MM.YYYY) before handing rows to the PDF generator", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(
      new Map([["g1", pruefbericht({ pruefdatum: "2026-03-03T00:00:00Z" })]])
    );
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

    await generatePruefberichtPdf({
      firmaName: "Firma",
      geraete: [geraet({ herstelljahr: "2014-10-31T00:00:00Z", erstgebrauch: "2014-10-31T00:00:00Z", ablegereife: "2024-10-31T00:00:00Z" })],
      lagerortFilter: null,
    });

    const [, zeilen] = erzeugePdfMock.mock.calls[0];
    expect(zeilen[0]).toMatchObject({
      herstelljahr: "10.2014",
      erstgebrauch: "10.2014",
      ablegereife: "10.2024",
      geprueft: "03.03.26",
    });
  });

  it("leaves a non-ISO legacy date value (e.g. 'month.year' only) unchanged instead of discarding it", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

    await generatePruefberichtPdf({
      firmaName: "Firma",
      geraete: [geraet({ herstelljahr: "01.2017" })],
      lagerortFilter: null,
    });

    const [, zeilen] = erzeugePdfMock.mock.calls[0];
    expect(zeilen[0]).toMatchObject({ herstelljahr: "01.2017" });
  });

  it("hands the rows to the PDF generator sorted by Lagerort, not in the order of the Geräteliste", async () => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(
      new Map([["g1", pruefbericht()], ["g2", pruefbericht()]])
    );
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

    await generatePruefberichtPdf({
      firmaName: "Firma",
      geraete: [geraet({ id: "g1", lagerort: "Trakt 2" }), geraet({ id: "g2", lagerort: "Trakt 1" })],
      lagerortFilter: null,
    });

    const [, zeilen] = erzeugePdfMock.mock.calls[0];
    expect(zeilen.map((z: { lagerort: string }) => z.lagerort)).toEqual(["Trakt 1", "Trakt 2"]);
  });

  describe("PROJ-9 Signatur", () => {
    const testSchluessel = { zertifikatDer: Buffer.from([0]), unterschreibe: vi.fn() };

    function testmodus() {
      ermittleSignaturKonfigurationMock.mockReturnValue({
        modus: "test",
        schluessel: testSchluessel,
        zeitstempelUrl: "https://tsa.example/tsr",
      });
      getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
      downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));
    }

    it("leaves the export unsigned, without footer note, when the signature is off", async () => {
      getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
      downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

      const { pdfBuffer } = await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

      expect(erzeugePdfMock.mock.calls[0]).toHaveLength(3);
      expect(signierePdfMock).not.toHaveBeenCalled();
      expect(uploadKundenDateiMock).toHaveBeenCalledTimes(1);
      expect(pdfBuffer).toEqual(Buffer.from([1, 2, 3]));
    });

    it("in test mode: adds the TEST note, signs with the test key and returns the signed PDF", async () => {
      testmodus();
      signierePdfMock.mockResolvedValue(Buffer.from("signiert"));

      const { pdfBuffer, dateiname } = await generatePruefberichtPdf({
        firmaName: "Firma",
        geraete: [geraet()],
        lagerortFilter: null,
      });

      const [, , , optionen] = erzeugePdfMock.mock.calls[0];
      expect(optionen.signaturVermerk).toMatch(/^TEST-Signatur – nicht gültig – OBSI Hofer GmbH, \d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/);
      const [unsigniert, signierOptionen] = signierePdfMock.mock.calls[0];
      expect(unsigniert).toEqual(Buffer.from([1, 2, 3]));
      expect(signierOptionen.schluessel).toBe(testSchluessel);
      expect(pdfBuffer).toEqual(Buffer.from("signiert"));
      // Dateiname unverändert gegenüber PROJ-7.
      expect(dateiname).toMatch(/Prüfbericht Absturzsicherungen - Firma\.pdf$/);
    });

    it("in test mode: requests the timestamp from the configured service", async () => {
      testmodus();
      signierePdfMock.mockResolvedValue(Buffer.from("signiert"));
      await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

      const [, { zeitstempel }] = signierePdfMock.mock.calls[0];
      await zeitstempel(Buffer.from("sig"));
      expect(holeZeitstempelMock).toHaveBeenCalledWith(Buffer.from("sig"), "https://tsa.example/tsr");
    });

    it("in test mode: never archives the PDF in SharePoint", async () => {
      testmodus();
      signierePdfMock.mockResolvedValue(Buffer.from("signiert"));
      await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

      expect(uploadKundenDateiMock).not.toHaveBeenCalled();
    });

    it("in test mode: a signing failure aborts the export — no unsigned fallback", async () => {
      testmodus();
      signierePdfMock.mockRejectedValue(new SignaturFehler("Zeitstempeldienst nicht erreichbar", "dienst"));

      await expect(
        generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null })
      ).rejects.toBeInstanceOf(SignaturFehler);
      expect(uploadKundenDateiMock).not.toHaveBeenCalled();
    });

    it("aborts before any Dataverse/SharePoint call when the signature configuration is broken", async () => {
      ermittleSignaturKonfigurationMock.mockImplementation(() => {
        throw new SignaturFehler("PDF_SIGNATUR_TEST_SCHLUESSEL fehlt", "konfiguration");
      });

      await expect(
        generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null })
      ).rejects.toBeInstanceOf(SignaturFehler);
      expect(getAktuellstePruefberichteForGeraeteMock).not.toHaveBeenCalled();
      expect(downloadKundenDateiMock).not.toHaveBeenCalled();
    });
  });

  // PROJ-10: Standort nur bei Firmen mit mehreren Standorten.
  describe("PROJ-10 Standort", () => {
    beforeEach(() => {
      getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
      downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));
    });

    it("adds the Standort to the file name, header and archive folder '<Firma>/Standort <Name>/Prüfberichte/<Jahr>'", async () => {
      const { dateiname } = await generatePruefberichtPdf({
        firmaName: "Rehaklinik Bellikon",
        standortName: "Haupthaus",
        geraete: [geraet()],
        lagerortFilter: "Trakt 1",
      });

      expect(dateiname).toMatch(/^\d{4}-\d{2}-\d{2} Prüfbericht Absturzsicherungen - Rehaklinik Bellikon - Haupthaus - Trakt 1\.pdf$/);
      const [archivPfad] = uploadKundenDateiMock.mock.calls[0];
      expect(archivPfad).toBe(`Rehaklinik Bellikon/Standort Haupthaus/Prüfberichte/${new Date().getFullYear()}/${dateiname}`);
      const [, , , optionen] = erzeugePdfMock.mock.calls[0];
      expect(optionen).toEqual({ standortName: "Haupthaus" });
    });

    it("shows the full Standort name in the header, but keeps the short name for file name and folder", async () => {
      const { dateiname } = await generatePruefberichtPdf({
        firmaName: "Bilfinger AG",
        standortName: "Pratteln",
        standortVollname: "Bilfinger AG - Pratteln",
        geraete: [geraet()],
        lagerortFilter: null,
      });

      expect(dateiname).toMatch(/ - Bilfinger AG - Pratteln\.pdf$/);
      const [archivPfad] = uploadKundenDateiMock.mock.calls[0];
      expect(archivPfad).toContain("Bilfinger AG/Standort Pratteln/");
      const [, , , optionen] = erzeugePdfMock.mock.calls[0];
      expect(optionen).toEqual({ standortName: "Bilfinger AG - Pratteln" });
    });

    it("keeps looking for the template per Firma", async () => {
      await generatePruefberichtPdf({ firmaName: "Rehaklinik Bellikon", standortName: "Haupthaus", geraete: [geraet()], lagerortFilter: null });
      expect(downloadKundenDateiMock).toHaveBeenCalledWith("Rehaklinik Bellikon/Prüfberichte/vorlage_pruefberichtraport.xlsx");
    });

    it("replaces characters SharePoint forbids in the Standort name", async () => {
      const { dateiname } = await generatePruefberichtPdf({
        firmaName: "Firma",
        standortName: "Halle 3/4: Nord",
        geraete: [geraet()],
        lagerortFilter: null,
      });
      expect(dateiname).toContain("- Firma - Halle 3-4- Nord.pdf");
      const [archivPfad] = uploadKundenDateiMock.mock.calls[0];
      expect(archivPfad).toContain("Firma/Standort Halle 3-4- Nord/Prüfberichte/");
    });

    it("changes nothing when there is no Standort name (Firma with a single Standort)", async () => {
      const { dateiname } = await generatePruefberichtPdf({ firmaName: "Firma", standortName: null, geraete: [geraet()], lagerortFilter: null });

      expect(dateiname).toMatch(/ - Firma\.pdf$/);
      const [archivPfad] = uploadKundenDateiMock.mock.calls[0];
      expect(archivPfad).toBe(`Firma/Prüfberichte/${new Date().getFullYear()}/${dateiname}`);
      expect(erzeugePdfMock.mock.calls[0]).toHaveLength(3);
    });
  });
});

describe("sortiereExportZeilen", () => {
  const leer: ExportZeile = {
    lagerort: null, invNr: null, artikel: null, typ: null, dimension: null, serienummer: null, barcode: null,
    hersteller: null, herstelljahr: null, erstgebrauch: null, ablegereife: null, zubehoer: null, kundenId: null,
    geprueft: null, pruefer: null, pruefergebnis: null, bemerkungen: null,
  };
  const zeile = (invNr: string, werte: Partial<ExportZeile>): ExportZeile => ({ ...leer, invNr, ...werte });
  const reihenfolge = (zeilen: ExportZeile[]) => sortiereExportZeilen(zeilen).map((z) => z.invNr);

  it("sorts by Lagerort, Artikel, Typ, Serien-Nr. and Scancode in that order", () => {
    expect(
      reihenfolge([
        zeile("d", { lagerort: "Trakt 2", artikel: "Auffanggurt" }),
        zeile("c", { lagerort: "Trakt 1", artikel: "Seil", typ: "B", serienummer: "1" }),
        zeile("b", { lagerort: "Trakt 1", artikel: "Seil", typ: "A", serienummer: "9" }),
        zeile("e", { lagerort: "Trakt 1", artikel: "Seil", typ: "B", serienummer: "1", barcode: "X2" }),
        zeile("a", { lagerort: "Trakt 1", artikel: "Auffanggurt", typ: "Z" }),
        zeile("f", { lagerort: "Trakt 1", artikel: "Seil", typ: "B", serienummer: "1", barcode: "X1" }),
      ])
    ).toEqual(["a", "b", "f", "e", "c", "d"]);
  });

  it("compares numbers naturally and ignores case", () => {
    expect(reihenfolge([zeile("b", { lagerort: "trakt 10" }), zeile("a", { lagerort: "Trakt 2" })])).toEqual(["a", "b"]);
  });

  it("puts empty values last for each field and keeps the given order on a full tie", () => {
    expect(
      reihenfolge([
        zeile("ohne-lagerort", { artikel: "Auffanggurt" }),
        zeile("x", { lagerort: "Trakt 1" }),
        zeile("y", { lagerort: "Trakt 1", artikel: "  " }),
        zeile("z", { lagerort: "Trakt 1", artikel: "Seil" }),
      ])
    ).toEqual(["z", "x", "y", "ohne-lagerort"]);
  });
});

describe("generatePruefberichtPdf – Visum aus SharePoint", () => {
  beforeEach(() => {
    getAktuellstePruefberichteForGeraeteMock.mockResolvedValue(new Map([["g1", pruefbericht()]]));
  });

  it("adds no Visum and keeps the three-argument call when SHAREPOINT_VISUM_PFAD is not set", async () => {
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

    await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

    expect(downloadKundenDateiMock).not.toHaveBeenCalledWith(expect.stringMatching(/visum/i));
    expect(erzeugePdfMock.mock.calls[0]).toHaveLength(3);
  });

  // Echtes Bild in der Grösse des Original-Visums (1068 × 207 px).
  async function bild(format: "jpeg" | "png", width = 1068, height = 207): Promise<ArrayBuffer> {
    const b = await sharp({ create: { width, height, channels: 3, background: "#ffffff" } })[format]().toBuffer();
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  }
  async function breiteAusDataUrl(dataUrl: string): Promise<number | undefined> {
    return (await sharp(Buffer.from(dataUrl.split(",")[1], "base64")).metadata()).width;
  }

  it("loads the Visum from the configured SharePoint path and shrinks it to print size (330 px wide)", async () => {
    vi.stubEnv("SHAREPOINT_VISUM_PFAD", "_PBVorlage/visumfabian.jpeg");
    const visum = await bild("jpeg");
    downloadKundenDateiMock.mockImplementation(async (pfad: string) => (pfad.endsWith(".jpeg") ? visum : new ArrayBuffer(3)));

    await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

    expect(downloadKundenDateiMock).toHaveBeenCalledWith("_PBVorlage/visumfabian.jpeg");
    const [, , , optionen] = erzeugePdfMock.mock.calls[0];
    expect(optionen.visumDataUrl).toMatch(/^data:image\/jpeg;base64,/);
    expect(await breiteAusDataUrl(optionen.visumDataUrl)).toBe(330);
  });

  it("keeps a PNG as PNG and never enlarges a Visum that is already small", async () => {
    vi.stubEnv("SHAREPOINT_VISUM_PFAD", "_PBVorlage/visum.png");
    const visum = await bild("png", 200, 40);
    downloadKundenDateiMock.mockImplementation(async (pfad: string) => (pfad.endsWith(".png") ? visum : new ArrayBuffer(3)));

    await generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null });

    const [, , , optionen] = erzeugePdfMock.mock.calls[0];
    expect(optionen.visumDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(await breiteAusDataUrl(optionen.visumDataUrl)).toBe(200);
  });

  it("aborts with an ExportFehler when the Visum file is not a valid image", async () => {
    vi.stubEnv("SHAREPOINT_VISUM_PFAD", "_PBVorlage/visumfabian.jpeg");
    downloadKundenDateiMock.mockResolvedValue(new ArrayBuffer(3));

    await expect(
      generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null })
    ).rejects.toThrow(new ExportFehler("Das Visum in SharePoint ist keine gültige Bilddatei (Kunden/_PBVorlage/visumfabian.jpeg)."));
    expect(erzeugePdfMock).not.toHaveBeenCalled();
  });

  it("aborts with an ExportFehler instead of silently leaving out the Visum when the file is missing", async () => {
    vi.stubEnv("SHAREPOINT_VISUM_PFAD", "_PBVorlage/visumfabian.jpeg");
    downloadKundenDateiMock.mockImplementation(async (pfad: string) => {
      if (pfad.endsWith(".jpeg")) throw new SharePointError("not_found", "nicht gefunden");
      return new ArrayBuffer(3);
    });

    await expect(
      generatePruefberichtPdf({ firmaName: "Firma", geraete: [geraet()], lagerortFilter: null })
    ).rejects.toThrow(new ExportFehler("Das Visum wurde in SharePoint nicht gefunden (Kunden/_PBVorlage/visumfabian.jpeg)."));
    expect(erzeugePdfMock).not.toHaveBeenCalled();
  });
});
