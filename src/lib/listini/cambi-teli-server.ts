// Cambi teli e tessuti (Ugo 1/12/2026): carica da solo il listino (modelli, tariffe e optional) la prima volta dopo una nuova versione,
// all'apertura di un'offerta o del listino della pratica. Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati), mai cancellazioni.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { GRUPPO_CAMBI_TELI, LISTINO_CAMBI_TELI, SCONTO_ACQUISTO_CAMBI_TELI, aFormulaCambiTeli, descrizioneCambiTeli, optionalCambiTeli, parametriCambiTeli, prodottiCambiTeli, vociCambiTeli } from "./cambi-teli";

export const VERSIONE_CAMBI_TELI = "2026-12-01";
const CHIAVE = "cambi_teli_versione";

/** Crea le voci mancanti per il marchio P&C; ritorna quante. */
export async function caricaCambiTeli() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const voci = vociCambiTeli();
  const tipologie = voci.map((v) => v.tipologia);
  const prodotti = prodottiCambiTeli();
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { tipologia: true } })).map((p) => p.tipologia));
  const nuoviP = prodotti.filter((p) => !esistentiP.has(p.tipologia));
  if (nuoviP.length) await prisma.prodotto.createMany({ data: nuoviP.map((p) => ({ brandId: brand.id, ...p, coefficienteRicarico: 1 })), skipDuplicates: true });
  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = voci.filter((v) => !esistentiM.has(v.tipologia));
  if (nuoviM.length) {
    await prisma.modelloProdotto.createMany({
      data: nuoviM.map((v) => ({
        brandId: brand.id, tipologia: v.tipologia, famiglia: "OUTDOOR", gruppo: GRUPPO_CAMBI_TELI, descrizioneTecnica: descrizioneCambiTeli(v.tipologia) ?? "",
        immagineUrl: "/immagini/cambi-teli/telo.svg", scontoAcquisto: SCONTO_ACQUISTO_CAMBI_TELI,
        ...(aFormulaCambiTeli(v.voce) ? { modalitaCalcolo: "TELO_PEZZATURA", parametriCalcolo: parametriCambiTeli(v.tipologia) ?? undefined } : {}),
      })),
      skipDuplicates: true,
    });
  }
  const chiave = (o: { categoria: string; nome: string }) => `${o.categoria}|${o.nome}`;
  const esistentiO = new Set((await prisma.optional.findMany({ where: { brandId: brand.id, listino: LISTINO_CAMBI_TELI }, select: { categoria: true, nome: true } })).map(chiave));
  const nuoviO = optionalCambiTeli().filter((o) => !esistentiO.has(chiave(o)));
  if (nuoviO.length) await prisma.optional.createMany({ data: nuoviO.map((o) => ({ brandId: brand.id, ...o, gruppiApplicabili: [] })) });
  // l'elenco degli optional del marchio resta 5 minuti in memoria: senza svuotarlo le voci nuove non comparivano nell'offerta
  if (nuoviP.length || nuoviM.length || nuoviO.length) svuotaCacheListino();
  return { prodotti: nuoviP.length, modelli: nuoviM.length, optional: nuoviO.length };
}

/** Una volta per versione (offerta, listino della pratica). */
export async function assicuraCambiTeli() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_CAMBI_TELI) return null;
  try {
    const r = await caricaCambiTeli();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_CAMBI_TELI }, update: { valore: VERSIONE_CAMBI_TELI } });
    return r;
  } catch (e) { console.error("assicuraCambiTeli", e); return null; }
}
