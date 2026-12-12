// Coprifili, piatti, angolari, coprigola e alette dei serramenti in PVC, ALLUMINIO e LEGNO dal listino del fornitore dei serramenti
// (Ugo 12/12/2026: «mi servirebbero ancora i coprifili in PVC, legno e alluminio … ognuno nel listino proprio, in PVC abbiamo già qualcosa,
// completiamolo»; «sui coprifili abbiamo solo lo sconto 45% dal fornitore»; ricarico scelto: costo × 2, come i coprifili EXTE e la lattoneria).
//   costo   = listino × 0,55 (sconto 45%)
//   cliente = costo × 2 = listino × 1,10
// PVC e alluminio: prezzo a BARRA INTERA (6 m o 6,5 m, scritta nella variante). Legno: prezzo AL METRO (barre tagliate a misura).
// I PVC stanno nello stesso listino dei coprifili EXTE («PVC — Coprifili e angolari», tendine comuni); alluminio e legno hanno il loro.
// Dati in prisma/seed-data/coprifili_k2.json (colori del listino e prezzi di listino per colore). Modulo puro.
import dati from "../../../prisma/seed-data/coprifili_k2.json";

export const PREFISSO_COPRIFILI_K2 = "COPRIF_K_";
export const SCONTO_FORNITORE_COPRIFILI_K2 = 45;
export const RICARICO_COPRIFILI_K2 = 2;
/** Sul modello: vendita × (1 − 50%) = costo → negli ordini al fornitore il «costo previsto» è il netto. */
export const SCONTO_ACQUISTO_COPRIFILI_K2 = Math.round((1 - 1 / RICARICO_COPRIFILI_K2) * 10000) / 100;
export const VERSIONE_COPRIFILI_K2 = "2026-12-12";

export type MaterialeCoprifiloK2 = "PVC" | "ALLUMINIO" | "LEGNO";
export const SOTTOGRUPPI_COPRIFILI_K2: Record<MaterialeCoprifiloK2, string> = {
  PVC: "PVC — Coprifili e angolari",
  ALLUMINIO: "Alluminio — Coprifili e angolari",
  LEGNO: "Legno — Coprifili",
};
export const IMMAGINE_COPRIFILI_K2 = "/immagini/coprifili/coprifili.webp";
const SIGLA: Record<MaterialeCoprifiloK2, string> = { PVC: "P", ALLUMINIO: "A", LEGNO: "L" };
const IN_MATERIALE: Record<MaterialeCoprifiloK2, string> = { PVC: "in PVC", ALLUMINIO: "in alluminio", LEGNO: "in legno" };

type Dati = { colori: [string, string][]; articoli: { materiale: MaterialeCoprifiloK2; codice: string; nome: string; barraMm: number | null; listino: [number, number][] }[] };
const D = dati as Dati;

/** Nome del colore per il cliente: senza marchi né sigle del fornitore; null = colore senza nome (non si propone). */
export function nomeColoreK2(codice: string, grezzo: string): string | null {
  if (/^C_/.test(grezzo)) return null;
  if (codice === "M01") return "Bianco (PVC in massa)";
  if (codice === "M02") return "Avorio (PVC in massa)";
  const n = grezzo
    .replace(/\bKorus\b/gi, "")
    .replace(/\bWoodec\s+/gi, "effetto legno ")
    .replace(/\bBiancoK\b/g, "Bianco")
    .replace(/\s*\b(Thermo|Termo)-K\b/gi, " (taglio termico)")
    .replace(/\s+/g, " ")
    .trim();
  return `${n.charAt(0).toUpperCase()}${n.slice(1)} (${codice})`;
}

export type ArticoloCoprifiloK2 = {
  tipologia: string;
  materiale: MaterialeCoprifiloK2;
  codice: string;
  nome: string;
  barraMm: number | null; // null = legno, venduto al metro
  /** [nome colore, prezzo di listino] (a barra; al metro per il legno) */
  listino: [string, number][];
};

const sanifica = (c: string) => c.replace(/[^A-Za-z0-9]/g, "");
export const ARTICOLI_COPRIFILI_K2: ArticoloCoprifiloK2[] = D.articoli.map((a) => {
  const visti = new Set<string>();
  const listino: [string, number][] = [];
  for (const [i, v] of a.listino) {
    const [cod, grezzo] = D.colori[i];
    const nome = nomeColoreK2(cod, grezzo);
    if (!nome || visti.has(nome)) continue;
    visti.add(nome);
    listino.push([nome, v]);
  }
  return { tipologia: `${PREFISSO_COPRIFILI_K2}${SIGLA[a.materiale]}_${sanifica(a.codice)}`, materiale: a.materiale, codice: a.codice, nome: a.nome, barraMm: a.barraMm, listino };
});

const perTipologia = new Map(ARTICOLI_COPRIFILI_K2.map((a) => [a.tipologia, a]));
export const articoloCoprifiloK2 = (tipologia: string) => (tipologia.startsWith(PREFISSO_COPRIFILI_K2) ? perTipologia.get(tipologia) ?? null : null);
export const eCoprifiloK2 = (tipologia: string) => tipologia.startsWith(PREFISSO_COPRIFILI_K2);

const r2 = (x: number) => Math.round(x * 100) / 100;
export const costoCoprifiloK2 = (listino: number) => r2(listino * (1 - SCONTO_FORNITORE_COPRIFILI_K2 / 100));
export const prezzoClienteCoprifiloK2 = (listino: number) => r2(costoCoprifiloK2(listino) * RICARICO_COPRIFILI_K2);

const barraTesto = (mm: number) => `barra da ${String(mm / 1000).replace(".", ",")} m`;
export const varianteCoprifiloK2 = (a: ArticoloCoprifiloK2, colore: string) => `${colore} — ${a.barraMm ? barraTesto(a.barraMm) : "al metro"}`;

/** «Piatto 30x2 in PVC (cod. PRF0401T)» */
export const nomeCoprifiloK2 = (a: ArticoloCoprifiloK2) => `${a.nome} ${IN_MATERIALE[a.materiale]} (cod. ${a.codice})`;
export const labelCoprifiloK2 = (tipologia: string) => {
  const a = articoloCoprifiloK2(tipologia);
  return a ? nomeCoprifiloK2(a) : null;
};
export const sottogruppoCoprifiloK2 = (tipologia: string) => {
  const a = articoloCoprifiloK2(tipologia);
  return a ? SOTTOGRUPPI_COPRIFILI_K2[a.materiale] : null;
};

/** Tipo di profilo per la prima tendina: per il PVC gli stessi valori dei coprifili EXTE (così stanno nello stesso elenco). */
export function tipoCoprifiloK2(a: ArticoloCoprifiloK2): { valore: string; label: string } {
  const n = a.nome.toLowerCase();
  if (n.startsWith("piatto")) return { valore: "PIATTI", label: "Coprifili piatti" };
  if (n.startsWith("coprigola")) return { valore: "SCATOLATI_ADESIVI", label: "Scatolati 7 mm adesivi" };
  if (n.startsWith("angolare")) {
    const m = a.nome.match(/(\d+)x(\d+)/);
    return m && m[1] === m[2] ? { valore: "ANGOLARI_UGUALI", label: "Angolari a lati uguali" } : { valore: "ANGOLARI_DIVERSI", label: "Angolari a lati diversi" };
  }
  if (n.startsWith("profilo a u")) return { valore: "PROFILI_U", label: "Profili a U" };
  return { valore: "ALETTE", label: "Alette e coprifili sagomati" };
}

export function assiSelezioneCoprifiliK2(tipologia: string): { modello: { valore: string; label: string }; apertura: { valore: string; label: string } } | null {
  const a = articoloCoprifiloK2(tipologia);
  if (!a) return null;
  const misura = a.nome.replace(/^(Piatto legno|Piatto|Angolare|Coprigola scatolare|Profilo a U -|Aletta interna alluminio da|Aletta riportata|Coprifilo)\s*/i, "").trim() || a.nome;
  const forma = /^Coprifilo/i.test(a.nome) ? "coprifilo " : /^Aletta/i.test(a.nome) ? "aletta " : "";
  return { modello: tipoCoprifiloK2(a), apertura: { valore: a.codice, label: `${forma}${misura} (cod. ${a.codice})` } };
}

export function catalogoCoprifiliK2() {
  const prodotti = ARTICOLI_COPRIFILI_K2.flatMap((a) =>
    a.listino.map(([colore, l]) => ({ tipologia: a.tipologia, colore: varianteCoprifiloK2(a, colore), larghezzaMm: 0, altezzaMm: 0, prezzoBase: prezzoClienteCoprifiloK2(l) })));
  const modelli = ARTICOLI_COPRIFILI_K2.map((a) => ({
    tipologia: a.tipologia,
    codiceFornitore: a.codice,
    sottogruppo: SOTTOGRUPPI_COPRIFILI_K2[a.materiale],
    immagineUrl: IMMAGINE_COPRIFILI_K2,
    descrizioneTecnica: a.barraMm
      ? `${nomeCoprifiloK2(a)}: profilo di finitura per la posa dei serramenti, in ${barraTesto(a.barraMm)}. Si vende a barra intera: il prezzo è per barra. ` +
        `Colori ${a.materiale === "PVC" ? "bianco o avorio in massa, pellicolati in tinta unita ed effetto legno" : "verniciati in tinta, texture ed effetto legno"}.`
      : `${nomeCoprifiloK2(a)}: coprifilo in legno massello per la posa dei serramenti, nelle stesse finiture dei serramenti in legno. Si vende al metro (barre tagliate a misura).`,
  }));
  return { prodotti, modelli };
}

export const GUIDA_COPRIFILI_K2 =
  "Coprifili in PVC e alluminio: prezzo per barra intera (lunghezza scritta nella variante), scrivi quante barre. Coprifili in legno: prezzo al metro, scrivi i metri.";
