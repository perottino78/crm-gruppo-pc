// Disegni nostri (SVG) per il «Catalogo zanzariere P&C»: come si apre ogni famiglia, vista dalla stanza. Niente marchi, niente misure del fornitore.
// viewBox 200 × 170: muro chiaro, vano, telaio della zanzariera, rete a trama fine, frecce arancio per il movimento.

const MURO = "#efe9dd", VANO = "#cfe0ea", CIELO = "#e4eef3", TELAIO = "#e8e4da", BORDO = "#8c8a84", RETE = "#6f7c86", ARANCIO = "#f39a1d";

const defs = (id: string) => `<defs>
<pattern id="r${id}" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0H3M0 0V3" stroke="${RETE}" stroke-width=".35" opacity=".55"/></pattern>
<linearGradient id="c${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CIELO}"/><stop offset="1" stop-color="${VANO}"/></linearGradient>
<marker id="f${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${ARANCIO}"/></marker></defs>`;

const fondo = (id: string, porta: boolean) => {
  const [x, y, w, h] = porta ? [60, 18, 80, 140] : [40, 30, 120, 96];
  return `<rect width="200" height="170" fill="${MURO}"/>${porta ? `<rect x="0" y="158" width="200" height="12" fill="#d9d1c2"/>` : `<rect x="34" y="126" width="132" height="6" rx="1" fill="#ddd5c6"/>`}
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#c${id})" stroke="${BORDO}" stroke-width="1"/>`;
};
const freccia = (id: string, d: string, doppia = false) =>
  `<path d="${d}" fill="none" stroke="${ARANCIO}" stroke-width="3" stroke-linecap="round" marker-end="url(#f${id})"${doppia ? ` marker-start="url(#f${id})"` : ""}/>`;
const svg = (id: string, corpo: string) => `<svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg">${defs(id)}${corpo}</svg>`;

/** Pannello fisso: telaio perimetrale con gli angolari, la rete resta sempre in sede. */
const fissa = () => svg("fi", `${fondo("fi", false)}
<rect x="44" y="34" width="112" height="88" fill="url(#rfi)" stroke="${TELAIO}" stroke-width="5"/>
${[[44, 34], [156, 34], [44, 122], [156, 122]].map(([x, y]) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" rx="1" fill="#55595c"/>`).join("")}
<text x="100" y="82" font-size="11" text-anchor="middle" fill="#5b6268" font-family="Helvetica" font-weight="700">FISSA</text>`);

/** Verticale a molla: cassonetto in alto, la rete scende e risale da sola. */
const verticale = () => svg("ve", `${fondo("ve", false)}
<rect x="38" y="22" width="124" height="12" rx="5" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".8"/>
<rect x="40" y="34" width="5" height="92" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".5"/><rect x="155" y="34" width="5" height="92" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".5"/>
<rect x="45" y="34" width="110" height="58" fill="url(#rve)"/><rect x="43" y="90" width="114" height="6" rx="2" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/>
<path d="M100 96v8" stroke="#55595c" stroke-width="1"/><circle cx="100" cy="106" r="2.4" fill="#55595c"/>
${freccia("ve", "M176 104V44", true)}`);

/** Da incasso: cassonetto e guide spariscono nel vano, si vede solo la rete. */
const incasso = () => svg("in", `${fondo("in", false)}
<rect x="34" y="16" width="132" height="14" fill="#d8d0bf"/><rect x="40" y="22" width="120" height="8" fill="${TELAIO}" opacity=".7"/>
<path d="M40 22h120" stroke="${BORDO}" stroke-dasharray="3 2" stroke-width=".8"/>
<rect x="40" y="30" width="120" height="66" fill="url(#rin)"/><rect x="40" y="94" width="120" height="5" rx="2" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/>
<text x="100" y="13" font-size="8.5" text-anchor="middle" fill="#6a6f75" font-family="Helvetica">cassonetto nel muro</text>
${freccia("in", "M176 100V40", true)}`);

/** Laterale a rullo: cassonetto verticale su un lato, la rete scorre di lato su una guida a pavimento sottilissima. */
const laterale = () => svg("la", `${fondo("la", true)}
<rect x="56" y="16" width="10" height="142" rx="4" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".8"/>
<rect x="66" y="20" width="48" height="138" fill="url(#rla)"/><rect x="112" y="18" width="6" height="140" rx="2" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/>
<rect x="56" y="156.6" width="88" height="1.6" fill="#55595c"/>
${freccia("la", "M126 86H160")}${freccia("la", "M150 100H122")}
<text x="100" y="168" font-size="7.5" text-anchor="middle" fill="#6a6f75" font-family="Helvetica">guida a terra quasi piatta</text>`);

/** Plissé: rete a soffietto che si raccoglie in pochi centimetri. */
const plisse = () => {
  let z = "";
  for (let i = 0; i < 18; i++) z += `${i ? "L" : "M"}${66 + i * 3.1} ${i % 2 ? 26 : 156}`;
  return svg("pl", `${fondo("pl", true)}
<rect x="58" y="18" width="84" height="4" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".5"/><rect x="58" y="155" width="84" height="3" fill="#55595c"/>
<rect x="58" y="22" width="8" height="133" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/>
<path d="${z}" fill="none" stroke="${RETE}" stroke-width=".7"/><rect x="118" y="22" width="7" height="133" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/>
${freccia("pl", "M130 88H164")}${freccia("pl", "M156 104H128")}`);
};

/** Pannelli scorrevoli: due ante con rete su binario, una scorre davanti all'altra. */
const pannelli = () => svg("pa", `${fondo("pa", true)}
<rect x="60" y="18" width="80" height="4" fill="${TELAIO}"/><rect x="60" y="154" width="80" height="4" fill="#55595c"/>
<rect x="62" y="22" width="40" height="132" fill="url(#rpa)" stroke="${TELAIO}" stroke-width="4"/>
<rect x="96" y="24" width="40" height="130" fill="url(#rpa)" stroke="#d7d2c6" stroke-width="4"/><rect x="99" y="82" width="3" height="16" rx="1" fill="#55595c"/>
${freccia("pa", "M150 70H180")}${freccia("pa", "M172 86H146")}`);

/** Anta battente: si apre come una porta, su cerniere, e si richiude con il magnete. */
const anta = () => svg("an", `${fondo("an", true)}
<path d="M62 20 L112 30 L112 150 L62 156 Z" fill="url(#ran)" stroke="${TELAIO}" stroke-width="4" stroke-linejoin="round"/>
<path d="M64 98 L110 98" stroke="${TELAIO}" stroke-width="3"/><circle cx="106" cy="92" r="2.6" fill="#55595c"/>
${[40, 130].map((y) => `<rect x="58" y="${y}" width="5" height="9" rx="1" fill="#55595c"/>`).join("")}
<path d="M138 156 A76 76 0 0 0 112 112" fill="none" stroke="${ARANCIO}" stroke-width="2" stroke-dasharray="4 3"/>
${freccia("an", "M128 70 Q150 80 146 112")}`);

/** Antivento: grande rete verticale con catena o motore, tenuta nelle guide anche con le raffiche. */
const antivento = () => svg("av", `${fondo("av", false)}
<rect x="34" y="20" width="132" height="14" rx="2" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".8"/>
<rect x="36" y="34" width="6" height="92" fill="${TELAIO}"/><rect x="158" y="34" width="6" height="92" fill="${TELAIO}"/>
<rect x="42" y="34" width="116" height="80" fill="url(#rav)"/><rect x="40" y="112" width="120" height="6" rx="2" fill="${TELAIO}" stroke="${BORDO}" stroke-width=".6"/>
<path d="M166 34v58" stroke="#55595c" stroke-width="1.4" stroke-dasharray="1.6 1.4"/>
${[54, 76, 98].map((y) => `<path d="M8 ${y} q10 -6 22 0 t20 0" fill="none" stroke="#7aa7c2" stroke-width="2.2" stroke-linecap="round"/>`).join("")}
<path d="M42 40c3 18 -3 36 0 70M158 40c-3 18 3 36 0 70" stroke="${ARANCIO}" stroke-width="1.6" fill="none"/>`);

export const DISEGNI: Record<string, () => string> = { fissa, verticale, incasso, laterale, plisse, pannelli, anta, antivento };
