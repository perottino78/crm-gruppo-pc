// Scuretto interno in PVC pellicolato (Ugo 10/12/2026: «mi servirebbe il listino degli scuretti … caricali su ONE»).
// Griglia larghezza × altezza dello scuretto (mm = luce vetro + 18 mm) in prisma/seed-data/scuretti_prodotti.json, GIÀ PREZZO AL CLIENTE
// (listino del fornitore × 50% × 3,2), prezzo per singolo scuretto (un'anta). Forme speciali +30%; accessori ottone o argento senza supplemento.
// Colori (Ugo 10/12/2026: «venduto a parte devo comunque avere le maggiorazioni»): in massa e pellicole come il serramento PVC;
// lo scuretto non si fa nei verniciati RAL né negli effetto legno, salvo il bianco 9016 spazzolato.
// Modulo puro: lo usano il caricamento automatico (scuretti-server.ts), la rotta api/admin/seed-scuretti, la pagina dell'offerta e il selettore.

export const PREFISSO_SCURETTI = "SCURETTO_";
export const TIPOLOGIA_SCURETTO = "SCURETTO_PVC";
export const VERSIONE_SCURETTI = "2026-12-10c"; // b: disegno dello scuretto; c: colori con maggiorazione
export const SOTTOGRUPPO_SCURETTI = "PVC — Scuretto interno";
export const LISTINO_SCURETTI = "SCURETTI";
/** Sconto d'acquisto che dal prezzo al cliente ridà il costo (ricarico 3,2). */
export const SCONTO_ACQUISTO_SCURETTI = Math.round((1 - 1 / 3.2) * 1e6) / 1e4; // 68,75%
export const FOTO_SCURETTO = "/immagini/alzanti/scuretto-interno.svg";
export const FOTO_SCURETTO_VECCHIE = ["/immagini/serramenti/f2a.webp"];

export const eScuretto = (tipologia: string) => tipologia.startsWith(PREFISSO_SCURETTI);
export const labelScuretto = (tipologia: string) => (tipologia === TIPOLOGIA_SCURETTO ? "Scuretto interno in PVC pellicolato" : null);

export const GUIDA_SCURETTI =
  "Prezzo per singolo scuretto, cioè per anta: finestra a 2 ante = quantità 2. Misura = luce vetro dell'anta + 18 mm in larghezza e altezza, griglia uguale o subito superiore. " +
  "Scegli il colore come quello del serramento (maggiorazione a percentuale). " +
  "Non disponibile su alluminio, legno-alluminio, Lumen e colori verniciati diversi dal bianco 9016.";

export const DESCRIZIONE_SCURETTO =
  "Scuretto interno in PVC pellicolato, nello stesso colore del serramento, applicato all'anta per oscurare completamente l'ambiente. Prezzo per singola anta.";

import { COLORI_PVC } from "./alzanti";

/** Colori disponibili per lo scuretto: in massa, pellicole e bianco 9016 spazzolato, con la stessa maggiorazione del serramento. */
export const COLORI_SCURETTO: [string, number][] = COLORI_PVC.filter(([n]) => /in massa|^Pellicola|9016 spazzolato/.test(n));
/** Voce della prima versione, rinominata in «Bianco in massa». */
export const COLORE_SCURETTO_VECCHIO = "Come il serramento (PVC pellicolato o bianco)";

export type OptionalScuretto = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };
const o = (categoria: string, nome: string, tipoPrezzo: "FISSO" | "PERCENTUALE", valore: number): OptionalScuretto => ({ categoria, nome, tipoPrezzo, valore, unita: null, listino: LISTINO_SCURETTI });

export function optionalScuretti(): OptionalScuretto[] {
  return [
    ...COLORI_SCURETTO.map(([n, v]) => o("Colore", n, v ? "PERCENTUALE" : "FISSO", v)),
    o("Accessori", "Accessori colore ottone", "FISSO", 0),
    o("Accessori", "Accessori colore argento", "FISSO", 0),
    o("Lavorazioni e misure", "Forma speciale (centinata / fuori squadro)", "PERCENTUALE", 30),
  ];
}
