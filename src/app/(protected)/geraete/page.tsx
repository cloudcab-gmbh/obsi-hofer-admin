import { listGeraeteForStandorte } from "@/lib/dataverse/geraete";
import type { GeraeteZeile } from "@/lib/geraete-liste";
import { ladeGeraeteZeilen } from "@/lib/geraete-liste-laden";
import { ladeArbeitskontext, type Arbeitskontext } from "@/lib/arbeitskontext";
import { getGeraeteFilterState } from "@/lib/geraete-filter-session";
import { GeraeteListe } from "@/components/geraete-liste";
import { KontextHinweis } from "@/components/kontext-hinweis";
import { Card, CardContent } from "@/components/ui/card";

export default async function GeraetePage() {
  let kontext: Arbeitskontext | null = null;
  let zeilen: GeraeteZeile[] = [];
  let loadError: string | null = null;

  const initialFilter = await getGeraeteFilterState();
  try {
    kontext = await ladeArbeitskontext();
    // PROJ-10: nur die Geräte des aktuellen Standorts.
    if (kontext.zustand === "bereit") {
      // PROJ-3 Umbau: Spalten wie im Prüfbericht-PDF (Artikel + aktuellster Prüfbericht).
      zeilen = await ladeGeraeteZeilen(await listGeraeteForStandorte([kontext.standort.id]));
    }
  } catch {
    loadError = "Die Gerätedaten konnten nicht geladen werden.";
  }

  if (kontext && kontext.zustand !== "bereit") {
    return <KontextHinweis titel="Geräte-Verwaltung" kontext={kontext} />;
  }

  return (
    <main className="w-full px-4 py-8">
      <h1 className="mb-6 text-xl font-semibold">Geräte-Verwaltung</h1>

      {loadError || !kontext ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">{loadError}</CardContent>
        </Card>
      ) : (
        <GeraeteListe
          // Neu aufbauen bei Standortwechsel, sonst behält der Client-State die
          // Filter des vorherigen Standorts (der Cookie wird serverseitig geleert).
          key={kontext.standort.id}
          zeilen={zeilen}
          initialFilter={initialFilter}
        />
      )}
    </main>
  );
}
