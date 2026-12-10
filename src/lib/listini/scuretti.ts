// Scuretto interno in PVC pellicolato (Ugo 10/12/2026: «mi servirebbe il listino degli scuretti … caricali su ONE»).
// Griglia larghezza × altezza dello scuretto (mm = luce vetro + 18 mm) in prisma/seed-data/scuretti_prodotti.json, GIÀ PREZZO AL CLIENTE
// (listino del fornitore × 50% × 3,2), prezzo per singolo scuretto (un'anta). Forme speciali +30%; accessori ottone o argento senza supplemento.
// Modulo puro: lo usano il caricamento automatico (scuretti-server.ts), la rotta api/admin/seed-scuretti, la pagina dell'offerta e il selettore.

export const PREFISSO_SCURETTI = "SCURETTO_";
export const TIPOLOGIA_SCURETTO = "SCURETTO_PVC";
export const VERSIONE_SCURETTI = "2026-12-10b"; // b: disegno dello scuretto al posto della foto della finestra
export const SOTTOGRUPPO_SCURETTI = "PVC — Scuretto interno";
export const LISTINO_SCURETTI = "SCURETTI";
/** Sconto d'acquisto che dal prezzo al cliente ridà il costo (ricarico 3,2). */
export const SCONTO_ACQUISTO_SCURETTI = Math.round((1 - 1 / 3.2) * 1e6) / 1e4; // 68,75%
export const FOTO_SCURETTO = "/immagini/alzanti/scuretto-interno.svg";
export const FOTO_SCURETTO_VECCHIE = ["/immagini/serramenti/f2a.webp"];

export const eScuretto = (tipologia: string) => tipologia.startsWith(PREFISSO_SCURETTI);
export const labelScuretto = (tipologia: string) => (tipologia === TIPOLOGIA_SCURETTO ? "Scuretto interno in PVC pellicolato" : null);

export const GUIDA_SCURETTI =
  "Prezzo per singolo scuretto (un'anta): misura = luce vetro + 18 mm in larghezza e altezza, griglia uguale o subito superiore. " +
  "Non disponibile su alluminio, legno-alluminio, Lumen e colori verniciati diversi dal bianco 9016.";

export const DESCRIZIONE_SCURETTO =
  "Scuretto interno in PVC pellicolato, nello stesso colore del serramento, applicato all'anta per oscurare completamente l'ambiente. Prezzo per singola anta.";

export type OptionalScuretto = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };
const o = (categoria: string, nome: string, tipoPrezzo: "FISSO" | "PERCENTUALE", valore: number): OptionalScuretto => ({ categoria, nome, tipoPrezzo, valore, unita: null, listino: LISTINO_SCURETTI });

export function optionalScuretti(): OptionalScuretto[] {
  return [
    o("Colore", "Come il serramento (PVC pellicolato o bianco)", "FISSO", 0),
    o("Accessori", "Accessori colore ottone", "FISSO", 0),
    o("Accessori", "Accessori colore argento", "FISSO", 0),
    o("Lavorazioni e misure", "Forma speciale (centinata / fuori squadro)", "PERCENTUALE", 30),
  ];
}
