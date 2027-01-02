// Cosa fare delle anagrafiche fornitori di BConsole rispetto a quelle già nel CRM. Funzione pura.
import { convertiFornitore, campiDaCompletare, chiaveNome, normalizzaPiva, type FornitoreBConsole } from "./bconsole";

export type Presente = { id: string; ragioneSociale: string; partitaIva: string | null; ruoli: string[]; attivo: boolean; email: string | null };
type Nuovo = ReturnType<typeof convertiFornitore> & { ruoli: string[] };

/** Riconosce per P.IVA o per nome; sui presenti completa solo i campi vuoti. */
export function pianoFornitori<T extends Presente>(esistenti: T[], elenco: FornitoreBConsole[]) {
  const perPiva = new Map<string, T>();
  const perNome = new Map<string, T>();
  // gli attivi per ultimi: fra due schede uguali vince quella in uso, non quella disattivata
  for (const s of [...esistenti].sort((a, b) => Number(a.attivo) - Number(b.attivo))) {
    const piva = normalizzaPiva(s.partitaIva);
    if (piva) perPiva.set(piva, s);
    perNome.set(chiaveNome(s.ragioneSociale), s);
  }
  const creare: Nuovo[] = [];
  const aggiornare: { scheda: T; dati: Record<string, unknown>; nome: string }[] = [];
  const visti = new Set<string>();
  const nuovi = new Set<string>();
  let invariati = 0, doppioniUniti = 0, scartati = 0;

  for (const f of elenco) {
    const d = convertiFornitore(f);
    if (d.ragioneSociale.startsWith("Fornitore BConsole ")) { scartati++; continue; }
    const chiavi = [d.partitaIva ? `p:${d.partitaIva}` : null, `n:${chiaveNome(d.ragioneSociale)}`].filter(Boolean) as string[];
    const s = (d.partitaIva ? perPiva.get(d.partitaIva) : undefined) ?? perNome.get(chiaveNome(d.ragioneSociale));
    if (s) {
      if (visti.has(s.id)) { doppioniUniti++; continue; }
      visti.add(s.id);
      // la casella degli ordini ha la precedenza sulla mail: se una mail c'è già, non la si scavalca
      const proposta = s.email ? { ...d, emailOrdini: null } : d;
      const dati: Record<string, unknown> = campiDaCompletare(s as unknown as Record<string, unknown>, proposta as unknown as Record<string, unknown>);
      if (!s.ruoli.includes("FORNITORE")) dati.ruoli = [...s.ruoli, "FORNITORE"];
      if (Object.keys(dati).length) aggiornare.push({ scheda: s, dati, nome: s.ragioneSociale });
      else invariati++;
      continue;
    }
    if (chiavi.some((k) => nuovi.has(k))) { doppioniUniti++; continue; }
    chiavi.forEach((k) => nuovi.add(k));
    creare.push({ ...d, ruoli: ["FORNITORE"] });
  }
  return { creare, aggiornare, invariati, doppioniUniti, scartati };
}
