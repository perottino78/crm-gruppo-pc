// Tapparelle avvolgibili da listino 2026 (Ugo 16/12/2026): carica da solo, una volta per versione, modelli, prezzi al m², articoli e optional.
// Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati), mai cancellazioni (la pulizia dei vecchi listini è nella rotta admin pulisci-tapparelle).
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { svuotaCacheListino } from "./cache";
import { ARTICOLI_PRACAL, SCONTO_MODELLO_PRACAL, TIPOLOGIE_PRACAL, VERSIONE_PRACAL, descrizionePracal, immagineModelloPracal, optionalPracal, LISTINO_PRACAL } from "./pracal";

const CHIAVE = "pracal_versione";
export const POSIZIONE_PRACAL = { famiglia: "INDOOR", gruppoListino: "TAPPARELLE" };
const uguali = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

async function cartella(nome: string, padreId: string | null, dati: Record<string, unknown>) {
  const tutte = await prisma.categoriaArticolo.findMany({ where: { padreId }, select: { id: true, nome: true } });
  return tutte.find((x) => uguali(x.nome, nome)) ?? prisma.categoriaArticolo.create({ data: { nome, padreId, ...dati }, select: { id: true, nome: true } });
}

async function caricaListino(brandId: string) {
  const esistentiM = new Set((await prisma.modelloProdotto.findMany({ where: { brandId, tipologia: { startsWith: "TAPPARELLE_PRC_" } }, select: { tipologia: true } })).map((m) => m.tipologia));
  const nuoviM = TIPOLOGIE_PRACAL.filter((t) => !esistentiM.has(t.tipologia));
  if (nuoviM.length) {
    await prisma.modelloProdotto.createMany({
      data: nuoviM.map((t) => ({ brandId, tipologia: t.tipologia, famiglia: "INDOOR", gruppo: "TAPPARELLE", descrizioneTecnica: descrizionePracal(t), immagineUrl: immagineModelloPracal(t), modalitaCalcolo: "MQ_CON_MINIMI", parametriCalcolo: { arrotondamentoCm: 5, areaMinimaM2: t.minimoMq }, scontoAcquisto: SCONTO_MODELLO_PRACAL })),
      skipDuplicates: true,
    });
  }
  const esistentiP = new Set((await prisma.prodotto.findMany({ where: { brandId, tipologia: { startsWith: "TAPPARELLE_PRC_" } }, select: { tipologia: true } })).map((p) => p.tipologia));
  const nuoviP = TIPOLOGIE_PRACAL.filter((t) => !esistentiP.has(t.tipologia));
  if (nuoviP.length) {
    await prisma.prodotto.createMany({ data: nuoviP.map((t) => ({ brandId, tipologia: t.tipologia, colore: "TARIFFA AL M²", altezzaMm: 100, larghezzaMm: 100, prezzoBase: t.vendita, coefficienteRicarico: 1 })), skipDuplicates: true });
  }
  return { modelli: nuoviM.length, prodotti: nuoviP.length };
}

async function caricaOptional(brandId: string) {
  const tutti = optionalPracal();
  const chiave = (o: { categoria: string; nome: string }) => `${o.categoria}|${o.nome}`;
  const gia = new Set((await prisma.optional.findMany({ where: { brandId, listino: LISTINO_PRACAL }, select: { categoria: true, nome: true } })).map(chiave));
  const nuovi = tutti.filter((o) => !gia.has(chiave(o)));
  if (nuovi.length) await prisma.optional.createMany({ data: nuovi.map((o) => ({ brandId, ...o, gruppiApplicabili: ["TAPPARELLE"], inProvvigione: true })) });
  return nuovi.length;
}

async function caricaArticoli() {
  const fornitore = await prisma.soggetto.findFirst({ where: { ruoli: { has: "FORNITORE" }, ragioneSociale: { contains: "pracal", mode: "insensitive" } }, select: { id: true } });
  const indoor = await cartella("INDOOR", null, { famiglia: "INDOOR" });
  const gruppo = await cartella(POSIZIONE_PRACAL.gruppoListino, indoor.id, POSIZIONE_PRACAL);
  const cartelle = new Map<string, string>();
  const sezioni = new Map<string, string>();
  const giaCodici = new Set((await prisma.articolo.findMany({ where: { codice: { startsWith: "PRC-" } }, select: { codice: true } })).map((a) => a.codice));
  const righe: Prisma.ArticoloCreateManyInput[] = [];
  for (const a of ARTICOLI_PRACAL) {
    if (giaCodici.has(a.codice)) continue;
    let sId = sezioni.get(a.sezione);
    if (!sId) { sId = (await cartella(a.sezione, gruppo.id, POSIZIONE_PRACAL)).id; sezioni.set(a.sezione, sId); }
    const k = `${a.sezione}|${a.categoria}`;
    let cId = cartelle.get(k);
    if (!cId) { cId = (await cartella(a.categoria, sId, POSIZIONE_PRACAL)).id; cartelle.set(k, cId); }
    righe.push({
      codice: a.codice, codiceFornitore: a.codiceFornitore || null, descrizione: a.descrizione, um: a.um, categoriaId: cId, fornitoreId: fornitore?.id ?? null,
      prezzoListino: a.listino, sconti: "55", costoAcquisto: a.costo, metodoPrezzo: "MANUALE", prezzoVendita: a.vendita, note: a.note || null, aggiornatoDaNome: "P&C ONE",
    });
  }
  if (righe.length) await prisma.articolo.createMany({ data: righe, skipDuplicates: true });
  // Due articoli erano finiti in cartelle dal nome storpiato («Avvuni06kli», «Fernylargg»): quelli già creati si spostano in quella giusta (versione 2026-12-17)
  for (const a of ARTICOLI_PRACAL) {
    if (!["AVVUNI06KLI", "MININNARGSYD"].includes(a.codice)) continue;
    const cId = cartelle.get(`${a.sezione}|${a.categoria}`) ?? (await cartella(a.categoria, (await cartella(a.sezione, gruppo.id, POSIZIONE_PRACAL)).id, POSIZIONE_PRACAL)).id;
    await prisma.articolo.updateMany({ where: { codice: a.codice, NOT: { categoriaId: cId } }, data: { categoriaId: cId } });
  }
  const creati = righe.length;
  return creati;
}

export async function caricaPracal() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const l = await caricaListino(brand.id);
  const optional = await caricaOptional(brand.id);
  const articoli = await caricaArticoli();
  if (l.modelli || l.prodotti || optional) svuotaCacheListino();
  return { ...l, optional, articoli };
}

export async function assicuraPracal() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_PRACAL) return null;
  try {
    const r = await caricaPracal();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_PRACAL }, update: { valore: VERSIONE_PRACAL } });
    return r;
  } catch (e) { console.error("assicuraPracal", e); return null; }
}
