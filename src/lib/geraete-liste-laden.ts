import { listArtikelByIds, type Geraet } from "@/lib/dataverse/geraete";
import { getAktuellstePruefberichteForGeraete, type Pruefbericht } from "@/lib/dataverse/pruefberichte";
import { baueGeraeteZeile, type GeraeteZeile } from "@/lib/geraete-liste";

/**
 * Zeilen der Geräteliste (PROJ-3) für die übergebenen Geräte. Ist der
 * aktuellste aktive Prüfbericht je Gerät schon bekannt (Prüfberichte-Seite),
 * wird er übernommen statt erneut geladen.
 */
export async function ladeGeraeteZeilen(
  geraete: Geraet[],
  aktuellste?: Map<string, Pruefbericht>
): Promise<GeraeteZeile[]> {
  const artikelIds = geraete.map((g) => g.artikelId).filter((id): id is string => !!id);
  const [pruefberichte, artikel] = await Promise.all([
    aktuellste ?? getAktuellstePruefberichteForGeraete(geraete.map((g) => g.id)),
    listArtikelByIds(artikelIds),
  ]);
  return geraete.map((g) =>
    baueGeraeteZeile(g, pruefberichte.get(g.id), g.artikelId ? artikel.get(g.artikelId) : undefined)
  );
}
