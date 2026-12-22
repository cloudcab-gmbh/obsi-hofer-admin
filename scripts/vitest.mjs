// Startet Vitest mit gross geschriebenem Laufwerksbuchstaben (nur Windows).
//
// VS Code öffnet das Terminal teils als d:\… statt D:\…. Vitest lädt seine
// Runner-Module dann über file:///d:/…, die Testdateien importieren `vitest`
// aber über den aufgelösten Pfad file:///D:/…. Node hält das für zwei
// verschiedene Module, und jede Testdatei bricht mit "Cannot read properties
// of undefined (reading 'config')" ab. In vitest.config.ts lässt sich das nicht
// mehr beheben, weil Vitest beim Laden der Konfiguration schon geladen ist.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

let cwd = process.cwd();
if (process.platform === "win32" && /^[a-z]:/.test(cwd)) {
  cwd = cwd[0].toUpperCase() + cwd.slice(1);
}

const vitestBin = path.join(path.dirname(createRequire(path.join(cwd, "package.json")).resolve("vitest/package.json")), "vitest.mjs");
const ergebnis = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(ergebnis.status ?? 1);
