// Disegni nostri (SVG) per il «Catalogo tende interne P&C»: per ogni sistema la finestra vista dalla stanza e la sezione laterale, così il cliente
// capisce dove si monta la tenda (sul muro, sotto il soffitto, sull'anta, sul vetro, sotto il lucernario) e che cosa resta libero. Nessuna foto di terzi.

const MURO = "#ece5d8", MURO_SCURO = "#d9cfbe", TELAIO = "#ffffff", BORDO = "#b9ae9c", VETRO_A = "#cfe3ee", VETRO_B = "#eef6fa";
const TESSUTO = "#b3a796", TESSUTO_SCURO = "#9a8d7b", METALLO = "#8e9499", ARANCIO = "#e98a1e", INCHIOSTRO = "#1f2a33";

const defs = (id: string) => `<defs>
<linearGradient id="v${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${VETRO_A}"/><stop offset=".7" stop-color="${VETRO_B}"/><stop offset="1" stop-color="#dfeadf"/></linearGradient>
<linearGradient id="t${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${TESSUTO_SCURO}"/><stop offset=".15" stop-color="${TESSUTO}"/><stop offset=".85" stop-color="${TESSUTO}"/><stop offset="1" stop-color="${TESSUTO_SCURO}"/></linearGradient>
<pattern id="h${id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="${MURO_SCURO}"/><line x1="0" y1="0" x2="0" y2="4" stroke="#c5b9a4" stroke-width="1.2"/></pattern>
<pattern id="p${id}" width="6" height="3.2" patternUnits="userSpaceOnUse"><rect width="6" height="3.2" fill="#d9cfc0"/><path d="M0 0H6" stroke="#b5a893" stroke-width=".7"/><path d="M0 1.6H6" stroke="#ece5da" stroke-width=".5"/></pattern>
</defs>`;

/** Paesaggio leggero dietro il vetro. */
const paesaggio = (id: string, x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#v${id})"/><path d="M${x} ${y + h * 0.78} Q${x + w * 0.3} ${y + h * 0.66} ${x + w * 0.55} ${y + h * 0.74} T${x + w} ${y + h * 0.7} V${y + h} H${x}Z" fill="#c9dcc0" opacity=".8"/>`;

/** Finestra a due ante vista dalla stanza: vano x 50–150, y 34–150 (da davanzale), telaio e ante. Restituisce anche il vetro di ogni anta. */
function finestra(id: string, porta = false): { svg: string; vetri: { x: number; y: number; w: number; h: number }[] } {
  const y0 = 34, y1 = porta ? 166 : 150;
  const vetri = [{ x: 58, y: y0 + 8, w: 34, h: y1 - y0 - 16 }, { x: 108, y: y0 + 8, w: 34, h: y1 - y0 - 16 }];
  let s = `<rect x="44" y="${y0 - 6}" width="112" height="${y1 - y0 + 12}" fill="${MURO_SCURO}"/>`;
  s += `<rect x="50" y="${y0}" width="100" height="${y1 - y0}" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/>`;
  for (const v of vetri) s += `<rect x="${v.x - 4}" y="${v.y - 4}" width="${v.w + 8}" height="${v.h + 8}" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".5"/>${paesaggio(id, v.x, v.y, v.w, v.h)}<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="none" stroke="${BORDO}" stroke-width=".4"/>`;
  s += `<rect x="96" y="${(y0 + y1) / 2 - 7}" width="2.2" height="12" rx="1" fill="${METALLO}"/>`;
  if (!porta) s += `<rect x="40" y="150" width="120" height="5" fill="#f4efe6" stroke="${BORDO}" stroke-width=".5"/>`;
  return { svg: s, vetri };
}

const etichetta = (x: number, y: number, tx: number, ty: number, testo: string, ancora: "start" | "end" = "start", fs = 7.8) =>
  `<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}" stroke="${ARANCIO}" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="1.4" fill="${ARANCIO}"/>` +
  `<text x="${tx + (ancora === "start" ? 1.5 : -1.5)}" y="${ty + fs * 0.32}" font-size="${fs}" font-family="Helvetica,Arial" font-weight="700" fill="${INCHIOSTRO}" text-anchor="${ancora}">${testo}</text>`;

const catena = (x: number, y: number, h: number) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}" stroke="${METALLO}" stroke-width="1" stroke-dasharray="1 .6"/><circle cx="${x}" cy="${y + h + 1.2}" r="1.3" fill="${METALLO}"/>`;
const scena = (id: string, corpo: string, alto = 180) =>
  `<svg viewBox="0 0 200 ${alto}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${defs(id)}<rect width="200" height="${alto}" fill="${MURO}"/>${corpo}</svg>`;

// ---------- viste frontali ----------
export function fronteXs(): string {
  const id = "xs", f = finestra(id);
  let s = f.svg;
  for (const v of f.vetri) {
    const h = v.h * 0.55;
    s += `<rect x="${v.x - 1}" y="${v.y - 3.6}" width="${v.w + 2}" height="3.6" rx="1.8" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".5"/>`;
    s += `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${h}" fill="url(#t${id})"/><rect x="${v.x}" y="${v.y + h}" width="${v.w}" height="2" rx="1" fill="#f2efe9" stroke="${BORDO}" stroke-width=".4"/>`;
    s += catena(v.x + v.w - 2, v.y, h + 14);
  }
  s += etichetta(140, 39, 198, 20, "sull'anta", "end") + etichetta(75, 72, 42, 64, "tessuto", "end");
  return scena(id, s);
}
export function fronteCatena(): string {
  const id = "ca", f = finestra(id);
  let s = f.svg;
  s += `<rect x="36" y="14" width="128" height="7" rx="3.5" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".6"/><rect x="33" y="13" width="4" height="9" fill="${METALLO}"/><rect x="163" y="13" width="4" height="9" fill="${METALLO}"/>`;
  s += `<rect x="38" y="21" width="124" height="88" fill="url(#t${id})"/><rect x="38" y="109" width="124" height="2.6" rx="1.3" fill="#f2efe9" stroke="${BORDO}" stroke-width=".4"/>`;
  s += catena(160, 21, 110);
  s += etichetta(36, 17, 14, 8, "sul muro", "start") + etichetta(100, 60, 100, 172, "copre tutto il vano", "start");
  return scena(id, s);
}
export function fronteLookIn(): string {
  const id = "li", f = finestra(id);
  let s = f.svg;
  for (const v of f.vetri) {
    const h = v.h * 0.6;
    s += `<rect x="${v.x - 2}" y="${v.y - 4}" width="${v.w + 4}" height="5" rx="1" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".5"/>`;
    s += `<rect x="${v.x - 2.4}" y="${v.y}" width="2.4" height="${v.h}" fill="#ece8e0" stroke="${BORDO}" stroke-width=".35"/><rect x="${v.x + v.w}" y="${v.y}" width="2.4" height="${v.h}" fill="#ece8e0" stroke="${BORDO}" stroke-width=".35"/>`;
    s += `<rect x="${v.x}" y="${v.y + 1}" width="${v.w}" height="${h}" fill="url(#t${id})"/><rect x="${v.x - 2}" y="${v.y + h}" width="${v.w + 4}" height="2.4" rx="1" fill="#f2efe9" stroke="${BORDO}" stroke-width=".4"/>`;
  }
  s += etichetta(107, 90, 198, 112, "guide ai lati", "end") + etichetta(120, 39, 198, 20, "cassonetto", "end");
  return scena(id, s);
}
export function fronteCassonetto(): string {
  const id = "cs", f = finestra(id);
  let s = f.svg;
  s += `<rect x="0" y="0" width="200" height="8" fill="#f6f2ea"/><line x1="0" y1="8" x2="200" y2="8" stroke="${BORDO}" stroke-width=".5"/>`;
  s += `<rect x="38" y="8" width="124" height="11" rx="1.5" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".6"/><rect x="38" y="16" width="124" height="3" fill="#e4dfd5"/>`;
  s += `<rect x="40" y="19" width="120" height="100" fill="url(#t${id})"/><rect x="40" y="119" width="120" height="2.6" rx="1.3" fill="#f2efe9" stroke="${BORDO}" stroke-width=".4"/>`;
  s += catena(157, 19, 116);
  s += etichetta(70, 13, 20, 26, "cassonetto", "start") + etichetta(185, 5, 198, 30, "soffitto", "end");
  return scena(id, s);
}
export function fronteEclypser(): string {
  const id = "ec", f = finestra(id);
  let s = f.svg;
  const [a, b] = f.vetri;
  // anta sinistra: tessuto dal basso a metà (cielo libero); anta destra: tutta chiusa
  const plisse = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#p${id})"/><rect x="${x}" y="${y - 1.6}" width="${w}" height="1.8" fill="#f5f2ec" stroke="${BORDO}" stroke-width=".35"/><rect x="${x}" y="${y + h - .4}" width="${w}" height="1.8" fill="#f5f2ec" stroke="${BORDO}" stroke-width=".35"/>`;
  s += plisse(a.x, a.y + a.h * 0.42, a.w, a.h * 0.58) + plisse(b.x, b.y + 1.6, b.w, b.h * 0.62);
  s += etichetta(70, a.y + 14, 44, a.y + 4, "cielo", "end") + etichetta(80, a.y + a.h * 0.7, 44, a.y + a.h * 0.8, "sul vetro", "end") + etichetta(132, b.y + b.h * 0.3, 198, b.y + b.h * 0.15, "si ferma", "end");
  return scena(id, s);
}
export function fronteFox(): string {
  const id = "fx";
  // soffitto in pendenza visto dal basso: lucernario in prospettiva con il plissé che scorre nelle guide
  let s = `<rect width="200" height="180" fill="#f1ece3"/><path d="M0 120 L200 70 V180 H0Z" fill="${MURO}"/><path d="M0 120 L200 70" stroke="${BORDO}" stroke-width=".7"/>`;
  s += `<path d="M48 24 L152 14 L162 84 L40 100Z" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".7"/>`;
  s += `<path d="M55 30 L146 21 L154 78 L48 92Z" fill="url(#v${id})"/>`;
  s += `<path d="M55 30 L146 21 L150 50 L51 62Z" fill="url(#p${id})" stroke="${BORDO}" stroke-width=".4"/><path d="M51 62 L150 50" stroke="#f5f2ec" stroke-width="2.4"/>`;
  s += `<path d="M53 30 L46 93" stroke="#ece8e0" stroke-width="2.4"/><path d="M147 20 L156 79" stroke="#ece8e0" stroke-width="2.4"/>`;
  s += `<line x1="100" y1="56" x2="122" y2="128" stroke="${METALLO}" stroke-width="1.6"/><circle cx="122" cy="129" r="1.8" fill="${METALLO}"/>`;
  s += etichetta(149, 40, 172, 34, "guide", "start") + etichetta(98, 40, 26, 132, "plissé sotto il vetro", "start") + etichetta(120, 122, 198, 142, "asta o motore", "end");
  return scena(id, s);
}

// ---------- sezioni laterali (muro a sinistra = esterno, stanza a destra) ----------
const sezBase = (id: string, porta = false) => {
  const y1 = porta ? 166 : 150;
  return `<rect x="10" y="0" width="34" height="34" fill="url(#h${id})"/><rect x="10" y="${y1}" width="34" height="${180 - y1}" fill="url(#h${id})"/>` +
    `<line x1="44" y1="0" x2="44" y2="34" stroke="${BORDO}" stroke-width=".7"/><line x1="44" y1="${y1}" x2="44" y2="180" stroke="${BORDO}" stroke-width=".7"/>` +
    `<rect x="20" y="34" width="10" height="${y1 - 34}" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/><line x1="25" y1="40" x2="25" y2="${y1 - 6}" stroke="#9cc3d8" stroke-width="2.4"/>` +
    `<text x="4" y="176" font-size="10" font-family="Helvetica,Arial" fill="#8a8f95">fuori</text><text x="190" y="176" font-size="10" font-family="Helvetica,Arial" fill="#8a8f95" text-anchor="end">stanza</text>`;
};
const sezione = (id: string, corpo: string) =>
  `<svg viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${defs(id)}<rect width="200" height="180" fill="#faf7f1"/>${corpo}</svg>`;

export function sezioneXs(): string {
  const id = "sxs";
  let s = sezBase(id);
  s += `<path d="M30 40 C70 40 74 60 70 84" fill="none" stroke="${ARANCIO}" stroke-width=".7" stroke-dasharray="2 1.4"/><path d="M68 80 l2 4.4 2.6-4" fill="none" stroke="${ARANCIO}" stroke-width=".7"/>`;
  s += `<rect x="30" y="38" width="4" height="4" fill="${METALLO}"/><circle cx="36" cy="41" r="2.8" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".6"/><line x1="37.6" y1="43" x2="37.6" y2="104" stroke="${TESSUTO_SCURO}" stroke-width="1.4"/><rect x="36" y="104" width="4" height="2.2" fill="${METALLO}"/>`;
  s += etichetta(36, 41, 80, 30, "sull'anta", "start", 13) + `<text x="78" y="100" font-size="12" font-family="Helvetica,Arial" fill="${INCHIOSTRO}">si apre</text><text x="78" y="114" font-size="12" font-family="Helvetica,Arial" fill="${INCHIOSTRO}">con l'anta</text>`;
  return sezione(id, s);
}
export function sezioneCatena(): string {
  const id = "sca";
  let s = sezBase(id);
  s += `<rect x="44" y="18" width="5" height="7" fill="${METALLO}"/><circle cx="54" cy="21" r="5" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".7"/><line x1="58.6" y1="22" x2="58.6" y2="132" stroke="${TESSUTO_SCURO}" stroke-width="1.4"/><rect x="57" y="132" width="4.4" height="2.4" fill="${METALLO}"/>`;
  s += etichetta(49, 20, 84, 14, "sul muro", "start", 13) + etichetta(59, 90, 84, 92, "davanti", "start", 13);
  return sezione(id, s);
}
export function sezioneLookIn(): string {
  const id = "sli";
  let s = sezBase(id);
  s += `<rect x="30" y="36" width="5" height="7" rx="1" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".6"/><rect x="30" y="43" width="3" height="101" fill="#ece8e0" stroke="${BORDO}" stroke-width=".35"/><line x1="31.6" y1="43" x2="31.6" y2="110" stroke="${TESSUTO_SCURO}" stroke-width="1.3"/>`;
  s += etichetta(35, 39, 76, 30, "cassonetto", "start", 13) + etichetta(33, 120, 76, 120, "guida", "start", 13);
  return sezione(id, s);
}
export function sezioneCassonetto(): string {
  const id = "scs";
  let s = `<rect x="44" y="0" width="156" height="8" fill="#f1ece3"/><line x1="44" y1="8" x2="200" y2="8" stroke="${BORDO}" stroke-width=".6"/>` + sezBase(id);
  s += `<rect x="48" y="8" width="14" height="13" rx="2" fill="#f7f4ee" stroke="${BORDO}" stroke-width=".7"/><circle cx="55" cy="14" r="3.6" fill="none" stroke="${BORDO}" stroke-width=".5"/><line x1="59" y1="21" x2="59" y2="128" stroke="${TESSUTO_SCURO}" stroke-width="1.4"/><rect x="57.4" y="128" width="4.4" height="2.4" fill="${METALLO}"/>`;
  s += etichetta(62, 14, 84, 22, "cassonetto", "start", 13) + etichetta(55, 14, 84, 34, "rullo dentro", "start", 13);
  return sezione(id, s);
}
export function sezioneEclypser(): string {
  const id = "sec";
  let s = sezBase(id);
  let z = "M26.4 76";
  for (let y = 76; y < 142; y += 3) z += ` L28.6 ${y + 1.5} L26.4 ${y + 3}`;
  s += `<path d="${z}" fill="none" stroke="${TESSUTO_SCURO}" stroke-width=".7"/>`;
  s += etichetta(27.5, 100, 70, 92, "sul vetro", "start", 13) + etichetta(27.5, 60, 70, 56, "libero", "start", 13);
  return sezione(id, s);
}
export function sezioneFox(): string {
  const id = "sfx";
  let s = `<path d="M0 120 L200 20 V0 H0Z" fill="url(#h${id})"/><path d="M0 132 L200 32" stroke="${BORDO}" stroke-width=".6"/><path d="M0 120 L200 20 V32 L0 132Z" fill="url(#h${id})"/>`;
  s += `<path d="M70 85 L130 55" stroke="#9cc3d8" stroke-width="3"/><path d="M66 88 L134 54" stroke="${TELAIO}" stroke-width="1.2"/>`;
  s += `<path d="M74 92 L102 78" stroke="${TESSUTO_SCURO}" stroke-width="1.6"/><path d="M72 95 L132 65" stroke="#d6d0c6" stroke-width="1.2" stroke-dasharray="3 1"/>`;
  s += etichetta(88, 85, 110, 120, "plissé in guida", "start", 13) + etichetta(120, 60, 150, 76, "vetro", "start", 13);
  s += `<text x="4" y="12" font-size="10" font-family="Helvetica,Arial" fill="#8a8f95">tetto</text><text x="190" y="176" font-size="10" font-family="Helvetica,Arial" fill="#8a8f95" text-anchor="end">stanza</text>`;
  return sezione(id, s);
}

export const DISEGNI: Record<string, { fronte: () => string; sezione: () => string }> = {
  xs: { fronte: fronteXs, sezione: sezioneXs },
  catena: { fronte: fronteCatena, sezione: sezioneCatena },
  lookin: { fronte: fronteLookIn, sezione: sezioneLookIn },
  cassonetto: { fronte: fronteCassonetto, sezione: sezioneCassonetto },
  eclypser: { fronte: fronteEclypser, sezione: sezioneEclypser },
  foxgarden: { fronte: fronteFox, sezione: sezioneFox },
};
