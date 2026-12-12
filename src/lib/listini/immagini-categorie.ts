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
export const CATEGORIE_CON_3D: ReadonlySet<string> = new Set<string>([
  "accessori-co2",
  "bioclimatica",
  "blindati",
  "bollitori-e-accumuli-termici",
  "bruciatori-di-gas",
  "bruciatori-di-gasolio",
  "caldaie-a-basamento",
  "caldaie-a-gas-murali",
  "cancelli",
  "cappottine",
  "cassonetti",
  "celini",
  "climatizzazione-ed-espansione-diretta",
  "componenti-struttura",
  "condizionatori",
  "famiglia-indoor",
  "famiglia-outdoor",
  "famiglia-servizi",
  "famiglia-solaris",
  "filtri",
  "fotovoltaico",
  "frangisole",
  "gazebi-beach-wave",
  "generatori-termici-alta-potenza",
  "giardino-e-patio",
  "kopen",
  "linea-zip",
  "microfiltrazione",
  "motori-e-automatismi",
  "osmosi",
  "pavimenti",
  "pensiline",
  "pergole",
  "persiane",
  "pompe-di-calore",
  "porte-interne",
  "portoncini-pvc",
  "rubinetteria",
  "scaldacqua",
  "scatolati-pc",
  "serramenti-infissi-in-acciaio-proart",
  "serramenti-legno",
  "serramenti",
  "servizi",
  "sistemi-ibridi",
  "solare-termico",
  "tapparelle",
  "telai-fissi",
  "tende-a-bracci-con-cassonetto",
  "tende-a-bracci-senza-cassonetto",
  "tende-a-caduta",
  "tende-classiche",
  "tende-interne",
  "tende-orizzontali",
  "tende-veranda",
  "termoregolazione",
  "trattamento-acqua",
  "unita-terminali-fan-coil-radiatori",
  "veneziane-esterno",
  "vetrate",
  "zanzariere-pc",
  "zanzariere-plisse",
]);

/** gruppi del listino il cui nome è più lungo del nome del file */
const ALIAS_GRUPPI: Record<string, string> = { "cappottine-fisse-e-mobili": "cappottine" };

/** copertina 3D di un gruppo del listino, o undefined se non c'è ancora il render */
export function immagineGruppo(gruppo: string): string | undefined {
  const s = ALIAS_GRUPPI[slugCategoria(gruppo)] ?? slugCategoria(gruppo);
  return CATEGORIE_CON_3D.has(s) ? `/immagini/categorie/${s}.webp` : undefined;
}

/** copertina 3D di una famiglia (INDOOR, OUTDOOR, SOLARIS, SERVIZI) */
export function immagineFamiglia(famiglia: string): string | undefined {
  const s = `famiglia-${slugCategoria(famiglia)}`;
  return CATEGORIE_CON_3D.has(s) ? `/immagini/categorie/${s}.webp` : undefined;
}

/** i render delle categorie stanno interi nella tessera (non ritagliati) */
export const eRenderCategoria = (url: string) => url.startsWith("/immagini/categorie/");
