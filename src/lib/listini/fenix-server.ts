// Serramenti PVC Fenix (Ugo 8/12/2026): si caricano da soli la prima volta dopo una nuova versione (apertura di un'offerta, listino della pratica),
// come i celini e le tende. Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati), mai cancellazioni.
// La rotta api/admin/seed-fenix (GET prova, POST) fa lo stesso a richiesta e può anche riallineare i prezzi alle griglie del fornitore.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import prodottiData from "../../../prisma/seed-data/fenix_prodotti.json";
import { TIPOLOGIE_FENIX, VERSIONE_FENIX, descrizioneFenix, eFenix, optionalFenix } from "./fenix";

const CHIAVE = "fenix_versione";
type Riga = { tipologia: string; colore: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const kP = (p: { tipologia: string; colore: string; larghezzaMm: number; altezzaMm: number }) => `${p.tipologia}|${p.colore}|${p.larghezzaMm}|${p.altezzaMm}`;
const kO = (o: { categoria: string; nome: string; listino: string | null }) => `${o.listino ?? ""}|${o.categoria}|${o.nome}`;

/** `riallinea` = aggiorna anche prezzi e valori già presenti (solo dalla rotta seed); altrimenti crea soltanto ciò che manca. */
export async function caricaFenix(opzioni: { prova?: boolean; riallinea?: boolean } = {}) {
  const { prova = false, riallinea = false } = opzioni;
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const righe = prodottiData as Riga[];
  const st = { prodottiCreati: 0, prodottiAggiornati: 0, modelliCreati: 0, optCreati: 0, optAggiornati: 0 };

  // in Prisma «startsWith» diventa LIKE e «_» vale qualsiasi carattere: ricontrollo il prefisso in JS
  const esistenti = (await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "FENIX" } } })).filter((p) => eFenix(p.tipologia));
  const mappa = new Map(esistenti.map((p) => [kP(p), p]));
  const nuovi: Riga[] = [];
  for (const p of righe) {
    const e = mappa.get(kP(p));
    if (!e) nuovi.push(p);
    else if (riallinea && (e.prezzoBase !== p.prezzoBase || e.coefficienteRicarico !== 1)) {
      st.prodottiAggiornati++;
      if (!prova) await prisma.prodotto.update({ where: { id: e.id }, data: { prezzoBase: p.prezzoBase, coefficienteRicarico: 1 } });
    }
  }
  st.prodottiCreati = nuovi.length;
  if (!prova && nuovi.length) {
    for (let i = 0; i < nuovi.length; i += 1000) {
      await prisma.prodotto.createMany({ data: nuovi.slice(i, i + 1000).map((p) => ({ brandId: brand.id, ...p, coefficienteRicarico: 1 })), skipDuplicates: true });
    }
  }

  const modelliEsistenti = new Set((await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "FENIX" } }, select: { tipologia: true } })).map((m) => m.tipologia));
  // Ugo 9/12/2026: il doppio vetro (Uw 1,2) è zona climatica E, non F: correggo la descrizione dei modelli già creati
  if (!prova) {
    const vecchi = await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "FENIX" }, descrizioneTecnica: { contains: "zona climatica F, vetrocamera doppio" } }, select: { id: true, tipologia: true } });
    for (const m of vecchi.filter((x) => eFenix(x.tipologia))) await prisma.modelloProdotto.update({ where: { id: m.id }, data: { descrizioneTecnica: descrizioneFenix(m.tipologia) } });
    if (vecchi.length) svuotaCacheListino();
  }
  const modelliNuovi = Object.entries(TIPOLOGIE_FENIX).filter(([t]) => !modelliEsistenti.has(t));
  st.modelliCreati = modelliNuovi.length;
  if (!prova && modelliNuovi.length) {
    await prisma.modelloProdotto.createMany({
      data: modelliNuovi.map(([tipologia, t]) => ({
        brandId: brand.id, tipologia, famiglia: "INDOOR", gruppo: "SERRAMENTI", descrizioneTecnica: descrizioneFenix(tipologia),
        immagineUrl: `/immagini/serramenti/${t.foto}`, modalitaCalcolo: "GRIGLIA", parametriCalcolo: {},
      })),
      skipDuplicates: true,
    });
  }

  const opt = optionalFenix();
  const optEsistenti = (await prisma.optional.findMany({ where: { brandId: brand.id, listino: { startsWith: "FENIX" } } })).filter((o) => (o.listino ?? "").startsWith("FENIX"));
  const mappaO = new Map(optEsistenti.map((o) => [kO(o), o]));
  const optNuovi = opt.filter((o) => !mappaO.has(kO(o)));
  st.optCreati = optNuovi.length;
  if (!prova && optNuovi.length) await prisma.optional.createMany({ data: optNuovi.map((o) => ({ brandId: brand.id, ...o, gruppiApplicabili: ["SERRAMENTI"] })) });
  if (riallinea) {
    for (const o of opt) {
      const e = mappaO.get(kO(o));
      if (e && (e.valore !== o.valore || e.tipoPrezzo !== o.tipoPrezzo || e.unita !== o.unita)) {
        st.optAggiornati++;
        if (!prova) await prisma.optional.update({ where: { id: e.id }, data: { valore: o.valore, tipoPrezzo: o.tipoPrezzo, unita: o.unita } });
      }
    }
  }

  if (!prova && (st.prodottiCreati || st.prodottiAggiornati || st.modelliCreati || st.optCreati || st.optAggiornati)) svuotaCacheListino();
  return { prova, prodotti: righe.length, tipologie: Object.keys(TIPOLOGIE_FENIX).length, optional: opt.length, ...st };
}

/** Da chiamare all'apertura dell'offerta e del listino della pratica: lavora solo la prima volta dopo una nuova versione. */
export async function assicuraFenix() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_FENIX) return null;
  try {
    const r = await caricaFenix();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_FENIX }, update: { valore: VERSIONE_FENIX } });
    return r;
  } catch (e) { console.error("assicuraFenix", e); return null; }
}
