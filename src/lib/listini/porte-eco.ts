// Porte interne «ECO» di P&C (Ugo 17/12/2026, listino «Prezzi porte ECO» + scheda «Collezione ECO»): INDOOR › PORTE INTERNE › Porte ECO.
// Prezzi GIÀ AL CLIENTE (coefficiente 1). Una porta a un'anta, battente o scorrevole interno muro, in 4 finiture.
// Luce netta: 70 e 80 cm sono di serie (350 € battente, 460 € scorrevole); 90 cm costa di più (390 / 530) e solo il Bianco liscio
// fa anche 60 cm, allo stesso prezzo del 90. La luce netta è una variante a prezzo fisso: niente misure da scrivere.
// Il fornitore non è mai nominato: nelle schede e nei testi per il cliente la collezione è «Porte ECO P&C».
// Modulo puro: tipologie, 2 tendine (finitura → apertura), varianti, optional, descrizioni e scheda tecnica.

export const PREFISSO_PORTE_ECO = "PORTEECO_";
export const SOTTOGRUPPO_PORTE_ECO = "Porte ECO";
export const ePortaEco = (t: string) => t.startsWith(PREFISSO_PORTE_ECO);

export const FINITURE_ECO = [
  { codice: "OLMOBIANCO", label: "Olmo bianco", luci: [70, 80, 90], foto: "olmo-bianco" },
  { codice: "OLMONOCCIOLA", label: "Olmo nocciola", luci: [70, 80, 90], foto: "olmo-nocciola" },
  { codice: "PALISSANDROBIANCO", label: "Palissandro bianco", luci: [70, 80, 90], foto: "palissandro-bianco" },
  { codice: "BIANCO", label: "Bianco liscio", luci: [60, 70, 80, 90], foto: "bianco-liscio" },
] as const;

/** Prezzi di listino: luce 70/80 di serie, 60 e 90 con la maggiorazione già nel prezzo. */
export const APERTURE_ECO = [
  { codice: "BATT", label: "Battente", prezzoStandard: 350, prezzoLargo: 390 },
  { codice: "SCORR", label: "Scorrevole interno muro", prezzoStandard: 460, prezzoLargo: 530 },
] as const;

const fin = (t: string) => FINITURE_ECO.find((f) => t.startsWith(`${PREFISSO_PORTE_ECO}${f.codice}_`)) ?? null;
const ap = (t: string) => APERTURE_ECO.find((a) => t.endsWith(`_${a.codice}`)) ?? null;

export const TIPOLOGIE_PORTE_ECO = FINITURE_ECO.flatMap((f) => APERTURE_ECO.map((a) => `${PREFISSO_PORTE_ECO}${f.codice}_${a.codice}`));

export const prezzoPortaEco = (apertura: (typeof APERTURE_ECO)[number], luce: number) => (luce === 70 || luce === 80 ? apertura.prezzoStandard : apertura.prezzoLargo);
export const coloreLuceEco = (luce: number) => `Luce netta ${luce} cm`;

/** Una variante per luce netta di ogni tipologia (senza misure: prezzo fisso). */
export function prodottiPorteEco() {
  return FINITURE_ECO.flatMap((f) =>
    APERTURE_ECO.flatMap((a) =>
      f.luci.map((luce) => ({ tipologia: `${PREFISSO_PORTE_ECO}${f.codice}_${a.codice}`, colore: coloreLuceEco(luce), larghezzaMm: 0, altezzaMm: 0, prezzoBase: prezzoPortaEco(a, luce) })),
    ),
  );
}

export function assiSelezionePortaEco(t: string) {
  const f = fin(t), a = ap(t);
  return f && a ? { modello: { valore: f.codice, label: f.label }, apertura: { valore: a.codice, label: a.label } } : null;
}
export function labelPortaEco(t: string) {
  const f = fin(t), a = ap(t);
  return f && a ? `Porta ECO ${f.label} — ${a.label}` : null;
}
export const sottogruppoPortaEco = (t: string) => (fin(t) && ap(t) ? SOTTOGRUPPO_PORTE_ECO : null);
/** Listino degli optional: uno per apertura (la maniglia del battente non è quella dello scorrevole). */
export const listinoPortaEco = (t: string) => { const a = ap(t); return ePortaEco(t) && a ? `PORTEECO_${a.codice}` : null; };
export const fotoPortaEco = (t: string) => { const f = fin(t); return f ? `/immagini/porte-eco/${f.foto}.webp` : null; };

export function descrizionePortaEco(t: string): string {
  const f = fin(t), a = ap(t);
  const tipo = a?.codice === "SCORR" ? "scorrevole interno muro" : "battente";
  const luci = f?.luci.length === 4 ? "60, 70, 80 e 90 cm" : "70, 80 e 90 cm";
  return `Porta interna ECO P&C a un'anta ${tipo}, finitura ${f?.label.toLowerCase() ?? ""}. Misure standard: luce netta di ${luci} (70 e 80 cm di serie, le altre con maggiorazione già nel prezzo). ` +
    "Tamburato reversibile con intelaiatura in abete finger-joint, nido d'ape e ringrossi per la serratura; superfici in MDF rivestito; 3 cerniere anuba reversibili; " +
    "serratura mediana con chiave, foro maniglia e chiave passante; stipite e mostre coprifilo in MDF rivestito con incastro telescopico. Prezzo al cliente, maniglia esclusa.";
}

export type OptionalPortaEco = { categoria: string; nome: string; tipoPrezzo: "FISSO"; valore: number; listino: string; note: string };
/** Maniglie (Ugo 17/12/2026): argento e bronzo 20 €, oro 25 € ciascuna; la porta ha solo il foro, la maniglia non è compresa. */
export const MANIGLIE_ECO = [
  { finitura: "argento", prezzo: 20 },
  { finitura: "bronzo", prezzo: 20 },
  { finitura: "oro", prezzo: 25 },
] as const;
export function optionalPorteEco(): OptionalPortaEco[] {
  return (["BATT", "SCORR"] as const).flatMap((ap) =>
    MANIGLIE_ECO.map((m) => ({
      categoria: "Maniglia",
      nome: `${ap === "SCORR" ? "Maniglia a conchiglia" : "Maniglia con rosetta e bocchetta per chiave"} ${m.finitura}`,
      tipoPrezzo: "FISSO" as const, valore: m.prezzo, listino: `PORTEECO_${ap}`,
      note: "Maniglia non compresa nel prezzo della porta (la porta ha solo il foro).",
    })),
  );
}

export const DESCRIZIONE_CLIENTE_PORTE_ECO =
  "Porta interna ECO P&C a un'anta, battente o scorrevole interno muro, in quattro finiture: olmo bianco, olmo nocciola, palissandro bianco e bianco liscio. " +
  "Tamburato reversibile con intelaiatura in abete finger-joint e nido d'ape, superfici in MDF rivestito, 3 cerniere anuba reversibili, " +
  "serratura mediana con chiave; stipite e mostre coprifilo in MDF rivestito. Luce netta standard 70 e 80 cm (anche 90 cm, e 60 cm nel bianco liscio).";
export const CATALOGHI_PORTE_ECO = [{ nome: "Scheda tecnica Porte ECO", url: "/cataloghi/porte-eco/Porte-ECO-scheda-tecnica.pdf" }];
