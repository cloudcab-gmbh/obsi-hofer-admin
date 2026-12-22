import { describe, it, expect, vi, beforeEach } from "vitest";

const get = vi.fn();
const set = vi.fn();

vi.mock("next/headers", () => ({
  cookies: async () => ({ get, set }),
}));

import { getGeraeteFilterState, setGeraeteFilterState } from "./geraete-filter-session";

beforeEach(() => {
  get.mockReset();
  set.mockReset();
});

const STANDARD_SORTIERUNG = { spalte: "geprueft" as const, richtung: "desc" as const };
const DEFAULT_STATE = { suche: "", letztePruefungTage: "", spaltenFilter: {}, sortierung: STANDARD_SORTIERUNG };

function cookie(inhalt: unknown) {
  get.mockReturnValue({ value: JSON.stringify(inhalt) });
}

describe("getGeraeteFilterState", () => {
  it("returns an all-empty default state sorted by 'Geprüft' descending when no cookie is set", async () => {
    get.mockReturnValue(undefined);
    await expect(getGeraeteFilterState()).resolves.toEqual(DEFAULT_STATE);
  });

  it("parses a previously stored state including column filters", async () => {
    const state = {
      suche: "seil",
      letztePruefungTage: "7",
      spaltenFilter: { lagerort: { modus: "nur", werte: ["Lager A", ""] }, typ: { modus: "ohne", werte: ["XL"] } },
      sortierung: { spalte: "artikel", richtung: "asc" },
    };
    cookie(state);
    await expect(getGeraeteFilterState()).resolves.toEqual(state);
  });

  it("drops column filters with unknown columns, modes or non-string values", async () => {
    cookie({
      spaltenFilter: {
        foo: { modus: "nur", werte: ["x"] },
        typ: { modus: "irgendwas", werte: ["x"] },
        artikel: { modus: "nur", werte: [1] },
        pruefer: { modus: "ohne", werte: ["Meier"] },
      },
    });
    await expect(getGeraeteFilterState()).resolves.toEqual({
      ...DEFAULT_STATE,
      spaltenFilter: { pruefer: { modus: "ohne", werte: ["Meier"] } },
    });
  });

  it("turns the Lagerort of a cookie from before the rebuild into a Lagerort column filter", async () => {
    cookie({ suche: "", lagerort: "Lager A", letztePruefungTage: "", sortierung: { spalte: "name", richtung: "asc" } });
    await expect(getGeraeteFilterState()).resolves.toEqual({
      ...DEFAULT_STATE,
      spaltenFilter: { lagerort: { modus: "nur", werte: ["Lager A"] } },
    });
  });

  it("falls back to the default sorting for old, invalid, missing or null sort columns", async () => {
    for (const sortierung of [null, { spalte: "letztePruefung", richtung: "desc" }, { spalte: "geprueft", richtung: "up" }]) {
      cookie({ suche: "seil", sortierung });
      await expect(getGeraeteFilterState()).resolves.toEqual({ ...DEFAULT_STATE, suche: "seil" });
    }
    cookie({ suche: "seil" });
    await expect(getGeraeteFilterState()).resolves.toEqual({ ...DEFAULT_STATE, suche: "seil" });
  });

  it("falls back to the default state for malformed cookie content", async () => {
    get.mockReturnValue({ value: "not json" });
    await expect(getGeraeteFilterState()).resolves.toEqual(DEFAULT_STATE);
  });
});

describe("setGeraeteFilterState", () => {
  it("stores the state as JSON with httpOnly and a 30-day expiry", async () => {
    const state = { ...DEFAULT_STATE, suche: "seil", spaltenFilter: { lagerort: { modus: "nur" as const, werte: ["A"] } } };
    await expect(setGeraeteFilterState(state)).resolves.toEqual({ spaltenFilterGespeichert: true });

    expect(set).toHaveBeenCalledWith(
      "geraete_filter",
      JSON.stringify(state),
      expect.objectContaining({ httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 30 })
    );
  });

  it("leaves out the column filters when they would not fit into the cookie", async () => {
    const vieleWerte = Array.from({ length: 300 }, (_, i) => `Scancode-${i}`);
    const state = { ...DEFAULT_STATE, suche: "seil", spaltenFilter: { barcode: { modus: "nur" as const, werte: vieleWerte } } };

    await expect(setGeraeteFilterState(state)).resolves.toEqual({ spaltenFilterGespeichert: false });
    expect(set).toHaveBeenCalledWith("geraete_filter", JSON.stringify({ ...state, spaltenFilter: {} }), expect.anything());
  });
});
