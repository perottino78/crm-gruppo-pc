// Alzanti scorrevoli PVC, PVC-alluminio e alluminio (Ugo 10/12/2026): si caricano da soli la prima volta dopo una nuova versione
// (apertura di un'offerta, listino della pratica), come Fenix. Solo voci mancanti: mai prezzi già presenti (possono essere stati aumentati),
// mai cancellazioni. La rotta api/admin/seed-alzanti (GET prova, POST) fa lo stesso a richiesta e con ?riallinea=1 riporta i prezzi ai file.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import prodottiData from "../../../prisma/seed-data/alzanti_prodotti.json";
import { FOTO_ALZANTE_VECCHIE, fotoAlzante, SCONTO_ACQUISTO_ALZANTI, TIPOLOGIE_ALZANTI, VERSIONE_ALZANTI, descrizioneAlzante, eAlzante, optionalAlzanti } from "./alzanti";

const CHIAVE = "alzanti_versione";
type Riga = { tipologia: string; colore: string; larghezzaMm: number; altezzaMm: number; prezzoBase: number };
const kP = (p: { tipologia: string; colore: string; larghezzaMm: number; altezzaMm: number }) => `${p.tipologia}|${p.colore}|${p.larghezzaMm}|${p.altezzaMm}`;
const kO = (o: { categoria: string; nome: string; listino: string | null }) => `${o.listino ?? ""}|${o.categoria}|${o.nome}`;

/** `riallinea` = aggiorna anche prezzi e valori già presenti (solo dalla rotta seed); altrimenti crea soltanto ciò che manca. */
export async function caricaAlzanti(opzioni: { prova?: boolean; riallinea?: boolean } = {}) {
  const { prova = false, riallinea = false } = opzioni;
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return null;
  const righe = prodottiData as Riga[];
  const st = { prodottiCreati: 0, prodottiAggiornati: 0, modelliCreati: 0, optCreati: 0, optAggiornati: 0 };

  // in Prisma «startsWith» diventa LIKE e «_» vale qualsiasi carattere: ricontrollo il prefisso in JS
  const esistenti = (await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "ALZ" } } })).filter((p) => eAlzante(p.tipologia));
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

  const modelliEsistenti = new Set(
    (await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "ALZ" } }, select: { tipologia: true } })).map((m) => m.tipologia),
  );
  const modelliNuovi = Object.keys(TIPOLOGIE_ALZANTI).filter((t) => !modelliEsistenti.has(t));
  st.modelliCreati = modelliNuovi.length;
  if (!prova && modelliNuovi.length) {
    await prisma.modelloProdotto.createMany({
      data: modelliNuovi.map((tipologia) => ({
        brandId: brand.id, tipologia, famiglia: "INDOOR", gruppo: "SERRAMENTI", descrizioneTecnica: descrizioneAlzante(tipologia),
        immagineUrl: fotoAlzante(tipologia), modalitaCalcolo: "GRIGLIA", parametriCalcolo: {}, scontoAcquisto: SCONTO_ACQUISTO_ALZANTI,
      })),
      skipDuplicates: true,
    });
  }

  // disegni nuovi al posto della foto di serie della prima versione
  const daRidisegnare = await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "ALZ" }, immagineUrl: { in: FOTO_ALZANTE_VECCHIE } }, select: { id: true, tipologia: true } });
  const immaginiCambiate = daRidisegnare.filter((m) => eAlzante(m.tipologia));
  if (!prova) for (const m of immaginiCambiate) await prisma.modelloProdotto.update({ where: { id: m.id }, data: { immagineUrl: fotoAlzante(m.tipologia) } });

  const opt = optionalAlzanti();
  const optEsistenti = (await prisma.optional.findMany({ where: { brandId: brand.id, listino: { startsWith: "ALZANTI" } } })).filter((o) => (o.listino ?? "").startsWith("ALZANTI"));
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

  if (!prova && (st.prodottiCreati || st.prodottiAggiornati || st.modelliCreati || st.optCreati || st.optAggiornati || immaginiCambiate.length)) svuotaCacheListino();
  return { prova, prodotti: righe.length, tipologie: Object.keys(TIPOLOGIE_ALZANTI).length, optional: opt.length, immaginiCambiate: immaginiCambiate.length, ...st };
}

/** Da chiamare all'apertura dell'offerta e del listino della pratica: lavora solo la prima volta dopo una nuova versione. */
export async function assicuraAlzanti() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_ALZANTI) return null;
  try {
    const r = await caricaAlzanti();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_ALZANTI }, update: { valore: VERSIONE_ALZANTI } });
    return r;
  } catch (e) { console.error("assicuraAlzanti", e); return null; }
}
