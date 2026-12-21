/**
 * Zeigt die Korrektur-Anfragen (PROJ-21) direkt aus Dataverse. Nur lesend.
 *
 *   npm run abfrage:korrekturanfragen            → nur offene Anfragen
 *   npm run abfrage:korrekturanfragen -- --alle  → auch erledigte
 *
 * Spalte "Flow": Der Power-Automate-Flow wartet höchstens 30 Tage auf "Erledigt".
 * Ist eine offene Anfrage älter, ist ihr Lauf abgelaufen: Der Knopf in Teams wirkt nicht
 * mehr, die Anfrage bleibt "offen", bis sie neu gestellt oder in Dataverse erledigt wird.
 *
 * Gibt Personendaten nur auf der Konsole aus, schreibt keine Datei.
 */
import { dataverseFetch } from "@/lib/dataverse/client";

const FLOW_FRIST_TAGE = 30;

const SPALTEN = [
  "createdon",
  "bmvcc_datum",
  "bmvcc_mitarbeitername",
  "bmvcc_mitarbeiteremail",
  "bmvcc_status",
  "bmvcc_erledigtam",
  "bmvcc_erledigtvon",
  "bmvcc_nachricht",
];

async function main() {
  const alle = process.argv.slice(2).includes("--alle");
  const filter = alle ? "" : `&$filter=${encodeURIComponent("bmvcc_status eq 0")}`;
  const pfad =
    `/api/data/v9.2/bmvcc_korrekturanfrages?$select=${SPALTEN.join(",")}` +
    `${filter}&$orderby=createdon desc`;
  const res = await dataverseFetch(pfad);
  const daten = (await res.json()) as { value: Record<string, unknown>[] };

  if (daten.value.length === 0) {
    console.log(alle ? "Keine Korrektur-Anfragen vorhanden." : "Keine offenen Korrektur-Anfragen.");
    return;
  }

  const jetzt = Date.now();
  const zeilen = daten.value.map((r) => {
    const offen = r.bmvcc_status !== 1;
    const alterTage = Math.floor((jetzt - new Date(text(r.createdon)).getTime()) / 86_400_000);
    return [
      zeitpunkt(r.createdon),
      datum(r.bmvcc_datum),
      `${text(r.bmvcc_mitarbeitername)} <${text(r.bmvcc_mitarbeiteremail)}>`,
      offen
        ? "offen"
        : ["erledigt", r.bmvcc_erledigtam ? zeitpunkt(r.bmvcc_erledigtam) : "", text(r.bmvcc_erledigtvon)]
            .filter(Boolean)
            .join(" "),
      offen ? (alterTage >= FLOW_FRIST_TAGE ? "abgelaufen" : `wartet (${alterTage} T.)`) : "",
      kuerze(text(r.bmvcc_nachricht), 60),
    ];
  });
  druckeTabelle(["Angefragt", "Tag", "Person", "Status", "Flow", "Nachricht"], zeilen);

  const abgelaufen = zeilen.filter((z) => z[4] === "abgelaufen").length;
  if (abgelaufen > 0) {
    console.log(
      `\n${abgelaufen} offene Anfrage(n) älter als ${FLOW_FRIST_TAGE} Tage: Der Flow wartet nicht mehr, ` +
        `"Erledigt" in Teams wirkt nicht. Status bei Bedarf direkt in Dataverse setzen.`,
    );
  }
}

const ZUERICH = { timeZone: "Europe/Zurich" } as const;
const text = (w: unknown) => (typeof w === "string" ? w : "");

function zeitpunkt(w: unknown): string {
  if (typeof w !== "string" || !w) return "-";
  return new Intl.DateTimeFormat("de-CH", {
    ...ZUERICH,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(w));
}

/** "Nur Datum" (zeitzonenunabhängig) kommt als YYYY-MM-DD. */
function datum(w: unknown): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(w));
  return m ? `${m[3]}.${m[2]}.${m[1]}` : "-";
}

function kuerze(s: string, max: number): string {
  const einzeilig = s.replace(/\s+/g, " ").trim();
  return einzeilig.length > max ? `${einzeilig.slice(0, max - 1)}…` : einzeilig;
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
