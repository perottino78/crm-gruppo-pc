// Chi può vedere i listini con i prezzi di ogni marchio (Ugo 2/1/2027: «non c'è una regola per il listino Solaris, Purafonte o P&C»).
// P&C comprende tutti i marchi che non sono Solaris né Purafonte (PTC, Plasma30, Work & Services…).
import { puo, type ConPermessi, type Permesso } from "./catalogo";

export type MarchioListino = "PEC" | "PURAFONTE" | "SOLARIS";

export function marchioListino(nomeMarchio?: string | null): MarchioListino {
  const n = (nomeMarchio ?? "").trim().toLowerCase();
  if (n === "solaris") return "SOLARIS";
  if (n === "purafonte") return "PURAFONTE";
  return "PEC";
}

export function puoVedereListino(u: ConPermessi | null | undefined, nomeMarchio?: string | null): boolean {
  return puo(u, `listini.${marchioListino(nomeMarchio).toLowerCase()}` as Permesso);
}
