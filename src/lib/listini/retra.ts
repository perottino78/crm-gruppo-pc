// Pergola bioclimatica retrattile «Cielo» (codice interno RETRA, nome del fornitore non mostrato) (Ugo 14/12/2026, listino «A111 RETRA» del fornitore): OUTDOOR › BIOCLIMATICA › Bioclimatiche.
// Prezzi: listino fornitore − 55% di sconto d'acquisto = costo; vendita = costo × 3,2 (cioè listino × 1,44). Il modello tiene
// `scontoAcquisto` 68,75 così il costo previsto negli ordini ritorna al listino × 0,45. Griglie larghezza × sporgenza in cm
// (come le altre bioclimatiche; il listino è in mm) in prisma/seed-data/retra_prodotti.json. Il fornitore non è mai nominato al cliente.
// Autoportante in 4 configurazioni (singolo, doppio, doppio ruotato, triplo); l'addossata = autoportante meno i montanti a parete,
// proposta come optional negativo con lo stesso trattamento della pergola (listino − 55% × 3,2). Gli accessori veri (luci ecc.) saranno listino × 2 (`RICARICO_OPTIONAL_RETRA`).
import griglieData from "../../../prisma/seed-data/retra_prodotti.json";

export const PREFISSO_RETRA = "RETRA_";
export const SCONTO_ACQUISTO_RETRA = 55;
export const RICARICO_RETRA = 3.2;
export const RICARICO_OPTIONAL_RETRA = 2;
/** Sconto d'acquisto del modello (%) che, applicato al prezzo di vendita, ridà il costo (listino × 0,45). */
export const SCONTO_MODELLO_RETRA = Math.round((1 - 1 / RICARICO_RETRA) * 10000) / 100; // 68,75
export const eRetra = (t: string) => t.startsWith(PREFISSO_RETRA);

const arr2 = (n: number) => Math.round(n * 100) / 100;
/** Dal prezzo di listino del fornitore al prezzo di vendita: − 55% poi × 3,2. */
export const venditaRetra = (listino: number) => arr2(listino * (1 - SCONTO_ACQUISTO_RETRA / 100) * RICARICO_RETRA);
export const costoRetra = (listino: number) => arr2(listino * (1 - SCONTO_ACQUISTO_RETRA / 100));

export type ConfigRetra = { tipologia: string; label: string; montantiParete: number; maxLarghezza: number; maxSporgenza: number; montanti: number };
export const CONFIG_RETRA: ConfigRetra[] = [
  { tipologia: "RETRA_SINGOLO", label: "Modulo singolo", montantiParete: 2, maxLarghezza: 400, maxSporgenza: 616, montanti: 4 },
  { tipologia: "RETRA_DOPPIO", label: "Modulo doppio", montantiParete: 3, maxLarghezza: 800, maxSporgenza: 616, montanti: 6 },
  { tipologia: "RETRA_DOPPIO_RUOTATO", label: "Doppio modulo ruotato", montantiParete: 3, maxLarghezza: 1228, maxSporgenza: 400, montanti: 6 },
  { tipologia: "RETRA_TRIPLO", label: "Modulo triplo", montantiParete: 4, maxLarghezza: 1200, maxSporgenza: 616, montanti: 8 },
];
export const TIPOLOGIE_RETRA = CONFIG_RETRA.map((c) => c.tipologia);
const config = (t: string) => CONFIG_RETRA.find((c) => c.tipologia === t) ?? null;

type Cella = { tipologia: string; larghezzaMm: number; altezzaMm: number; listino: number };
/** Celle della griglia già al prezzo di vendita (larghezza e sporgenza in cm, nei campi «Mm» come le altre bioclimatiche). */
export function prodottiRetra() {
  return (griglieData as Cella[]).map((c) => ({ tipologia: c.tipologia, colore: "STANDARD", larghezzaMm: c.larghezzaMm, altezzaMm: c.altezzaMm, prezzoBase: venditaRetra(c.listino) }));
}

export function etichettaInstallazioneRetra(t: string): string | null {
  const c = config(t);
  return c ? `Autoportante — ${c.label} (fino a ${c.maxLarghezza} × ${c.maxSporgenza} cm)` : null;
}

export function descrizioneRetra(t: string): string | null {
  const c = config(t);
  if (!c) return null;
  return `Pergola bioclimatica retrattile Cielo, ${c.label.toLowerCase()} autoportante in alluminio. Tetto a lamelle PLUS impacchettabili (fino all'80% della sporgenza) con rotazione di 60°: ` +
    `aperto lascia tutto il cielo, chiuso garantisce la tenuta alla pioggia. Movimentazione elettrica con motore e telecomando di serie. ` +
    `Montanti 155×155 mm, travi perimetrali 50×260 mm, gronda perimetrale integrata (uno scarico ogni 15 m²), altezza totale 2950 mm; ${c.montanti} montanti di serie. ` +
    `Dimensioni massime: larghezza ${c.maxLarghezza} cm, sporgenza ${c.maxSporgenza} cm. Illuminazione LED integrabile nella gronda o nei profili; finiture RAL. ` +
    `Per l'installazione addossata a parete si sottrae il prezzo dei montanti a parete (optional «Addossata»). Prezzo di vendita.`;
}

export type OptionalRetra = { categoria: string; nome: string; tipoPrezzo: "FISSO"; valore: number; listino: string; note: string };
/** Optional «Addossata a parete»: − montanti e piastre (listino 626 € per 2 montanti, 939 per 3, 1.252 per 4), versione della pergola quindi − 55% × 3,2. Per ogni configurazione il suo (listino = tipologia). */
export function optionalRetra(): OptionalRetra[] {
  const listino: Record<number, number> = { 2: 626, 3: 939, 4: 1252 };
  return CONFIG_RETRA.map((c) => ({
    categoria: "Installazione",
    nome: `Addossata a parete: senza ${c.montantiParete} montanti a parete`,
    tipoPrezzo: "FISSO" as const,
    valore: -venditaRetra(listino[c.montantiParete]),
    listino: c.tipologia,
    note: "Si toglie dal prezzo dell'autoportante per la versione addossata. Si consiglia di tenere comunque i montanti a parete per sostenere il sistema impacchettato (circa 300 kg per un modulo 300 × 400 cm) e il carico neve: eliminarli solo dopo verifica della parete.",
  }));
}

export const GUIDA_RETRA =
  "Scrivi larghezza e sporgenza in cm: il prezzo è quello della misura di listino uguale o subito superiore. Altezza di serie 295 cm. " +
  "Per l'addossata a parete aggiungi l'optional «Addossata a parete» della configurazione scelta (toglie i montanti a parete).";

// Scheda tecnica per il cliente (14/12/2026): 2 pagine fatte da noi con logo e dati di P&C, senza nominare il fornitore.
// PDF in public/cataloghi/cielo/, pagine JPG in pagine/.
export const DESCRIZIONE_CLIENTE_RETRA =
  "Pergola bioclimatica retrattile in alluminio: le lamelle PLUS si impacchettano fino all'80% della sporgenza lasciando tutto il cielo e, chiuse, " +
  "proteggono da pioggia e sole. Movimentazione elettrica con telecomando, montanti 155×155 mm, travi 50×260 mm, gronda perimetrale integrata, " +
  "altezza 295 cm, modulo singolo fino a 400 × 616 cm anche in moduli multipli, autoportante o addossata, luci LED integrabili e finiture RAL.";
export const CATALOGHI_RETRA = [{ nome: "Scheda tecnica Pergola bioclimatica Cielo", url: "/cataloghi/cielo/Cielo-scheda-tecnica.pdf" }];
