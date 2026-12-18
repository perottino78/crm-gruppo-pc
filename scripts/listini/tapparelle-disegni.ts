// Disegni nostri (SVG) per il «Catalogo tapparelle P&C»: com'è fatta una tapparella (vista frontale con il cassonetto aperto),
// le icone dei comandi e lo schema delle misure. Nessun disegno del fornitore.
const AR = "#f3a51d", INK = "#1f2a33", MURO = "#e9e3d6", MURO2 = "#d9d0bf", ALU = "#c9ced3", ALU2 = "#9aa3ab", VETRO = "#cfe3ec";

const num = (n: number, x: number, y: number, lx: number, ly: number) =>
  `<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="${INK}" stroke-width="0.7"/><circle cx="${x}" cy="${y}" r="1.8" fill="${INK}"/>` +
  `<circle cx="${lx}" cy="${ly}" r="7" fill="${AR}"/><text x="${lx}" y="${ly + 3.3}" font-size="9.5" font-weight="800" text-anchor="middle" fill="#fff" font-family="Helvetica, Arial">${n}</text>`;

/** Vista frontale: muro, cassonetto aperto con il rullo e il telo avvolto, guide, telo a metà, terminale, cinghia e avvolgitore. */
export function anatomia(): string {
  const stecche = Array.from({ length: 9 }, (_, i) => {
    const y = 78 + i * 11;
    return `<rect x="88" y="${y}" width="124" height="10" rx="2" fill="url(#gs)"/><line x1="92" y1="${y + 5}" x2="208" y2="${y + 5}" stroke="#aeb6bd" stroke-width="0.5" stroke-dasharray="7 4"/>`;
  }).join("");
  const giri = [26, 22, 18, 14].map((r) => `<circle cx="150" cy="44" r="${r}" fill="none" stroke="${ALU2}" stroke-width="3.2"/>`).join("");
  return `<svg viewBox="0 0 300 250" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f3"/><stop offset=".55" stop-color="${ALU}"/><stop offset="1" stop-color="#b6bdc4"/></linearGradient>
<linearGradient id="gv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4f0f5"/><stop offset="1" stop-color="${VETRO}"/></linearGradient></defs>
<rect x="0" y="0" width="300" height="250" fill="#f6f2ea"/>
<rect x="50" y="10" width="200" height="226" fill="${MURO}"/>
<rect x="80" y="14" width="140" height="60" fill="#3a434b"/><rect x="84" y="18" width="132" height="52" fill="#4a545c"/>
${giri}<circle cx="150" cy="44" r="9" fill="#6b747c" stroke="#2c343a" stroke-width="1.4"/><polygon points="150,38 155,41 155,47 150,50 145,47 145,41" fill="#2c343a"/>
<path d="M176 44 L212 44 L212 78" fill="none" stroke="${ALU2}" stroke-width="3.2"/>
<rect x="80" y="74" width="140" height="4" fill="${MURO2}"/>
<rect x="88" y="176" width="124" height="44" fill="url(#gv)"/><line x1="150" y1="176" x2="150" y2="220" stroke="#fff" stroke-width="2.5"/>
${stecche}
<rect x="87" y="176" width="126" height="7" rx="1.5" fill="#7d868e"/>
<rect x="82" y="78" width="7" height="142" fill="#8c959d"/><rect x="211" y="78" width="7" height="142" fill="#8c959d"/>
<rect x="74" y="220" width="152" height="8" fill="#cfc6b4"/>
<rect x="230" y="128" width="9" height="20" rx="2" fill="#6b747c"/><line x1="234.5" y1="78" x2="234.5" y2="128" stroke="#5a5a5a" stroke-width="2"/><line x1="234.5" y1="148" x2="234.5" y2="160" stroke="#5a5a5a" stroke-width="2"/>
<path d="M216 44 Q234 44 234.5 78" fill="none" stroke="#5a5a5a" stroke-width="2"/>
${num(1, 110, 22, 30, 24)}${num(2, 150, 44, 268, 34)}${num(3, 150, 120, 268, 104)}${num(4, 86, 150, 30, 150)}${num(5, 120, 180, 30, 192)}${num(6, 234, 138, 268, 166)}
</svg>`;
}

/** Icone dei comandi, 60 × 60. */
export const ICONE: Record<string, () => string> = {
  cinghia: () => `<svg viewBox="0 0 60 60"><rect x="22" y="4" width="16" height="52" rx="3" fill="#e7e1d4"/><rect x="25" y="30" width="10" height="16" rx="2" fill="${INK}"/><line x1="30" y1="4" x2="30" y2="30" stroke="${AR}" stroke-width="3"/></svg>`,
  argano: () => `<svg viewBox="0 0 60 60"><rect x="24" y="6" width="12" height="14" rx="2" fill="${INK}"/><line x1="30" y1="20" x2="30" y2="48" stroke="#8c959d" stroke-width="3"/><path d="M30 48 h12 v6" fill="none" stroke="${AR}" stroke-width="3"/></svg>`,
  motore: () => `<svg viewBox="0 0 60 60"><rect x="6" y="22" width="48" height="16" rx="8" fill="#8c959d"/><rect x="40" y="22" width="14" height="16" rx="3" fill="${INK}"/><path d="M14 14 q16 -8 32 0" fill="none" stroke="${AR}" stroke-width="3"/><path d="M19 8 q11 -5 22 0" fill="none" stroke="${AR}" stroke-width="2.4"/></svg>`,
};

/** Schema delle misure che prende il consulente: luce L × H, cassonetto e spazio di avvolgimento. */
export function misure(): string {
  return `<svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg">
<rect x="0" y="0" width="220" height="200" fill="#f6f2ea"/><rect x="30" y="18" width="160" height="170" fill="${MURO}"/>
<rect x="58" y="24" width="104" height="34" fill="#4a545c"/><circle cx="110" cy="41" r="13" fill="none" stroke="${ALU}" stroke-width="5"/>
<rect x="62" y="62" width="96" height="112" fill="${VETRO}"/><rect x="62" y="62" width="96" height="40" fill="url(#g2)"/>
<defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f3"/><stop offset="1" stop-color="${ALU}"/></linearGradient></defs>
<line x1="62" y1="186" x2="158" y2="186" stroke="${AR}" stroke-width="1.6"/><path d="M62 183 v6 M158 183 v6" stroke="${AR}" stroke-width="1.6"/>
<text x="110" y="197" font-size="10" text-anchor="middle" font-weight="800" fill="${INK}" font-family="Helvetica, Arial">L</text>
<line x1="170" y1="62" x2="170" y2="174" stroke="${AR}" stroke-width="1.6"/><path d="M167 62 h6 M167 174 h6" stroke="${AR}" stroke-width="1.6"/>
<text x="180" y="122" font-size="10" font-weight="800" fill="${INK}" font-family="Helvetica, Arial">H</text>
<line x1="46" y1="24" x2="46" y2="58" stroke="${INK}" stroke-width="1.2"/><path d="M43 24 h6 M43 58 h6" stroke="${INK}" stroke-width="1.2"/>
<text x="20" y="44" font-size="8" font-weight="700" fill="${INK}" font-family="Helvetica, Arial">Ø</text>
</svg>`;
}
