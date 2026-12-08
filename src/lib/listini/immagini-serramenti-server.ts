// Porta nel database le nuove immagini dei serramenti: la prima volta dopo una nuova versione (apertura di un'offerta, listino della pratica)
// cambia l'immagine dei soli modelli che usano ancora un vecchio disegno di serie. Immagini messe a mano o foto non si toccano.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { VERSIONE_IMMAGINI_SERRAMENTI, nuovaImmagineSerramento } from "./immagini-serramenti";

const CHIAVE = "immagini_serramenti_versione";

export async function allineaImmaginiSerramenti() {
  const modelli = await prisma.modelloProdotto.findMany({
    where: { gruppo: "SERRAMENTI", OR: [{ immagineUrl: { startsWith: "/immagini/fidra/" } }, { immagineUrl: { startsWith: "/immagini/zenith/" } }, { immagineUrl: { startsWith: "/immagini/illumia/" } }] },
    select: { id: true, tipologia: true, immagineUrl: true },
  });
  let aggiornati = 0;
  for (const m of modelli) {
    const nuova = nuovaImmagineSerramento(m.immagineUrl, m.tipologia);
    if (!nuova) continue;
    await prisma.modelloProdotto.update({ where: { id: m.id }, data: { immagineUrl: nuova } });
    aggiornati++;
  }
  if (aggiornati) svuotaCacheListino();
  return { aggiornati };
}

export async function assicuraImmaginiSerramenti() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_IMMAGINI_SERRAMENTI) return null;
  try {
    const r = await allineaImmaginiSerramenti();
    await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_IMMAGINI_SERRAMENTI }, update: { valore: VERSIONE_IMMAGINI_SERRAMENTI } });
    return r;
  } catch (e) { console.error("assicuraImmaginiSerramenti", e); return null; }
}
