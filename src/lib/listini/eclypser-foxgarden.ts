// Tende plissé Eclypser (su vetro: verticale, laterale, notte e giorno) e Fox Garden (lucernari e giardini d'inverno, manuale e
// motorizzata): INDOOR › TENDE INTERNE (Ugo 3/12/2026, listino 2026 del confezionista). Nell'offerta compaiono i nomi Eclypser e Fox Garden,
// tutto il resto è P&C (il fornitore non è mai nominato). Prezzi del listino = acquisto, vendita +40% (si ritocca da «Aumenti listini»).
// Griglie in prisma/seed-data/eclypser_foxgarden_prodotti.json (cm; la cella più piccola è il minimo fatturabile, oltre la griglia
// non si fa). Modulo puro: tipologie, scelta a 2 tendine, colori tessuto, optional, descrizioni e scheda tecnica.

export const PREFISSO_ECLYPSER = "ECLYPSER_";
export const PREFISSO_FOXGARDEN = "FOXGARDEN_";
export const GRUPPO_TENDE_INTERNE = "TENDE INTERNE";
/** Prezzi del PDF = acquisto; vendita = acquisto +40% (Ugo 3/12/2026). Il costo torna come prezzo × (1 − sconto). */
export const RICARICO_ECLYPSER_FOXGARDEN = 1.4;
export const SCONTO_ACQUISTO_ECLYPSER_FOXGARDEN = Math.round((1 - 1 / RICARICO_ECLYPSER_FOXGARDEN) * 1e6) / 1e4; // 28,5714%
export const aVendita = (acquisto: number) => Math.round(acquisto * RICARICO_ECLYPSER_FOXGARDEN * 100) / 100;

export const eEclypserFoxGarden = (t: string) => t.startsWith(PREFISSO_ECLYPSER) || t.startsWith(PREFISSO_FOXGARDEN);

type Versione = {
  tipologia: string;
  /** prima tendina (movimento / comando) */
  linea: string;
  /** seconda tendina (tessuto) */
  tessuto: string;
  /** campionario colori del tessuto (categoria «Colore - <slug>») */
  colori: SlugColori;
  descrizione: string;
};

type SlugColori = "ECLBLACKOUT" | "ECLFILTRANTE" | "ECLNOTTEGIORNO" | "FGOSCURANTE" | "FGFILTRANTE" | "FGNOTTEGIORNO";

const SU_VETRO = "Si applica direttamente sul vetro con chiusura rimovibile a velcro (garanzia valida solo su vetro).";
const LUCERNARIO = "Per lucernari e giardini d'inverno, montaggio a viti con il kit fornito; non garantisce l'oscuramento al 100%.";

export const VERSIONI: Versione[] = [
  { tipologia: "ECLYPSER_VERTICALE_BLACKOUT", linea: "Eclypser verticale", tessuto: "Blackout (oscurante)", colori: "ECLBLACKOUT",
    descrizione: `Tenda plissé Eclypser a movimento verticale, tessuto blackout a nido d'ape (bicolore, retro bianco). ${SU_VETRO} Misure da 17×17 a 160×270 cm.` },
  { tipologia: "ECLYPSER_VERTICALE_FILTRANTE", linea: "Eclypser verticale", tessuto: "Filtrante (Pantheon, Unico, Poliscreen)", colori: "ECLFILTRANTE",
    descrizione: `Tenda plissé Eclypser a movimento verticale, tessuto filtrante Pantheon o Unico (Poliscreen +15%). ${SU_VETRO} Misure da 17×17 a 160×290 cm.` },
  { tipologia: "ECLYPSER_LATERALE_BLACKOUT", linea: "Eclypser laterale", tessuto: "Blackout (oscurante)", colori: "ECLBLACKOUT",
    descrizione: `Tenda plissé Eclypser a movimento laterale, tessuto blackout a nido d'ape (bicolore, retro bianco). ${SU_VETRO} Misure da 17×17 a 200×300 cm secondo la griglia; oltre 180 cm di altezza ed entro 80 cm di larghezza meglio il verticale.` },
  { tipologia: "ECLYPSER_LATERALE_FILTRANTE", linea: "Eclypser laterale", tessuto: "Filtrante (Pantheon, Unico, Poliscreen)", colori: "ECLFILTRANTE",
    descrizione: `Tenda plissé Eclypser a movimento laterale, tessuto filtrante Pantheon o Unico (Poliscreen +15%; Unico fino a 220 cm di altezza). ${SU_VETRO} Misure da 17×17 a 200×300 cm secondo la griglia.` },
  { tipologia: "ECLYPSER_NOTTEGIORNO_BLACKOUT", linea: "Eclypser notte e giorno", tessuto: "Blackout + Unico (Poliscreen +15%)", colori: "ECLNOTTEGIORNO",
    descrizione: `Tenda plissé Eclypser notte e giorno a movimento verticale: due tessuti nella stessa tenda, blackout per la notte e filtrante Unico per il giorno (blackout + Poliscreen +15%). ${SU_VETRO} Misure da 17×17 a 160×270 cm.` },
  { tipologia: "FOXGARDEN_MANUALE_OSCURANTE", linea: "Fox Garden manuale", tessuto: "Oscurante (nido d'ape)", colori: "FGOSCURANTE",
    descrizione: `Tenda plissé Fox Garden manuale, tessuto oscurante a nido d'ape, asta di manovra da 120 cm compresa. ${LUCERNARIO} Misure da 40×40 a 150×270 cm (larghezza minima realizzabile 35 cm).` },
  { tipologia: "FOXGARDEN_MANUALE_FILTRANTE", linea: "Fox Garden manuale", tessuto: "Filtrante o rete", colori: "FGFILTRANTE",
    descrizione: `Tenda plissé Fox Garden manuale, tessuto filtrante Pantheon (Poliscreen +15%) o rete zanzariera, asta di manovra da 120 cm compresa. ${LUCERNARIO} Misure da 40×40 a 120×290 cm (larghezza minima realizzabile 35 cm).` },
  { tipologia: "FOXGARDEN_MANUALE_NOTTEGIORNO_OSCURANTE", linea: "Fox Garden manuale notte e giorno", tessuto: "Oscurante + filtrante o rete", colori: "FGNOTTEGIORNO",
    descrizione: `Tenda plissé Fox Garden manuale notte e giorno: oscurante con filtrante o con rete zanzariera nella stessa tenda, asta di manovra da 120 cm compresa. ${LUCERNARIO} Misure da 40×40 a 120×270 cm.` },
  { tipologia: "FOXGARDEN_MANUALE_NOTTEGIORNO_FILTRANTE", linea: "Fox Garden manuale notte e giorno", tessuto: "Filtrante + rete", colori: "FGFILTRANTE",
    descrizione: `Tenda plissé Fox Garden manuale notte e giorno: tessuto filtrante e rete zanzariera nella stessa tenda, asta di manovra da 120 cm compresa. ${LUCERNARIO} Misure da 40×40 a 120×290 cm.` },
  { tipologia: "FOXGARDEN_MOTORIZZATA_OSCURANTE", linea: "Fox Garden motorizzata", tessuto: "Oscurante (nido d'ape)", colori: "FGOSCURANTE",
    descrizione: `Tenda plissé Fox Garden motorizzata con cassonetto, tessuto oscurante, alimentazione a rete o a batteria; radiocomando a parte. ${LUCERNARIO} Larghezza (barramaniglia) da 50 a 150 cm, lunghezza guide da 50 a 270 cm.` },
  { tipologia: "FOXGARDEN_MOTORIZZATA_NOTTEGIORNO_OSCURANTE", linea: "Fox Garden motorizzata notte e giorno", tessuto: "Oscurante + rete o filtrante", colori: "FGNOTTEGIORNO",
    descrizione: `Tenda plissé Fox Garden motorizzata notte e giorno: oscurante con rete zanzariera o con filtrante; radiocomando a parte. ${LUCERNARIO} Larghezza da 50 a 120 cm, lunghezza guide da 50 a 270 cm.` },
  { tipologia: "FOXGARDEN_MOTORIZZATA_NOTTEGIORNO_FILTRANTE", linea: "Fox Garden motorizzata notte e giorno", tessuto: "Filtrante + rete o filtrante", colori: "FGFILTRANTE",
    descrizione: `Tenda plissé Fox Garden motorizzata notte e giorno: filtrante con rete zanzariera o con un secondo filtrante; radiocomando a parte. ${LUCERNARIO} Larghezza da 50 a 120 cm, lunghezza guide da 50 a 290 cm.` },
];

const PER_TIPOLOGIA = new Map(VERSIONI.map((v) => [v.tipologia, v]));
export const versioneDi = (t: string) => PER_TIPOLOGIA.get(t) ?? null;

/** Sottogruppo nella tendina di TENDE INTERNE. */
export function sottogruppoEclypserFoxGarden(t: string): string | null {
  if (!PER_TIPOLOGIA.has(t)) return null;
  return t.startsWith(PREFISSO_ECLYPSER) ? "Eclypser (plissé su vetro)" : "Fox Garden (plissé per lucernari)";
}

/** Le 2 tendine (stessa forma di assiSelezioneRullo: tessuto = linea, variante = tessuto). */
export function assiEclypserFoxGarden(t: string) {
  const v = PER_TIPOLOGIA.get(t);
  if (!v) return null;
  const chiaveLinea = v.linea.toUpperCase().replace(/[^A-Z]/g, "");
  return { tessuto: { valore: chiaveLinea, label: v.linea }, variante: { valore: t, label: v.tessuto } };
}

export const labelEclypserFoxGarden = (t: string) => { const v = PER_TIPOLOGIA.get(t); return v ? `${v.linea} — ${v.tessuto}` : null; };

/** Slug del campionario colori del tessuto (tendina con i campioni, categoria «Colore - <slug>»). */
export const slugColoriEclypserFoxGarden = (t: string) => PER_TIPOLOGIA.get(t)?.colori ?? null;

// ── Colori dei tessuti (pagine colori del listino) ────────────────────────────────────────────────────────────────
const BLACKOUT = ["Avorio 5010B", "Nero", "Marrone 5014M", "Bianco"].map((c) => `Blackout — ${c}`);
const PANTHEON = ["29 Arancione", "59 Sabbia", "61 Avorio", "65 Bianco", "98 Grigio chiaro", "99 Grigio scuro"].map((c) => `Pantheon — ${c}`);
const UNICO = ["Grigio scuro 120-19", "Grigio chiaro 1213", "Bianco ottico 1220", "Crema 1206", "Azzurro 1211", "Tortora 120-25", "Marrone 1239"].map((c) => `Unico — ${c}`);
const POLISCREEN = ["Bianco 001", "Panna 002", "Beige 003", "Grigio chiaro 004", "Grigio scuro 005", "Tortora 021"].map((c) => `Poliscreen (+15%) — ${c}`);

export const COLORI_TESSUTO: Record<SlugColori, string[]> = {
  ECLBLACKOUT: BLACKOUT,
  ECLFILTRANTE: [...PANTHEON, ...UNICO, ...POLISCREEN],
  ECLNOTTEGIORNO: [...BLACKOUT, ...UNICO, ...POLISCREEN],
  FGOSCURANTE: BLACKOUT,
  FGFILTRANTE: [...PANTHEON, ...POLISCREEN],
  FGNOTTEGIORNO: [...BLACKOUT, ...PANTHEON, ...POLISCREEN],
};

// ── Optional ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Listini degli optional: comuni (ECLYPSER, FOXGARDEN_MAN, FOXGARDEN_MOT) più quelli che dipendono dal tessuto.
const L_ECL = "ECLYPSER", L_ECL_FR = "ECLYPSER_FR", L_ECL_POLI = "ECLYPSER_POLISCREEN";
export const LISTINO_COLORI_FOXGARDEN = "FOXGARDEN_COLORI";
const L_FGMAN = "FOXGARDEN_MAN", L_FGMOT = "FOXGARDEN_MOT", L_FG_FR = "FOXGARDEN_FR", L_FG_POLI = "FOXGARDEN_POLISCREEN", L_FG_RETE = "FOXGARDEN_RETE", L_FG_FIN = "FOXGARDEN_FINITURE";

/** Listino comune (quello di «Aumenti listini»). */
export function listinoEclypserFoxGarden(t: string): string | null {
  if (t.startsWith(PREFISSO_ECLYPSER)) return L_ECL;
  if (t.startsWith("FOXGARDEN_MANUALE_")) return L_FGMAN;
  if (t.startsWith("FOXGARDEN_MOTORIZZATA_")) return L_FGMOT;
  return null;
}

/** Tutti i listini di optional che valgono per la tipologia. */
export function listiniEclypserFoxGarden(t: string): string[] {
  const v = PER_TIPOLOGIA.get(t);
  if (!v) return [];
  const l = [listinoEclypserFoxGarden(t)!];
  const oscurante = /BLACKOUT|OSCURANTE/.test(t);
  const conFiltrante = v.colori !== "ECLBLACKOUT" && v.colori !== "FGOSCURANTE";
  if (t.startsWith(PREFISSO_ECLYPSER)) {
    if (oscurante) l.push(L_ECL_FR);
    if (conFiltrante) l.push(L_ECL_POLI);
  } else {
    if (t.startsWith("FOXGARDEN_MANUALE_")) l.push(L_FG_FIN);
    if (oscurante) l.push(L_FG_FR);
    if (conFiltrante) l.push(L_FG_POLI);
    l.push(LISTINO_COLORI_FOXGARDEN);
    if (t !== "FOXGARDEN_MANUALE_OSCURANTE" && t !== "FOXGARDEN_MOTORIZZATA_OSCURANTE") l.push(L_FG_RETE);
  }
  return l;
}

export type OptionalListino = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; listino: string; note: string | null };

const fisso = (listino: string, categoria: string, nome: string, valore: number, note: string | null = null): OptionalListino => ({ categoria, nome, tipoPrezzo: "FISSO", valore: aVendita(valore), listino, note });
const perc = (listino: string, categoria: string, nome: string, valore: number, note: string | null = null): OptionalListino => ({ categoria, nome, tipoPrezzo: "PERCENTUALE", valore, listino, note });

const COLORI_PROFILO_STANDARD = ["Bianco RAL 9010 opaco", "Avorio RAL 1013 opaco", "Marrone RAL 8017 opaco", "Bianco crema RAL 9001", "Verde RAL 6005 opaco", "Grigio RAL 7035"];
const COLORI_PROFILO_STANDARD_PLUS = ["Nero opaco RAL 9005", "Nero silver martellato", "Bronzo scuro", "Ferro micaceo scuro", "Grigio antracite RAL 7016", "Bronzo verniciato", "Argento verniciato"];
const COLORI_PROFILO_MICHELANGELO = ["Verde Michelangelo", "Marrone Michelangelo", "Grigio Michelangelo"];
const COLORI_PROFILO_FINTO_LEGNO = ["Acacia", "Ciliegio", "Noce ruvido", "Rovere", "Pino", "Douglas", "Castagno decoral", "Noce decoral", "Noce", "Noce decoral scuro", "Renolit chiaro", "Renolit scuro"];
const COLORI_PROFILO_MOTORIZZATA = ["Bianco RAL 9010 opaco", "Avorio RAL 1013 opaco", "Marrone RAL 8017 opaco", "Grigio RAL 7035", "Argento verniciato"];
const COLORI_RETE = ["Nero", "Bianco", "Grigio", "Grigio metallizzato", "Nero metallizzato", "Antiartiglio"];
const COLORI_ACCESSORI = ["Nero", "Bianco", "Marrone", "Avorio"];

function finitureProfilo(listino: string): OptionalListino[] {
  return [
    perc(listino, "Finitura profilo", "Standard Plus", 10, "Colori Standard Plus: nero, nero silver, bronzo, ferro micaceo, antracite, argento"),
    perc(listino, "Finitura profilo", "Michelangelo", 8, "Colori Michelangelo: verde, marrone, grigio"),
    perc(listino, "Finitura profilo", "Finto legno", 35, "Colori effetto legno"),
    ...COLORI_PROFILO_STANDARD.map((c) => fisso(listino, "Colore profilo", `Standard — ${c}`, 0)),
    ...COLORI_PROFILO_STANDARD_PLUS.map((c) => fisso(listino, "Colore profilo", `Standard Plus — ${c}`, 0, "Aggiungere anche la finitura Standard Plus (+10%)")),
    ...COLORI_PROFILO_MICHELANGELO.map((c) => fisso(listino, "Colore profilo", `Michelangelo — ${c}`, 0, "Aggiungere anche la finitura Michelangelo (+8%)")),
    ...COLORI_PROFILO_FINTO_LEGNO.map((c) => fisso(listino, "Colore profilo", `Finto legno — ${c}`, 0, "Aggiungere anche la finitura Finto legno (+35%)")),
    fisso(listino, "Colore profilo", "Fuori cartella colori (verniciatura speciale)", 288.23, "Una volta sul totale della commessa; consegna minimo 20 giorni lavorativi"),
    ...COLORI_ACCESSORI.map((c) => fisso(listino, "Colore accessori", c, 0)),
  ];
}

export function optionalEclypserFoxGarden(): OptionalListino[] {
  return [
    // Eclypser
    ...finitureProfilo(L_ECL),
    ...[[30, 46.04], [60, 46.35], [90, 46.69], [120, 47.0]].map(([cm, p]) => fisso(L_ECL, "Asta di manovra", `Asta da ${cm} cm`, p)),
    fisso(L_ECL, "Asta di manovra", "Sola predisposizione per l'astina", 17.22),
    fisso(L_ECL, "Nastro di copertura", "Bianco o marrone (di serie nero)", 0),
    fisso(L_ECL, "Ricambio", "Cambio fili", 67.41, "Al pezzo (nel notte e giorno per ogni pacchetto di tessuto)"),
    perc(L_ECL_FR, "Tessuto", "Blackout ignifugo (Flame Retardant), solo bianco", 20),
    perc(L_ECL_POLI, "Tessuto", "Poliscreen", 15),
    // Fox Garden manuale
    ...finitureProfilo(L_FGMAN),
    ...[[30, 46.96], [60, 47.28], [90, 47.62], [120, 47.94]].map(([cm, p]) => fisso(L_FGMAN, "Asta di manovra", `Asta aggiuntiva da ${cm} cm`, p, "L'asta da 120 cm è già compresa")),
    fisso(L_FGMAN, "Asta di manovra", "Solo gancio, senza astina", 17.56),
    perc(L_FG_FIN, "Profilo di riscontro", "Profilo di riscontro", 5),
    // Fox Garden motorizzata
    ...COLORI_PROFILO_MOTORIZZATA.map((c) => fisso(L_FGMOT, "Colore profilo", c, 0)),
    fisso(L_FGMOT, "Comando", "Radiocomando monocanale", 56.33, "Non compreso nel prezzo della tenda"),
    fisso(L_FGMOT, "Comando", "Radiocomando multicanale", 60.73),
    fisso(L_FGMOT, "Alimentazione", "Batteria ricaricabile", 86.74),
    fisso(L_FGMOT, "Alimentazione", "Carica batteria", 28.92),
    // per tessuto
    perc(L_FG_FR, "Tessuto", "Oscurante ignifugo (Flame Retardant), solo bianco", 20),
    perc(L_FG_POLI, "Tessuto", "Poliscreen", 15),
    ...COLORI_RETE.map((c) => fisso(L_FG_RETE, "Colore rete", c, 0)),
  ];
}

/** Colori tessuto come optional gratuiti (categoria «Colore - <slug>», tendina con i campioni). */
export function coloriTessutoEclypserFoxGarden(): OptionalListino[] {
  return (Object.keys(COLORI_TESSUTO) as SlugColori[]).flatMap((slug) => COLORI_TESSUTO[slug].map((c) => fisso(listinoColori(slug), `Colore - ${slug}`, c, 0)));
}
/** I colori stanno nel listino comune della linea (Eclypser, Fox Garden manuale o motorizzata vedono tutti gli slug, la tendina sceglie il suo). */
const listinoColori = (slug: SlugColori) => (slug.startsWith("ECL") ? L_ECL : LISTINO_COLORI_FOXGARDEN);

// ── Scheda tecnica per il cliente (procedura fissa) ───────────────────────────────────────────────────────────────
export const DESCRIZIONE_CLIENTE_ECLYPSER =
  "Tenda plissé Eclypser applicata direttamente sul vetro, a movimento verticale, laterale o notte e giorno: profili in alluminio sottili (guida 21×30 mm), " +
  "chiusura rimovibile a velcro, comando manuale con astina. Tessuti blackout a nido d'ape (anche ignifugo), filtranti Pantheon, Unico e Poliscreen. " +
  "Profili in colori standard, Standard Plus, Michelangelo o effetto legno. Prodotto Made in Italy; si realizza solo nelle misure della griglia di listino.";
export const DESCRIZIONE_CLIENTE_FOXGARDEN =
  "Tenda plissé Fox Garden per lucernari, finestre da tetto e giardini d'inverno, con kit di montaggio a viti: versione manuale con asta di manovra da 120 cm " +
  "o motorizzata con cassonetto, radiocomando e alimentazione a rete o a batteria. Tessuti oscuranti a nido d'ape, filtranti Pantheon e Poliscreen o rete zanzariera, " +
  "anche notte e giorno nella stessa tenda. Larghezza minima 35 cm, fino a 150 cm di larghezza e 290 cm di lunghezza secondo la versione.";

export const CATALOGHI_ECLYPSER = [{ nome: "Scheda tecnica Eclypser", url: "/cataloghi/eclypser/Eclypser-scheda-tecnica.pdf" }];
export const CATALOGHI_FOXGARDEN = [{ nome: "Scheda tecnica Fox Garden", url: "/cataloghi/fox-garden/Fox-Garden-scheda-tecnica.pdf" }];
