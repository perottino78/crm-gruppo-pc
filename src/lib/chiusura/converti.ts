// Chiusura annuale BConsole: trasforma le righe delle liste di BConsole (così come escono dal file esportato)
// nei formati degli import già esistenti. Parti pure, senza database.
import type { DocumentoBC, RataBC } from "@/lib/amministrazione/bconsole";
import type { DocumentoBCIn } from "@/lib/clienti/documenti-bconsole";
import type { ProgettoIn } from "@/lib/report/progetti";
import type { AnagraficaBConsole } from "@/lib/clienti/bconsole";
import type { MovimentoBC } from "@/lib/amministrazione/primanota-bconsole";

export type RigaBC = Record<string, unknown>;

export const CATEGORIE = [
  ["fornitori", "Fornitori"],
  ["anagrafiche", "Anagrafiche (lead e clienti)"],
  ["fatture", "Fatture di vendita"],
  ["acquisti", "Fatture d'acquisto"],
  ["progetti", "Progetti"],
  ["offerte", "Offerte"],
  ["ordini", "Ordini clienti"],
  ["ddt", "DDT di uscita"],
  ["ordiniFornitori", "Ordini fornitori"],
  ["opportunita", "Opportunità"],
  ["primanota", "Prima nota"],
] as const;
export type Categoria = (typeof CATEGORIE)[number][0];

const testo = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
const numero = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;
const lista = (v: unknown) => (Array.isArray(v) ? (v as RigaBC[]) : []);

/** "30/12/26" o "30/12/2026" → "2026-12-30"; null se non è una data. */
export function dataIso(v: unknown): string | null {
  const m = testo(v).match(/^(\d{2})\/(\d{2})\/(\d{2}|\d{4})$/);
  return m ? `${m[3].length === 2 ? "20" : ""}${m[3]}-${m[2]}-${m[1]}` : null;
}

const marchio = (x: RigaBC) => testo(lista(x.tipologia)[0]?.dsc) || null;
const progetti = (v: unknown) => lista(v).map((p) => testo(p.numero)).filter(Boolean);

export function rate(x: RigaBC): RataBC[] {
  return lista(x.arr_sca).map((r) => ({
    bcId: testo(r.id_rat) || testo(r.idrat),
    descrizione: testo(r.dsc),
    scadenza: dataIso(r.dat_sca),
    importo: numero(r.imp),
    stato: testo(r.sta_dsc),
    pagataIl: dataIso(r.dat_pag),
  })).filter((r) => r.bcId);
}

export function fatturaVendita(x: RigaBC): DocumentoBC {
  return {
    tipo: "VENDITA", bcId: testo(x.id), sigla: testo(x.tipo), numero: testo(x.num), data: dataIso(x.dat) ?? "",
    controparte: testo(x.ragsoc), bcAnagrafica: testo(x.idana) || null,
    imponibile: numero(x.imponibile), iva: numero(x.iva), totale: numero(x.tot),
    riferimento: testo(x.rif) || null, tipologia: marchio(x), progetti: progetti(x.cor_a_prj), rate: rate(x),
    venditore: testo(x.age) || null, progettoDescrizione: testo(x._progettoDescrizione) || null,
  };
}

export function fatturaAcquisto(x: RigaBC): DocumentoBC {
  const id = testo(x.id);
  return {
    tipo: "ACQUISTO", bcId: id, sigla: testo(x.sigla),
    // le spese senza numero del fornitore (banca, pedaggi, abbonamenti) ne prendono uno unico: senza, l'import le scarterebbe
    numero: testo(x.fatforn) || `s.n. BC ${id}`,
    protocollo: testo(x.protocollo) || testo(x.num) || null, data: dataIso(x.dat) ?? "",
    controparte: testo(x.rag), bcAnagrafica: null,
    imponibile: numero(x.imp), iva: numero(x.iva), totale: numero(x.tot),
    riferimento: testo(x.rif) || null, tipologia: marchio(x), progetti: progetti(x.cor_a_prj), rate: rate(x),
  };
}

export function progetto(x: RigaBC): ProgettoIn {
  return {
    id: testo(x.id), numero: testo(x.num), clienteNome: testo(x.ragsoc), descrizione: testo(x.dsc) || null,
    tipologia: marchio(x), capoProgetto: testo(x.cp) || null, stato: testo(x.stato) || null,
    totaleOfferto: numero(x.totaleOfferto), costoAttuale: numero(x.costoAttuale),
    fattureAcquisto: numero(x.fatture_acquisto), costiPersonale: numero(x.costi_personale),
    creatoIl: dataIso(x.creazione),
  };
}

type Tipo = "offerte" | "ordini" | "ddt" | "ordiniFornitori" | "opportunita";

export function documento(categoria: Tipo, x: RigaBC): DocumentoBCIn {
  const comuni = { marchio: marchio(x), idana: testo(x.idana) || null, clienteNome: testo(x.ragsoc) };
  switch (categoria) {
    case "offerte":
      return { ...comuni, id: `OFF|${testo(x.id)}`, tipo: "OFFERTA", numero: testo(x.num), data: dataIso(x.data), tel: testo(x.tel) || null, cell: testo(x.cell) || null,
        email: testo(x.referentemail) || null, agente: testo(x.age) || null, riferimento: testo(x.rif) || null, stato: testo(x.stadesc) || null,
        imponibile: numero(x.imp), progetto: progetti(x.cor_prj)[0] ?? null };
    case "ordini":
      return { ...comuni, id: `ORD|${testo(x.id)}`, tipo: "ORDINE", numero: testo(x.num), data: dataIso(x.dat), email: testo(x.mail_referente) || null,
        agente: testo(x.age) || null, riferimento: testo(x.rif) || null, stato: testo(x.stadesc) || null, imponibile: numero(x.imp), totale: numero(x.totale),
        pagamento: testo(x.pag) || null, offertaRif: testo(x.rif).match(/Rif\.prev\.\s*n\.\s*(\d+\/\d+)/i)?.[1] ?? null, progetto: progetti(x.prjcorrelati)[0] ?? null };
    case "ddt":
      return { ...comuni, id: `DDT|${testo(x.id)}`, tipo: "DDT", numero: testo(x.num), data: dataIso(x.dat), agente: testo(x.age) || null,
        riferimento: [testo(x.causale), testo(x.rif)].filter(Boolean).join(" · ") || null, stato: testo(x.stadesc) || null,
        imponibile: numero(x.imponibile), totale: numero(x.tot) };
    case "ordiniFornitori":
      return { ...comuni, idana: testo(x.idana) || null, id: `ORDF|${testo(x.id)}`, tipo: "ORDINE_FORNITORE", numero: testo(x.num), data: dataIso(x.data),
        riferimento: [testo(x.ana_vendita), testo(x.rif), testo(x.n_conferma_fornitore) && `conferma ${testo(x.n_conferma_fornitore)}`].filter(Boolean).join(" · ") || null,
        stato: [testo(x.dscsta), testo(x.statoFattura)].filter(Boolean).join(" · ") || null, imponibile: numero(x.importo), progetto: progetti(x.cor_prj)[0] ?? null };
    case "opportunita":
      return { ...comuni, id: `OPP|${testo(x.idpvt)}`, tipo: "OPPORTUNITA", numero: testo(x.num_opt_esteso), data: dataIso(x.dat), tel: testo(x.tel) || null, cell: testo(x.cell) || null,
        agente: testo(x.venditore) || null, riferimento: testo(x.rif) || testo(x.dsc_opt) || null, stato: testo(x.stadesc) || null, imponibile: numero(x.imp) };
  }
}

export function anagrafica(x: RigaBC): AnagraficaBConsole {
  return {
    idAna: testo(x.idana), categoria: testo(x.cliente) === "1" ? "Cliente" : testo(x.account) === "1" ? "Account" : "Lead",
    creatoIl: testo(x.inserimento), creatoOra: testo(x.inserimento_time), ragioneSociale: testo(x.ragsoc), referente: testo(x.referente),
    indirizzo: testo(x.indirizzo), cap: testo(x.cap), comune: testo(x.comune), provincia: testo(x.provincia), regione: testo(x.regione), nazione: testo(x.nazione),
    telefono: testo(x.telefono), cellulare: testo(x.cellulare), altroTelefono: testo(x.altro_tel), email: testo(x.email), altraEmail: testo(x.email2), pec: testo(x.pec),
    piva: testo(x.piva), codiceFiscale: testo(x.cf), origine: testo(x.origine), settore: testo(x.settore), stato: testo(x.stato), venditore: testo(x.venditore),
    tag: testo(x.tag).split("\n").map((t) => t.trim()).filter(Boolean), note: testo(x.note) || testo(x.descrizione),
  };
}

/** Riga di prima nota → movimento: entrata positiva, uscita negativa; si abbinano solo fatture (non ordini o provvigioni). */
export function movimento(x: RigaBC): MovimentoBC {
  const tipoDoc = testo(x.tipodocumento);
  const tipo = tipoDoc === "fat" ? "VENDITA" : tipoDoc === "fatfrn" ? "ACQUISTO" : null;
  const coppie = (v: unknown) => (Array.isArray(v) ? (v as unknown[][]) : []);
  return {
    bcId: testo(x.id), data: testo(x.dataPagamento), dataValuta: dataIso(x.dataValuta), banca: testo(x.banca),
    importo: numero(numero(x.impinc) - numero(x.imppag)), descrizione: testo(x.dscpag), note: testo(x.note) || null,
    anagrafica: coppie(x.arrAnagrafiche).map((a) => testo(a[2])).filter(Boolean).join(", ") || null, tipo: testo(x.tipodoc),
    fatture: tipo ? coppie(x.arrFatture).map((f) => ({ bcId: testo(f[0]), numero: testo(f[1]), tipo })) : [],
  };
}
