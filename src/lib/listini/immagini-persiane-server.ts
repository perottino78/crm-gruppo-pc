// Porta nel database i render 3D delle persiane: una volta per versione dà l'immagine ai soli modelli che non ne hanno
// (mai immagini messe a mano). Come le immagini dei serramenti.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { VERSIONE_IMMAGINI_PERSIANE, urlImmaginePersiana } from "./immagini-persiane";

const CHIAVE = "immagini_persiane_versione";

export async function allineaImmaginiPersiane() {
  const modelli = await prisma.modelloProdotto.findMany({
    where: { gruppo: "PERSIANE", OR: [{ immagineUrl: null }, { immagineUrl: "" }] },
    select: { id: true, tipologia: true },
  });
  let aggiornati = 0;
  for (const m of modelli) {
    const url = urlImmaginePersiana(m.tipologia);
    if (!url) continue;
    await prisma.modelloProdotto.update({ where: { id: m.id }, data: { immagineUrl: url } });
    aggiornati++;
  }
  if (aggiornati) svuotaCacheListino();
  return { aggiornati };
}

export async function assicuraImmaginiPersiane() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_IMMAGINI_PERSIANE) return null;
  try {
    const r = await allineaImmaginiPersiane();
    await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_IMMAGINI_PERSIANE }, update: { valore: VERSIONE_IMMAGINI_PERSIANE } });
    return r;
  } catch (e) { console.error("assicuraImmaginiPersiane", e); return null; }
}
