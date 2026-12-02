// Ricerca rapida e ordine degli elenchi (Ugo 2/12/2026: «ricerca rapida e l'ordine da poter selezionare:
// dal più vecchio, al più recente, dalla A alla Z», prima in Pagamenti fornitori, poi in tutti gli elenchi dell'amministrazione).
import { normalizzaRicerca } from "./fuzzy";

export type Ordine = "recenti" | "vecchi" | "az" | "za";

export const ORDINAMENTI: { valore: Ordine; nome: string }[] = [
  { valore: "recenti", nome: "Dal più recente" },
  { valore: "vecchi", nome: "Dal più vecchio" },
  { valore: "az", nome: "Dalla A alla Z" },
  { valore: "za", nome: "Dalla Z alla A" },
];

/** Legge l'ordine dall'indirizzo; «desc»/«asc» sono i valori di prima dello scadenzario. */
export function leggiOrdine(v: string | undefined, predefinito: Ordine = "recenti"): Ordine {
  if (v === "desc") return "recenti";
  if (v === "asc") return "vecchi";
  return ORDINAMENTI.some((o) => o.valore === v) ? (v as Ordine) : predefinito;
}

export const alfabetico = (o: Ordine) => o === "az" || o === "za";

/** Ordina una copia dell'elenco: per data (le date mancanti in fondo) o per nome, senza badare a maiuscole e accenti. */
export function ordina<T>(lista: T[], ordine: Ordine, data: (t: T) => Date | null | undefined, nome: (t: T) => string | null | undefined): T[] {
  const copia = [...lista];
  if (alfabetico(ordine)) {
    const verso = ordine === "az" ? 1 : -1;
    return copia.sort((a, b) => {
      const na = normalizzaRicerca((nome(a) ?? "").trim()), nb = normalizzaRicerca((nome(b) ?? "").trim());
      if (!na !== !nb) return na ? -1 : 1; // senza nome in fondo
      return verso * na.localeCompare(nb, "it") || (data(b)?.getTime() ?? 0) - (data(a)?.getTime() ?? 0);
    });
  }
  const verso = ordine === "recenti" ? -1 : 1;
  return copia.sort((a, b) => {
    const da = data(a)?.getTime(), db = data(b)?.getTime();
    if (da == null || db == null) return da == null && db == null ? 0 : da == null ? 1 : -1;
    return verso * (da - db);
  });
}

/** Vero se tutte le parole cercate compaiono (in qualsiasi ordine) in uno dei testi; senza accenti né maiuscole. */
export function corrisponde(q: string | undefined, testi: (string | number | null | undefined)[]): boolean {
  const parole = normalizzaRicerca(q ?? "").split(/\s+/).filter(Boolean);
  if (!parole.length) return true;
  const tutto = normalizzaRicerca(testi.filter((t) => t !== null && t !== undefined && t !== "").join(" "));
  return parole.every((p) => tutto.includes(p));
}
