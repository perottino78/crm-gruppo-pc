// Invio delle fatture allo SDI tramite intermediario (Invoicetronic): regole pure, senza database.
// Tre ambienti:
//  - SIMULATO: nessun collegamento esterno, il CRM finge l'esito dopo un minuto (per provare subito, anche senza account);
//  - PROVA: sandbox di Invoicetronic (chiave «ik_test_…»), gratuita, niente arriva davvero allo SDI;
//  - REALE: chiave «ik_live_…», le fatture vanno davvero allo SDI.

export type AmbienteSdi = "SIMULATO" | "PROVA" | "REALE";
export type EsitoProva = "CONSEGNATA" | "SCARTATA" | "NON_RECAPITABILE" | "CASUALE";

/** L'ambiente si capisce dalla chiave: niente chiave = simulatore interno. */
export function ambienteDaChiave(chiave: string | null | undefined): AmbienteSdi {
  const k = (chiave ?? "").trim();
  if (k.startsWith("ik_live_")) return "REALE";
  if (k.startsWith("ik_test_")) return "PROVA";
  return "SIMULATO";
}

/** Una chiave accettabile: deve essere di Invoicetronic (test o live). */
export function chiaveValida(chiave: string): boolean {
  return /^ik_(test|live)_[A-Za-z0-9_-]{8,}$/.test(chiave.trim());
}

/** Chiave mostrata a schermo: solo l'inizio e le ultime 4 cifre. */
export function chiaveNascosta(chiave: string | null | undefined): string {
  const k = (chiave ?? "").trim();
  if (!k) return "";
  return `${k.slice(0, 8)}…${k.slice(-4)}`;
}

export type InfoStato = { etichetta: string; colore: string; finale: boolean; consegnata: boolean; scartata: boolean; spiega: string };

/** Stati dello SDI come li restituisce Invoicetronic (`latest_state` / `state`). */
export const STATI_SDI: Record<string, InfoStato> = {
  InAttesa: { etichetta: "In attesa dello SDI", colore: "#6b7280", finale: false, consegnata: false, scartata: false, spiega: "Consegnata all'intermediario, lo SDI non ha ancora risposto." },
  Inviato: { etichetta: "Inviata allo SDI", colore: "#2563eb", finale: false, consegnata: false, scartata: false, spiega: "Lo SDI l'ha presa in carico: si aspetta la consegna al cliente." },
  Consegnato: { etichetta: "Consegnata al cliente", colore: "#15803d", finale: true, consegnata: true, scartata: false, spiega: "Ricevuta di consegna (RC): la fattura è arrivata al cliente." },
  NonConsegnato: { etichetta: "Non consegnata", colore: "#b45309", finale: true, consegnata: true, scartata: false, spiega: "Mancata consegna (MC): la fattura è valida ed è nel cassetto fiscale del cliente; mandagli il PDF di cortesia." },
  ImpossibilitaDiRecapito: { etichetta: "Impossibile recapitare", colore: "#b45309", finale: true, consegnata: true, scartata: false, spiega: "Lo SDI non è riuscito a consegnarla: è comunque valida e nel cassetto fiscale del cliente; mandagli il PDF di cortesia." },
  Scartato: { etichetta: "Scartata dallo SDI", colore: "#b91c1c", finale: true, consegnata: false, scartata: true, spiega: "Notifica di scarto (NS): la fattura NON è valida. Riaprila, correggi l'errore e rimandala entro 5 giorni con lo stesso numero." },
  AccettatoDalDestinatario: { etichetta: "Accettata (PA)", colore: "#15803d", finale: true, consegnata: true, scartata: false, spiega: "La pubblica amministrazione l'ha accettata." },
  RifiutatoDalDestinatario: { etichetta: "Rifiutata (PA)", colore: "#b91c1c", finale: true, consegnata: true, scartata: false, spiega: "La pubblica amministrazione l'ha rifiutata: serve una nota di credito." },
  DecorrenzaTermini: { etichetta: "Decorrenza termini (PA)", colore: "#15803d", finale: true, consegnata: true, scartata: false, spiega: "La PA non ha risposto entro 15 giorni." },
  AttestazioneTrasmissioneFattura: { etichetta: "Attestazione di trasmissione", colore: "#b45309", finale: true, consegnata: true, scartata: false, spiega: "Lo SDI attesta la trasmissione: la fattura è valida." },
};

export function infoStato(stato: string | null | undefined): InfoStato {
  if (!stato) return STATI_SDI.InAttesa;
  return STATI_SDI[stato] ?? { etichetta: stato, colore: "#6b7280", finale: false, consegnata: false, scartata: false, spiega: "" };
}

/** Codici destinatario riservati della sandbox di Invoicetronic, che forzano l'esito. */
export const CODICI_ESITO_PROVA: Record<Exclude<EsitoProva, "CASUALE">, string> = {
  CONSEGNATA: "SBXRC00",
  SCARTATA: "SBXNS00",
  NON_RECAPITABILE: "SBXMC00",
};

export const ESITI_PROVA: { valore: EsitoProva; nome: string }[] = [
  { valore: "CONSEGNATA", nome: "✅ Consegnata al cliente" },
  { valore: "SCARTATA", nome: "❌ Scartata dallo SDI" },
  { valore: "NON_RECAPITABILE", nome: "📭 Impossibile recapitare" },
  { valore: "CASUALE", nome: "🎲 A caso" },
];

/**
 * Solo in PROVA: mette nell'XML il codice destinatario riservato della sandbox che forza l'esito scelto
 * (toglie l'eventuale PEC del destinatario). Con «a caso» l'XML resta com'è.
 */
export function xmlPerProva(xml: string, esito: EsitoProva): string {
  if (esito === "CASUALE") return xml;
  const codice = CODICI_ESITO_PROVA[esito];
  return xml
    .replace(/<CodiceDestinatario>[^<]*<\/CodiceDestinatario>/, `<CodiceDestinatario>${codice}</CodiceDestinatario>`)
    .replace(/<PECDestinatario>[^<]*<\/PECDestinatario>/, "");
}

/** Simulatore interno: stato dopo `secondi` dall'invio, secondo l'esito scelto (deterministico per «a caso»). */
export function statoSimulato(esito: EsitoProva, secondi: number, seme: string): { stato: string; descrizione: string | null } {
  if (secondi < 60) return { stato: "Inviato", descrizione: null };
  let e = esito;
  if (e === "CASUALE") {
    let h = 0;
    for (const c of seme) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    e = (["CONSEGNATA", "CONSEGNATA", "CONSEGNATA", "SCARTATA", "NON_RECAPITABILE"] as const)[h % 5];
  }
  if (e === "SCARTATA") return { stato: "Scartato", descrizione: "00404 - Fattura duplicata (scarto simulato dal CRM)" };
  if (e === "NON_RECAPITABILE") return { stato: "ImpossibilitaDiRecapito", descrizione: "Recapito non riuscito (simulato dal CRM)" };
  return { stato: "Consegnato", descrizione: null };
}

/**
 * Si può (ri)mandare la fattura in questo ambiente?
 * - In REALE solo fatture EMESSE (mai quelle con numero «PROVA») e mai due volte, salvo dopo uno scarto.
 * - In PROVA e SIMULATO anche le fatture di prova e si può ripetere quante volte si vuole.
 */
export function motivoNoInvio(f: { stato: string; xml: string | null; sdiAmbiente: string | null; sdiStato: string | null; sdiInvioId: string | null; inviataSdiIl?: Date | null }, ambiente: AmbienteSdi): string | null {
  if (!f.xml) return "La fattura non ha ancora l'XML: va emessa.";
  if (ambiente === "REALE") {
    if (f.stato !== "EMESSA") return "Allo SDI vero vanno solo le fatture emesse con numero valido, non quelle di prova.";
    if (f.sdiAmbiente === "REALE" && f.sdiInvioId && !infoStato(f.sdiStato).scartata) return "La fattura è già stata inviata allo SDI.";
    if (f.inviataSdiIl && !(f.sdiAmbiente === "REALE" && f.sdiInvioId)) return "La fattura è segnata come già inviata allo SDI a mano: per mandarla da qui togli prima il segno «inviata».";
    return null;
  }
  if (f.stato !== "EMESSA" && f.stato !== "PROVA") return "La fattura va prima emessa (anche in prova).";
  return null;
}

export const NOMI_AMBIENTE: Record<AmbienteSdi, string> = {
  SIMULATO: "🧪 Simulatore del CRM (niente esce dal CRM)",
  PROVA: "🧪 Prova Invoicetronic (sandbox, niente arriva allo SDI)",
  REALE: "✅ Reale: le fatture vanno allo SDI",
};

// ── Fatture ricevute dai fornitori ─────────────────────────────────────
export type EsitoRicevuta = { id: number; quando: string; ambiente: AmbienteSdi; stato: "NUOVA" | "DOPPIA" | "ERRORE" | "PROVA"; titolo: string; fatturaId?: string; messaggio?: string };

/** Il contenuto dato dall'intermediario come byte del file: XML in chiaro o Base64 (file firmati .p7m e XML non UTF-8). */
export function bufferRicevuta(contenuto: string, encoding: string | null | undefined): Buffer {
  let t = contenuto.trim();
  if (t.startsWith('"') && t.endsWith('"')) { try { t = JSON.parse(t) as string; } catch { /* lasciato com'è */ } }
  if ((encoding ?? "").toLowerCase() === "base64" || (!t.startsWith("<") && /^[A-Za-z0-9+/=\s]+$/.test(t))) return Buffer.from(t, "base64");
  return Buffer.from(t, "utf8");
}

/** Ultimi esiti, i più recenti per primi, al massimo 60. */
export function esitiRecenti(vecchi: EsitoRicevuta[], nuovi: EsitoRicevuta[], massimo = 60): EsitoRicevuta[] {
  const ids = new Set(nuovi.map((n) => n.id));
  return [...nuovi.slice().reverse(), ...vecchi.filter((v) => !ids.has(v.id))].slice(0, massimo);
}
