// Mittente delle email che il CRM manda da solo (promemoria, avvisi interni…): Ugo 28/11/2026, «mi è di nuovo arrivata una mail senza
// mittente, dobbiamo inserire da chi arriva: promozionale». Modulo puro, test in tests/mail/mittente.test.ts.

/** Mittente di partenza delle email automatiche (cambiabile con la variabile MAIL_FROM_AUTOMATICHE). */
export const MITTENTE_AUTOMATICO = process.env.MAIL_FROM_AUTOMATICHE || "P&C ONE <promozionale@gruppopec.com>";

/** Un indirizzo nudo («info@x.it») diventa «P&C ONE <info@x.it>»: senza nome alcuni programmi di posta scrivono «Nessun mittente». */
export function conNomeMittente(da: string, nome = "P&C ONE"): string {
  const d = da.trim();
  if (/^[^<>]+<[^<>@\s]+@[^<>\s]+>$/.test(d)) return d; // ha già un nome e un indirizzo
  const m = /^<?([^<>@\s]+@[^<>\s]+?)>?$/.exec(d);
  return m ? `${nome.replace(/[<>"]/g, "")} <${m[1]}>` : d;
}
