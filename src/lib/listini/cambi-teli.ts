// Cambi teli e tessuti per tende da sole (Ugo 1/12/2026, listino «cambi telo», pagine 126-133 del catalogo del confezionista):
// teli confezionati cuciti (filo Sunstop o Tenara) o saldati, volant/mantovane, tessuto al taglio e in pezze, supplementi.
// Modulo puro: lo usano il caricamento del listino (cambi-teli-server.ts), il calcolo del prezzo (prezzoPerMisura.ts) e l'offerta.
//
// Come si conta un telo confezionato (dal listino): si usano TELI INTERI del tessuto, quanti ne servono per coprire la larghezza
// secondo la tabella «Sviluppo in larghezza unione teli»; la larghezza fatturata è numero teli × altezza del tessuto, l'altezza
// fatturata è quella del telo (+ volant) con minimo 150 cm. Esempio del listino: telo 430×320 con tessuto da 120 → 4 teli →
// 480 × 320 = 15,36 m². Le mantovane/volant si contano allo stesso modo, senza altezza minima (multipli di 5 cm).
//
// ATTENZIONE: nel PDF ricevuto tutti i numeri della tabella dello sviluppo sono moltiplicati per 1,6 (un telo da 120 cm darebbe
// 182,4 cm, impossibile): qui sono divisi per 1,6, così tornano gli esempi del listino. Per lo stesso motivo i prezzi del PDF sono
// presi come prezzi di vendita (già × 1,6): il costo del confezionista è prezzo ÷ 1,6 (sconto d'acquisto 37,5%).

export const PREFISSO_CAMBI_TELI = "CAMBIOTELO_";
export const GRUPPO_CAMBI_TELI = "CAMBI TELI E TESSUTI";
export const SOTTOGRUPPO_CAMBI_TELI = "Cambi teli e tessuti";
export const LISTINO_CAMBI_TELI = "CAMBITELI";
export const COEFF_LISTINO = 1.6;
export const SCONTO_ACQUISTO_CAMBI_TELI = 37.5; // costo = prezzo ÷ 1,6
export const ALTEZZA_MINIMA_TELO_CM = 150;

/** Righe della tabella «Sviluppo in larghezza unione teli», telo per tenda, come stampate nel PDF (× 1,6): indice = numero teli − 1. */
const SVILUPPO_PDF: Record<string, { altezza: number; cucito?: number[]; saldato: number[] }> = {
  A120: { altezza: 120, cucito: [182.4, 371.2, 558.4, 747.2, 936, 1123.2, 1312, 1500.8, 1688, 1876.8, 2065.6, 2252.8], saldato: [180.8, 368, 556.8, 744, 932.8, 1121.6, 1308.8, 1497.6, 1684.8, 1873.6, 2062.4, 2249.6] },
  A118: { altezza: 118, cucito: [179.2, 363.2, 548.8, 734.4, 918.4, 1104, 1289.6, 1473.6, 1659.2, 1844.8, 2030.4, 2214.4], saldato: [177.6, 361.6, 547.2, 731.2, 916.8, 1102.4, 1286.4, 1472, 1684.8, 1841.6, 2027.2, 2211.2] },
  COVER155: { altezza: 155, saldato: [236.8, 480, 724.8, 969.6, 1212.8, 1457.6] },
  PREC180: { altezza: 180, saldato: [276.8, 560, 844.8, 1128, 1412.8, 1696, 1980.8, 2264, 2548.8, 2832] },
  PREC178: { altezza: 178, saldato: [273.6, 553.6, 835.2, 1115.2, 1396.8, 1676.8, 1958.4, 2238.4, 2520, 2800] },
  SOLTIS177: { altezza: 177, saldato: [272, 550.4, 830.4, 1108.8, 1388.8, 1667.2, 1947.2, 2225.6, 2505.6, 2784] },
  H267: { altezza: 267, saldato: [416, 838.4, 1262.4, 1684.8, 2108.8, 2531.2, 2955.2] },
  // refuso del PDF: il 3° valore era «1262,4» (copiato dalla riga sopra); la progressione (+219,2 / +220,8) dà 652,8
  CRISTAL140: { altezza: 140, saldato: [212.8, 432, 652.8, 872, 1092.8, 1312] },
  CRISTAL132: { altezza: 132, saldato: [200, 406.4, 614.4, 820.8, 1028.8, 1235.2] },
  VX200: { altezza: 200, saldato: [308.8, 624, 940.8, 1256, 1572.8, 1888] },
  VX152: { altezza: 152, saldato: [232, 470.4, 710.4, 948.8, 1188.8, 1427.2] },
  VX204: { altezza: 204, saldato: [315.2, 636.8, 960, 1281.6, 1604.8, 1926.4] },
  VX150: { altezza: 150, saldato: [228.8, 464, 700.8, 936, 1172.8, 1408] },
  H300: { altezza: 300, saldato: [468.8, 944, 1420.8, 1896, 2372.8, 2848] },
  SCREEN250: { altezza: 250, saldato: [388.8, 784, 1180.8, 1576, 1972.8, 2368] },
  SCREEN270: { altezza: 270, saldato: [420.8, 848, 1276.8, 1704, 2132.8, 2560] },
  SCREEN320: { altezza: 320, saldato: [500.8, 1008, 1516.8, 2024, 2532.8, 3040] },
  STAM260: { altezza: 260, saldato: [404.8, 816, 1228.8, 1640, 2052.8, 2464] },
};

/** Larghezze utili vere (cm) per 1, 2, 3… teli: i valori del PDF divisi per 1,6. */
export function sviluppoTeli(chiave: string, cucito: boolean): number[] {
  const r = SVILUPPO_PDF[chiave];
  if (!r) return [];
  const v = (cucito && r.cucito) || r.saldato;
  return v.map((x) => Math.round((x / COEFF_LISTINO) * 10) / 10);
}

type Prezzi3 = { sun?: number; ten?: number; sal?: number };
type Tessuto = {
  nome: string;
  marchio: "Parà" | "Giovanardi" | "Fuori campionario";
  categoria: number;
  altezza: number;
  /** riga della tabella dello sviluppo; assente = grande altezza (Tempotest GH: telo da un pezzo, niente unioni) */
  sviluppo?: string;
  telo: Prezzi3;
  volant?: Prezzi3;
  pezze?: number;
  taglio?: number;
  nota?: string;
};

const T = (nome: string, marchio: Tessuto["marchio"], categoria: number, altezza: number, sviluppo: string | undefined, telo: Prezzi3, extra: Partial<Tessuto> = {}): Tessuto =>
  ({ nome, marchio, categoria, altezza, sviluppo, telo, ...extra });

/** Codice → tessuto. I tessuti in più altezze hanno una voce per altezza (cambia la pezzatura). */
export const TESSUTI_CAMBI_TELI: Record<string, Tessuto> = {
  // PARÀ
  TEMPOTEST: T("Tempotest", "Parà", 1, 120, "A120", { sun: 43.73, ten: 45.63, sal: 45.9 }, { volant: { sun: 131.18, ten: 136.9, sal: 137.71 }, pezze: 30.66, taglio: 33.66 }),
  TEMPOTESTGH: T("Tempotest GH (grande altezza)", "Parà", 1, 325, undefined, { sun: 44.99 }, { pezze: 32.11, taglio: 35.3, nota: "Grande altezza (250 o 325 cm): telo in un pezzo, altezza utile massima 315 cm (285 con volant di 25 cm); la mantovana si fa a parte salvo diversa indicazione." }),
  TEMPOTESTLIB: T("Tempotest Liberty", "Parà", 2, 120, "A120", { sun: 52.26, ten: 54.34, sal: 54.98 }, { volant: { sun: 156.77, ten: 163.02, sal: 164.93 }, pezze: 36.66, taglio: 40.27 }),
  TEMPOTESTRES: T("Tempotest Resinato", "Parà", 3, 120, "A120", { sun: 65.23, ten: 67.95, sal: 68.67 }, { volant: { sun: 195.68, ten: 203.84, sal: 206.03 }, pezze: 40.1, taglio: 44.1 }),
  TEMPOTESTREV: T("Tempotest Reverse", "Parà", 4, 118, "A118", { sun: 75.12, ten: 78.21, sal: 78.93 }, { volant: { sun: 225.34, ten: 234.61, sal: 236.78 }, pezze: 49.17, taglio: 54.06 }),
  TEMPOTESTSL: T("Tempotest Starlight", "Parà", 1, 120, "A120", { sun: 46.72, ten: 48.62, sal: 49.17 }, { volant: { sun: 140.16, ten: 145.87, sal: 147.5 }, pezze: 31.84, taglio: 35.02 }),
  TEMPOTESTSLI: T("Tempotest Starlight Impermeabile", "Parà", 3, 120, "A120", { sun: 73.76, ten: 76.83, sal: 77.47 }, { volant: { sun: 221.26, ten: 231.06, sal: 232.43 }, pezze: 45.63, taglio: 50.18 }),
  TEMPOTESTSETA: T("Tempotest Seta", "Parà", 1, 120, "A120", { sun: 46.72, ten: 48.62, sal: 49.17 }, { volant: { sun: 139.62, ten: 145.87, sal: 147.5 }, pezze: 31.76, taglio: 34.93 }),
  // GIOVANARDI
  IRISUN: T("Irisun", "Giovanardi", 1, 120, "A120", { sun: 54.66, ten: 57.04, sal: 57.38 }, { volant: { sun: 131.18, ten: 136.9, sal: 137.71 }, pezze: 30.66, taglio: 33.66 }),
  COVERSTREET: T("Coverstreet", "Giovanardi", 4, 155, "COVER155", { sal: 92.3 }, { volant: { sal: 221.54 }, pezze: 49.98, taglio: 54.98 }),
  OPATEX: T("Opatex Pro", "Giovanardi", 2, 300, "H300", { sal: 72.24 }, { pezze: 30.58, taglio: 33.66 }),
  PREC622: T("Precontraint 622 Blockout", "Giovanardi", 2, 267, "H267", { sal: 72.24 }, { volant: { sal: 173.36 }, pezze: 26.67, taglio: 29.39 }),
  PREC502: T("Precontraint 502 / 522", "Giovanardi", 2, 180, "PREC180", { sal: 72.24 }, { volant: { sal: 173.36 }, pezze: 34.56, taglio: 38.02 }),
  PREC302U: T("Precontraint 302 tinte unite", "Giovanardi", 2, 180, "PREC180", { sal: 72.24 }, { volant: { sal: 173.36 }, pezze: 31.76, taglio: 34.93 }),
  PREC302R: T("Precontraint 302 rigati", "Giovanardi", 2, 178, "PREC178", { sal: 79.04 }, { pezze: 40.83, taglio: 44.91 }),
  PREC302C: T("Precontraint 302 chinè", "Giovanardi", 2, 180, "PREC180", { sal: 79.04 }, { pezze: 36.83, taglio: 40.54 }),
  SBO13: T("SBO13 Oscurante", "Giovanardi", 2, 300, "H300", { sal: 65.78 }, { pezze: 23.78, taglio: 26.22 }),
  SOLTIS86H177: T("Soltis 86", "Giovanardi", 2, 177, "SOLTIS177", { sal: 88 }, { volant: { sal: 211.2 }, pezze: 45.26, taglio: 49.81 }),
  SOLTIS86H267: T("Soltis 86", "Giovanardi", 2, 267, "H267", { sal: 88 }, { pezze: 45.26, taglio: 49.81, nota: "Altezza 267 cm non disponibile in tutti i colori." }),
  SOLTIS88H177: T("Soltis 88", "Giovanardi", 2, 177, "SOLTIS177", { sal: 92.64 }, { pezze: 48.99, taglio: 53.89 }),
  SOLTIS88H267: T("Soltis 88", "Giovanardi", 2, 267, "H267", { sal: 92.64 }, { pezze: 48.99, taglio: 53.89, nota: "Altezza 267 cm non disponibile in tutti i colori." }),
  SOLTIS96: T("Soltis 96", "Giovanardi", 2, 267, "H267", { sal: 88 }, { pezze: 45.63, taglio: 50.26 }),
  SOLTIS96W: T("Soltis 96W", "Giovanardi", 4, 267, "H267", { sal: 124.96 }, { pezze: 68.67, taglio: 75.57 }),
  SOLTIS92H177: T("Soltis 92", "Giovanardi", 3, 177, "SOLTIS177", { sal: 105.34 }, { volant: { sal: 252.83 }, pezze: 55.07, taglio: 60.61 }),
  SOLTIS92H267: T("Soltis 92", "Giovanardi", 3, 267, "H267", { sal: 105.34 }, { pezze: 55.07, taglio: 60.61 }),
  SCREEN989H270: T("Screen 989", "Giovanardi", 3, 270, "SCREEN270", { sal: 107.5 }, { pezze: 52.9, taglio: 58.24 }),
  SCREEN989H320: T("Screen 989", "Giovanardi", 3, 320, "SCREEN320", { sal: 107.5 }, { pezze: 52.9, taglio: 58.24 }),
  SCREEN767H250: T("Screen 767", "Giovanardi", 3, 250, "SCREEN250", { sal: 98.2 }, { pezze: 49.17, taglio: 54.16 }),
  SCREEN767H320: T("Screen 767", "Giovanardi", 3, 320, "SCREEN320", { sal: 98.2 }, { pezze: 49.17, taglio: 54.16 }),
  CRISTAL500: T("Cristalplus 500 2S", "Giovanardi", 2, 140, "CRISTAL140", { sal: 60.1 }, { volant: { sal: 144.24 }, pezze: 24.4, taglio: 26.85 }),
  CRISTAL800: T("Cristalplus 800", "Giovanardi", 2, 140, "CRISTAL140", { sal: 78.36 }, { pezze: 40.27, taglio: 44.27, nota: "Stabilizzato a caldo." }),
  CRISTALBRUN: T("Cristalplus Brunito", "Giovanardi", 2, 132, "CRISTAL132", { sal: 81.64 }, { pezze: 29.02, taglio: 31.94, nota: "Stabilizzato a caldo." }),
  CRISTALWIN: T("Cristalplus Window", "Giovanardi", 2, 132, "CRISTAL132", { sal: 81.64 }, { pezze: 29.02, taglio: 31.94, nota: "Stabilizzato a caldo." }),
  VX2102: T("Vinitex 2102", "Giovanardi", 1, 150, "VX150", { sal: 46.6 }, { volant: { sal: 111.86 }, pezze: 18.59, taglio: 20.42, nota: "Stabilizzato a caldo." }),
  VX3X3: T("Vinitex 3x3", "Giovanardi", 1, 200, "VX200", { sal: 46.5 }, { pezze: 17.7, taglio: 19.5, nota: "Stabilizzato a caldo." }),
  VX9X9H152: T("Vinitex 9x9", "Giovanardi", 1, 152, "VX152", { sal: 58.28 }, { pezze: 33.02, taglio: 36.29, nota: "Stabilizzato a caldo." }),
  VX9X9H204: T("Vinitex 9x9", "Giovanardi", 1, 204, "VX204", { sal: 58.28 }, { pezze: 33.02, taglio: 36.29, nota: "Stabilizzato a caldo." }),
  // Fabrinet (305 cm) non ha una riga nella tabella dello sviluppo: si usa quella dei tessuti da 300 cm
  FABRINET: T("Fabrinet", "Giovanardi", 1, 305, "H300", { sal: 68.26 }, { pezze: 24.05, taglio: 26.5, nota: "Pezzatura calcolata come i tessuti da 300 cm (nel listino manca la riga dei 305 cm)." }),
  STAM: T("Stam 6002", "Giovanardi", 2, 260, "STAM260", { sal: 78.7 }, { pezze: 36.19, taglio: 39.82 }),
  STAMBIC: T("Stam 6002 bicolore", "Giovanardi", 2, 260, "STAM260", { sal: 83.34 }, { pezze: 38.37, taglio: 42.19 }),
  STAMOSC: T("Stam 6002 oscurante", "Giovanardi", 3, 260, "STAM260", { sal: 104.22 }, { pezze: 44.54, taglio: 48.99 }),
  // solo tessuto (non c'è il telo confezionato)
  MAXLIT: T("Poliestere laminato PVC Maxlit", "Giovanardi", 3, 203, undefined, {}, { pezze: 62.86, taglio: 69.14 }),
  // FUORI CAMPIONARIO (altezza 120 cm)
  SATTLER: T("Sattler", "Fuori campionario", 2, 120, "A120", { sun: 59.25, ten: 61.7, sal: 62.24 }, { volant: { sun: 177.73, ten: 185.07, sal: 186.7 }, pezze: 41.55, taglio: 45.63 }),
  DICKSON1: T("Dickson (cat. 1)", "Fuori campionario", 1, 120, "A120", { sun: 50.62, ten: 52.8, sal: 53.17 }, { volant: { sun: 151.87, ten: 158.4, sal: 159.49 }, pezze: 35.47, taglio: 39.01 }),
  DICKSON2: T("Dickson (cat. 2)", "Fuori campionario", 2, 120, "A120", { sun: 69.14, ten: 72.21, sal: 72.58 }, { volant: { sun: 207.39, ten: 216.64, sal: 217.73 }, pezze: 48.45, taglio: 53.17 }),
  SWELA: T("Swela", "Fuori campionario", 2, 120, "A120", { sun: 65.86, ten: 68.77 }, { volant: { sun: 197.58, ten: 206.3 }, pezze: 46.08, taglio: 50.62 }),
  CORTI: T("Corti", "Fuori campionario", 1, 120, "A120", { sun: 52.43, ten: 54.61, sal: 54.98 }, { volant: { sun: 157.31, ten: 163.84, sal: 164.93 }, pezze: 37.28, taglio: 40.83 }),
  IRISUNFC: T("Irisun (fuori campionario)", "Fuori campionario", 1, 120, "A120", { sun: 52.43, ten: 54.61, sal: 54.98 }, { volant: { sun: 157.31, ten: 163.84, sal: 164.93 }, pezze: 37.28, taglio: 40.83 }),
};

export const VOCI_CAMBI_TELI = {
  TSUN: "Telo confezionato, cucito (filo Sunstop)",
  TTEN: "Telo confezionato, cucito (filo Tenara)",
  TSAL: "Telo confezionato, saldato",
  VSUN: "Volant / mantovana, cucito (filo Sunstop)",
  VTEN: "Volant / mantovana, cucito (filo Tenara)",
  VSAL: "Volant / mantovana, saldato",
  TAGLIO: "Solo tessuto al taglio (al m²)",
  PEZZE: "Solo tessuto in pezze (al m²)",
} as const;
export type VoceCambiTeli = keyof typeof VOCI_CAMBI_TELI;

export function partiCambiTeli(tipologia: string): { codice: string; voce: VoceCambiTeli; tessuto: Tessuto } | null {
  const m = tipologia.match(/^CAMBIOTELO_([A-Z0-9]+)_(TSUN|TTEN|TSAL|VSUN|VTEN|VSAL|TAGLIO|PEZZE)$/);
  const tessuto = m ? TESSUTI_CAMBI_TELI[m[1]] : undefined;
  return m && tessuto ? { codice: m[1], voce: m[2] as VoceCambiTeli, tessuto } : null;
}
export const eCambioTelo = (tipologia: string) => tipologia.startsWith(PREFISSO_CAMBI_TELI);

export function nomeTessuto(t: Tessuto): string {
  return `${t.nome} (${t.marchio === "Fuori campionario" ? "fuori campionario" : t.marchio}, h ${t.altezza === 325 ? "250/325" : t.altezza} cm)`;
}

/** Parametri del calcolo a pezzatura salvati sul modello (modalità TELO_PEZZATURA). */
export type ParametriTelo = { sviluppoCm?: number[]; altezzaTessutoCm: number; altezzaMinimaCm: number; altezzaMassimaCm?: number; arrotondamentoAltezzaCm: number };

export function parametriCambiTeli(tipologia: string): ParametriTelo | null {
  const p = partiCambiTeli(tipologia);
  if (!p || p.voce === "TAGLIO" || p.voce === "PEZZE") return null;
  const telo = p.voce.startsWith("T");
  const cucito = p.voce.endsWith("SUN") || p.voce.endsWith("TEN");
  return {
    ...(p.tessuto.sviluppo ? { sviluppoCm: sviluppoTeli(p.tessuto.sviluppo, cucito) } : {}),
    altezzaTessutoCm: p.tessuto.altezza,
    altezzaMinimaCm: telo ? ALTEZZA_MINIMA_TELO_CM : 0,
    ...(p.tessuto.sviluppo ? {} : { altezzaMassimaCm: 315 }),
    arrotondamentoAltezzaCm: telo ? 1 : 5,
  };
}

/**
 * Superficie fatturata di un telo (o volant): teli interi necessari a coprire la larghezza × altezza del tessuto, per l'altezza
 * richiesta (con il minimo). Null se la larghezza supera la tabella del listino (va chiesto al confezionista).
 */
export function superficieTelo(par: ParametriTelo, larghezzaCm: number, altezzaCm: number): { teli: number | null; larghezzaCm: number; altezzaCm: number; m2: number } | null {
  if (!(larghezzaCm > 0) || !(altezzaCm > 0)) return null;
  const passo = par.arrotondamentoAltezzaCm || 1;
  let h = Math.ceil(Math.round(altezzaCm * 10) / 10 / passo) * passo;
  if (h < par.altezzaMinimaCm) h = par.altezzaMinimaCm;
  if (par.altezzaMassimaCm && altezzaCm > par.altezzaMassimaCm) return null;
  let teli: number | null = null;
  let l: number;
  if (par.sviluppoCm?.length) {
    const i = par.sviluppoCm.findIndex((s) => s >= larghezzaCm);
    if (i < 0) return null;
    teli = i + 1;
    l = teli * par.altezzaTessutoCm;
  } else {
    l = Math.ceil(larghezzaCm / 5) * 5; // grande altezza: un pezzo solo, larghezza reale ai 5 cm
  }
  return { teli, larghezzaCm: l, altezzaCm: h, m2: Math.round((l / 100) * (h / 100) * 10000) / 10000 };
}

/** Prezzo di vendita €/m² della voce (o null se il tessuto non ha quella lavorazione). */
export function prezzoCambiTeli(codice: string, voce: VoceCambiTeli): number | null {
  const t = TESSUTI_CAMBI_TELI[codice];
  if (!t) return null;
  const v = { TSUN: t.telo.sun, TTEN: t.telo.ten, TSAL: t.telo.sal, VSUN: t.volant?.sun, VTEN: t.volant?.ten, VSAL: t.volant?.sal, TAGLIO: t.taglio, PEZZE: t.pezze }[voce];
  return v ?? null;
}

export const aFormulaCambiTeli = (voce: VoceCambiTeli) => voce !== "TAGLIO" && voce !== "PEZZE";

/** Tutte le voci del listino: una tipologia per tessuto × lavorazione disponibile. */
export function vociCambiTeli(): { tipologia: string; codice: string; voce: VoceCambiTeli; prezzo: number }[] {
  const out: { tipologia: string; codice: string; voce: VoceCambiTeli; prezzo: number }[] = [];
  for (const codice of Object.keys(TESSUTI_CAMBI_TELI)) {
    for (const voce of Object.keys(VOCI_CAMBI_TELI) as VoceCambiTeli[]) {
      const prezzo = prezzoCambiTeli(codice, voce);
      if (prezzo != null) out.push({ tipologia: `${PREFISSO_CAMBI_TELI}${codice}_${voce}`, codice, voce, prezzo });
    }
  }
  return out;
}

/** Riga Prodotto: tariffa al m² (calcolo a pezzatura) o prezzo al m² senza misure (tessuto, quantità = m²). */
export function prodottiCambiTeli() {
  return vociCambiTeli().map((v) => aFormulaCambiTeli(v.voce)
    ? { tipologia: v.tipologia, colore: "TARIFFA AL M²", larghezzaMm: 100, altezzaMm: 100, prezzoBase: v.prezzo }
    : { tipologia: v.tipologia, colore: "AL M²", larghezzaMm: 0, altezzaMm: 0, prezzoBase: v.prezzo });
}

export function assiSelezioneCambiTeli(tipologia: string) {
  const p = partiCambiTeli(tipologia);
  if (!p) return null;
  return { modello: { valore: p.codice, label: nomeTessuto(p.tessuto) }, apertura: { valore: p.voce, label: VOCI_CAMBI_TELI[p.voce] } };
}
export function labelCambiTeli(tipologia: string): string | null {
  const p = partiCambiTeli(tipologia);
  return p ? `${VOCI_CAMBI_TELI[p.voce]} — ${p.tessuto.nome}` : null;
}

export function descrizioneCambiTeli(tipologia: string): string | null {
  const p = partiCambiTeli(tipologia);
  if (!p) return null;
  const t = p.tessuto;
  const base = `${VOCI_CAMBI_TELI[p.voce]} in tessuto ${t.nome} (${t.marchio === "Fuori campionario" ? "fuori campionario" : t.marchio}), altezza tessuto ${t.altezza === 325 ? "250/325" : t.altezza} cm.`;
  const calcolo = p.voce.startsWith("T")
    ? " Prezzo al m²: si contano i teli interi necessari per la larghezza (larghezza fatturata = numero teli × altezza del tessuto) per l'altezza del telo più l'eventuale volant, minimo fatturabile 150 cm di altezza."
    : p.voce.startsWith("V")
    ? " Prezzo al m²: teli interi necessari per la larghezza × altezza del volant (multipli di 5 cm)."
    : " Prezzo al m² (la quantità sono i m²).";
  return `${base}${calcolo}${t.nota ? ` ${t.nota}` : ""}`;
}

/** Optional del listino «cambi teli» (supplementi del confezionista). Le percentuali si applicano al prezzo del telo. */
export type OptionalCambiTeli = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };
export const RULLO_CAMBI_TELI: { diametro: string; spessore: string; prezzi: number[] }[] = [
  { diametro: "Ø 60", spessore: "8/10", prezzi: [70.05, 104.54, 140.1, 175.54, 210.99, 245.58] },
  { diametro: "Ø 70", spessore: "10/10", prezzi: [82.9, 124.19, 165.79, 207.09, 248.37, 289.98] },
  // refuso del PDF: a 400 cm «146,02» (meno del 300); la progressione dà 181,21
  { diametro: "Ø 78", spessore: "10/10", prezzi: [90.61, 135.9, 181.21, 226.51, 271.81, 317.12] },
  { diametro: "Ø 85", spessore: "12/10", prezzi: [112.78, 169.17, 225.57, 281.95, 338.34, 394.74] },
];
export const LARGHEZZE_RULLO = [200, 300, 400, 500, 600, 700];

export function optionalCambiTeli(): OptionalCambiTeli[] {
  const o = (categoria: string, nome: string, tipoPrezzo: "FISSO" | "PERCENTUALE", valore: number, unita: string | null = null): OptionalCambiTeli =>
    ({ categoria, nome, tipoPrezzo, valore, unita, listino: LISTINO_CAMBI_TELI });
  return [
    ...RULLO_CAMBI_TELI.flatMap((r) => r.prezzi.map((p, i) => o("Telo montato su rullo", `Rullo ${r.diametro} (${r.spessore}) — telo fino a ${LARGHEZZE_RULLO[i]} cm`, "FISSO", p, "cad."))),
    o("Guaina e zip", "Guaina a due alette aperte cucita sul telo (parte superiore), quantità = metri", "FISSO", 16, "m"),
    o("Guaina e zip", "Zip sui laterali, quantità = metri", "FISSO", 42, "m"),
    o("Lavorazioni", "Applicazione velcro", "PERCENTUALE", 20),
    o("Lavorazioni", "Borchie sul perimetro, distanza oltre 30 cm", "PERCENTUALE", 10),
    o("Lavorazioni", "Borchie sul perimetro, distanza sotto i 30 cm", "PERCENTUALE", 18),
    o("Lavorazioni", "Tasca applicata, quantità = metri", "FISSO", 20, "m"),
    o("Lavorazioni", "Rinforzo centrale, quantità = metri", "FISSO", 36, "m"),
    o("Lavorazioni", "Rinforzi laterali (coppia)", "FISSO", 70, "coppia"),
    o("Finestra su telo in PVC", "Finestra Cristal Plus 500 mod. 1 (170 × 130 cm)", "FISSO", 172, "cad."),
    o("Finestra su telo in PVC", "Finestra Cristal Plus 800 mod. 1 (170 × 130 cm)", "FISSO", 228, "cad."),
    o("Finestra su telo in PVC", "Finestra Cristal Windows mod. 2 (serigrafata)", "FISSO", 186, "cad."),
    o("Finestra su telo in PVC", "Finestra Cristal Windows mod. 3 (serigrafata)", "FISSO", 206, "cad."),
    o("Finestra su telo in PVC", "Finestra Vinitex 2102 mod. 4 (serigrafata)", "FISSO", 168, "cad."),
  ];
}

export const GUIDA_CAMBI_TELI =
  "Scrivi larghezza e altezza del telo in cm (l'altezza comprende l'eventuale volant dello stesso tessuto): il prezzo conta i teli interi " +
  "necessari per la larghezza secondo la pezzatura del tessuto, con altezza minima fatturabile 150 cm. Un volant di colore diverso si aggiunge " +
  "come riga a parte («Volant / mantovana»). Il rullo si sceglie per la larghezza del telo; guaina, zip, tasca e rinforzo centrale: quantità = metri. Gli optional (velcro, borchie, guaina, zip…) valgono anche per volant e tessuto al taglio.";
