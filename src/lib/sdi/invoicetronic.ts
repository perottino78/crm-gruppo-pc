// Collegamento all'API di Invoicetronic (https://invoicetronic.com), intermediario per l'invio e la ricezione delle fatture dallo SDI.
// Autenticazione Basic: la chiave è il nome utente, password vuota. La chiave «ik_test_…» usa da sola la sandbox gratuita.
// Indirizzo simulabile con SDI_API_BASE (collaudi).

const BASE = () => (process.env.SDI_API_BASE || "https://api.invoicetronic.com/v1").replace(/\/+$/, "");

export class ErroreSdi extends Error {
  constructor(messaggio: string, public stato: number) { super(messaggio); }
}

async function chiama<T>(chiave: string, metodo: "GET" | "POST", percorso: string, corpo?: unknown, intestazioni: Record<string, string> = {}, testoRisposta = false): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25_000);
  try {
    const r = await fetch(`${BASE()}${percorso}`, {
      method: metodo,
      headers: {
        Authorization: `Basic ${Buffer.from(`${chiave}:`).toString("base64")}`,
        Accept: testoRisposta ? "text/plain" : "application/json",
        "Accept-Language": "it",
        ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}),
        ...intestazioni,
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      signal: ctrl.signal,
      cache: "no-store",
    });
    const testoGrezzo = await r.text();
    if (!r.ok) {
      let msg = testoGrezzo.slice(0, 400);
      try {
        const j = JSON.parse(testoGrezzo) as { title?: string; detail?: string; errors?: Record<string, string[]> };
        const dett = j.errors ? Object.values(j.errors).flat().join("; ") : "";
        msg = [j.title, j.detail, dett].filter(Boolean).join(" — ") || msg;
      } catch { /* risposta non JSON */ }
      if (r.status === 401) msg = "Chiave di Invoicetronic non valida o revocata.";
      throw new ErroreSdi(msg || `Errore ${r.status}`, r.status);
    }
    if (testoRisposta) return testoGrezzo as T;
    return (testoGrezzo ? JSON.parse(testoGrezzo) : {}) as T;
  } catch (e) {
    if (e instanceof ErroreSdi) throw e;
    throw new ErroreSdi(`Invoicetronic non raggiungibile: ${(e as Error).message}`, 0);
  } finally {
    clearTimeout(timer);
  }
}

export type StatoAccount = { operation_left?: number; signature_left?: number };
export type InvioSdi = { id: number; identifier?: string | null; file_name?: string; latest_state?: string | null; date_sent?: string | null; last_update?: string | null };
export type AggiornamentoSdi = { id: number; send_id: number; state?: string; description?: string | null; last_update?: string; errors?: { code?: string; description?: string }[] | null };
export type RicevutaSdi = { id: number; identifier?: string | null; file_name?: string; prestatore?: string; nome_prestatore?: string | null; created?: string; encoding?: string | null; is_read?: boolean; documents?: { number?: string; date?: string; amount?: number }[] | null };

/** Crediti rimasti: serve anche a provare che la chiave funziona. */
export const statoAccount = (chiave: string) => chiama<StatoAccount>(chiave, "GET", "/status");

/**
 * Invia l'XML (testo) allo SDI. `chiaveIdempotenza` evita doppi invii se la chiamata viene ripetuta.
 * Senza `nomeFile` il nome lo assegna Invoicetronic (sempre nuovo: serve per prove e reinvii, lo SDI rifiuta un nome già ricevuto).
 */
export const inviaXml = (chiave: string, nomeFile: string | null, xml: string, chiaveIdempotenza: string) =>
  chiama<InvioSdi>(chiave, "POST", "/send", { ...(nomeFile ? { file_name: nomeFile } : {}), payload: xml, encoding: "Xml" }, { "Idempotency-Key": chiaveIdempotenza });

/** Stato attuale di un invio. */
export const leggiInvio = (chiave: string, id: string | number) => chiama<InvioSdi>(chiave, "GET", `/send/${encodeURIComponent(String(id))}`);

/** Notifiche dello SDI per un invio (con la descrizione dello scarto). */
export const aggiornamentiInvio = (chiave: string, id: string | number) =>
  chiama<AggiornamentoSdi[]>(chiave, "GET", `/update?send_id=${encodeURIComponent(String(id))}&sort=-last_update&page_size=20`);

/** Fatture dei fornitori ricevute (senza contenuto: non le segna lette e non consuma crediti). */
export const fattureRicevute = (chiave: string) => chiama<RicevutaSdi[]>(chiave, "GET", "/receive?sort=-created&page_size=50&include_payload=false");

/** Fatture ricevute dalla più vecchia, una pagina (max 200), senza contenuto. */
export const ricevuteInOrdine = (chiave: string, pagina: number, perPagina = 100) =>
  chiama<RicevutaSdi[]>(chiave, "GET", `/receive?sort=created&page=${pagina}&page_size=${perPagina}&include_payload=false`);

/** Contenuto di una fattura ricevuta (XML in chiaro o Base64 del file originale, vedi `encoding`). La segna letta. */
export const contenutoRicevuta = (chiave: string, id: number) => chiama<string>(chiave, "GET", `/receive/${id}/payload`, undefined, {}, true);
