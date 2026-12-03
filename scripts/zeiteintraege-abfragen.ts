/**
 * Zeigt die Zeiteinträge einer Person für einen Tag oder Zeitraum direkt aus Dataverse,
 * mit Herkunft (SharePoint-ID), Ersteller und letzter Änderung. Nur lesend.
 *
 *   npm run abfrage:zeiteintraege -- <email> <von YYYY-MM-DD> [bis YYYY-MM-DD]
 *
 * Herkunft lesen:
 * - "SP 1593"   → vom SharePoint-Flow (oder Import) übernommen; beide Einträge einer
 *   SharePoint-Zeile (vor und nach der Pause) tragen dieselbe ID
 * - "direkt"    → direkt in Dataverse erfasst (Erfassungs-App oder Tool)
 * - "Im Tool"   → im Zeitnachweis korrigiert oder gelöscht (PROJ-22)
 * Spalten ohne Inhalt (Typ bei reiner Arbeitszeit, Im Tool, Bemerkung) werden weggelassen.
 *
 * Gibt Personendaten nur auf der Konsole aus, schreibt keine Datei.
 */
import { dataverseFetch } from "@/lib/dataverse/client";
import { odataString } from "@/lib/dataverse/zeiterfassung";
import { alsSchweizerMitternacht, folgetag, istGueltigesDatum } from "@/lib/zeiterfassung/datum";

const FORMATIERT = "OData.Community.Display.V1.FormattedValue";

const SPALTEN = [
  "bmvcc_activitytype",
  "bmvcc_kommen",
  "bmvcc_gehen",
  "bmvcc_recordid",
  "bmvcc_remarks",
  "bmvcc_tagestotal",
  "bmvcc_imtoolgeandertam",
  "bmvcc_imtoolgeloscht",
  "createdon",
  "_createdby_value",
];

function leseArgumente(): { email: string; von: string; bis: string } {
  const [email, von, bis = von] = process.argv.slice(2);
  if (!email || !von || !istGueltigesDatum(von) || !istGueltigesDatum(bis)) {
    console.error("Aufruf: npm run abfrage:zeiteintraege -- <email> <von YYYY-MM-DD> [bis YYYY-MM-DD]");
    process.exit(1);
  }
  return { email: email.trim().toLowerCase(), von, bis };
}

async function main() {
  const { email, von, bis } = leseArgumente();
  const filter = [
    `bmvcc_useremail eq ${odataString(email)}`,
    `bmvcc_kommen ge ${alsSchweizerMitternacht(von)}`,
    `bmvcc_kommen lt ${alsSchweizerMitternacht(folgetag(bis))}`,
  ].join(" and ");

  const pfad =
    `/api/data/v9.2/bmvcc_timetrackingentries?$select=${SPALTEN.join(",")}` +
    `&$filter=${encodeURIComponent(filter)}&$orderby=bmvcc_kommen`;
  const res = await dataverseFetch(pfad, {
    headers: { Prefer: `odata.include-annotations="${FORMATIERT}"` },
  });
  const daten = (await res.json()) as { value: Record<string, unknown>[] };

  if (daten.value.length === 0) {
    console.log(`Keine Einträge für ${email} von ${von} bis ${bis}.`);
    return;
  }

  const zeilen = daten.value.map((r) => [
    tag(r.bmvcc_kommen),
    `${uhrzeit(r.bmvcc_kommen)}–${uhrzeit(r.bmvcc_gehen)}`,
    r.bmvcc_recordid != null ? `SP ${r.bmvcc_recordid}` : "direkt",
    `${kurz(r.createdon)} ${text(r[`_createdby_value@${FORMATIERT}`])}`,
    typTag(r),
    toolTag(r),
    text(r.bmvcc_remarks),
  ]);
  druckeTabelle(["Tag", "Kommen–Gehen", "Herkunft", "Erstellt", "Typ", "Im Tool", "Bemerkung"], zeilen);

  const totals = new Map<string, unknown>();
  for (const r of daten.value) totals.set(tag(r.bmvcc_kommen), r.bmvcc_tagestotal);
  console.log("\nTagestotal laut Flow (Min.): " + [...totals].map(([t, m]) => `${t} ${m ?? "-"}`).join(", "));
}

function teile(wert: unknown): Record<string, string> | null {
  if (typeof wert !== "string" || !wert) return null;
  const teile = new Intl.DateTimeFormat("de-CH", {
    timeZone: "Europe/Zurich",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(wert));
  return Object.fromEntries(teile.map((t) => [t.type, t.value]));
}

const tag = (w: unknown) => (teile(w) ? `${teile(w)!.day}.${teile(w)!.month}.` : "-");
const uhrzeit = (w: unknown) => (teile(w) ? `${teile(w)!.hour}:${teile(w)!.minute}` : "offen");
const kurz = (w: unknown) => (teile(w) ? `${tag(w)} ${uhrzeit(w)}` : "-");
const text = (w: unknown) => (typeof w === "string" ? w : "");

function typTag(r: Record<string, unknown>): string {
  const typ = text(r[`bmvcc_activitytype@${FORMATIERT}`]);
  return typ === "Arbeitszeit" ? "" : typ;
}

function toolTag(r: Record<string, unknown>): string {
  if (r.bmvcc_imtoolgeloscht === true) return "gelöscht";
  return r.bmvcc_imtoolgeandertam ? `geändert ${kurz(r.bmvcc_imtoolgeandertam)}` : "";
}

/** Einfache Texttabelle ohne Rahmen; leere Spalten werden weggelassen. */
function druckeTabelle(kopf: string[], zeilen: string[][]) {
  const sichtbar = kopf.map((_, i) => zeilen.some((z) => z[i]));
  const breite = kopf.map((k, i) => Math.max(k.length, ...zeilen.map((z) => z[i].length)));
  const zeile = (werte: string[]) =>
    werte
      .map((w, i) => (sichtbar[i] ? w.padEnd(breite[i]) : null))
      .filter((w) => w !== null)
      .join("  ")
      .trimEnd();
  console.log(zeile(kopf));
  console.log(zeile(breite.map((b) => "-".repeat(b))));
  for (const z of zeilen) console.log(zeile(z));
}

main().catch((fehler: unknown) => {
  console.error(fehler instanceof Error ? fehler.message : fehler);
  process.exit(1);
});
