// Cambio rete e accessori della zanzariera plissettata (Ugo 8/12/2026, PDF «CAMBIO RETE ED ACCESSORI»).
// Il KIT RETE è un prodotto a misure come le altre zanzariere (si scrivono larghezza e altezza in cm, il prezzo è quello della fascia
// che le copre: tipologia `PLISSE_CAMBIORETE`, tendina «Cambio rete (kit)»), con i suoi optional (colorata +10%, bilaterale +3%, taglio a misura +12,50).
// Gli accessori, i profili e gli sfusi sono ARTICOLI a sé, da inserire da soli nell'offerta e nelle riparazioni.
// Prezzi già al cliente; il PDF dice «aggiungere la manutenzione»: Ugo (8/12/2026) fissa il «Costo intervento» a 80 €, modificabile,
// da aggiungere a parte (la postilla sta nelle note interne, non nel testo che vede il cliente).
// Dati puri, senza database. Per aggiungerne altri: nuova voce + alza VERSIONE_PLISSE_RICAMBI.

export const VERSIONE_PLISSE_RICAMBI = "2026-12-08";
/** Posizione nel listino delle offerte: INDOOR › ZANZARIERE_PLISSE (come i modelli del gruppo). */
export const POSIZIONE_PLISSE = { famiglia: "INDOOR", gruppoListino: "ZANZARIERE_PLISSE" };
export const CATEGORIA_PLISSE = "Ricambi plissé";
export const CARTELLE_PLISSE = ["Kit accessori", "Profili in alluminio", "Altri ricambi", "Frangivento", "Intervento"] as const;
export type CartellaPlisse = (typeof CARTELLE_PLISSE)[number];
export const COSTO_INTERVENTO = 80;
export const POSTILLA_INTERVENTO = `Prezzo netto cliente: aggiungere il costo dell'intervento (${COSTO_INTERVENTO} €, modificabile).`;

export type RicambioPlisse = { codice: string; descrizione: string; descrizioneEstesa: string; cartella: CartellaPlisse; um: "m" | "pz"; vendita: number; note: string };

/** Il kit rete è un prodotto a misure: tipologia, tendina e fasce (centimetri, il prezzo è quello della fascia che copre la misura). */
export const TIPOLOGIA_CAMBIO_RETE = "PLISSE_CAMBIORETE";
export const LISTINO_CAMBIO_RETE = "PLISSE_CAMBIORETE";
export const ALTEZZE_KIT_RETE = [85, 115, 145, 175, 205, 220, 235, 275, 290, 330] as const;
export const LARGHEZZE_KIT_RETE = [70, 100, 130, 180, 250] as const;
const PREZZI_KIT_RETE: number[][] = [
  [56.81, 57.9, 65.55, 68.82, 77.56],
  [58.99, 61.18, 69.91, 74.28, 86.3],
  [60.08, 63.36, 74.28, 85.21, 89.58],
  [66.64, 69.91, 77.56, 87.39, 102.69],
  [69.91, 77.56, 83.02, 90.67, 117.98],
  [75.38, 79.75, 85.21, 93.95, 119.07],
  [78.65, 81.93, 88.49, 97.23, 130.0],
  [81.93, 87.39, 92.86, 101.6, 146.38],
  [89.58, 96.13, 99.41, 108.15, 160.59],
  [101.6, 104.87, 108.15, 117.98, 179.16],
];
/** Le 50 celle del listino (altezza × larghezza in cm, prezzo già al cliente). */
export const prodottiCambioRete = () => ALTEZZE_KIT_RETE.flatMap((h, i) => LARGHEZZE_KIT_RETE.map((l, j) => ({ tipologia: TIPOLOGIA_CAMBIO_RETE, colore: "STANDARD", altezzaMm: h, larghezzaMm: l, prezzoBase: PREZZI_KIT_RETE[i][j] })));
export const DESCRIZIONE_CAMBIO_RETE =
  "Kit rete nuovo per la rigenerazione della zanzariera plissettata: rete e fili nuovi, senza il singolo cambio filo. Si scrivono larghezza e altezza in cm: il prezzo è quello della fascia che le copre (altezza fino a 85, 115, 145, 175, 205, 220, 235, 275, 290, 330 cm; larghezza fino a 70, 100, 130, 180, 250 cm). " +
  "Rete standard grigia (grigia e nera di magazzino, altri colori su disponibilità). Ordine minimo di approvvigionamento di magazzino 16 pezzi.";
export const NOTE_KIT_RETE =
  "Ordine minimo di approvvigionamento di magazzino 16 pezzi. Rete standard grigia se non diversamente specificato; grigia e nera di magazzino, altri colori su disponibilità e preventivo. " +
  "Rete colorata e tono su tono non disponibile oltre i 290 cm di altezza. Per misure diverse chiedere preventivo.";
export type OptionalCambioRete = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; note: string };
/** Optional del kit rete (solo quando si sceglie «Cambio rete»): listino `PLISSE_CAMBIORETE`. */
export const OPTIONAL_CAMBIO_RETE: OptionalCambioRete[] = [
  { categoria: "Rete", nome: "Rete colorata o tono su tono (+10%)", tipoPrezzo: "PERCENTUALE", valore: 10, unita: null, note: "Non disponibile oltre i 290 cm di altezza." },
  { categoria: "Apertura", nome: "Kit bilaterale (+3%)", tipoPrezzo: "PERCENTUALE", valore: 3, unita: null, note: "Aumento per kit bilaterale." },
  { categoria: "Misura", nome: "Taglio del kit rete a misura data dal cliente", tipoPrezzo: "FISSO", valore: 12.5, unita: "cadauno", note: "Aumento per taglio kit rete a misura data dal cliente." },
  { categoria: "Intervento", nome: "Costo intervento di manutenzione", tipoPrezzo: "FISSO", valore: COSTO_INTERVENTO, unita: "cadauno", note: "Da aggiungere al kit rete: costo dell'intervento." },
];

/** I cinque tipi di finitura del profilo (colonne della tabella «Alluminio e sfuso»). */
export const FINITURE = ["Grezzo", "Standard", "Standard Plus", "Michelangelo", "Finto legno"] as const;
const SIGLA_FINITURA: Record<(typeof FINITURE)[number], string> = { Grezzo: "GRZ", Standard: "STD", "Standard Plus": "STDPLUS", Michelangelo: "MICH", "Finto legno": "LEGNO" };
const PROFILI: { codice: string; nome: string; prezzi: number[]; soloBianco?: boolean }[] = [
  { codice: "GUSUP", nome: "Guida superiore (barra 6 mt)", prezzi: [7.36, 9.14, 10.51, 9.46, 15.24] },
  { codice: "GUI04", nome: "Guida inferiore 04 (barra 6 mt)", prezzi: [1.58, 2.1, 2.21, 2.1, 3.36] },
  { codice: "GUI08", nome: "Guida inferiore 08 (barra 6 mt)", prezzi: [1.89, 2.52, 2.73, 2.63, 4.31] },
  { codice: "MONT", nome: "Montante di partenza/arrivo (barra 6 mt)", prezzi: [5.46, 6.62, 7.15, 6.83, 10.09] },
  { codice: "BARMAN", nome: "Barramaniglia (barra 6 mt)", prezzi: [10.93, 12.71, 13.66, 13.14, 18.81] },
  { codice: "Q2525", nome: "Profilo quadro 25×25", prezzi: [9.14, 12.19, 14.5, 13.35, 17.23], soloBianco: true },
  { codice: "P6030", nome: "Profilo 60×30", prezzi: [11.45, 15.13, 17.23, 16.08, 21.12], soloBianco: true },
];

const cod = (...p: string[]) => ["PLI", ...p].join("-");

function profili(): RicambioPlisse[] {
  return PROFILI.flatMap((p) => FINITURE.map((f, i) => ({
    codice: cod(p.codice, SIGLA_FINITURA[f]),
    descrizione: `${p.nome} — ${f}`,
    descrizioneEstesa: `Profilo in alluminio per zanzariera plissettata, finitura ${f.toLowerCase()}. Prezzo al metro lineare.`,
    cartella: "Profili in alluminio" as const,
    um: "m" as const,
    vendita: p.prezzi[i],
    note: `${POSTILLA_INTERVENTO}${p.soloBianco ? " Disponibile in magazzino solo bianco, altre colorazioni consegna in 15 giorni lavorativi." : ""}`,
  })));
}

const KIT_ACCESSORI: [string, string, number][] = [
  ["04", "KIT accessori plastica 04", 23.85],
  ["08", "KIT accessori plastica 08", 23.85],
  ["APCENT", "KIT accessori plastica apertura centrale", 41.19],
  ["BILAT", "KIT accessori plastica bilaterale", 36.05],
  ["SG", "KIT accessori plastica SG", 25.43],
];

function altri(): RicambioPlisse[] {
  const v = (codice: string, descrizione: string, descrizioneEstesa: string, cartella: CartellaPlisse, um: "m" | "pz", vendita: number, note = POSTILLA_INTERVENTO): RicambioPlisse => ({ codice: cod(codice), descrizione, descrizioneEstesa, cartella, um, vendita, note });
  return [
    ...KIT_ACCESSORI.map(([c, d, p]) => v(`KA-${c}`, d, "Kit di accessori in plastica di ricambio per zanzariera plissettata.", "Kit accessori", "pz", p)),
    v("PORTACAL", "Profilo portacalamita (barra 6 mt)", "Profilo portacalamita per la chiusura della zanzariera plissettata. Prezzo al metro lineare.", "Altri ricambi", "m", 3.61),
    v("CALAM", "Calamita in rotolo (200 mt)", "Calamita in rotolo per la chiusura della zanzariera plissettata. Prezzo al metro lineare.", "Altri ricambi", "m", 1.32),
    v("BIAALTA", "Biadesivo per guida alta (rotolo 66 mt)", "Biadesivo per fissare la guida alta. Prezzo al metro lineare.", "Altri ricambi", "m", 0.48),
    v("BIABASSA", "Biadesivo per guida bassa (rotolo 55 mt)", "Biadesivo per fissare la guida bassa. Prezzo al metro lineare.", "Altri ricambi", "m", 0.8),
    v("SPAZZ", "Spazzolino in rotolo (600 mt)", "Spazzolino antinsetto in rotolo. Prezzo al metro lineare.", "Altri ricambi", "m", 0.77),
    v("MANIGLIA", "Maniglia di ricambio", "Maniglia di ricambio per zanzariera plissettata.", "Altri ricambi", "pz", 1.46),
    v("ASTINA", "Astina di movimentazione per SG", "Astina di movimentazione di ricambio per la zanzariera plissettata SG.", "Altri ricambi", "pz", 10.4),
    v("FRANGI-PROF", "Frangivento — profilo in alluminio anodizzato", "Profilo in alluminio anodizzato per il frangivento. Prezzo al metro lineare.", "Frangivento", "m", 1.5),
    v("FRANGI-TAPPO", "Frangivento — tappo finale", "Tappo finale per il frangivento.", "Frangivento", "pz", 0.54),
    v("FRANGI-CENTR", "Frangivento — accessorio centrale", "Accessorio centrale per il frangivento.", "Frangivento", "pz", 0.54),
    v("INTERVENTO", "Costo intervento di manutenzione zanzariera plissé", "Intervento di manutenzione e sostituzione di rete, fili e componenti della zanzariera plissettata.", "Intervento", "pz", COSTO_INTERVENTO, "Voce da aggiungere ai ricambi del listino «Cambio rete e accessori»: 80 €, modificabile nella riga dell'offerta con «modifica»."),
  ];
}

export const RICAMBI_PLISSE: RicambioPlisse[] = [...profili(), ...altri()];
