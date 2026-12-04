// Moduli di rilievo pronti (versione 2: + legno piallato per vetrate, 20/11/2026) (richiesta di Ugo 20/11/2026: dall'ufficio ordini non trovava i moduli interattivi, perché finché nessuno
// salvava un modello l'ordine diceva «Nessun modello»). Una volta sola si creano i modelli pronti (standard, NEW LIPARI, SEEGLASS)
// che non ci sono ancora per nome; poi restano modificabili o disattivabili in Ordini fornitori › Moduli di rilievo, e non tornano.
import { prisma } from "@/lib/prisma";
import { MODELLI_PRONTI } from "./scheda-produzione";

const CHIAVE = "schede_pronte_versione";
const VERSIONE = "7";
/** Da quale versione esiste ogni modello pronto: si crea solo se è più nuovo di quanto già fatto (un modello tolto a mano non torna). */
const DA_VERSIONE: Record<string, number> = { standard: 1, lipari: 1, seeglass: 1, legno: 2, angolari: 3, serramenti: 4, porte: 5, blindato: 6 };

export async function assicuraModelliPronti(): Promise<number> {
  const fatto = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  const giaFatta = Number(fatto?.valore) || 0;
  if (giaFatta >= Number(VERSIONE)) return 0;
  // versione 7 (Ugo 2/12/2026): il modulo NEW LIPARI è stato rifatto (una scheda per pergola, disegni quotati): si sostituisce l'HTML
  // del modello già salvato con lo stesso nome, senza crearne un altro. Le schede già compilate (Documenti) restano come sono.
  if (giaFatta < 7) {
    const lipari = MODELLI_PRONTI.find((m) => m.chiave === "lipari");
    if (lipari) await prisma.schedaProduzioneModello.updateMany({ where: { nome: { equals: lipari.nome, mode: "insensitive" } }, data: { html: lipari.html } });
  }
  const esistenti = new Set((await prisma.schedaProduzioneModello.findMany({ select: { nome: true } })).map((m) => m.nome.trim().toLowerCase()));
  const nuovi = MODELLI_PRONTI.filter((m) => (DA_VERSIONE[m.chiave] ?? 1) > giaFatta && !esistenti.has(m.nome.trim().toLowerCase()));
  if (nuovi.length) await prisma.schedaProduzioneModello.createMany({ data: nuovi.map((m) => ({ nome: m.nome, html: m.html, creatoDaNome: "P&C ONE (modello pronto)" })) });
  await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, update: { valore: VERSIONE }, create: { chiave: CHIAVE, valore: VERSIONE } });
  return nuovi.length;
}
