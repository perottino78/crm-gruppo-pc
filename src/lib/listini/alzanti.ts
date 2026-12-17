// Alzanti scorrevoli (Ugo 10/12/2026: «caricali su ONE, c'è anche una sezione alzanti PVC-alluminio e una in alluminio con le colorazioni»).
// Tre famiglie, una per materiale: PVC (ALZPVC_), PVC-alluminio con cartelline esterne (ALZPVCALU_) e alluminio a taglio termico (ALZALU_).
// Le griglie larghezza × altezza (mm) in prisma/seed-data/alzanti_prodotti.json sono GIÀ PREZZO AL CLIENTE, vetro di serie compreso
// (triplo stratificato 33.1/16/33.1 basso emissivo con gas argon): listino del fornitore × 50% (sconto d'acquisto) × 3,2 (ricarico).
// Verificate sul configuratore del fornitore (10/12/2026): vetro ≈ 294 €/m² di listino; PVC con lo sconto di linea del −4,6% sulla sola griglia;
// PVC-alluminio = PVC + 10% (cartelline); alluminio senza sconto di linea. Le 3 ante del PVC hanno l'area del vetro stimata tra la 2 e la 4 ante.
// Modulo puro: lo usano il caricamento automatico (alzanti-server.ts), la rotta api/admin/seed-alzanti, la pagina dell'offerta e il selettore.

export const PREFISSO_ALZ_PVC = "ALZPVC_";
export const PREFISSO_ALZ_PVCALU = "ALZPVCALU_";
export const PREFISSO_ALZ_ALU = "ALZALU_";
// Legno-alluminio (Ugo 17/12/2026): telaio fisso minimale, legno all'interno e alluminio all'esterno. Griglia del fornitore in
// scripts/listini/alzante_legno_griglia_listino.json, prezzo cliente da scripts/listini/calcola_alzante_legno.py (verificato sul configurator).
export const PREFISSO_ALZ_LEGNO = "ALZLEGNO_";
export const VERSIONE_ALZANTI = "2026-12-17"; // b: disegno per apertura al posto della foto della traslante; c: tipologie di vetro al m²; 2026-12-17: legno-alluminio

/** Ricarico sul costo e sconto d'acquisto che dal prezzo al cliente ridà il costo (listino × 50%). */
export const RICARICO_ALZANTI = 3.2;
export const SCONTO_ACQUISTO_ALZANTI = Math.round((1 - 1 / RICARICO_ALZANTI) * 1e6) / 1e4; // 68,75%

export type MaterialeAlzante = "PVC" | "PVCALU" | "ALU" | "LEGNO";

export const SOTTOGRUPPO_ALZANTI: Record<MaterialeAlzante, string> = {
  PVC: "PVC — Alzante scorrevole",
  PVCALU: "PVC Alluminio — Alzante scorrevole",
  ALU: "Alluminio — Alzante scorrevole",
  LEGNO: "Legno-Alluminio — Alzante scorrevole",
};
const NOME_MATERIALE: Record<MaterialeAlzante, string> = { PVC: "PVC", PVCALU: "PVC-alluminio", ALU: "alluminio", LEGNO: "legno-alluminio" };
const PREFISSO: Record<MaterialeAlzante, string> = { PVC: PREFISSO_ALZ_PVC, PVCALU: PREFISSO_ALZ_PVCALU, ALU: PREFISSO_ALZ_ALU, LEGNO: PREFISSO_ALZ_LEGNO };

/** Materiale dell'alzante, o null se la tipologia non è un alzante. «ALZPVC_» non comprende «ALZPVCALU_». */
export function materialeAlzante(tipologia: string): MaterialeAlzante | null {
  if (tipologia.startsWith(PREFISSO_ALZ_PVCALU)) return "PVCALU";
  if (tipologia.startsWith(PREFISSO_ALZ_PVC)) return "PVC";
  if (tipologia.startsWith(PREFISSO_ALZ_ALU)) return "ALU";
  if (tipologia.startsWith(PREFISSO_ALZ_LEGNO)) return "LEGNO";
  return null;
}
export const eAlzante = (tipologia: string) => materialeAlzante(tipologia) !== null;

type Apertura = { label: string; ante: 2 | 3 | 4; descrizione: string };
const A = (label: string, ante: 2 | 3 | 4, descrizione: string): Apertura => ({ label, ante, descrizione });

const APERTURE_PVC: Record<string, Apertura> = {
  "2A_FISSA": A("1 anta scorrevole + 1 fissa", 2, "Alzante scorrevole a 2 ante: 1 anta scorrevole e 1 fissa, soglia standard"),
  "2A_FISSA_SOGLIA": A("1 anta scorrevole + 1 fissa — soglia ribassata", 2, "Alzante scorrevole a 2 ante: 1 anta scorrevole e 1 fissa, soglia ribassata"),
  "2A_SCORREVOLI": A("2 ante scorrevoli", 2, "Alzante scorrevole a 2 ante, entrambe scorrevoli"),
  "3A": A("2 ante scorrevoli + 1 fissa", 3, "Alzante scorrevole a 3 ante: 2 scorrevoli e 1 fissa, soglia standard"),
  "3A_SOGLIA": A("2 ante scorrevoli + 1 fissa — soglia ribassata", 3, "Alzante scorrevole a 3 ante: 2 scorrevoli e 1 fissa, soglia ribassata"),
  "4A": A("2 ante scorrevoli + 2 fisse", 4, "Alzante scorrevole a 4 ante: 2 centrali scorrevoli e 2 laterali fisse, soglia standard"),
  "4A_SOGLIA": A("2 ante scorrevoli + 2 fisse — soglia ribassata", 4, "Alzante scorrevole a 4 ante: 2 centrali scorrevoli e 2 laterali fisse, soglia ribassata"),
  "4A_SCORREVOLI": A("4 ante scorrevoli", 4, "Alzante scorrevole a 4 ante, tutte scorrevoli"),
};
const APERTURE_ALU: Record<string, Apertura> = {
  "MIN_2A_FISSA_SOGLIA": A("Telaio minimale — 1 anta scorrevole + 1 fissa, soglia ribassata", 2, "Alzante scorrevole a telaio fisso minimale: 1 anta scorrevole e 1 fissa, soglia ribassata"),
  "2A_FISSA": A("1 anta scorrevole + 1 fissa", 2, "Alzante scorrevole a telaio simmetrico: 1 anta scorrevole e 1 fissa, soglia standard"),
  "2A_FISSA_SOGLIA": A("1 anta scorrevole + 1 fissa — soglia ribassata", 2, "Alzante scorrevole a telaio simmetrico: 1 anta scorrevole e 1 fissa, soglia ribassata"),
  "2A_SCORREVOLI": A("2 ante scorrevoli", 2, "Alzante scorrevole a telaio simmetrico, 2 ante scorrevoli, soglia standard"),
  "2A_SCORREVOLI_SOGLIA": A("2 ante scorrevoli — soglia ribassata", 2, "Alzante scorrevole a telaio simmetrico, 2 ante scorrevoli, soglia ribassata"),
};

export type TipologiaAlzante = Apertura & { materiale: MaterialeAlzante; apertura: string };

/** Le 22 tipologie: 8 in PVC, 8 in PVC-alluminio, 5 in alluminio, 1 in legno-alluminio (telaio minimale: l'unica del fornitore). */
export const TIPOLOGIE_ALZANTI: Record<string, TipologiaAlzante> = Object.fromEntries([
  ...(["PVC", "PVCALU"] as const).flatMap((m) => Object.entries(APERTURE_PVC).map(([k, a]) => [`${PREFISSO[m]}${k}`, { ...a, materiale: m, apertura: k }])),
  ...Object.entries(APERTURE_ALU).map(([k, a]) => [`${PREFISSO_ALZ_ALU}${k}`, { ...a, materiale: "ALU" as const, apertura: k }]),
  [`${PREFISSO_ALZ_LEGNO}MIN_2A_FISSA_SOGLIA`, { ...APERTURE_ALU.MIN_2A_FISSA_SOGLIA, materiale: "LEGNO" as const, apertura: "MIN_2A_FISSA_SOGLIA" }],
]);

/** Disegno dell'alzante per materiale e apertura (Ugo 10/12/2026: «cambia immagine»). Il PVC-alluminio ha il suo disegno con la cartellina esterna. */
export function fotoAlzante(tipologia: string): string {
  const t = TIPOLOGIE_ALZANTI[tipologia];
  if (!t) return "/immagini/alzanti/pvc-2a-fissa.svg";
  return `/immagini/alzanti/${t.materiale.toLowerCase()}-${t.apertura.toLowerCase().replace(/_/g, "-")}.svg`;
}
/** Immagini messe dalla prima versione: si sostituiscono, quelle messe a mano no. */
export const FOTO_ALZANTE_VECCHIE = ["/immagini/serramenti/traslante.webp"];

export function labelAlzante(tipologia: string): string | null {
  const t = TIPOLOGIE_ALZANTI[tipologia];
  return t ? `Alzante ${NOME_MATERIALE[t.materiale]} — ${t.label}` : null;
}

/** Le due tendine: numero di ante (o tipo di telaio per l'alluminio minimale) → apertura. */
export function assiAlzante(tipologia: string): { categoria: { valore: string; label: string }; modello: { valore: string; label: string } } | null {
  const t = TIPOLOGIE_ALZANTI[tipologia];
  if (!t) return null;
  const minimale = t.apertura.startsWith("MIN_");
  const categoria = minimale ? { valore: "MINIMALE", label: "Telaio minimale (2 ante)" } : { valore: `${t.ante}A`, label: `${t.ante} ante` };
  return { categoria, modello: { valore: t.apertura, label: t.label } };
}

/** Listini degli optional: «ALZANTI» comune + colori del materiale. */
export function listiniAlzanti(tipologia: string): string[] {
  const m = materialeAlzante(tipologia);
  return m ? ["ALZANTI", `ALZANTI_${m}`] : [];
}

export const GUIDA_ALZANTI =
  "Prezzo al cliente dalla griglia (misura uguale o subito superiore), vetro triplo stratificato basso emissivo con gas argon già compreso. " +
  "Colori a percentuale sul prezzo. Altri vetri (tendina Vetri): prezzo al m² di vetro, calcolato in automatico sulla misura e sui pezzi della riga. Misure fuori griglia: chiedere fattibilità tecnica.";

export function descrizioneAlzante(tipologia: string): string {
  const t = TIPOLOGIE_ALZANTI[tipologia];
  if (!t) return "";
  const mat =
    t.materiale === "PVC" ? "in PVC" : t.materiale === "PVCALU" ? "in PVC con cartelline esterne in alluminio" : t.materiale === "LEGNO" ? "in legno-alluminio (legno all'interno, alluminio a taglio termico all'esterno)" : "in alluminio a taglio termico";
  return `${t.descrizione}, ${mat}. Prezzo al cliente con vetro triplo stratificato basso emissivo e gas argon compreso.`;
}

export type OptionalAlzante = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };

/**
 * Vetri (Ugo 10/12/2026: «tipologia di vetro e cambio per misura»).
 * Il vetro di serie 33.1/16/33.1 basso emissivo argon è già nel prezzo; gli altri si pagano
 * per la differenza di listino al m² × m² di vetro dell'alzante, come fa il configuratore del fornitore
 * (ogni lastra conta almeno 0,5 m²). Prezzo cliente = differenza × 0,5 × 3,2.
 */
export const UNITA_VETRO_ALZANTE = "m² vetro";
export const LISTINO_VETRO_SERIE = 286.35;
// [nome P&C, listino €/m² del fornitore]
export const VETRI_ALZANTI: [string, number][] = [
  ["Doppia lastra stratificata 44.2/12/44.2 basso emissivo (antisfondamento maggiorato)", 354.09],
  ["33.1/16/33.1 controllo solare (selettivo)", 286.35],
  ["33.1/16/33.1 alta selettività", 301.32],
  ["33.1/16/33.1 alta selettività, satinato", 362.08],
  ["33.1/16/33.1 controllo solare, satinato", 350.16],
  ["33.1/16/33.1 satinato basso emissivo", 360.27],
  ["33.1/16/33.1 acustico basso emissivo", 337.79],
  ["33.1/22/44.2 acustico basso emissivo", 372.08],
  ["33.1/22/44.2 acustico controllo solare", 366.02],
  ["33.1/22/44.2 acustico satinato basso emissivo", 452.94],
  ["44.2/22/33.1 acustico basso emissivo", 367.79],
  ["44.2/20/44.2 acustico basso emissivo", 450.65],
  ["44.2/20/44.2 acustico alta selettività", 449.19],
  ["44.2/20/44.2 alta selettività", 365.67],
  ["44.2/20/44.2 controllo solare", 362.95],
  ["33.4/15/33.1 basso emissivo (sicurezza antieffrazione)", 379.37],
  ["33.4/15/33.1 satinato (sicurezza antieffrazione)", 417.32],
  ["33.4/22/44.2 acustico basso emissivo (sicurezza antieffrazione)", 462.68],
  ["44.6/12/33.1 basso emissivo (sicurezza antieffrazione)", 440.34],
  ["44.6/12/33.1 satinato (sicurezza antieffrazione)", 469.75],
  ["44.6/18/44.2 acustico basso emissivo (sicurezza antieffrazione)", 523.1],
  ["44.2/20/44.2 riflettente, acustico basso emissivo", 501.49],
  ["44.2/22/33.1 riflettente basso emissivo", 427.14],
  ["Triplo vetro 33.1/16/4/16/33.1 basso emissivo extrachiaro", 444.33],
  ["Triplo vetro 33.1/16/4/16/33.1 controllo solare extrachiaro", 444.33],
  ["Triplo vetro 33.1/16/4/16/33.1 basso emissivo, lastra centrale satinata", 497.13],
  ["Triplo vetro 33.1/12/4/10/33.1 controllo solare, lastra centrale satinata", 491.28],
  ["Triplo vetro 44.2/16/4/12/33.1 basso emissivo extrachiaro", 482.27],
  ["Triplo vetro 44.2/16/4/12/33.1 controllo solare extrachiaro", 482.27],
  ["Triplo vetro 44.2/16/4/12/33.1 acustico basso emissivo", 578.39],
  ["Triplo vetro 44.2/16/4/12/33.1 acustico controllo solare", 578.39],
  ["Triplo vetro 44.2/15/4/12/44.2 basso emissivo extrachiaro", 575.02],
  ["Triplo vetro 44.2/15/4/12/44.2 controllo solare extrachiaro", 575.02],
  ["Triplo vetro 44.2/15/4/12/44.2 acustico basso emissivo", 609.69],
  ["Triplo vetro 44.2/15/4/12/44.2 acustico controllo solare", 609.69],
];
export const prezzoVetroAlzanteMq = (listino: number) => Math.round(Math.max(0, listino - LISTINO_VETRO_SERIE) * 0.5 * RICARICO_ALZANTI * 100) / 100;

/**
 * m² di vetro di un alzante, dalle misure delle lastre lette su posizioni reali del configuratore:
 * PVC (anche PVC-alluminio): ogni lastra (L/n − 117) × (H − 168); alluminio simmetrico (L/2 − 68) × (H − 134);
 * alluminio minimale (L/2 − 60) × (H − 18) + (L/2 − 60) × (H − 134); legno-alluminio minimale (L/2 − 68) × (H − 152) + (L/2 − 116) × (H − 152)
 * (lette sul configurator il 17/12/2026). Soglia standard: lastre 29 mm più basse.
 * Ogni lastra conta almeno 0,5 m².
 */
export function areaVetroAlzante(tipologia: string, larghezzaMm: number, altezzaMm: number): number | null {
  const t = TIPOLOGIE_ALZANTI[tipologia];
  if (!t || !(larghezzaMm > 0) || !(altezzaMm > 0)) return null;
  const lastra = (l: number, h: number) => Math.max(0.5, (Math.max(0, l) * Math.max(0, h)) / 1e6);
  const dSoglia = /SOGLIA/.test(t.apertura) ? 0 : 29;
  let a: number;
  if (t.materiale === "LEGNO") a = lastra(larghezzaMm / 2 - 68, altezzaMm - 152) + lastra(larghezzaMm / 2 - 116, altezzaMm - 152);
  else if (t.materiale !== "ALU") a = t.ante * lastra(larghezzaMm / t.ante - 117, altezzaMm - 168 - dSoglia);
  else if (t.apertura.startsWith("MIN_")) a = lastra(larghezzaMm / 2 - 60, altezzaMm - 18) + lastra(larghezzaMm / 2 - 60, altezzaMm - 134);
  else a = 2 * lastra(larghezzaMm / 2 - 68, altezzaMm - 134 - dSoglia);
  return Math.round(a * 1000) / 1000;
}

/** Prezzo al cliente del cambio vetro per UN alzante di quella misura. */
export function prezzoCambioVetro(valoreMq: number, tipologia: string, larghezzaMm: number, altezzaMm: number): { prezzo: number; area: number } | null {
  const area = areaVetroAlzante(tipologia, larghezzaMm, altezzaMm);
  if (area == null) return null;
  return { prezzo: Math.round(valoreMq * area * 100) / 100, area };
}
const o = (listino: string, categoria: string, nome: string, valore: number): OptionalAlzante =>
  ({ categoria, nome, tipoPrezzo: valore ? "PERCENTUALE" : "FISSO", valore, unita: null, listino });

/** Colori del profilo in PVC (interno; nel PVC anche esterno): in massa, pellicole, RAL e finiture effetto legno. */
export const COLORI_PVC: [string, number][] = [
  ["Bianco in massa", 0], ["Avorio in massa", 3],
  ["Pellicola rovere gold", 10], ["Pellicola noce gold", 10], ["Pellicola bianco frassino", 10], ["Pellicola rovere sbiancato", 10],
  ["Pellicola bianco", 10], ["Pellicola miele oak", 10], ["Pellicola coriander oak", 10], ["Pellicola pepe oak", 10], ["Pellicola ginger oak", 10],
  ["Pellicola antracite", 25], ["Pellicola beige", 25], ["Pellicola grigio chiaro liscio", 25], ["Pellicola amaranto oak", 25], ["Pellicola douglas", 25],
  ["Pellicola bianco crema", 25], ["Pellicola verde abete", 25], ["Pellicola grigio argento", 25], ["Pellicola grigio chiaro", 25],
  ["Pellicola rosso vinaccia", 25], ["Pellicola terra di Siena", 25], ["Pellicola gold", 25], ["Pellicola rovere grigio", 25],
  ["Bianco 9016 spazzolato", 5],
  ["Bianco avorio RAL 1013", 25], ["Grigio RAL 7001", 25], ["Grigio antracite RAL 7016", 25], ["Grigio beige RAL 7006", 25], ["Grigio chiaro RAL 7035", 25], ["Marrone RAL 8017", 25],
  ["Bianco RAL 9010", 20],
  ["Effetto legno rovere golden", 30], ["Effetto legno noce", 30], ["Effetto legno rovere naturale", 30], ["Effetto legno tortora spazzolato", 30],
  ["Effetto legno white", 15], ["Effetto legno rovere golden spazzolato", 15], ["Effetto legno noce spazzolato", 15], ["Effetto legno rovere naturale spazzolato", 15],
  ["Effetto legno grey spazzolato", 20], ["Effetto legno frassino bianco 9016", 20],
];

/** Alluminio (profilo intero dell'alzante in alluminio): texture, classici e gotici compresi; effetto legno e sublimati +15%. */
const ALU_COMPRESI = [
  "Bianco 9010 texture", "Grigio 7001 texture", "Avorio 1013 texture", "Marrone 8017 texture", "Marrone 8014 texture", "Nero 9005 texture",
  "Grigio antracite 7016 texture", "Verde 6005 texture",
  "Grigio 7001 opaco", "Verde 6005 opaco", "Marrone 8017 opaco", "Grigio alluminio 9006", "Avorio 1013 ruvido", "Bianco 9010 opaco", "RAL a campione",
  "Verde puntinato", "Marrone puntinato", "Grigio titanio puntinato", "Rosso basco puntinato", "Bianco 9010 raggrinzato", "Verde 6005 marezzato",
  "Verde 6005 raggrinzato", "Marrone 8017 raggrinzato", "Grigio alluminio 9006 texture", "Grigio titanio marezzato", "Grigio antracite raggrinzato",
  "Bronzo chiaro", "Anodico sabbia",
];
const ALU_LEGNO = [
  "Rovere gold relief", "Noce gold relief", "Ghisa", "Bianco relief", "Rovere white", "Noce gold", "Noce fiammato", "Noce venato", "Ciliegio scuro",
  "Ciliegio chiaro", "Douglas", "Castagno", "Rovere gold", "Effetto legno sublimato a campione",
];

/** Interno in legno del legno-alluminio: tinte standard comprese, speciali e a campione +10% (configurator del fornitore, 17/12/2026). */
const LEGNO_INTERNO: [string, number][] = [
  ["Frassino bianco RAL 9010 zero gloss", 0], ["Frassino tabacco zero gloss", 0], ["Frassino antracite zero gloss", 0],
  ["Frassino tinto castagno zero gloss", 0], ["Frassino tinto mogano zero gloss", 0], ["Frassino tinto noce scuro zero gloss", 0],
  ["Frassino tinto noce scuro", 0], ["Frassino tinto ciliegio", 0], ["Frassino tinto mogano", 0],
  ["Laccato bianco RAL 9010 poro aperto", 0], ["Laccato bianco RAL 9010 coprente", 0],
  ["Frassino tortora zero gloss", 10], ["Frassino grigio decapè zero gloss", 10], ["Frassino tinto rovere", 10], ["Frassino tinto wengè", 10],
  ["Frassino decapè", 10], ["Frassino tinto castagno", 10], ["Laccato avorio RAL 1013 poro aperto", 10], ["Laccato bianco neve", 10], ["Laccato grigio chiaro", 10],
  ["Tinta legno a campione", 10],
];

/** Esterno in alluminio delle cartelline del PVC-alluminio. */
const PVCALU_ESTERNO: [string, number][] = [
  ["Bianco 9010 texture", 0], ["Avorio 1013 texture", 0], ["Grigio 7001 texture", 0], ["Marrone 8017 texture", 0], ["Bianco 9010 opaco", 0], ["Grigio antracite 7016 texture", 0],
  ["Noce venato", 5], ["Noce gold", 5], ["Ciliegio scuro", 5], ["Rovere gold", 5],
  ["Marrone 8014 texture", 20], ["Nero 9005 texture", 20], ["Verde 6005 texture", 20], ["Altri colori classici, gotici e termoriflettenti (a campione)", 20],
  ["Douglas", 25], ["Altri effetto legno e sublimati (a campione)", 25],
];

export function optionalAlzanti(): OptionalAlzante[] {
  return [
    // PVC: un solo colore del profilo
    ...COLORI_PVC.map(([n, v]) => o("ALZANTI_PVC", "Colore", n, v)),
    // PVC-alluminio: interno in PVC, esterno in alluminio (cartelline)
    ...COLORI_PVC.map(([n, v]) => o("ALZANTI_PVCALU", "Colore interno (PVC)", n, v)),
    ...PVCALU_ESTERNO.map(([n, v]) => o("ALZANTI_PVCALU", "Colore esterno (alluminio)", n, v)),
    // Alluminio: il +15% degli effetto legno/sublimati si paga una volta sola, anche se entrambi i lati sono effetto legno
    ...ALU_COMPRESI.map((n) => o("ALZANTI_ALU", "Colore esterno", n, 0)),
    ...ALU_LEGNO.map((n) => o("ALZANTI_ALU", "Colore esterno", `${n} (effetto legno/sublimato)`, 15)),
    o("ALZANTI_ALU", "Colore interno", "Uguale all'esterno", 0),
    ...ALU_COMPRESI.map((n) => o("ALZANTI_ALU", "Colore interno", n, 0)),
    ...ALU_LEGNO.map((n) => o("ALZANTI_ALU", "Colore interno", `${n} (effetto legno/sublimato, esterno NON effetto legno)`, 15)),
    o("ALZANTI_ALU", "Colore interno", "Effetto legno/sublimato con esterno già effetto legno (il +15% è già nell'esterno)", 0),
    // Legno-alluminio: esterno in alluminio come l'alzante in alluminio (effetto legno e sublimati +15%), interno in legno (tinte speciali +10%)
    ...ALU_COMPRESI.map((n) => o("ALZANTI_LEGNO", "Colore esterno (alluminio)", n, 0)),
    ...ALU_LEGNO.map((n) => o("ALZANTI_LEGNO", "Colore esterno (alluminio)", `${n} (effetto legno/sublimato)`, 15)),
    ...LEGNO_INTERNO.map(([n, v]) => o("ALZANTI_LEGNO", "Colore interno (legno)", n, v)),
    // Vetri: per tutti e tre i materiali, prezzo al m² di vetro calcolato sulla misura della riga
    { categoria: "Vetri", nome: "Di serie: 33.1/16/33.1 basso emissivo con argon", tipoPrezzo: "FISSO", valore: 0, unita: null, listino: "ALZANTI" },
    ...VETRI_ALZANTI.map(([nome, l]): OptionalAlzante => ({ categoria: "Vetri", nome, tipoPrezzo: "FISSO", valore: prezzoVetroAlzanteMq(l), unita: UNITA_VETRO_ALZANTE, listino: "ALZANTI" })),
  ];
}

export const DESCRIZIONE_CLIENTE_ALZANTI =
  "Alzante scorrevole: l'anta si solleva con il maniglione e scorre su carrelli, poi si riabbassa sulle guarnizioni per una tenuta completa. " +
  "Vetrocamera 33.1/16/33.1 stratificata di sicurezza basso emissiva con gas argon (Ug 1,0 W/m²K), soglia standard o ribassata.";

/** Schede tecniche P&C (Ugo 10/12/2026: «prepara anche le schede tecniche per gli alzanti»): una per materiale, allegabili all'offerta. */
export const CATALOGHI_ALZANTI: Record<MaterialeAlzante, { nome: string; url: string }[]> = {
  PVC: [{ nome: "Scheda tecnica alzante scorrevole in PVC", url: "/cataloghi/alzante-pvc/Alzante-pvc-scheda-tecnica.pdf" }],
  PVCALU: [{ nome: "Scheda tecnica alzante scorrevole in PVC-alluminio", url: "/cataloghi/alzante-pvcalu/Alzante-pvcalu-scheda-tecnica.pdf" }],
  ALU: [{ nome: "Scheda tecnica alzante scorrevole in alluminio", url: "/cataloghi/alzante-alu/Alzante-alu-scheda-tecnica.pdf" }],
  LEGNO: [{ nome: "Scheda tecnica alzante scorrevole in legno-alluminio", url: "/cataloghi/alzante-legno/Alzante-legno-alluminio-scheda-tecnica.pdf" }],
};
export const DESCRIZIONE_SCHEDA_ALZANTI: Record<MaterialeAlzante, string> = {
  PVC:
    "Alzante scorrevole in PVC: profili a 5 camere con rinforzi in acciaio, telaio 179 mm, anta 76 mm, Uf 1,4 W/m²K; aria classe 4, acqua 6A-9A, vento C2/B3. " +
    "Carrelli a sfere in acciaio fino a 300 kg per coppia. " + DESCRIZIONE_CLIENTE_ALZANTI.split(": ").slice(1).join(": "),
  PVCALU:
    "Alzante scorrevole in PVC-alluminio: PVC a 5 camere con rinforzi in acciaio all'interno e cartellina in alluminio verniciato all'esterno, telaio 189,5 mm, anta 79 mm, Uf 1,4 W/m²K; aria classe 4, acqua 6A-9A, vento C2/B3. " +
    "Carrelli a sfere in acciaio fino a 300 kg per coppia. " + DESCRIZIONE_CLIENTE_ALZANTI.split(": ").slice(1).join(": "),
  ALU:
    "Alzante scorrevole in alluminio a taglio termico (lega EN AW 6060 T6): telaio 166 mm, anta 74,5 mm, aria classe 4, acqua A4, vento C2, telaio simmetrico o fisso minimale. " +
    DESCRIZIONE_CLIENTE_ALZANTI.split(": ").slice(1).join(": "),
  LEGNO:
    "Alzante scorrevole in legno-alluminio: struttura in alluminio a taglio termico all'esterno e rivestimento in legno di frassino all'interno, telaio fisso minimale con 1 anta scorrevole e 1 fissa, soglia ribassata; " +
    "aria classe 4, acqua 4A, vento C2. " + DESCRIZIONE_CLIENTE_ALZANTI.split(": ").slice(1).join(": "),
};
