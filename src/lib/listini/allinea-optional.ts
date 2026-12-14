// Allineamento automatico degli optional dei serramenti (Zenith, Optima 70, Fidra, Plasma 30) dopo una modifica del codice, senza
// dover rilanciare le rotte seed-*: alla prima apertura di un'offerta con la versione nuova crea solo le voci che mancano (mai cambiare
// i prezzi esistenti: possono essere stati aumentati con «Aumenti listini») e toglie dall'offerta le vecchie voci Zenith sostituite.
import { prisma } from "@/lib/prisma";
import { optionalZenith, PREFISSO_ZENITH } from "./zenith";
import { optionalOptima, PREFISSO_OPTIMA } from "./optima";
import { optionalFidra } from "./fidra";
import { optionalPlasma30 } from "./plasma30";
import type { VoceOptional } from "./serramenti-comuni";
import { ACCESSORI_PVC_TOLTI, VETRI_STIMATI_VECCHI } from "./accessori-pvc";

export const VERSIONE_OPTIONAL_SERRAMENTI = "2026-12-14b";
const CHIAVE = "optional_serramenti_versione";
const chiave = (o: { categoria: string; nome: string; listino: string | null }) => `${o.categoria}|${o.nome}|${o.listino ?? ""}`;

/** Vecchi listini Zenith (optional del primo caricamento) sostituiti dai nuovi: non più proposti, restano sulle offerte già fatte. */
const LISTINI_ZENITH_VECCHI = ["ZENITH_PF3A_SOGLIA", "ZENITH_WASISTAS"];
const VECCHIE_ZENITH_PF3A = ["Pellicole fuori standard diverse, un solo lato", "Pellicole fuori standard diverse, due lati diversi"];
/** Voci Zenith della prima versione di oggi da spegnere: lo Zenith 72 ha già il vetro stratificato 3+3 di serie (scheda tecnica). */
const VECCHIE_ZENITH_NOMI = [
  "Vetrocamera doppio basso emissivo con gas argon (di serie)",
  "Vetro stratificato di sicurezza 3+3 lato interno (antinfortunio) (ad anta)",
  "Vetro stratificato di sicurezza 3+3 sui due lati (ad anta)",
];

/** Sovrapprezzi dello stratificato 3+3 creati il 16/11 e poi tolti: lo stratificato è di serie su tutti i serramenti. */
const STRATIFICATO_A_PAGAMENTO = ["Vetro stratificato di sicurezza 3+3 lato interno (antinfortunio) (ad anta)", "Vetro stratificato di sicurezza 3+3 sui due lati (ad anta)"];

/** Brand che ha prodotti con questo prefisso (in Prisma «_» in startsWith vale qualsiasi carattere: si ricontrolla). */
async function brandCon(prefisso: string): Promise<string | null> {
  const p = await prisma.prodotto.findMany({ where: { tipologia: { startsWith: prefisso } }, select: { brandId: true, tipologia: true }, take: 5 });
  return p.find((x) => x.tipologia.startsWith(prefisso))?.brandId ?? null;
}

async function creaMancanti(brandId: string, voci: VoceOptional[], prefissoListino: string, gruppi: string[] = ["SERRAMENTI"]) {
  const esistenti = await prisma.optional.findMany({ where: { brandId, listino: { startsWith: prefissoListino } }, select: { categoria: true, nome: true, listino: true } });
  const ci = new Set(esistenti.map(chiave));
  const nuove = voci.filter((v) => !ci.has(chiave(v)));
  if (nuove.length) await prisma.optional.createMany({ data: nuove.map((v) => ({ brandId, ...v, gruppiApplicabili: gruppi })) });
  return nuove.length;
}

/** Crea le voci nuove e spegne le vecchie Zenith. Restituisce quante voci ha creato e spento. */
export async function allineaOptionalSerramenti() {
  let creati = 0, spenti = 0;
  const zenith = await brandCon(PREFISSO_ZENITH);
  if (zenith) {
    creati += await creaMancanti(zenith, optionalZenith(), "ZENITH");
    spenti += (await prisma.optional.updateMany({
      where: { brandId: zenith, attivo: true, OR: [{ listino: { in: LISTINI_ZENITH_VECCHI } }, { listino: "ZENITH_PF3A", nome: { in: VECCHIE_ZENITH_PF3A } }, { listino: { in: ["ZENITH_DOPPIO", "ZENITH_F", "ZENITH_PF"] }, nome: { in: VECCHIE_ZENITH_NOMI } }] },
      data: { attivo: false },
    })).count;
  }
  spenti += (await prisma.optional.updateMany({
    where: { attivo: true, nome: { in: STRATIFICATO_A_PAGAMENTO }, OR: ["ZENITH", "OPTIMA", "FIDRA", "PLASMA30"].map((p) => ({ listino: { startsWith: p } })) },
    data: { attivo: false },
  })).count;
  // pellicole diverse sui due lati: +25% totale (richiesta di Ugo 17/11/2026). Zenith: +5% oltre al +20% dell'esterno; gli altri listini hanno una voce sola.
  spenti += (await prisma.optional.updateMany({
    where: { categoria: "Colore interno", listino: "ZENITH", nome: { contains: "pellicola diversa da quella esterna" }, valore: { not: 5 } },
    data: { valore: 5 },
  })).count;
  spenti += (await prisma.optional.updateMany({
    where: { categoria: "Colore", nome: { contains: "diverse sui due lati" }, valore: 100, OR: ["OPTIMA", "FIDRA", "PLASMA30"].map((p) => ({ listino: { startsWith: p } })) },
    data: { valore: 25 },
  })).count;
  // Fenix e Zenith: i vetri «stimati» ad anta / a vetro lasciano il posto ai vetri al m² (Ugo 12/12/2026); restano sulle offerte già fatte
  spenti += (await prisma.optional.updateMany({
    where: { attivo: true, categoria: "Vetri", nome: { in: VETRI_STIMATI_VECCHI }, OR: ["FENIX", "ZENITH"].map((p) => ({ listino: { startsWith: p } })) },
    data: { attivo: false },
  })).count;
  // Optima: la vecchia tendina unica «Colore» lascia il posto a colore esterno e interno come lo Zenith (Ugo 14/12/2026)
  spenti += (await prisma.optional.updateMany({ where: { attivo: true, categoria: "Colore", listino: { startsWith: "OPTIMA" } }, data: { attivo: false } })).count;
  // Fenix, Zenith, Lumen K: tolte maniglia passante e contatti antifurto del fornitore (restano maniglia passante 500 € e antifurto 45 €)
  spenti += (await prisma.optional.updateMany({
    where: { attivo: true, nome: { in: ACCESSORI_PVC_TOLTI }, OR: ["FENIX", "ZENITH", "LUMENK"].map((p) => ({ listino: { startsWith: p } })) },
    data: { attivo: false },
  })).count;
  const optima = await brandCon(PREFISSO_OPTIMA);
  if (optima) creati += await creaMancanti(optima, optionalOptima(), "OPTIMA");
  const fidra = await brandCon("FIDRA_");
  if (fidra) creati += await creaMancanti(fidra, optionalFidra(), "FIDRA");
  const plasma = await brandCon("PLASMA30");
  if (plasma) creati += await creaMancanti(plasma, optionalPlasma30(), "PLASMA30");
  // Persiane: forma centinata +60% e trapezio +50% (richiesta di Ugo 18/11/2026)
  for (const [prefisso, listino] of [["PERSIANEBLINDATE_", "PERSIANE_BLINDATE"], ["PERSIANEGOCCIA_", "PERSIANE_GOCCIA"]] as const) {
    const b = await brandCon(prefisso);
    if (b) creati += await creaMancanti(b, optionalFormePersiane(listino), listino, ["PERSIANE"]);
  }
  return { creati, spenti };
}

/** Maggiorazioni di forma per le persiane: percentuale sul prezzo della persiana. */
export function optionalFormePersiane(listino: string): VoceOptional[] {
  return [
    { categoria: "Lavorazione", nome: "Persiana centinata (ad arco) +60%", tipoPrezzo: "PERCENTUALE", valore: 60, unita: null, listino },
    { categoria: "Lavorazione", nome: "Persiana a trapezio +50%", tipoPrezzo: "PERCENTUALE", valore: 50, unita: null, listino },
  ];
}

/** Da chiamare all'apertura dell'offerta: lavora solo la prima volta dopo una nuova versione (una lettura sola le altre volte). */
export async function assicuraOptionalSerramenti() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_OPTIONAL_SERRAMENTI) return null;
  try {
    const r = await allineaOptionalSerramenti();
    await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_OPTIONAL_SERRAMENTI }, update: { valore: VERSIONE_OPTIONAL_SERRAMENTI } });
    return r;
  } catch (e) {
    console.error("assicuraOptionalSerramenti", e);
    return null;
  }
}
