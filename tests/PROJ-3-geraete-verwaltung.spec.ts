import { test, expect } from "@playwright/test";

// Wie bei PROJ-4/PROJ-22: Der echte Microsoft-Login lässt sich nicht
// automatisiert durchspielen, und die Seiten lesen aus der produktiven
// Dataverse-Umgebung. Automatisiert ist daher der Zugriffsschutz. Spalten,
// Sortierung, Spaltenfilter, Cookie und PDF-Auswahl des Umbaus (2026-12-22)
// sind per Unit-Test abgedeckt (geraete-liste.test.ts, geraete-liste.test.tsx,
// geraete-filter-session.test.ts); die Darstellung mit echten Daten hat der
// Nutzer am 2026-12-22 lokal geprüft (siehe QA Test Results in
// features/PROJ-3-geraete-verwaltung.md).

const BEISPIEL_ID = "00000000-0000-0000-0000-000000000000";

test.describe("PROJ-3: Geräte-Verwaltung — Zugriffsschutz", () => {
  test("the device list /geraete redirects to /login without a session", async ({ page }) => {
    await page.goto("/geraete");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("a device detail page redirects to /login without a session", async ({ page }) => {
    await page.goto(`/geraete/${BEISPIEL_ID}`);
    await expect(page).toHaveURL(/\/login$/);
  });

  test("a forged server action request (filter or PDF) without a session does not reach the action", async ({ request }) => {
    const res = await request.post("/geraete", {
      headers: { "Next-Action": "0000000000000000000000000000000000000000", "Content-Type": "text/plain;charset=UTF-8" },
      data: JSON.stringify([{ suche: "", letztePruefungTage: "", spaltenFilter: {}, sortierung: { spalte: "geprueft", richtung: "desc" } }]),
      maxRedirects: 0,
    });
    // Der Proxy leitet ohne Sitzung auf /login um, bevor eine Aktion läuft.
    expect(res.status()).toBe(307);
    expect(res.headers()["location"]).toMatch(/\/login$/);
  });
});
