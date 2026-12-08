// Carica una volta (per versione) il cambio rete e gli accessori della zanzariera plissé in Articoli › INDOOR › ZANZARIERE_PLISSE › Ricambi plissé › <cartella>.
// Nell'offerta compaiono in «🔧 Ricambi e articoli» entrando in ZANZARIERE_PLISSE, e al rilievo/pratica nella ricerca del materiale.
// Se l'articolo c'è già (stesso codice) completa solo i campi vuoti: mai sopra prezzi o testi cambiati a mano.
import { prisma } from "@/lib/prisma";
import { CARTELLE_PLISSE, CATEGORIA_PLISSE, POSIZIONE_PLISSE, RICAMBI_PLISSE, VERSIONE_PLISSE_RICAMBI } from "./plisse-ricambi";

const CHIAVE = "plisse_ricambi_versione";
const uguali = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

async function cartella(nome: string, padreId: string | null, dati: Record<string, unknown>) {
  const tutte = await prisma.categoriaArticolo.findMany({ where: { padreId }, select: { id: true, nome: true } });
  return tutte.find((x) => uguali(x.nome, nome)) ?? prisma.categoriaArticolo.create({ data: { nome, padreId, ...dati }, select: { id: true, nome: true } });
}

export async function assicuraPlisseRicambi(): Promise<{ creati: number; completati: number }> {
  const fatto = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (fatto?.valore === VERSIONE_PLISSE_RICAMBI) return { creati: 0, completati: 0 };
  try {
    const indoor = await cartella("INDOOR", null, { famiglia: "INDOOR" });
    const gruppo = await cartella(POSIZIONE_PLISSE.gruppoListino, indoor.id, POSIZIONE_PLISSE);
    const madre = await cartella(CATEGORIA_PLISSE, gruppo.id, POSIZIONE_PLISSE);
    const cartelle = new Map<string, string>();
    for (const c of CARTELLE_PLISSE) cartelle.set(c, (await cartella(c, madre.id, POSIZIONE_PLISSE)).id);
    let creati = 0, completati = 0;
    for (const r of RICAMBI_PLISSE) {
      const categoriaId = cartelle.get(r.cartella)!;
      const gia = await prisma.articolo.findUnique({ where: { codice: r.codice } });
      if (!gia) {
        await prisma.articolo.create({ data: { codice: r.codice, descrizione: r.descrizione, descrizioneEstesa: r.descrizioneEstesa, um: r.um, categoriaId, metodoPrezzo: "MANUALE", prezzoVendita: r.vendita, note: r.note, aggiornatoDaNome: "P&C ONE" } });
        creati++;
        continue;
      }
      const dati: Record<string, unknown> = {};
      if (!gia.categoriaId) dati.categoriaId = categoriaId;
      if (!gia.descrizioneEstesa) dati.descrizioneEstesa = r.descrizioneEstesa;
      if (!gia.note) dati.note = r.note;
      if (gia.prezzoVendita == null) { dati.prezzoVendita = r.vendita; dati.metodoPrezzo = "MANUALE"; }
      if (Object.keys(dati).length) { await prisma.articolo.update({ where: { id: gia.id }, data: dati }); completati++; }
    }
    await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, update: { valore: VERSIONE_PLISSE_RICAMBI }, create: { chiave: CHIAVE, valore: VERSIONE_PLISSE_RICAMBI } });
    return { creati, completati };
  } catch (e) { console.error("assicuraPlisseRicambi", e); return { creati: 0, completati: 0 }; }
}
