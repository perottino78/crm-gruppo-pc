// Parte con il database dei Cataloghi: spostamenti scelti dalla gestione (Configurazione `cataloghi_modifiche`) e PDF caricati a mano.
import { prisma } from "@/lib/prisma";
import { eFamiglia, type CatalogoCaricatoVoce, type Modifiche, type OpzioniElenco } from "./elenco";

const CHIAVE_MODIFICHE = "cataloghi_modifiche";
/** PDF caricati: al massimo 40 MB, a pezzi da 3 MB (limite di 4,5 MB per richiesta di Vercel). */
export const MAX_PDF_CATALOGO = 40 * 1024 * 1024;
export const PEZZO_PDF = 3 * 1024 * 1024;

export async function leggiModifiche(): Promise<Modifiche> {
  const r = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE_MODIFICHE } });
  if (!r) return {};
  try {
    const j = JSON.parse(r.valore) as Modifiche;
    return j && typeof j === "object" ? j : {};
  } catch { return {}; }
}

export async function salvaModifiche(m: Modifiche) {
  // tolgo le voci vuote (nessuno spostamento e non nascoste)
  const pulito: Modifiche = {};
  for (const [k, v] of Object.entries(m)) {
    const voce = { ...(v.famiglia && eFamiglia(v.famiglia) ? { famiglia: v.famiglia } : {}), ...(v.gruppo?.trim() ? { gruppo: v.gruppo.trim() } : {}), ...(v.nascosto ? { nascosto: true } : {}) };
    if (Object.keys(voce).length) pulito[k] = voce;
  }
  await prisma.configurazione.upsert({ where: { chiave: CHIAVE_MODIFICHE }, create: { chiave: CHIAVE_MODIFICHE, valore: JSON.stringify(pulito) }, update: { valore: JSON.stringify(pulito) } });
}

/** Cataloghi caricati e finiti (senza il contenuto dei file: negli elenchi non si leggono mai i PDF). */
export async function cataloghiCaricati(): Promise<CatalogoCaricatoVoce[]> {
  // i caricamenti lasciati a metà da più di un giorno si buttano via
  await prisma.catalogoCaricato.deleteMany({ where: { pronto: false, createdAt: { lt: new Date(Date.now() - 24 * 3600 * 1000) } } }).catch(() => undefined);
  const r = await prisma.catalogoCaricato.findMany({
    where: { pronto: true }, orderBy: { createdAt: "asc" },
    select: { id: true, titolo: true, descrizione: true, famiglia: true, gruppo: true, pagine: true, copertinaMime: true },
  });
  return r.map((c) => ({ id: c.id, titolo: c.titolo, descrizione: c.descrizione, famiglia: c.famiglia, gruppo: c.gruppo, pagine: c.pagine, haCopertina: !!c.copertinaMime }));
}

export async function opzioniElenco(): Promise<OpzioniElenco> {
  const [modifiche, caricati] = await Promise.all([leggiModifiche(), cataloghiCaricati()]);
  return { modifiche, caricati };
}

/** Nome del file da dare al PDF scaricato. */
export const nomePdf = (titolo: string) => `${titolo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "catalogo"}.pdf`;
