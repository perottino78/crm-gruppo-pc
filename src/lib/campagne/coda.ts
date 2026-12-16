// Campagne in coda (richiesta di Ugo 16/12/2026): una campagna aspetta che un'altra finisca di spedire e poi parte da sola,
// mandando le email giornaliere (limite di Impostazioni › Email automatiche) fino a esaurire i destinatari.

/** Stati in cui una campagna sta ancora spedendo o aspetta: chi le segue in coda deve aspettare. */
export const STATI_CHE_BLOCCANO = ["IN_INVIO", "PROGRAMMATA", "IN_CODA"];

/** La campagna in coda può partire quando quella davanti ha finito (o non esiste più, o è tornata in bozza). */
export function puoPartire(predecessore: { stato: string } | null | undefined): boolean {
  return !predecessore || !STATI_CHE_BLOCCANO.includes(predecessore.stato);
}

/** Mettere `id` dopo `dopo` farebbe un giro chiuso (A dopo B e B dopo A)? `davanti` = per ogni campagna in coda, quella che aspetta. */
export function faCiclo(id: string, dopo: string, davanti: Map<string, string | null>): boolean {
  const visti = new Set<string>();
  let x: string | null | undefined = dopo;
  while (x && !visti.has(x)) {
    if (x === id) return true;
    visti.add(x);
    x = davanti.get(x);
  }
  return false;
}
