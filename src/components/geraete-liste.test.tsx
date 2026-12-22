import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import { GERAETE_SPALTEN, STANDARD_GERAETE_SORTIERUNG, type GeraeteZeile } from "@/lib/geraete-liste";

const push = vi.fn();
const setGeraeteFilterState = vi.fn();
const generatePdfAction = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/geraete-filter-session", () => ({
  setGeraeteFilterState: (...args: unknown[]) => setGeraeteFilterState(...args),
}));
vi.mock("@/app/(protected)/geraete/actions", () => ({
  generatePdfAction: (...args: unknown[]) => generatePdfAction(...args),
}));

import { GeraeteListe } from "./geraete-liste";

// jsdom kennt beides nicht; das Filter-Fenster (cmdk) braucht es.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};

const LEER_FILTER = { suche: "", letztePruefungTage: "", spaltenFilter: {}, sortierung: STANDARD_GERAETE_SORTIERUNG };

function zeile(id: string, name: string, werte: Partial<GeraeteZeile["werte"]>, extra: Partial<GeraeteZeile> = {}): GeraeteZeile {
  const alle = Object.fromEntries(GERAETE_SPALTEN.map(({ key }) => [key, ""])) as GeraeteZeile["werte"];
  return { id, name, kundenId: null, letztePruefung: null, werte: { ...alle, ...werte }, datumsWerte: {}, ...extra };
}

function vorTagen(tage: number): string {
  const d = new Date();
  d.setDate(d.getDate() - tage);
  return d.toISOString();
}

// Bewusst nicht in Prüfdatum-Reihenfolge — so wie aus Dataverse (nach Gerätename) geladen.
const ZEILEN = [
  zeile(
    "g2",
    "Gurt 7",
    { lagerort: "Lager B", barcode: "BC-200", geprueft: "22.11.26", pruefergebnis: "keine Freigabe" },
    { letztePruefung: vorTagen(30), datumsWerte: { geprueft: Date.now() - 30 * 86400000 } }
  ),
  zeile("g3", "Seil 9", { lagerort: "Lager A" }, { kundenId: "KD-9" }),
  zeile(
    "g1",
    "Seil 1",
    { lagerort: "Lager A", barcode: "BC-100", geprueft: "20.12.26", pruefergebnis: "Freigabe" },
    { letztePruefung: vorTagen(2), datumsWerte: { geprueft: Date.now() - 2 * 86400000 } }
  ),
];

function zeige(filter = LEER_FILTER) {
  return render(<GeraeteListe zeilen={ZEILEN} initialFilter={filter} />);
}

function sichtbareGeraete(): string[] {
  return screen
    .queryAllByRole("row", { name: /öffnen$/ })
    .map((row) => (row.getAttribute("aria-label") ?? "").replace(/^Gerät (.*) öffnen$/, "$1"));
}

beforeEach(() => {
  vi.useRealTimers();
  push.mockReset();
  setGeraeteFilterState.mockReset();
  setGeraeteFilterState.mockResolvedValue({ spaltenFilterGespeichert: true });
  generatePdfAction.mockReset();
});

describe("GeraeteListe — Spalten und Sortierung", () => {
  it("shows the 14 report columns and sorts by 'Geprüft' descending by default, devices without inspection last", () => {
    zeige();
    const koepfe = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(koepfe).toEqual(GERAETE_SPALTEN.map((s) => s.titel));
    expect(sichtbareGeraete()).toEqual(["Seil 1", "Gurt 7", "Seil 9"]);
    expect(screen.getByRole("columnheader", { name: /Geprüft/ })).toHaveAttribute("aria-sort", "descending");
  });

  it("sorts by any column; the first click on another column sorts ascending", () => {
    zeige();
    fireEvent.click(screen.getByRole("button", { name: "Scancode" }));
    expect(sichtbareGeraete()).toEqual(["Seil 1", "Gurt 7", "Seil 9"]);
    fireEvent.click(screen.getByRole("button", { name: "Scancode" }));
    expect(sichtbareGeraete()).toEqual(["Gurt 7", "Seil 1", "Seil 9"]);
  });

  it("shows the inspection result as a badge", () => {
    zeige();
    expect(screen.getByText("keine Freigabe")).toBeInTheDocument();
  });
});

describe("GeraeteListe — Detailseite", () => {
  it("opens the device by clicking or pressing Enter on its row", () => {
    zeige();
    fireEvent.click(screen.getByRole("row", { name: "Gerät Gurt 7 öffnen" }));
    expect(push).toHaveBeenCalledWith("/geraete/g2");
    fireEvent.keyDown(screen.getByRole("row", { name: "Gerät Seil 9 öffnen" }), { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/geraete/g3");
  });
});

describe("GeraeteListe — Filter", () => {
  it("shows all devices and the total above the PDF button without a filter", () => {
    zeige();
    expect(screen.getByText("3 Geräte")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Alle Filter zurücksetzen" })).not.toBeInTheDocument();
  });

  it("searches all columns plus the device name", () => {
    zeige();
    fireEvent.change(screen.getByLabelText("Suche"), { target: { value: "seil" } });
    expect(sichtbareGeraete()).toEqual(["Seil 1", "Seil 9"]);
    fireEvent.change(screen.getByLabelText("Suche"), { target: { value: "bc-200" } });
    expect(sichtbareGeraete()).toEqual(["Gurt 7"]);
    expect(screen.getByText("1 von 3 Geräten")).toBeInTheDocument();
  });

  it("filters by the number of days since the last inspection", () => {
    zeige();
    fireEvent.change(screen.getByLabelText("Letzte Prüfung (Tage)"), { target: { value: "7" } });
    expect(sichtbareGeraete()).toEqual(["Seil 1"]);
  });

  it("filters a column like Excel: unticking a value hides its devices and marks the filter active", () => {
    zeige();
    fireEvent.click(screen.getByRole("button", { name: "Filter Lagerort" }));
    const liste = screen.getByRole("listbox");
    fireEvent.click(within(liste).getByText("Lager B"));

    expect(sichtbareGeraete()).toEqual(["Seil 1", "Seil 9"]);
    expect(screen.getByRole("button", { name: "Filter Lagerort (aktiv)" })).toBeInTheDocument();
    expect(screen.getByText("2 von 3 Geräten")).toBeInTheDocument();
  });

  it("applies column filters stored in the session on load and resets all filters", () => {
    zeige({ ...LEER_FILTER, suche: "seil", spaltenFilter: { lagerort: { modus: "nur", werte: ["Lager A"] } } });
    expect(sichtbareGeraete()).toEqual(["Seil 1", "Seil 9"]);

    fireEvent.click(screen.getByRole("button", { name: "Alle Filter zurücksetzen" }));
    expect(sichtbareGeraete()).toEqual(["Seil 1", "Gurt 7", "Seil 9"]);
    expect(screen.getByLabelText("Suche")).toHaveValue("");
  });

  it("saves the filter after the debounce and hints when the column filters were too large to keep", async () => {
    vi.useFakeTimers();
    setGeraeteFilterState.mockResolvedValue({ spaltenFilterGespeichert: false });
    zeige();
    fireEvent.change(screen.getByLabelText("Suche"), { target: { value: "gurt" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(setGeraeteFilterState).toHaveBeenCalledWith(expect.objectContaining({ suche: "gurt" }));
    expect(sichtbareGeraete()).toEqual(["Gurt 7"]);
    expect(screen.getByText(/zu umfangreich/)).toBeInTheDocument();
  });
});

describe("GeraeteListe — PDF", () => {
  it("exports the filtered devices and names a single filtered Lagerort", async () => {
    generatePdfAction.mockResolvedValue({ success: false, message: "Test" });
    zeige({ ...LEER_FILTER, spaltenFilter: { lagerort: { modus: "nur", werte: ["Lager A"] } } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "PDF generieren" }));
    });

    expect(generatePdfAction).toHaveBeenCalledWith(["g1", "g3"], "Lager A");
    expect(screen.getByText("Test")).toBeInTheDocument();
  });

  it("passes no Lagerort without a Lagerort filter", async () => {
    generatePdfAction.mockResolvedValue({ success: false, message: "Test" });
    zeige();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "PDF generieren" }));
    });
    expect(generatePdfAction).toHaveBeenCalledWith(["g1", "g2", "g3"], null);
  });
});
