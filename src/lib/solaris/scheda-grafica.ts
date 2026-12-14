// Impaginazione delle schede tecniche del fotovoltaico con il marchio Solaris (Ugo 14/12/2026: «schede tecniche carine con logo e dati
// Solaris»): tipo di prodotto, foto presa dal listino Solaris (stesso codice), voci in evidenza e dati dell'azienda. Modulo puro.
import { VOCI_SOLARIS_BC } from "@/lib/listini/solaris-bconsole";
import type { SchedaSolaris } from "@/lib/solaris/schede-offerta";

/** Solaris è un marchio di P&C S.r.l. (stessa società, stessa P.IVA: vedi CEDENTE e il sezionale «FO» delle fatture). */
export const DATI_SOLARIS = {
  marchio: "Solaris Fotovoltaico",
  societa: "Marchio di P&C S.r.l. Unipersonale",
  indirizzo: "Corso Moncenisio, 28 — 10090 Rosta (TO)",
  piva: "10741080013",
  telefono: "011 19887497",
  email: "info@solarisfotovoltaico.com",
  logo: "/immagini/brand/solaris_logo.png",
  // i colori del logo: blu della scritta «SOLARIS» e giallo del sole
  blu: "#1E70B4",
  bluScuro: "#203A82",
  bluChiaro: "#EEF5FC",
  giallo: "#F8C70C",
};

export type TipoScheda = "PANNELLO" | "INVERTER" | "BATTERIA" | "ALTRO";

const PREFISSI: [RegExp, TipoScheda, string][] = [
  [/^Modulo fotovoltaico\s+/i, "PANNELLO", "Modulo fotovoltaico"],
  [/^Inverter\s+/i, "INVERTER", "Inverter"],
  [/^Batteria\s+/i, "BATTERIA", "Sistema di accumulo"],
];

/** Dal titolo salvato dallo Studio («Inverter Stealth ST-INV-S6.0 …») il tipo, l'etichetta e il nome del prodotto. */
export function tipoScheda(titolo: string): { tipo: TipoScheda; etichetta: string; nome: string } {
  for (const [re, tipo, etichetta] of PREFISSI) if (re.test(titolo)) return { tipo, etichetta, nome: titolo.replace(re, "").trim() };
  return { tipo: "ALTRO", etichetta: "Componente", nome: titolo.trim() };
}

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

// immagini di BConsole che sono solo il segnaposto grigio «foto mancante» (tutte uguali, 1263 byte)
const SENZA_FOTO = new Set(
  ["kitrilancio", "4760053", "kitfumicoassiale00374867", "kitfumisdoppiati00364817", "kitacs", "47600074790130", "stinvs60"].map(
    (f) => `/immagini/solaris-bc/${f}.jpg`,
  ),
);
/** Foto vera di un inverter Stealth della stessa linea, per i modelli che non ne hanno una. */
const FOTO_INVERTER_STEALTH = "/immagini/solaris-bc/stinvs50.jpg";

/** Foto del prodotto dal listino Solaris: la voce il cui codice compare nel nome (il codice più lungo vince). */
export function fotoScheda(nome: string): string | null {
  const n = norm(nome);
  let migliore: { len: number; img: string } | null = null;
  for (const v of VOCI_SOLARIS_BC) {
    if (!v.immagine || SENZA_FOTO.has(v.immagine)) continue;
    for (const c of [v.codice, v.codiceFornitore]) {
      const k = norm(c || "");
      if (k.length >= 5 && n.includes(k) && (!migliore || k.length > migliore.len)) migliore = { len: k.length, img: v.immagine };
    }
  }
  if (migliore) return migliore.img;
  return /ST-?INV-?S/i.test(nome) ? FOTO_INVERTER_STEALTH : null;
}

// le voci più utili da mettere in evidenza in alto, per tipo
const IN_EVIDENZA: Record<TipoScheda, string[]> = {
  PANNELLO: ["Potenza nominale", "Efficienza", "Garanzia", "Dimensioni"],
  INVERTER: ["Potenza nominale AC", "Tipo", "Efficienza massima", "Garanzia"],
  BATTERIA: ["Capacità del modulo", "Cicli", "Profondità di scarica", "Garanzia"],
  ALTRO: [],
};

/** Fino a 4 voci in evidenza (riquadri grandi) e il resto in tabella. */
export function dividiVoci(sc: SchedaSolaris, tipo: TipoScheda): { evidenza: [string, string][]; resto: [string, string][] } {
  const evidenza = IN_EVIDENZA[tipo]
    .map((l) => sc.voci.find(([x]) => x === l))
    .filter((v): v is [string, string] => !!v)
    .slice(0, 4);
  return { evidenza, resto: sc.voci };
}
