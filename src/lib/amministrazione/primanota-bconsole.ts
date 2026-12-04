import { prisma } from "@/lib/prisma";
import { mesiChiusi, ricalcolaMovimento, ricalcolaScadenza } from "@/lib/amministrazione/server";

const cent = (n: number) => Math.round(n * 100) / 100;

// Movimenti della prima nota di BConsole (lista JSON di primanota, preparata in scratchpad) → MovimentoFinanziario.
// Rilanciabile: impronta `BCPN:<id>`; un movimento già in ONE (estratto conto o registrato a mano: stesso conto, stesso
// importo, ±3 giorni) non si duplica, si marca con `[BC PN <id>]`. Le fatture indicate da BConsole si abbinano: la parte
// che l'import della contabilità aveva segnato «Saldata in BConsole» (pagatoManuale) lascia il posto al movimento vero.

export type FatturaPN = { bcId: string; numero: string; tipo: "VENDITA" | "ACQUISTO" };
export type MovimentoBC = {
  bcId: string;
  data: string; // AAAA-MM-GG
  dataValuta?: string | null; // AAAA-MM-GG
  banca: string; // nome della banca in BConsole ("" = senza banca)
  importo: number; // + entrata, − uscita
  descrizione: string;
  note?: string | null;
  anagrafica?: string | null;
  tipo?: string | null; // scarat | spese | provvigioni | ""
  fatture?: FatturaPN[];
};

export type EsitoPN = {
  nuovi: number; riconosciuti: number; giaImportati: number; primaDelSaldo: number; meseChiuso: number; senzaConto: number; scartati: number; nonInEstratto: number;
  esempiNonInEstratto?: string[];
  abbinati: number; fattureNonTrovate: number; avvisi: string[];
  conti?: { nome: string; banca: string | null; tipo: string; saldoDal: string; movimenti2026: number; daBConsole: number }[];
};
export const esitoPNVuoto = (): EsitoPN => ({ nuovi: 0, riconosciuti: 0, giaImportati: 0, primaDelSaldo: 0, meseChiuso: 0, senzaConto: 0, scartati: 0, nonInEstratto: 0, abbinati: 0, fattureNonTrovate: 0, avvisi: [] });

type ContoMin = { id: string; nome: string; banca: string | null; tipo: string };

const norm = (s: string | null | undefined) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Famiglia di una banca dal nome (BConsole o ONE). */
export function famigliaBanca(s: string | null | undefined): string | null {
  const t = norm(s);
  if (/bper/.test(t)) return "BPER";
  if (/cariparma|credit\s*agricole|credite\s*agricole/.test(t)) return "CARIPARMA";
  if (/intesa|sanpaolo/.test(t)) return "INTESA";
  if (/bnl|nazionale del lavoro/.test(t)) return "BNL";
  if (/unicredit/.test(t)) return "UNICREDIT";
  if (/cassa\b|contanti/.test(t)) return "CASSA";
  return null;
}

/** Conto di ONE per la banca di BConsole: stessa famiglia; senza banca → la cassa (se ce n'è una sola). */
export function contoPerBanca(banca: string, conti: ContoMin[]): ContoMin | null {
  if (!banca.trim()) {
    const casse = conti.filter((c) => c.tipo === "CASSA");
    return casse.length === 1 ? casse[0] : null;
  }
  const f = famigliaBanca(banca);
  if (!f) return null;
  const tra = conti.filter((c) => c.tipo !== "CASSA" && c.tipo !== "CARTA" && (famigliaBanca(c.banca) === f || famigliaBanca(c.nome) === f));
  if (tra.length === 1) return tra[0];
  // BConsole è la contabilità di P&C: fra più conti della stessa banca (es. Cariparma P&C e Cariparma W&S) vale quello di P&C
  const pc = tra.filter((c) => /p\s*&\s*c/i.test(c.nome));
  return pc.length === 1 ? pc[0] : null;
}

/** Movimento già in ONE che corrisponde: stesso importo, data entro `giorni`, il più vicino, non già preso. */
export function movimentoCorrispondente(
  m: { data: Date; importo: number },
  candidati: { id: string; data: Date; importo: number }[],
  usati: Set<string>,
  giorni = 3,
): string | null {
  let migliore: { id: string; diff: number } | null = null;
  for (const c of candidati) {
    if (usati.has(c.id) || Math.abs(cent(c.importo) - cent(m.importo)) > 0.004) continue;
    const diff = Math.abs(c.data.getTime() - m.data.getTime()) / 86400000;
    if (diff <= giorni && (!migliore || diff < migliore.diff)) migliore = { id: c.id, diff };
  }
  return migliore?.id ?? null;
}

/**
 * Quanto abbinare a una scadenza e quanto resta segnato «a mano»: il movimento vero prende il posto della parte
 * pagata a mano (saldata in BConsole), senza mai superare l'importo della scadenza.
 */
export function quotaScadenza(s: { importo: number; pagatoManuale: number; ritenuta: number; abbinato: number }, resto: number) {
  const spazio = cent(s.importo - s.ritenuta - s.abbinato);
  const quota = cent(Math.max(0, Math.min(resto, spazio)));
  const pagatoManuale = cent(Math.max(0, Math.min(s.pagatoManuale, spazio - quota)));
  return { quota, pagatoManuale };
}

const data12 = (s: string) => new Date(`${s}T12:00:00Z`);
const tag = (id: string) => `[BC PN ${id}]`;

export async function importaPrimaNotaBC(elenco: MovimentoBC[], prova = false): Promise<EsitoPN> {
  const e = esitoPNVuoto();
  const conti = await prisma.contoFinanziario.findMany({ where: { attivo: true }, select: { id: true, nome: true, banca: true, tipo: true, dataSaldoIniziale: true } });
  const saldoDa = new Map(conti.map((c) => [c.id, c.dataSaldoIniziale]));
  const chiusi = await mesiChiusi();
  const usati = new Set<string>();
  // fin dove arriva l'estratto conto della banca: lì l'estratto fa fede, BConsole aggiunge solo i giorni dopo
  const ultimoEstratto = new Map<string, Date>();
  for (const c of conti) {
    const u = await prisma.movimentoFinanziario.findFirst({ where: { contoId: c.id, origine: { in: ["IMPORT", "FOGLIO"] } }, orderBy: { data: "desc" }, select: { data: true } });
    if (u) ultimoEstratto.set(c.id, u.data);
  }
  const bancheIgnote = new Map<string, number>();

  for (const m of elenco) {
    try {
      if (!m.bcId || !/^\d{4}-\d{2}-\d{2}$/.test(m.data) || !m.importo) { e.scartati++; continue; }
      const impronta = `BCPN:${m.bcId}`;
      const gia = await prisma.movimentoFinanziario.findFirst({ where: { OR: [{ impronta }, { note: { contains: tag(m.bcId) } }] }, select: { id: true } });
      if (gia) { e.giaImportati++; usati.add(gia.id); continue; }
      const conto = contoPerBanca(m.banca, conti);
      if (!conto) { e.senzaConto++; bancheIgnote.set(m.banca || "(senza banca)", (bancheIgnote.get(m.banca || "(senza banca)") ?? 0) + 1); continue; }
      const data = data12(m.data);
      if (data <= saldoDa.get(conto.id)!) { e.primaDelSaldo++; continue; }
      if (chiusi.has(`${Number(m.data.slice(0, 4))}-${Number(m.data.slice(5, 7))}`)) { e.meseChiuso++; continue; }

      // già in ONE (estratto conto o registrato a mano)?
      const candidati = await prisma.movimentoFinanziario.findMany({
        where: { contoId: conto.id, importo: { gte: m.importo - 0.005, lte: m.importo + 0.005 }, data: { gte: new Date(data.getTime() - 4 * 86400000), lte: new Date(data.getTime() + 4 * 86400000) }, OR: [{ note: null }, { NOT: { note: { contains: "[BC PN " } } }] },
        select: { id: true, data: true, importo: true },
      });
      const stessoId = movimentoCorrispondente({ data, importo: m.importo }, candidati, usati);
      let movimentoId: string | null = null;
      if (stessoId) {
        usati.add(stessoId);
        e.riconosciuti++;
        if (prova) continue;
        const esistente = await prisma.movimentoFinanziario.findUniqueOrThrow({ where: { id: stessoId }, select: { note: true, stato: true, abbinamenti: { select: { id: true } } } });
        await prisma.movimentoFinanziario.update({ where: { id: stessoId }, data: { note: [esistente.note, `BConsole: ${m.descrizione}${m.anagrafica ? ` · ${m.anagrafica}` : ""} ${tag(m.bcId)}`].filter(Boolean).join("\n") } });
        if (esistente.stato === "DA_ABBINARE" && !esistente.abbinamenti.length) movimentoId = stessoId;
      } else {
        const fine = ultimoEstratto.get(conto.id);
        if (fine && data.getTime() <= fine.getTime() + 86400000) {
          // il giorno è già coperto dall'estratto conto ma lì il movimento non c'è (importo diverso, data lontana, raggruppato…): non si inventa
          e.nonInEstratto++;
          if (prova && (e.esempiNonInEstratto ??= []).length < 40) e.esempiNonInEstratto.push(`${conto.nome} ${m.data} ${m.importo} ${m.descrizione.slice(0, 60)}${m.anagrafica ? ` · ${m.anagrafica}` : ""}`);
          continue;
        }
        e.nuovi++;
        if (prova) { if (m.fatture?.length) await contaFatture(m, e); continue; }
        const spese = m.tipo === "spese";
        const creato = await prisma.movimentoFinanziario.create({
          data: {
            contoId: conto.id, data, dataValuta: m.dataValuta ? data12(m.dataValuta) : null, importo: cent(m.importo),
            descrizione: (m.descrizione || (spese ? "Spese bancarie" : "Movimento BConsole")).slice(0, 500), origine: "BCONSOLE", impronta,
            stato: spese ? "REGISTRATO" : "DA_ABBINARE", categoria: spese ? "Commissioni e spese bancarie" : null,
            note: [m.anagrafica ? `Chi: ${m.anagrafica}` : "", m.note ?? "", `Da BConsole ${tag(m.bcId)}`].filter(Boolean).join("\n"),
            daConfermare: conto.tipo !== "CASSA", creatoDaNome: "Import BConsole",
          },
        });
        if (!spese) movimentoId = creato.id;
      }
      if (movimentoId && m.fatture?.length) await abbinaFatture(movimentoId, m, e);
    } catch (err) {
      e.scartati++;
      if (e.avvisi.length < 30) e.avvisi.push(`PN ${m.bcId} ${m.data} ${m.importo}: ${(err as Error).message.slice(0, 200)}`);
    }
  }
  if (prova) e.conti = await Promise.all(conti.map(async (c) => ({
    nome: c.nome, banca: c.banca, tipo: c.tipo, saldoDal: c.dataSaldoIniziale.toISOString().slice(0, 10),
    movimenti2026: await prisma.movimentoFinanziario.count({ where: { contoId: c.id, data: { gte: new Date("2026-01-01") } } }),
    daBConsole: elenco.filter((m) => contoPerBanca(m.banca, conti)?.id === c.id).length,
  })));
  for (const [b, n] of bancheIgnote) e.avvisi.push(`Banca BConsole «${b}» senza conto corrispondente in ONE: ${n} movimenti non importati`);
  return e;
}

async function scadenzeDi(f: FatturaPN) {
  const include = { abbinamenti: { select: { importo: true } } } as const;
  if (f.tipo === "VENDITA") {
    const fv = await prisma.fatturaVendita.findFirst({ where: { chiave: `BCV|${f.bcId}` }, select: { id: true } });
    if (!fv) return null;
    return prisma.scadenza.findMany({ where: { fatturaVenditaId: fv.id, tipo: "INCASSO", stato: { not: "ANNULLATA" } }, include, orderBy: { dataScadenza: "asc" } });
  }
  const fa = await prisma.fatturaAcquisto.findFirst({ where: { chiave: `BCA|${f.bcId}` }, select: { id: true } });
  if (!fa) return null;
  return prisma.scadenza.findMany({ where: { chiaveImport: { startsWith: `FA:${fa.id}:` }, tipo: "PAGAMENTO", stato: { not: "ANNULLATA" } }, include, orderBy: { dataScadenza: "asc" } });
}

async function contaFatture(m: MovimentoBC, e: EsitoPN) {
  for (const f of m.fatture ?? []) if (!(await scadenzeDi(f))) e.fattureNonTrovate++;
}

async function abbinaFatture(movimentoId: string, m: MovimentoBC, e: EsitoPN) {
  const tipo = m.importo > 0 ? "INCASSO" : "PAGAMENTO";
  let resto = cent(Math.abs(m.importo));
  const toccate: string[] = [];
  for (const f of m.fatture ?? []) {
    const scadenze = await scadenzeDi(f);
    if (!scadenze) { e.fattureNonTrovate++; continue; }
    for (const s of scadenze) {
      if (resto <= 0.004 || s.tipo !== tipo) continue;
      const abbinato = cent(s.abbinamenti.reduce((t, a) => t + a.importo, 0));
      const { quota, pagatoManuale } = quotaScadenza({ importo: s.importo, pagatoManuale: s.pagatoManuale, ritenuta: s.ritenuta, abbinato }, resto);
      if (quota <= 0.004) continue;
      await prisma.$transaction([
        prisma.abbinamentoScadenza.create({ data: { movimentoId, scadenzaId: s.id, importo: quota, creatoDaNome: "Import BConsole" } }),
        prisma.scadenza.update({ where: { id: s.id }, data: { pagatoManuale } }),
      ]);
      resto = cent(resto - quota);
      toccate.push(s.id);
    }
  }
  for (const id of toccate) await ricalcolaScadenza(id);
  if (toccate.length) { await ricalcolaMovimento(movimentoId); e.abbinati++; }
}
