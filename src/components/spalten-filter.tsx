"use client";

import { useMemo, useState } from "react";
import { ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { gewaehlteWerte, spaltenFilterAusAuswahl, type SpaltenFilter } from "@/lib/geraete-liste";

const LEER_TEXT = "(Leer)";

/**
 * Filter einer Spalte wie in Excel (PROJ-3, Umbau 2026-12-22): Werteliste mit
 * Häkchen und Suchfeld. Jede Änderung wirkt sofort.
 */
export function SpaltenFilterKnopf({
  titel,
  werte,
  filter,
  onChange,
}: {
  titel: string;
  /** Alle Werte der Spalte, "" = leere Zellen. */
  werte: string[];
  filter: SpaltenFilter | undefined;
  onChange: (filter: SpaltenFilter | undefined) => void;
}) {
  const [suche, setSuche] = useState("");
  const gewaehlt = useMemo(() => gewaehlteWerte(filter, werte), [filter, werte]);
  const aktiv = filter !== undefined;

  const sichtbar = useMemo(() => {
    const begriff = suche.trim().toLowerCase();
    if (!begriff) return werte;
    return werte.filter((w) => (w || LEER_TEXT).toLowerCase().includes(begriff));
  }, [werte, suche]);
  const alleSichtbarenGewaehlt = sichtbar.length > 0 && sichtbar.every((w) => gewaehlt.has(w));

  function setzeAuswahl(neu: Set<string>) {
    onChange(spaltenFilterAusAuswahl(neu, werte));
  }

  function umschalten(wert: string) {
    const neu = new Set(gewaehlt);
    if (neu.has(wert)) neu.delete(wert);
    else neu.add(wert);
    setzeAuswahl(neu);
  }

  function alleSichtbarenUmschalten() {
    const neu = new Set(gewaehlt);
    for (const w of sichtbar) {
      if (alleSichtbarenGewaehlt) neu.delete(w);
      else neu.add(w);
    }
    setzeAuswahl(neu);
  }

  return (
    <Popover onOpenChange={(offen) => !offen && setSuche("")}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={aktiv ? `Filter ${titel} (aktiv)` : `Filter ${titel}`}
          className={cn(
            "size-6 shrink-0",
            aktiv ? "bg-primary/15 text-primary hover:bg-primary/25" : "text-muted-foreground opacity-60 hover:opacity-100"
          )}
        >
          <ListFilter className="size-3.5" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder={`${titel} suchen...`} value={suche} onValueChange={setSuche} />
          <CommandList>
            <CommandEmpty>Kein Wert gefunden.</CommandEmpty>
            {sichtbar.length > 0 && (
              <CommandGroup>
                <CommandItem value="__alle__" onSelect={alleSichtbarenUmschalten} className="font-medium">
                  <Checkbox checked={alleSichtbarenGewaehlt} tabIndex={-1} aria-hidden className="pointer-events-none" />
                  {alleSichtbarenGewaehlt ? "Alle abwählen" : "Alle auswählen"}
                </CommandItem>
                {sichtbar.map((wert) => (
                  <CommandItem
                    key={wert || "__leer__"}
                    value={wert || "__leer__"}
                    onSelect={() => umschalten(wert)}
                    aria-checked={gewaehlt.has(wert)}
                  >
                    <Checkbox checked={gewaehlt.has(wert)} tabIndex={-1} aria-hidden className="pointer-events-none" />
                    <span className={cn("truncate", !wert && "italic text-muted-foreground")}>{wert || LEER_TEXT}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
          <div className="border-t p-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              disabled={!aktiv}
              onClick={() => onChange(undefined)}
            >
              Filter entfernen
            </Button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
