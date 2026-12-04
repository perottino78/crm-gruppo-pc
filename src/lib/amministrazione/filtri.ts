// Filtri condivisi fra pagine e esportazioni Excel
import type { Prisma } from "@prisma/client";

const GIORNO = 86400000;

export type ParametriScadenze = { tipo?: string; periodo?: string; stato?: string; q?: string; ordine?: string };

export function oggiUtc(): Date {
  const o = new Date();
  return new Date(Date.UTC(o.getUTCFullYear(), o.getUTCMonth(), o.getUTCDate()));
}

export function whereScadenze(p: ParametriScadenze): Prisma.ScadenzaWhereInput {
  const oggi = oggiUtc();
  const w: Prisma.ScadenzaWhereInput = {};
  if (p.tipo === "INCASSO" || p.tipo === "PAGAMENTO") w.tipo = p.tipo;
  const stato = p.stato ?? "aperte";
  if (stato === "aperte") w.stato = { in: ["APERTA", "PARZIALE"] };
  else if (stato === "pagate") w.stato = "PAGATA";
  else if (stato === "annullate") w.stato = "ANNULLATA";
  else if (stato.startsWith("bc:")) w.statoEtichetta = stato.slice(3);
  const periodo = p.periodo ?? "tutte";
  const tra = (da: Date, a: Date) => ({ gte: da, lt: a });
  if (periodo === "scadute") w.dataScadenza = { lt: oggi };
  else if (periodo === "oggi") w.dataScadenza = { lt: new Date(oggi.getTime() + GIORNO) };
  else if (periodo === "settimana") w.dataScadenza = tra(oggi, new Date(oggi.getTime() + 7 * GIORNO));
  else if (periodo === "mese") w.dataScadenza = tra(new Date(Date.UTC(oggi.getUTCFullYear(), oggi.getUTCMonth(), 1)), new Date(Date.UTC(oggi.getUTCFullYear(), oggi.getUTCMonth() + 1, 1)));
  else if (periodo === "30") w.dataScadenza = { lt: new Date(oggi.getTime() + 30 * GIORNO) };
  else if (periodo === "90") w.dataScadenza = { lt: new Date(oggi.getTime() + 90 * GIORNO) };
  else if (periodo === "senza-data") w.dataScadenza = null;
  if (p.q?.trim()) {
    const q = p.q.trim();
    w.OR = [
      { controparte: { contains: q, mode: "insensitive" } },
      { descrizione: { contains: q, mode: "insensitive" } },
      { numeroDocumento: { contains: q, mode: "insensitive" } },
      { note: { contains: q, mode: "insensitive" } },
    ];
  }
  return w;
}

export type ParametriMovimenti = {
  conto?: string; mese?: string; stato?: string; verso?: string; q?: string;
  // filtri come in BConsole (Debora): periodo dal/al, anagrafica, importo, movimenti senza documenti
  dal?: string; al?: string; ana?: string; importo?: string; doc?: string;
};

const giornoIso = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00Z`) : null);
const numero = (v?: string) => {
  if (!v?.trim()) return null;
  const n = Number(v.trim().replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return isFinite(n) && n !== 0 ? Math.abs(n) : null;
};

export function whereMovimenti(p: ParametriMovimenti): Prisma.MovimentoFinanziarioWhereInput {
  const w: Prisma.MovimentoFinanziarioWhereInput = {};
  const e: Prisma.MovimentoFinanziarioWhereInput[] = [];
  if (p.conto) w.contoId = p.conto;
  if (p.stato && ["DA_ABBINARE", "ABBINATO", "REGISTRATO"].includes(p.stato)) w.stato = p.stato;
  if (p.verso === "entrate") w.importo = { gt: 0 };
  if (p.verso === "uscite") w.importo = { lt: 0 };
  const dal = giornoIso(p.dal), al = giornoIso(p.al);
  if (dal || al) {
    w.data = { ...(dal ? { gte: dal } : {}), ...(al ? { lt: new Date(al.getTime() + GIORNO) } : {}) };
  } else if (p.mese && /^\d{4}-\d{2}$/.test(p.mese)) {
    const [a, m] = p.mese.split("-").map(Number);
    w.data = { gte: new Date(Date.UTC(a, m - 1, 1)), lt: new Date(Date.UTC(a, m, 1)) };
  }
  const imp = numero(p.importo);
  if (imp) e.push({ OR: [{ importo: { gte: imp - 0.005, lte: imp + 0.005 } }, { importo: { gte: -imp - 0.005, lte: -imp + 0.005 } }] });
  if (p.doc === "senza") e.push({ abbinamenti: { none: {} } });
  if (p.doc === "con") e.push({ abbinamenti: { some: {} } });
  if (p.ana?.trim()) {
    const a = p.ana.trim();
    e.push({ OR: [
      { abbinamenti: { some: { scadenza: { controparte: { contains: a, mode: "insensitive" } } } } },
      { note: { contains: a, mode: "insensitive" } },
      { descrizione: { contains: a, mode: "insensitive" } },
    ] });
  }
  if (p.q?.trim()) {
    const q = p.q.trim();
    const n = Number(q.replace(/\./g, "").replace(",", "."));
    e.push({ OR: [
      { descrizione: { contains: q, mode: "insensitive" } },
      { categoria: { contains: q, mode: "insensitive" } },
      { note: { contains: q, mode: "insensitive" } },
      ...(isFinite(n) && n !== 0 ? [{ importo: n }, { importo: -n }] : []),
    ] });
  }
  if (e.length) w.AND = e;
  return w;
}
