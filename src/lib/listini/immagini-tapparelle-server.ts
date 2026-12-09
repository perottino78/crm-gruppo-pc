// Porta nel database i render 3D delle tapparelle: una volta per versione dà l'immagine ai soli modelli che non ne hanno
// (i vecchi .jpg di serie si sostituiscono, mai immagini messe a mano). Come le immagini dei serramenti.
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "./cache";
import { VERSIONE_IMMAGINI_TAPPARELLE, urlImmagineTapparella } from "./immagini-tapparelle";

const CHIAVE = "immagini_tapparelle_versione";

export async function allineaImmaginiTapparelle() {
  const modelli = await prisma.modelloProdotto.findMany({
    where: { gruppo: "TAPPARELLE", OR: [{ immagineUrl: null }, { immagineUrl: "" }, { immagineUrl: { startsWith: "/immagini/tapparelle/" } }] },
    select: { id: true, tipologia: true, immagineUrl: true },
  });
  let aggiornati = 0;
  for (const m of modelli) {
    const url = urlImmagineTapparella(m.tipologia);
    if (!url || m.immagineUrl === url) continue;
    await prisma.modelloProdotto.update({ where: { id: m.id }, data: { immagineUrl: url } });
    aggiornati++;
  }
  if (aggiornati) svuotaCacheListino();
  return { aggiornati };
}

export async function assicuraImmaginiTapparelle() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_IMMAGINI_TAPPARELLE) return null;
  try {
    const r = await allineaImmaginiTapparelle();
    await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_IMMAGINI_TAPPARELLE }, update: { valore: VERSIONE_IMMAGINI_TAPPARELLE } });
    return r;
  } catch (e) { console.error("assicuraImmaginiTapparelle", e); return null; }
}
