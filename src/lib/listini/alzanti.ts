// Alzanti scorrevoli (Ugo 9/12/2026): un pulsante a sé nell'INDOOR, «ALZANTI SCORREVOLI», con dentro due materiali (PVC e PVC Alluminio) e per ognuno
// tre voci: «Scorrevole», «Scorrevole + fisso» e «Slide». Per ora sono voci «in arrivo» (senza prezzi: i listini non sono ancora stati caricati),
// con il loro disegno 3D come gli altri serramenti. Quando arrivano i listini: griglie in prisma/seed-data, voce tolta da `notaAlzante`.
// Modulo puro: lo usano il caricamento (alzanti-server.ts), le etichette e l'albero del listino (prodotti.ts).

export const GRUPPO_ALZANTI = "ALZANTI SCORREVOLI";
export const PREFISSO_ALZANTI = "ALZANTI_";
export const VERSIONE_ALZANTI = "2026-12-09";

export type MaterialeAlzante = "PVC" | "PVCALU";
export const SOTTOGRUPPI_ALZANTI: Record<MaterialeAlzante, string> = { PVC: "PVC", PVCALU: "PVC Alluminio" };

type Tipo = { label: string; foto: string; descrizione: string };
const TIPI: Record<string, Tipo> = {
  SCORREVOLE: { label: "Scorrevole", foto: "alzante.webp", descrizione: "Alzante scorrevole a 2 ante mobili" },
  SCORREVOLE_FISSO: { label: "Scorrevole + fisso", foto: "alzante-fisso.webp", descrizione: "Alzante scorrevole con anta mobile e specchiatura fissa" },
  SLIDE: { label: "Slide", foto: "slide.webp", descrizione: "Scorrevole Slide a profilo ridotto, ante su più binari" },
};

export type TipologiaAlzante = Tipo & { materiale: MaterialeAlzante; tipo: string };

/** Le 6 voci: `ALZANTI_<PVC|PVCALU>_<SCORREVOLE|SCORREVOLE_FISSO|SLIDE>`. */
export const TIPOLOGIE_ALZANTI: Record<string, TipologiaAlzante> = Object.fromEntries(
  (Object.keys(SOTTOGRUPPI_ALZANTI) as MaterialeAlzante[]).flatMap((materiale) =>
    Object.entries(TIPI).map(([tipo, t]) => [`${PREFISSO_ALZANTI}${materiale}_${tipo}`, { ...t, materiale, tipo }]),
  ),
);

export const eAlzante = (tipologia: string) => tipologia in TIPOLOGIE_ALZANTI;
export const sottogruppoAlzante = (tipologia: string) => { const t = TIPOLOGIE_ALZANTI[tipologia]; return t ? SOTTOGRUPPI_ALZANTI[t.materiale] : null; };
export const labelAlzante = (tipologia: string) => TIPOLOGIE_ALZANTI[tipologia]?.label ?? null;

/** Messaggio «in arrivo»: la voce si vede ma non si può ancora aggiungere all'offerta. */
export const notaAlzante = (tipologia: string) => {
  const t = TIPOLOGIE_ALZANTI[tipologia];
  return t ? `Listino Alzanti scorrevoli ${SOTTOGRUPPI_ALZANTI[t.materiale]} — ${t.label} non ancora caricato — in arrivo` : null;
};

export const descrizioneAlzante = (tipologia: string) => {
  const t = TIPOLOGIE_ALZANTI[tipologia];
  return t ? `Alzante scorrevole ${SOTTOGRUPPI_ALZANTI[t.materiale]}. ${t.descrizione}. Listino in arrivo.` : "";
};
