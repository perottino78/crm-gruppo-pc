// Immagini dei serramenti (Ugo 8/12/2026, «ristrutturazione completa delle immagini»): un solo set di disegni puliti e coerenti,
// nostri, in public/immagini/serramenti/<apertura>.webp, al posto dei vecchi disegni del fornitore (celeste/marrone) di
// public/immagini/fidra, public/immagini/zenith e public/immagini/illumia. Modulo puro.

export const CARTELLA_IMMAGINI_SERRAMENTI = "/immagini/serramenti";
export const VERSIONE_IMMAGINI_SERRAMENTI = "2026-12-08";

/** Le 14 aperture del set. */
export const APERTURE_IMMAGINI = [
  "f1a", "f2a", "f3a", "ff", "w", "bilico", "pf1a", "pf1a-soglia", "pf2a", "pf2a-soglia", "pf3a", "pf3a-soglia", "traslante", "traslante-rip",
] as const;

export const immagineApertura = (apertura: (typeof APERTURE_IMMAGINI)[number]) => `${CARTELLA_IMMAGINI_SERRAMENTI}/${apertura}.webp`;

// Vecchio Illumia (tipologie FF1, F1A1…): numero finale 1 = telaio pieno, 2 = soglia ribassata
const ILLUMIA: Record<string, string> = {
  BLC1: "bilico", F1A1: "f1a", F2A1: "f2a", F3A1: "f3a", FF1: "ff", PF1A1: "pf1a", PF1A2: "pf1a-soglia", PF2A1: "pf2a", PF2A2: "pf2a-soglia",
  PF3A1: "pf3a", PF3A2: "pf3a-soglia", STF1: "traslante", STFA1: "traslante-rip",
};
const ZENITH: Record<string, string> = {
  ff: "ff", wasistas: "w", f1a: "f1a", f2a: "f2a", f3a: "f3a", pf1a: "pf1a", pf2a: "pf2a", pf2a_soglia: "pf2a-soglia", pf3a: "pf3a", pf3a_soglia: "pf3a-soglia", traslante: "traslante",
};

/**
 * Nuova immagine per un modello che usa ancora uno dei vecchi disegni di serie; null se l'immagine è un'altra (messa a mano, foto…)
 * o è già quella nuova. La tipologia serve per le aperture che i vecchi listini condividevano (bilico = wasistas, traslante ripartito = traslante).
 */
export function nuovaImmagineSerramento(url: string | null | undefined, tipologia: string): string | null {
  if (!url) return null;
  if (/_BILICO$/.test(tipologia) && /^\/immagini\/fidra\/w\.png$/.test(url)) return immagineApertura("bilico");
  if (/_TRASLANTE_RIP$/.test(tipologia) && /^\/immagini\/fidra\/traslante\.png$/.test(url)) return immagineApertura("traslante-rip");
  let m = url.match(/^\/immagini\/fidra\/([a-z0-9-]+)\.png$/);
  if (m && (APERTURE_IMMAGINI as readonly string[]).includes(m[1])) return immagineApertura(m[1] as (typeof APERTURE_IMMAGINI)[number]);
  m = url.match(/^\/immagini\/zenith\/([a-z0-9_]+)\.svg$/);
  if (m && ZENITH[m[1]]) return immagineApertura(ZENITH[m[1]] as (typeof APERTURE_IMMAGINI)[number]);
  m = url.match(/^\/immagini\/illumia\/([A-Z0-9]+)\.jpg$/);
  if (m && ILLUMIA[m[1]]) return immagineApertura(ILLUMIA[m[1]] as (typeof APERTURE_IMMAGINI)[number]);
  return null;
}
