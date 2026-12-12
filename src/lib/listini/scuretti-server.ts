// Scuretto interno in PVC (Ugo 10/12/2026): si carica da solo la prima volta dopo una nuova versione, come gli alzanti.
// Solo voci mancanti: mai prezzi già presenti, mai cancellazioni. La rotta api/admin/seed-scuretti fa lo stesso a richiesta (?riallinea=1 riporta i prezzi al file).
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import prodottiData from "../../../prisma/seed-data/scuretti_prodotti.json";
import { COLORE_SCURETTO_VECCHIO, DESCRIZIONE_SCURETTO, FOTO_SCURETTO, FOTO_SCURETTO_VECCHIE, LISTINO_SCURETTI, PREFISSO_SCURETTI, SCONTO_ACQUISTO_SCURETTI, TIPOLOGIA_SCURETTO, VERSIONE_SCURETTI, optionalScuretti } from "./scuretti";

const CHIAVE = "scuretti_versione";
type Riga = { tipologia: string; colore: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const kP = (p: { tipologia: string; colore: string; larghezzaMm: number; altezzaMm: number }) => `${p.tipologia}|${p.colore}|${p.larghezzaMm}|${p.altezzaMm}`;
const kO = (o: { categoria: string; nome: string; listino: string | null }) => `${o.listino ?? ""}|${o.categoria}|${o.nome}`;

export async function caricaScuretti(opzioni: { prova?: boolean; riallinea?: boolean } = {}) {
  const { prova = false, riallinea = false } = opzioni;
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const righe = prodottiData as Riga[];
  const st = { prodottiCreati: 0, prodottiAggiornati: 0, modelliCreati: 0, optCreati: 0, optAggiornati: 0 };

  const esistenti = (await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "SCURETTO" } } })).filter((p) => p.tipologia.startsWith(PREFISSO_SCURETTI));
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
  if (!prova && nuovi.length) await prisma.prodotto.createMany({ data: nuovi.map((p) => ({ brandId: brand.id, ...p, coefficienteRicarico: 1 })), skipDuplicates: true });

  const modello = await prisma.modelloProdotto.findFirst({ where: { brandId: brand.id, tipologia: TIPOLOGIA_SCURETTO }, select: { id: true } });
  if (!modello) {
    st.modelliCreati = 1;
    if (!prova) {
      await prisma.modelloProdotto.createMany({
        data: [{ brandId: brand.id, tipologia: TIPOLOGIA_SCURETTO, famiglia: "INDOOR", gruppo: "SERRAMENTI", descrizioneTecnica: DESCRIZIONE_SCURETTO, immagineUrl: FOTO_SCURETTO, modalitaCalcolo: "GRIGLIA", parametriCalcolo: {}, scontoAcquisto: SCONTO_ACQUISTO_SCURETTI }],
        skipDuplicates: true,
      });
    }
  }

  // disegno nuovo al posto della foto di serie della prima versione
  const immaginiCambiate = prova ? 0 : (await prisma.modelloProdotto.updateMany({ where: { brandId: brand.id, tipologia: TIPOLOGIA_SCURETTO, immagineUrl: { in: FOTO_SCURETTO_VECCHIE } }, data: { immagineUrl: FOTO_SCURETTO } })).count;

  // la voce «Come il serramento» della prima versione diventa «Bianco in massa» (resta valida nelle offerte che la usano)
  const vecchio = await prisma.optional.findFirst({ where: { brandId: brand.id, listino: LISTINO_SCURETTI, categoria: "Colore", nome: COLORE_SCURETTO_VECCHIO } });
  const biancoGia = await prisma.optional.findFirst({ where: { brandId: brand.id, listino: LISTINO_SCURETTI, categoria: "Colore", nome: "Bianco in massa" } });
  if (vecchio && !biancoGia && !prova) await prisma.optional.update({ where: { id: vecchio.id }, data: { nome: "Bianco in massa" } });

  const opt = optionalScuretti();
  const mappaO = new Map((await prisma.optional.findMany({ where: { brandId: brand.id, listino: LISTINO_SCURETTI } })).map((o) => [kO(o), o]));
  const optNuovi = opt.filter((o) => !mappaO.has(kO(o)));
  st.optCreati = optNuovi.length;
  if (!prova && optNuovi.length) await prisma.optional.createMany({ data: optNuovi.map((o) => ({ brandId: brand.id, ...o, gruppiApplicabili: ["SERRAMENTI"] })) });
  if (riallinea) {
    for (const o of opt) {
      const e = mappaO.get(kO(o));
      if (e && (e.valore !== o.valore || e.tipoPrezzo !== o.tipoPrezzo)) {
        st.optAggiornati++;
        if (!prova) await prisma.optional.update({ where: { id: e.id }, data: { valore: o.valore, tipoPrezzo: o.tipoPrezzo } });
      }
    }
  }

  if (!prova && (st.prodottiCreati || st.prodottiAggiornati || st.modelliCreati || st.optCreati || st.optAggiornati || immaginiCambiate)) svuotaCacheListino();
  return { prova, prodotti: righe.length, optional: opt.length, immaginiCambiate, ...st };
}

export async function assicuraScuretti() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_SCURETTI) return null;
  try {
    const r = await caricaScuretti();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_SCURETTI }, update: { valore: VERSIONE_SCURETTI } });
    return r;
  } catch (e) { console.error("assicuraScuretti", e); return null; }
}
