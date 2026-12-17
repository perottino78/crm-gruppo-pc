// Appuntamento doppione in calendario (Ugo 17/12/2026: «i lead annullati anche per doppioni ritornano a Cristina da richiamare,
// bisognerebbe invece annullarli e spostarli nel cestino»). Regola pura: cosa fare del lead collegato all'appuntamento doppione.

export type LeadDelDoppione = { id: string; appuntamentoId: string | null };
export type AltroAppuntamento = { id: string; stato: string };

export const STATI_ATTIVI = ["PROGRAMMATO", "CONFERMATO"];

/**
 * - nessun lead → niente da fare;
 * - il lead serve ancora a un altro appuntamento attivo dello stesso cliente (è lo stesso contatto, non un lead doppio)
 *   → si tiene e si aggancia a quell'appuntamento (`riaggancia`);
 * - altrimenti il lead esiste solo per il doppione → cestino (si ripristina per 30 giorni da Impostazioni › Registro e cestino).
 */
export function cosaFareDelLead(lead: LeadDelDoppione | null, doppioneId: string, altri: AltroAppuntamento[]):
  | { azione: "NIENTE" }
  | { azione: "TIENI"; riaggancia: string }
  | { azione: "CESTINO" } {
  if (!lead) return { azione: "NIENTE" };
  const attivi = altri.filter((a) => a.id !== doppioneId && STATI_ATTIVI.includes(a.stato));
  if (lead.appuntamentoId && lead.appuntamentoId !== doppioneId) {
    const suo = attivi.find((a) => a.id === lead.appuntamentoId);
    if (suo) return { azione: "TIENI", riaggancia: suo.id };
  }
  if (attivi.length) return { azione: "TIENI", riaggancia: attivi[0].id };
  return { azione: "CESTINO" };
}
