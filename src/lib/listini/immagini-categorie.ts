// Copertine 3D delle categorie del listino (Ugo 8/12/2026: «vista principale del listino con immagini 3D che
// rendano l'idea del prodotto»). Sono i render nostri in public/immagini/categorie/<slug>.webp (stile dei serramenti).
// Puro: nessun accesso a database o file; l'elenco dei file esistenti sta in CATEGORIE_CON_3D.

/** «LINEA ZIP» → linea-zip, «ZANZARIERE_PC» → zanzariere-pc (minuscolo, senza accenti, spazi e _ → -) */
export function slugCategoria(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** slug dei render disponibili (da aggiornare quando si aggiunge un file in public/immagini/categorie) */
export const CATEGORIE_CON_3D: ReadonlySet<string> = new Set<string>([]);

/** copertina 3D di un gruppo del listino, o undefined se non c'è ancora il render */
export function immagineGruppo(gruppo: string): string | undefined {
  const s = slugCategoria(gruppo);
  return CATEGORIE_CON_3D.has(s) ? `/immagini/categorie/${s}.webp` : undefined;
}

/** copertina 3D di una famiglia (INDOOR, OUTDOOR, SOLARIS, SERVIZI) */
export function immagineFamiglia(famiglia: string): string | undefined {
  const s = `famiglia-${slugCategoria(famiglia)}`;
  return CATEGORIE_CON_3D.has(s) ? `/immagini/categorie/${s}.webp` : undefined;
}

/** i render delle categorie stanno interi nella tessera (non ritagliati) */
export const eRenderCategoria = (url: string) => url.startsWith("/immagini/categorie/");
