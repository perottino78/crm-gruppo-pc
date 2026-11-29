// Tende veranda Winter Balkon: carica da sole le voci del listino 2026 che nel database mancano (Ugo 28/11/2026: nell'offerta
// compariva solo «SOLO TELO INVERNALE» e nel listino non c'erano le altre versioni). Solo voci mancanti: mai prezzi già presenti
// (possono essere stati aumentati a mano), mai cancellazioni. Una volta per versione, all'apertura di un'offerta.
import { prisma } from "@/lib/prisma";
import prodottiData from "../../../prisma/seed-data/veranda_prodotti.json";
import modelliData from "../../../prisma/seed-data/veranda_modelli.json";
import optionaliData from "../../../prisma/seed-data/veranda_optional.json";

export const VERSIONE_VERANDA = "2026-11-28";
const CHIAVE = "veranda_versione";
const GRUPPO = "TENDE VERANDA";
type P = { tipologia: string; colore: string; altezzaMm: number; larghezzaMm: number; prezzoBase: number };
type M = { tipologia: string; descrizioneTecnica: string; famiglia: string; gruppo: string; immagineUrl?: string | null };
type O = { categoria: string; nome: string; tipoPrezzo: string; valore: number; unita: string | null; sporgenzaMm: number | null; larghezzaMm: number | null; listino: string | null; note: string | null; gruppiApplicabili: string[] };
const kP = (p: { tipologia: string; colore: string; altezzaMm: number; larghezzaMm: number }) => `${p.tipologia}|${p.colore}|${p.altezzaMm}|${p.larghezzaMm}`;
const kO = (o: { categoria: string; nome: string; listino: string | null }) => `${o.categoria}|${o.nome}|${o.listino ?? ""}`;

/** Crea le voci mancanti; ritorna quante. */
export async function caricaVerandaMancanti() {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const prodotti = prodottiData as P[];
  const tipologie = [...new Set(prodotti.map((p) => p.tipologia))];
  const esistenti = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { tipologia: true, colore: true, altezzaMm: true, larghezzaMm: true } })).map(kP));
  const nuovi = prodotti.filter((p) => !esistenti.has(kP(p)));
  if (nuovi.length) await prisma.prodotto.createMany({ data: nuovi.map((p) => ({ brandId: brand.id, ...p, coefficienteRicarico: 1 })), skipDuplicates: true });
  let modelli = 0;
  for (const m of modelliData as M[]) {
    const e = await prisma.modelloProdotto.findUnique({ where: { brandId_tipologia: { brandId: brand.id, tipologia: m.tipologia } }, select: { id: true } });
    if (e) continue;
    await prisma.modelloProdotto.create({ data: { brandId: brand.id, tipologia: m.tipologia, descrizioneTecnica: m.descrizioneTecnica, famiglia: m.famiglia, gruppo: m.gruppo, immagineUrl: m.immagineUrl ?? null } });
    modelli++;
  }
  const opt = optionaliData as O[];
  const optEsistenti = new Set((await prisma.optional.findMany({ where: { brandId: brand.id, gruppiApplicabili: { has: GRUPPO } }, select: { categoria: true, nome: true, listino: true } })).map(kO));
  const optNuovi = opt.filter((o) => !optEsistenti.has(kO(o)));
  if (optNuovi.length) await prisma.optional.createMany({ data: optNuovi.map((o) => ({ brandId: brand.id, categoria: o.categoria, nome: o.nome, tipoPrezzo: o.tipoPrezzo, valore: o.valore, unita: o.unita, sporgenzaMm: o.sporgenzaMm, larghezzaMm: o.larghezzaMm, listino: o.listino, note: o.note, gruppiApplicabili: o.gruppiApplicabili })), skipDuplicates: true });
  return { prodotti: nuovi.length, modelli, optional: optNuovi.length };
}

/** All'apertura dell'offerta: lavora solo la prima volta dopo una nuova versione. */
export async function assicuraVeranda() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_VERANDA) return null;
  try {
    const r = await caricaVerandaMancanti();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_VERANDA }, update: { valore: VERSIONE_VERANDA } });
    return r;
  } catch (e) { console.error("assicuraVeranda", e); return null; }
}

/** Pergola Panarea: nelle descrizioni già salvate compariva «Zenith» (nome di un altro prodotto, visibile al cliente). Una volta sola. */
export async function assicuraNomePanarea() {
  const CH = "panarea_nome_versione";
  const c = await prisma.configurazione.findUnique({ where: { chiave: CH }, select: { valore: true } });
  if (c?.valore === "1") return 0;
  try {
    const righe = await prisma.modelloProdotto.findMany({ where: { descrizioneTecnica: { contains: "Zenith" } }, select: { id: true, tipologia: true, descrizioneTecnica: true } });
    let n = 0;
    for (const r of righe) {
      if (!r.tipologia.startsWith("PANAREA_") || !r.descrizioneTecnica) continue;
      await prisma.modelloProdotto.update({ where: { id: r.id }, data: { descrizioneTecnica: r.descrizioneTecnica.replace(/Tenda a pergola Zenith/g, "Tenda a pergola Panarea") } });
      n++;
    }
    await prisma.configurazione.upsert({ where: { chiave: CH }, create: { chiave: CH, valore: "1" }, update: { valore: "1" } });
    return n;
  } catch (e) { console.error("assicuraNomePanarea", e); return 0; }
}
