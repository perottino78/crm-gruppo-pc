// Chi può vedere i listini con i prezzi e i cataloghi di ogni marchio (Ugo 2/1/2027: «non c'è una regola per il listino Solaris, Purafonte o P&C»;
// poi: «nella scheda personale, dove c'è la spunta di Solaris Studio, e il listino accompagna anche la vista del catalogo»).
// Due livelli: il profilo (permessi listini.* e cataloghi.*) e, per ogni persona, l'elenco dei marchi (Utente.listiniMarchi, vuoto = tutti).
// P&C comprende tutti i marchi che non sono Solaris né Purafonte (PTC, Plasma30, Work & Services…).
import { puo, type ConPermessi, type Permesso } from "./catalogo";

export type MarchioListino = "PEC" | "PURAFONTE" | "SOLARIS";

export function marchioListino(nomeMarchio?: string | null): MarchioListino {
  const n = (nomeMarchio ?? "").trim().toLowerCase();
  if (n === "solaris") return "SOLARIS";
  if (n === "purafonte") return "PURAFONTE";
  return "PEC";
}

/** La persona ha un elenco di marchi che non comprende questo marchio? (l'amministratore non ha limiti) */
function escluso(u: ConPermessi | null | undefined, marchio: MarchioListino): boolean {
  if (!u || u.ruolo === "AMMINISTRATORE") return false;
  const scelti = u.listiniMarchi ?? [];
  return scelti.length > 0 && !scelti.some((n) => marchioListino(n) === marchio);
}

export function puoVedereListino(u: ConPermessi | null | undefined, nomeMarchio?: string | null): boolean {
  const m = marchioListino(nomeMarchio);
  return !escluso(u, m) && puo(u, `listini.${m.toLowerCase()}` as Permesso);
}

/** Catalogo di un marchio (P&C, Purafonte, Solaris): permesso del profilo e marchi scelti per la persona. */
export function puoVedereCatalogo(u: ConPermessi | null | undefined, marchio: MarchioListino): boolean {
  return !escluso(u, marchio) && puo(u, `cataloghi.${marchio.toLowerCase()}` as Permesso);
}
