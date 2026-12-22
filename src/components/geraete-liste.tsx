"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SpaltenFilterKnopf } from "@/components/spalten-filter";
import { getStatusBadgeVariant } from "@/lib/status-badge";
import { formatGeraeteAnzahl } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  einzigerGefilterterLagerort,
  filtereZeilen,
  GERAETE_SPALTEN,
  hatAktiveFilter,
  sortiereZeilen,
  werteDerSpalte,
  type GeraeteSortierung,
  type GeraeteZeile,
  type SpaltenFilter,
  type SpaltenFilterMap,
  type SpaltenKey,
} from "@/lib/geraete-liste";
import { setGeraeteFilterState, type GeraeteFilterState } from "@/lib/geraete-filter-session";
import { generatePdfAction } from "@/app/(protected)/geraete/actions";

// Spalten mit längeren Texten dürfen umbrechen (mit Mindestbreite), die übrigen bleiben einzeilig.
const UMBRECHENDE_SPALTEN: Partial<Record<SpaltenKey, string>> = {
  artikel: "min-w-32",
  zubehoer: "min-w-32",
  bemerkungen: "min-w-48",
};

function SpaltenKopf({
  spalte,
  titel,
  sortierung,
  onSortieren,
  werte,
  filter,
  onFilter,
}: {
  spalte: SpaltenKey;
  titel: string;
  sortierung: GeraeteSortierung;
  onSortieren: (spalte: SpaltenKey) => void;
  werte: string[];
  filter: SpaltenFilter | undefined;
  onFilter: (spalte: SpaltenKey, filter: SpaltenFilter | undefined) => void;
}) {
  const aktiv = sortierung.spalte === spalte ? sortierung.richtung : null;
  const Icon = aktiv === "asc" ? ArrowUp : aktiv === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <TableHead
      className="whitespace-nowrap px-2"
      aria-sort={aktiv === "asc" ? "ascending" : aktiv === "desc" ? "descending" : "none"}
    >
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onSortieren(spalte)}
          className="-mx-1 inline-flex items-center gap-1 rounded px-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {titel}
          <Icon className={aktiv ? "size-3.5" : "size-3.5 opacity-40"} aria-hidden />
        </button>
        <SpaltenFilterKnopf titel={titel} werte={werte} filter={filter} onChange={(f) => onFilter(spalte, f)} />
      </div>
    </TableHead>
  );
}

export function GeraeteListe({
  zeilen,
  initialFilter,
}: {
  /** Geräte des aktuellen Standorts (PROJ-10), als Zeilen mit den Spalten des Prüfbericht-PDF. */
  zeilen: GeraeteZeile[];
  initialFilter: GeraeteFilterState;
}) {
  const router = useRouter();
  const [suche, setSuche] = useState(initialFilter.suche);
  const [letztePruefungTage, setLetztePruefungTage] = useState(initialFilter.letztePruefungTage);
  const [spaltenFilter, setSpaltenFilter] = useState<SpaltenFilterMap>(initialFilter.spaltenFilter);
  const [sortierung, setSortierung] = useState<GeraeteSortierung>(initialFilter.sortierung);
  const [filterNichtGespeichert, setFilterNichtGespeichert] = useState(false);
  const [pdfPending, startPdfTransition] = useTransition();
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Der Filter gilt session-weit (siehe geraete-filter-session.ts), damit er
  // beim Wechsel zu /pruefberichte erhalten bleibt — verzögert geschrieben,
  // damit nicht bei jedem Tastendruck in der Suche eine eigene Anfrage läuft.
  useEffect(() => {
    let abgebrochen = false;
    const timeout = setTimeout(async () => {
      const ergebnis = await setGeraeteFilterState({ suche, letztePruefungTage, spaltenFilter, sortierung });
      if (!abgebrochen && ergebnis) setFilterNichtGespeichert(!ergebnis.spaltenFilterGespeichert);
    }, 400);
    return () => {
      abgebrochen = true;
      clearTimeout(timeout);
    };
  }, [suche, letztePruefungTage, spaltenFilter, sortierung]);

  const werteJeSpalte = useMemo(
    () => new Map(GERAETE_SPALTEN.map(({ key }) => [key, werteDerSpalte(zeilen, key)])),
    [zeilen]
  );

  const filter = useMemo(
    () => ({ suche, letztePruefungTage, spaltenFilter }),
    [suche, letztePruefungTage, spaltenFilter]
  );
  // Gefiltert UND sortiert. Der PDF-Export übernimmt die Auswahl, sortiert aber
  // fest nach Lagerort, Artikel, Typ, Serien-Nr., Scancode (sortiereExportZeilen).
  const gefiltert = useMemo(
    () => sortiereZeilen(filtereZeilen(zeilen, filter), sortierung),
    [zeilen, filter, sortierung]
  );
  const filterAktiv = hatAktiveFilter(filter);

  // Erster Klick auf eine Spalte sortiert aufsteigend, jeder weitere kehrt die Richtung um.
  function handleSortieren(spalte: SpaltenKey) {
    setSortierung((aktuell) =>
      aktuell.spalte === spalte
        ? { spalte, richtung: aktuell.richtung === "asc" ? "desc" : "asc" }
        : { spalte, richtung: "asc" }
    );
  }

  function handleFilter(spalte: SpaltenKey, neu: SpaltenFilter | undefined) {
    setSpaltenFilter((aktuell) => {
      const naechste = { ...aktuell };
      if (neu) naechste[spalte] = neu;
      else delete naechste[spalte];
      return naechste;
    });
  }

  function alleFilterZuruecksetzen() {
    setSuche("");
    setLetztePruefungTage("");
    setSpaltenFilter({});
  }

  function oeffneGeraet(id: string) {
    router.push(`/geraete/${id}`);
  }

  function handleGeneratePdf() {
    setPdfError(null);
    startPdfTransition(async () => {
      const result = await generatePdfAction(
        gefiltert.map((z) => z.id),
        einzigerGefilterterLagerort(zeilen, spaltenFilter)
      );
      if (!result.success) {
        setPdfError(result.message);
        return;
      }
      const bytes = Uint8Array.from(atob(result.pdfBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = result.dateiname;
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  if (zeilen.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Keine Geräte für diesen Standort gefunden.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
        <Input
          placeholder="Suche in allen Spalten, Gerätename, Kunden-ID..."
          aria-label="Suche"
          value={suche}
          onChange={(e) => setSuche(e.target.value)}
          className="sm:max-w-xs"
        />
        <div className="flex items-center gap-2">
          <Label htmlFor="letzte-pruefung-tage" className="whitespace-nowrap text-sm text-muted-foreground">
            Letzte Prüfung (Tage)
          </Label>
          <Input
            id="letzte-pruefung-tage"
            type="number"
            min={1}
            placeholder="z.B. 7"
            value={letztePruefungTage}
            onChange={(e) => setLetztePruefungTage(e.target.value)}
            className="w-24"
          />
        </div>
        {filterAktiv && (
          <Button type="button" variant="ghost" onClick={alleFilterZuruecksetzen}>
            Alle Filter zurücksetzen
          </Button>
        )}
        {/* Anzahl der gefilterten Geräte = Geräte, die ins PDF kommen (Nutzerwunsch 2026-10-08). */}
        <div className="flex flex-col gap-1 sm:ml-auto">
          <span className="text-center text-xs font-semibold" aria-live="polite">
            {formatGeraeteAnzahl(gefiltert.length, zeilen.length)}
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={handleGeneratePdf}
            disabled={pdfPending || gefiltert.length === 0}
          >
            {pdfPending ? "PDF wird generiert..." : "PDF generieren"}
          </Button>
        </div>
      </div>
      {pdfError && <p className="mb-4 text-sm text-destructive">{pdfError}</p>}
      {filterNichtGespeichert && (
        <p className="mb-4 text-sm text-muted-foreground">
          Die Spaltenfilter sind zu umfangreich, um sie zu merken. Sie gelten nur, solange diese Seite offen ist,
          und wirken nicht auf „Prüfberichte“.
        </p>
      )}

      <Card className="min-w-0">
        <CardContent className="p-0">
          {/* Höhe aufs Fenster begrenzt: Die Tabelle scrollt in sich, Kopfzeile und
              seitliche Bildlaufleiste bleiben sichtbar (Nutzerwunsch 2026-12-22). */}
          <Table containerClassName="max-h-[75dvh] sm:max-h-[calc(100dvh-15rem)]">
            <TableHeader className="sticky top-0 z-10 bg-card shadow-[inset_0_-1px_0_hsl(var(--border))]">
              <TableRow>
                {GERAETE_SPALTEN.map(({ key, titel }) => (
                  <SpaltenKopf
                    key={key}
                    spalte={key}
                    titel={titel}
                    sortierung={sortierung}
                    onSortieren={handleSortieren}
                    werte={werteJeSpalte.get(key) ?? []}
                    filter={spaltenFilter[key]}
                    onFilter={handleFilter}
                  />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {gefiltert.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={GERAETE_SPALTEN.length} className="py-10 text-center text-muted-foreground">
                    Keine Geräte gefunden.
                  </TableCell>
                </TableRow>
              ) : (
                gefiltert.map((z) => (
                  <TableRow
                    key={z.id}
                    tabIndex={0}
                    aria-label={`Gerät ${z.name ?? "(ohne Name)"} öffnen`}
                    title={z.name ?? undefined}
                    onClick={() => oeffneGeraet(z.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") oeffneGeraet(z.id);
                    }}
                    className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    {GERAETE_SPALTEN.map(({ key }) => (
                      <TableCell
                        key={key}
                        className={cn(
                          "px-2 align-top",
                          UMBRECHENDE_SPALTEN[key] ? `${UMBRECHENDE_SPALTEN[key]} whitespace-pre-line` : "whitespace-pre"
                        )}
                      >
                        {key === "pruefergebnis" && z.werte[key] ? (
                          <Badge variant={getStatusBadgeVariant(z.werte[key])}>{z.werte[key]}</Badge>
                        ) : (
                          z.werte[key]
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
