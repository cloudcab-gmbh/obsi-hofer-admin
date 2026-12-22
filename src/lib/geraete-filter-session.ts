"use server";

import { cookies } from "next/headers";
import {
  istSpaltenKey,
  STANDARD_GERAETE_SORTIERUNG,
  type GeraeteSortierung,
  type SpaltenFilter,
  type SpaltenFilterMap,
} from "./geraete-liste";

// Hält den zuletzt auf /geraete gewählten Filter (Suche, Letzte Prüfung,
// Spaltenfilter, Sortierung) session-weit fest, analog zu firma-session.ts —
// damit er beim Wechsel zu /pruefberichte erhalten bleibt (Nutzerwunsch
// 2026-10-05, Spaltenfilter seit dem Umbau 2026-12-22).
const COOKIE_NAME = "geraete_filter";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 Tage
// Browser nehmen Cookies bis etwa 4 KB an; Rest für Name und Attribute.
const MAX_COOKIE_LAENGE = 3800;

export interface GeraeteFilterState {
  suche: string;
  /** Leerstring = keine Einschränkung; sonst Anzahl Tage als String (z.B. "7"). */
  letztePruefungTage: string;
  spaltenFilter: SpaltenFilterMap;
  /** Ohne gültige gespeicherte Sortierung gilt STANDARD_GERAETE_SORTIERUNG ("Geprüft" absteigend). */
  sortierung: GeraeteSortierung;
}

const DEFAULT_STATE: GeraeteFilterState = {
  suche: "",
  letztePruefungTage: "",
  spaltenFilter: {},
  sortierung: STANDARD_GERAETE_SORTIERUNG,
};

// Fehlend, ungültig, `null` oder eine Spalte der alten Liste → Standard.
function parseSortierung(value: unknown): GeraeteSortierung {
  if (!value || typeof value !== "object") return STANDARD_GERAETE_SORTIERUNG;
  const { spalte, richtung } = value as Record<string, unknown>;
  if (!istSpaltenKey(spalte)) return STANDARD_GERAETE_SORTIERUNG;
  if (richtung !== "asc" && richtung !== "desc") return STANDARD_GERAETE_SORTIERUNG;
  return { spalte, richtung };
}

function parseSpaltenFilter(value: unknown, alterLagerort: unknown): SpaltenFilterMap {
  const ergebnis: SpaltenFilterMap = {};
  if (value && typeof value === "object") {
    for (const [key, filter] of Object.entries(value as Record<string, unknown>)) {
      if (!istSpaltenKey(key) || !filter || typeof filter !== "object") continue;
      const { modus, werte } = filter as Record<string, unknown>;
      if (modus !== "nur" && modus !== "ohne") continue;
      if (!Array.isArray(werte) || !werte.every((w) => typeof w === "string")) continue;
      ergebnis[key] = { modus, werte } as SpaltenFilter;
    }
  }
  // Cookies von vor dem Umbau: die Lagerort-Auswahl des alten Dropdowns übernehmen.
  if (!ergebnis.lagerort && typeof alterLagerort === "string" && alterLagerort) {
    ergebnis.lagerort = { modus: "nur", werte: [alterLagerort] };
  }
  return ergebnis;
}

export async function getGeraeteFilterState(): Promise<GeraeteFilterState> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return DEFAULT_STATE;

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      suche: typeof parsed.suche === "string" ? parsed.suche : "",
      letztePruefungTage: typeof parsed.letztePruefungTage === "string" ? parsed.letztePruefungTage : "",
      spaltenFilter: parseSpaltenFilter(parsed.spaltenFilter, parsed.lagerort),
      sortierung: parseSortierung(parsed.sortierung),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

/** Setzt den Filter zurück — beim Firmen- und Standortwechsel, da Lagerorte standortspezifisch sind. */
export async function clearGeraeteFilterState(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/**
 * Speichert den Filter. Passen die Spaltenfilter nicht ins Cookie, werden sie
 * weggelassen (`spaltenFilterGespeichert: false`) — sie gelten dann nur bis
 * zum Verlassen der Seite, die Liste weist darauf hin.
 */
export async function setGeraeteFilterState(state: GeraeteFilterState): Promise<{ spaltenFilterGespeichert: boolean }> {
  const store = await cookies();
  let wert = JSON.stringify(state);
  let spaltenFilterGespeichert = true;
  if (encodeURIComponent(wert).length > MAX_COOKIE_LAENGE) {
    wert = JSON.stringify({ ...state, spaltenFilter: {} });
    spaltenFilterGespeichert = false;
  }
  store.set(COOKIE_NAME, wert, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE_SECONDS,
    path: "/",
  });
  return { spaltenFilterGespeichert };
}
