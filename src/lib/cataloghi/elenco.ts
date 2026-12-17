// Cataloghi e schede P&C a portata di mano dei commerciali (Ugo 17/12/2026): tutte le schede tecniche fatte da noi (con logo e dati P&C,
// mai il nome del fornitore) divise per tipo di prodotto, più i cataloghi completi. Modulo puro e testato.
import { tutteLeSchede, type SchedaCliente } from "../preventivi/scheda-cliente";

export type VoceCatalogo = {
  chiave: string;
  titolo: string;
  descrizione: string;
  pdf: string;
  /** anteprima (prima pagina) */
  copertina: string | null;
  pagine: number;
  /** catalogo completo di una famiglia (in evidenza) */
  completo?: boolean;
};
export type GruppoCatalogo = { gruppo: string; icona: string; voci: VoceCatalogo[] };

/** Cataloghi completi (più pagine, fatti da noi con le schede). */
export const CATALOGHI_COMPLETI: (VoceCatalogo & { gruppo: string })[] = [
  {
    gruppo: "Tapparelle", chiave: "CATALOGO_TAPPARELLE", titolo: "Catalogo tapparelle avvolgibili P&C",
    descrizione: "Copertina, indice e le 8 famiglie: Ariel, Zazà, Obliqua, Lupin, Bicolore, Panoramica, Soleil e Vega, con dati tecnici e colori.",
    pdf: "/cataloghi/catalogo-tapparelle/Catalogo-tapparelle-PC.pdf", copertina: "/cataloghi/catalogo-tapparelle/copertina.jpg", pagine: 10, completo: true,
  },
];

const GRUPPI: { gruppo: string; icona: string; chiavi: (c: string) => boolean }[] = [
  { gruppo: "Serramenti", icona: "🪟", chiavi: (c) => /^(OPTIMA|ZENITH|FIDRA|PLASMA30|PLASMAWOOD|FENIX|FENIXTV|LUMENK|ALZANTE_|CELINI)/.test(c) },
  { gruppo: "Pergole", icona: "⛱️", chiavi: (c) => ["LUCILLA", "NUVOLA", "PANAREA", "TEMPRA", "RETRA"].includes(c) },
  { gruppo: "Vetrate", icona: "🔲", chiavi: (c) => ["SCINTILLA", "BRILLANTE", "BOOKPROCAM", "SOLCOPROCAM"].includes(c) },
  { gruppo: "Tapparelle", icona: "🎚️", chiavi: (c) => c.startsWith("TAPPARELLE_") },
  { gruppo: "Tende", icona: "☂️", chiavi: (c) => ["ECLYPSER", "FOXGARDEN", "VERANDA"].includes(c) },
  { gruppo: "Porte e pavimenti", icona: "🚪", chiavi: (c) => ["KOPEN", "PAVGAL"].includes(c) },
];

export const titoloPulito = (nome: string) => nome.replace(/^Scheda tecnica\s+/i, "").replace(/^./, (c) => c.toUpperCase());

function daScheda(s: SchedaCliente): VoceCatalogo {
  return { chiave: s.chiave, titolo: titoloPulito(s.nome), descrizione: s.descrizione, pdf: s.pdf, copertina: s.pagine[0] ?? null, pagine: s.pagine.length };
}

/** Tutti i cataloghi, per gruppo, con i cataloghi completi in testa a ogni gruppo; ricerca facoltativa (tutte le parole, senza accenti). */
export function elencoCataloghi(ricerca = ""): GruppoCatalogo[] {
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const parole = norm(ricerca).split(/\s+/).filter(Boolean);
  const ok = (v: VoceCatalogo) => { const t = norm(`${v.titolo} ${v.descrizione}`); return parole.every((p) => t.includes(p)); };
  const schede = tutteLeSchede();
  const gruppi: GruppoCatalogo[] = GRUPPI.map((g) => ({
    gruppo: g.gruppo, icona: g.icona,
    voci: [...CATALOGHI_COMPLETI.filter((c) => c.gruppo === g.gruppo), ...schede.filter((s) => g.chiavi(s.chiave)).map(daScheda)].filter(ok),
  }));
  const usate = new Set(GRUPPI.flatMap((g) => schede.filter((s) => g.chiavi(s.chiave)).map((s) => s.chiave)));
  const altre = schede.filter((s) => !usate.has(s.chiave)).map(daScheda).filter(ok);
  if (altre.length) gruppi.push({ gruppo: "Altri prodotti", icona: "📦", voci: altre });
  return gruppi.filter((g) => g.voci.length > 0);
}
