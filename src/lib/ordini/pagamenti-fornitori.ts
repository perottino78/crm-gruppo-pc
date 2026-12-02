// Pagamenti ai fornitori fra la conferma dell'ordine e l'arrivo in magazzino (richiesta di Ugo 2/12/2026: «quando Laura conferma l'ordine
// deve passare tutto dall'amministrazione di Debora, che fa i pagamenti parziali e totali per far produrre il fornitore»).
// Ogni ordine ha le sue rate (scadenze PAGAMENTO collegate all'ordine): acconto alla conferma, saldo prima della spedizione, oppure dopo
// la consegna a fattura. Il passaggio «Pagamento fornitori» della pratica si sblocca quando tutti gli ordini sono confermati e le rate da pagare
// prima della spedizione sono pagate, oppure l'ordine è stato fatto proseguire senza pagamento. Modulo puro (test in tests/ordini/pagamenti-fornitori.test.ts).

export type Momento = "ORDINE" | "PRIMA_SPEDIZIONE" | "DOPO_CONSEGNA";
export const MOMENTI: Record<Momento, { nome: string; breve: string; spiega: string }> = {
  ORDINE: { nome: "Acconto alla conferma", breve: "Acconto", spiega: "si paga quando il fornitore conferma, per far partire la produzione" },
  PRIMA_SPEDIZIONE: { nome: "Saldo prima della spedizione", breve: "Saldo prima della spedizione", spiega: "si paga quando il materiale è pronto, prima che lo spediscano" },
  DOPO_CONSEGNA: { nome: "Dopo la consegna (a fattura)", breve: "A fattura", spiega: "si paga dopo l'arrivo, con la fattura (RiBa, bonifico a 30/60 giorni…): non blocca il magazzino" },
};
export const eMomento = (x: unknown): x is Momento => typeof x === "string" && x in MOMENTI;

export type ModelloRate = "ACCONTO_30_70" | "ACCONTO_50_50" | "TUTTO_PRIMA" | "TUTTO_FATTURA";
export const MODELLI_RATE: Record<ModelloRate, { nome: string; spiega: string; parti: { momento: Momento; quota: number }[] }> = {
  ACCONTO_30_70: { nome: "30% acconto + 70% prima della spedizione", spiega: "il caso più comune", parti: [{ momento: "ORDINE", quota: 30 }, { momento: "PRIMA_SPEDIZIONE", quota: 70 }] },
  ACCONTO_50_50: { nome: "50% acconto + 50% prima della spedizione", spiega: "", parti: [{ momento: "ORDINE", quota: 50 }, { momento: "PRIMA_SPEDIZIONE", quota: 50 }] },
  TUTTO_PRIMA: { nome: "Tutto prima della spedizione", spiega: "un solo pagamento quando il materiale è pronto", parti: [{ momento: "PRIMA_SPEDIZIONE", quota: 100 }] },
  TUTTO_FATTURA: { nome: "Tutto a fattura (RiBa, bonifico a scadenza)", spiega: "niente anticipi: il magazzino non aspetta", parti: [{ momento: "DOPO_CONSEGNA", quota: 100 }] },
};
export const eModello = (x: unknown): x is ModelloRate => typeof x === "string" && x in MODELLI_RATE;

const cent = (n: number) => Math.round(n * 100) / 100;

/** Importi delle rate di un modello: l'ultima prende il resto, così la somma è esatta al centesimo. */
export function importiRate(modello: ModelloRate, totale: number): { momento: Momento; quota: number; importo: number }[] {
  const parti = MODELLI_RATE[modello].parti;
  let resto = cent(totale);
  return parti.map((p, i) => {
    const importo = i === parti.length - 1 ? resto : cent((totale * p.quota) / 100);
    resto = cent(resto - importo);
    return { ...p, importo };
  });
}

/** Totale da pagare al fornitore: imponibile confermato (o previsto) più IVA. */
export const totaleConIva = (imponibile: number, ivaPerc: number) => cent(imponibile * (1 + Math.max(0, ivaPerc) / 100));

/** Data proposta per la rata: acconto subito, saldo una settimana prima della consegna confermata, a fattura 30 giorni dopo. */
export function dataProposta(momento: Momento, oggi: Date, consegna: Date | null): Date {
  const giorni = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
  if (momento === "ORDINE") return oggi;
  if (momento === "PRIMA_SPEDIZIONE") return consegna ? new Date(Math.max(oggi.getTime(), giorni(consegna, -7).getTime())) : giorni(oggi, 14);
  return giorni(consegna ?? giorni(oggi, 30), 30);
}

export type StatoPagamento = "DA_CONFERMARE" | "DA_IMPOSTARE" | "DA_PAGARE" | "PAGATO" | "SALTATO";
export const STATI_PAGAMENTO: Record<StatoPagamento, { nome: string; cls: string }> = {
  DA_CONFERMARE: { nome: "Attesa conferma del fornitore", cls: "bg-neutral-100 text-neutral-700" },
  DA_IMPOSTARE: { nome: "Rate da impostare", cls: "bg-amber-100 text-amber-900" },
  DA_PAGARE: { nome: "Da pagare prima della spedizione", cls: "bg-red-100 text-red-800" },
  PAGATO: { nome: "Pagato (o a fattura)", cls: "bg-green-100 text-green-800" },
  SALTATO: { nome: "Prosegue senza pagamento", cls: "bg-violet-100 text-violet-800" },
};

export type RataPerStato = { momento: string | null; importo: number; residuo: number; stato: string };

/** Stato dei pagamenti di un ordine e quanto c'è ancora da pagare prima della spedizione. */
export function statoPagamentoOrdine(o: { stato: string; saltato: boolean }, rate: RataPerStato[]) {
  const attive = rate.filter((r) => r.stato !== "ANNULLATA" && r.stato !== "SOSTITUITA");
  const prima = attive.filter((r) => r.momento !== "DOPO_CONSEGNA");
  const daPagarePrima = cent(prima.reduce((t, r) => t + Math.max(0, r.residuo), 0));
  const totale = cent(attive.reduce((t, r) => t + r.importo, 0));
  const pagato = cent(attive.reduce((t, r) => t + Math.max(0, r.importo - Math.max(0, r.residuo)), 0));
  let stato: StatoPagamento;
  if (o.saltato) stato = "SALTATO";
  else if (o.stato === "INVIATO") stato = "DA_CONFERMARE";
  else if (!attive.length) stato = "DA_IMPOSTARE";
  else stato = daPagarePrima > 0.004 ? "DA_PAGARE" : "PAGATO";
  return { stato, daPagarePrima, totale, pagato };
}

/** Il passaggio dei pagamenti si chiude quando ogni ordine attivo della pratica è pagato (prima della spedizione) o saltato. */
export const pagamentiSbloccati = (stati: StatoPagamento[]) => stati.every((s) => s === "PAGATO" || s === "SALTATO");

/** Ordini che contano per i pagamenti: inviati o confermati, non bozze né annullati. */
export const ordineDaPagare = (stato: string) => !["BOZZA", "ANNULLATO"].includes(stato);

// IVA del fornitore (Ugo 2/12/2026: «alcuni fornitori esteri non hanno l'IVA»). Scelta a mano nella scheda del fornitore,
// altrimenti automatica: P.IVA con un prefisso di paese diverso da IT (es. ESB12345678) o forma societaria estera nel nome → senza IVA.
const FORME_ESTERE = /(?:^|[\s,.])(S\.?\s?L\.?(?:U\.?)?|GMBH|LTD|LIMITED|B\.?V\.?|SARL|S\.A\.R\.L\.?|SP\.?\s?Z\s?O\.?\s?O\.?|S\.R\.O\.?|D\.O\.O\.?|KFT|A\/S|APS|OY|AB|INC|LLC|E\.?I\.?R\.?L\.?)\.?\s*$/i;
export function ivaFornitore(f: { partitaIva?: string | null; ragioneSociale?: string | null; ivaAcquisti?: number | null }): { iva: number; estero: boolean; motivo: string } {
  if (f.ivaAcquisti != null && Number.isFinite(f.ivaAcquisti)) return { iva: f.ivaAcquisti, estero: f.ivaAcquisti === 0, motivo: "scelta nella scheda del fornitore" };
  const piva = (f.partitaIva ?? "").replace(/[\s.-]/g, "").toUpperCase();
  const paese = /^([A-Z]{2})[A-Z0-9]{2,}$/.exec(piva)?.[1];
  if (paese && paese !== "IT") return { iva: 0, estero: true, motivo: `partita IVA estera (${paese})` };
  if (/^\d{11}$/.test(piva) || paese === "IT") return { iva: 22, estero: false, motivo: "partita IVA italiana" };
  if (!paese && FORME_ESTERE.test((f.ragioneSociale ?? "").trim())) return { iva: 0, estero: true, motivo: "società estera (dal nome)" };
  return { iva: 22, estero: false, motivo: "fornitore italiano" };
}
