import Link from "next/link";
import { listGeraeteForStandorte } from "@/lib/dataverse/geraete";
import { aktuellstePruefberichte, filtereZeilen, hatWirksameFilter } from "@/lib/geraete-liste";
import { ladeGeraeteZeilen } from "@/lib/geraete-liste-laden";
import { listPruefberichteForGeraete, type Pruefbericht } from "@/lib/dataverse/pruefberichte";
import { ladeArbeitskontext, type Arbeitskontext } from "@/lib/arbeitskontext";
import { getGeraeteFilterState } from "@/lib/geraete-filter-session";
import { PruefberichteUebersicht } from "@/components/pruefberichte-uebersicht";
import { KontextHinweis } from "@/components/kontext-hinweis";
import { Card, CardContent } from "@/components/ui/card";

export default async function PruefberichteUebersichtPage() {
  const filter = await getGeraeteFilterState();

  let kontext: Arbeitskontext | null = null;
  let berichte: Pruefbericht[] = [];
  let geraetNamen = new Map<string, string>();
  let loadError: string | null = null;

  // Der auf /geraete gewählte Filter (Suche, Spaltenfilter, Letzte Prüfung)
  // schränkt auch hier die Geräte ein — dieselbe Filter-Funktion wie die
  // Geräteliste (Nutzerwunsch 2026-10-05, alle Filter seit dem Umbau 2026-12-22).
  // Die Suche wirkt damit auf die Geräte; das Suchfeld der Übersicht startet leer.
  let geraeteEingeschraenkt = false;

  try {
    kontext = await ladeArbeitskontext();
    // PROJ-10: nur Prüfberichte von Geräten des aktuellen Standorts.
    if (kontext.zustand === "bereit") {
      const alleGeraete = await listGeraeteForStandorte([kontext.standort.id]);
      const alleBerichte = await listPruefberichteForGeraete(
        alleGeraete.map((g) => g.id),
        { includeStorniert: true }
      );
      // Aktuellster Prüfbericht aus den ohnehin geladenen Berichten, nur die Artikel kommen dazu.
      const zeilen = await ladeGeraeteZeilen(alleGeraete, aktuellstePruefberichte(alleBerichte));
      const sichtbar = new Set(filtereZeilen(zeilen, filter).map((z) => z.id));
      // Hinweis nur, wenn der Filter tatsächlich etwas einschränkt (QA BUG-5/6).
      geraeteEingeschraenkt = hatWirksameFilter(zeilen, filter);
      const geraete = alleGeraete.filter((g) => sichtbar.has(g.id));
      geraetNamen = new Map(geraete.map((g) => [g.id, g.name ?? "(ohne Name)"]));
      berichte = alleBerichte.filter((b) => sichtbar.has(b.geraetId));
    }
  } catch {
    loadError = "Die Prüfberichte konnten nicht geladen werden.";
  }

  if (kontext && kontext.zustand !== "bereit") {
    return <KontextHinweis titel="Prüfberichte" kontext={kontext} />;
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-xl font-semibold">Prüfberichte</h1>

      {geraeteEingeschraenkt && !loadError && (
        <p className="mb-4 text-sm text-muted-foreground">
          Eingeschränkt auf den aktuell auf{" "}
          <Link href="/geraete" className="font-medium text-primary underline-offset-2 hover:underline">
            Geräte
          </Link>{" "}
          gewählten Filter.
        </p>
      )}

      {loadError || !kontext ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">{loadError}</CardContent>
        </Card>
      ) : (
        <PruefberichteUebersicht
          key={kontext.standort.id}
          berichte={berichte}
          geraetNamen={geraetNamen}
        />
      )}
    </main>
  );
}
