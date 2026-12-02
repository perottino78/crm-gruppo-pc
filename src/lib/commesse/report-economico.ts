// Report economico di una pratica/progetto (come in BConsole): venduto, costi per voce e margine.
// Stesse fonti della «Scheda costi» della pratica: fasi con costo, costo dell'operatore sui passaggi, materiale e costi manuali.
import { prisma } from "@/lib/prisma";
import { puo, type ConPermessi } from "@/lib/permessi/catalogo";
import { costiMaterialeCommesse } from "@/lib/ordini/server";
import { numeroCommessa } from "@/lib/commesse";

/** Chi vede il report economico: amministratore, chi ha il permesso Report o Amministrazione. */
export function puoVedereReportEconomico(u: ConPermessi | null | undefined): boolean {
  return puo(u, "report") || puo(u, "amministrazione");
}

export type VoceCosto = { data: Date; voce: string; tipo: "Manodopera" | "Materiale" | "Fatture fornitori" | "Altro"; importo: number };
export type ReportEconomico = {
  id: string; numero: string; cliente: string; clienteId: string; brand: string; stato: string; oggetto: string | null;
  vendutoImponibile: number; vendutoIvaInclusa: number; accontoIncassato: number | null;
  voci: VoceCosto[]; perTipo: Record<VoceCosto["tipo"], number>; costiTotali: number; margine: number; marginePerc: number; righeSenzaCosto: number; notaBC: string | null;
};

const cent = (n: number) => Math.round(n * 100) / 100;

export async function reportEconomico(commessaId: string): Promise<ReportEconomico | null> {
  const c = await prisma.commessa.findUnique({
    where: { id: commessaId },
    include: {
      cliente: { select: { id: true, nome: true } }, brand: { select: { nome: true } }, preventivo: { select: { oggetto: true } },
      fasi: { where: { stato: "CHIUSA", costoTotale: { gt: 0 } }, select: { nome: true, assegnatoNome: true, costoTotale: true, chiusaIl: true, createdAt: true } },
      tasks: { where: { costoLavoro: { gt: 0 } }, select: { titolo: true, lavoroDaNome: true, minuti: true, costoLavoro: true, completatoIl: true, createdAt: true } },
      costiManuali: { select: { data: true, descrizione: true, categoria: true, importo: true } },
    },
  });
  if (!c) return null;
  const materiale = (await costiMaterialeCommesse([c.id])).get(c.id) ?? { voci: [], righeSenzaCosto: 0 };
  // Pratica presa da BConsole (Ugo 1/12/2026, «non ci sono i costi d'acquisto»): i costi sono quelli del suo progetto BConsole = le fatture d'acquisto
  // importate con quel numero di progetto; se non ce ne sono, i totali del progetto (`ProgettoBC`).
  const vociBC: VoceCosto[] = [];
  let notaBC: string | null = null;
  if (c.ordineBC) {
    // numero del progetto BConsole: dall'ordine, dalle fatture di vendita agganciate alla pratica, o dall'unico progetto BConsole del cliente
    // presa dal progetto BConsole (senza ordine): il numero del progetto è scritto nella pratica
    const numeri = new Set<string>(c.progettoBC?.trim() ? [c.progettoBC.trim()] : []);
    if (!numeri.size) {
      const ord = await prisma.documentoBC.findMany({ where: { tipo: "ORDINE", numero: c.ordineBC }, select: { progetto: true, clienteId: true, commessaId: true } });
      for (const d of ord) if (d.progetto?.trim() && (d.clienteId === c.clienteId || d.commessaId === c.id || ord.length === 1)) numeri.add(d.progetto.trim());
      const fv = await prisma.fatturaVendita.findMany({ where: { commessaId: c.id, progetto: { not: null } }, select: { progetto: true } });
      for (const f of fv) if (f.progetto?.trim()) numeri.add(f.progetto.trim());
    }
    if (!numeri.size) {
      const nomi = [c.cliente.nome, ...(c.cliente.nome.trim().split(/\s+/).length === 2 ? [c.cliente.nome.trim().split(/\s+/).reverse().join(" ")] : [])];
      const pr = await prisma.progettoBC.findMany({ where: { OR: nomi.map((n) => ({ clienteNome: { equals: n, mode: "insensitive" as const } })) }, select: { numero: true, descrizione: true } });
      if (pr.length === 1) numeri.add(pr[0].numero);
      else if (pr.length > 1) notaBC = `Questo cliente ha ${pr.length} progetti in BConsole (${pr.map((x) => x.numero).join(", ")}) e non so quale sia di questa pratica: il numero del progetto non risulta nell'ordine importato.`;
      else notaBC = "Non trovo il progetto BConsole di questa pratica (nell'ordine importato non c'è il numero del progetto): importa di nuovo gli ordini e i progetti da BConsole.";
    }
    for (const nProg of numeri) {
      const [acq, pbc] = await Promise.all([
        prisma.fatturaAcquisto.findMany({ where: { progetto: nProg, tipoDocumento: { not: "PROFORMA" }, stato: { not: "SOSTITUITA" } }, select: { numero: true, data: true, imponibile: true, fornitoreNome: true } }),
        prisma.progettoBC.findFirst({ where: { numero: nProg }, select: { fattureAcquisto: true, costiPersonale: true, creatoIl: true } }),
      ]);
      for (const f of acq) vociBC.push({ data: f.data, voce: `Fattura d'acquisto ${f.numero}${f.fornitoreNome ? ` · ${f.fornitoreNome}` : ""} (progetto BConsole ${nProg})`, tipo: "Fatture fornitori", importo: f.imponibile });
      if (!acq.length && pbc && pbc.fattureAcquisto > 0) vociBC.push({ data: pbc.creatoIl ?? c.createdAt, voce: `Fatture d'acquisto del progetto BConsole ${nProg} (totale di BConsole)`, tipo: "Fatture fornitori", importo: pbc.fattureAcquisto });
      if (pbc && pbc.costiPersonale > 0) vociBC.push({ data: pbc.creatoIl ?? c.createdAt, voce: `Costi del personale del progetto BConsole ${nProg} (totale di BConsole)`, tipo: "Manodopera", importo: pbc.costiPersonale });
      if (!acq.length && (!pbc || (pbc.fattureAcquisto <= 0 && pbc.costiPersonale <= 0))) notaBC = `Il progetto BConsole ${nProg} non ha costi d'acquisto importati (né fatture né totali): in BConsole ha costi? Se sì, importa di nuovo le fatture d'acquisto.`;
    }
  }
  const voci: VoceCosto[] = [
    ...c.fasi.map((f) => ({ data: f.chiusaIl ?? f.createdAt, voce: `Fase: ${f.nome}${f.assegnatoNome ? ` (${f.assegnatoNome})` : ""}`, tipo: "Manodopera" as const, importo: f.costoTotale })),
    ...c.tasks.map((t) => ({ data: t.completatoIl ?? t.createdAt, voce: `Passaggio: ${t.titolo}${t.lavoroDaNome ? ` (${t.lavoroDaNome})` : ""} · ${t.minuti} min`, tipo: "Manodopera" as const, importo: t.costoLavoro })),
    ...vociBC,
    ...materiale.voci.map((v) => ({ data: v.data, voce: v.voce, tipo: "Materiale" as const, importo: v.importo })),
    ...c.costiManuali.map((m) => ({
      data: m.data, voce: m.descrizione, importo: m.importo,
      tipo: (m.categoria === "ACQUISTO_MATERIALE" ? "Materiale" : m.categoria === "FATTURA_FORNITORE" ? "Fatture fornitori" : "Altro") as VoceCosto["tipo"],
    })),
  ].sort((a, b) => a.data.getTime() - b.data.getTime());
  const perTipo: ReportEconomico["perTipo"] = { Manodopera: 0, Materiale: 0, "Fatture fornitori": 0, Altro: 0 };
  for (const v of voci) perTipo[v.tipo] = cent(perTipo[v.tipo] + v.importo);
  const costiTotali = cent(voci.reduce((t, v) => t + v.importo, 0));
  const margine = cent(c.totaleImponibile - costiTotali);
  return {
    id: c.id, numero: numeroCommessa(c), cliente: c.cliente.nome, clienteId: c.cliente.id, brand: c.brand.nome, stato: c.stato, oggetto: c.preventivo.oggetto,
    vendutoImponibile: c.totaleImponibile, vendutoIvaInclusa: c.totaleVendita, accontoIncassato: c.accontoIncassato ? (c.accontoImportoIncassato ?? null) : null,
    voci, perTipo, costiTotali, margine, marginePerc: c.totaleImponibile > 0 ? cent((margine / c.totaleImponibile) * 100) : 0, righeSenzaCosto: materiale.righeSenzaCosto, notaBC,
  };
}
