// Dati del «Catalogo tapparelle P&C» completo (Ugo 17/12/2026: «un catalogo unito di tutto, con motori ecc.»): tutte le famiglie di avvolgibili
// (alluminio e acciaio coibentati, estrusi e sicurezza, PVC), la guida alla scelta del motore, i motori e l'elenco degli accessori.
// Le 8 famiglie che hanno già la loro scheda (tapparelle-schede.ts) sono riprese da lì; le altre 12 (L08, L8P, L09, L14, L15, C09, C12, Aléa,
// Secure E09-E13) hanno i dati dal catalogo 2026 del fornitore, estratti da `scripts/listini/estrai_catalogo_tapparelle.py` in catalogo-tapparelle-dati.json.
// Il fornitore non è mai nominato. Modulo puro (nessun accesso al database): lo usano lo script che genera il PDF e i test.
import dati from "./catalogo-tapparelle-dati.json";
import { SCHEDE_TAPPARELLE, type SchedaTapparella } from "./tapparelle-schede";

export type SezioneFamiglie = "ALLUMINIO" | "ACCIAIO" | "ESTRUSI" | "PVC";

export type FamigliaCatalogo = SchedaTapparella & {
  sezione: SezioneFamiglie;
  /** diametro del rullo della tabella dei diametri di avvolgimento (60 di serie, 70 per la Secure E12) */
  rullo: number;
  /** seconda tabella di diametri, per il rullo da 40 mm (solo le famiglie che lo prevedono) */
  diametriRullo40?: [number, number][];
  /** chiave della famiglia nella guida alla scelta del motore (assente per Aléa, che il catalogo non riporta) */
  guidaMotore?: string;
};

export const SEZIONI_FAMIGLIE: { id: SezioneFamiglie; titolo: string; intro: string }[] = [
  { id: "ALLUMINIO", titolo: "Tapparelle in alluminio coibentato", intro: "Stecche in alluminio con schiuma poliuretanica: isolano dal caldo, dal freddo e dai rumori e non richiedono manutenzione. Dalle nuove Ariel, Zazà e Aléa ai profili di sempre." },
  { id: "ACCIAIO", titolo: "Tapparelle in acciaio coibentato", intro: "Stecche in acciaio coibentato per chi cerca la massima robustezza: media o alta densità della schiuma." },
  { id: "ESTRUSI", titolo: "Alluminio estruso: frangisole e sicurezza", intro: "Avvolgibili in alluminio estruso: i frangisole a lamelle orientabili, la tapparella autobloccante Lupin e la linea blindata Secure." },
  { id: "PVC", titolo: "Tapparelle in PVC", intro: "Avvolgibili in PVC: indeformabili, isolanti e pratiche, in più pesi del telo." },
];

const D = dati as unknown as {
  famiglie: Record<string, { misura: string; barre: number; larghezzaMax: number; diametri: Record<string, number[][]>; guide: string[]; terminali: string[]; catenacci: string[] }>;
  guideFamiglie: Record<string, string[]>;
  motori: { codice: string; descrizione: string; coppia: number; rullo: number; giri: number; watt: number; ampere: string; kg: string }[];
  guida: { profilo: string; rullo: number; livelli: number; righe: string[] }[];
  coppie: number[];
};

const coppie = (a: number[][]): [number, number][] => a.map(([h, d]) => [h, d]);
const mm = (misura: string) => misura.replace("x", " × ") + " mm";
const MINIMO_12 = "Minimo fatturabile per telo finito: 1,2 m²";
const MINIMO_15 = "Minimo fatturabile per telo finito: 1,5 m²";
const NOTA_COLORI = "Colori a video e in stampa indicativi: fa fede il campionario. P&C verifica le misure in fase di rilievo.";
const FORNITURA = "Tapparella finita, stecca su misura o barra";
const COLORI_ALU = { titolo: "Colori del campionario", testo: "Tinte unite, colori particolari, Raffaello ed effetto legno. Guide e terminali in colori RAL o ossidati." };

type Nuova = {
  id: string; slug: string; nome: string; sottotitolo: string; cliente: string; punti: string[]; materiale: string; densita: string; tappo: string;
  minimo: string; foto: string; sezione: SezioneFamiglie; guidaMotore?: string; larghezza?: string; colori: { titolo: string; testo: string }[]; nota?: string; prefisso?: string;
};

function nuova(n: Nuova): FamigliaCatalogo {
  const f = D.famiglie[n.id];
  const d60 = n.id === "E12" ? f.diametri["70"] : f.diametri["60"];
  return {
    slug: n.slug, chiave: `CATALOGO_${n.id}`, prefisso: n.prefisso ?? `TAPPARELLE_PRC_${n.id}_`, nome: n.nome, sottotitolo: n.sottotitolo, descrizioneCliente: n.cliente,
    punti: n.punti,
    dati: [
      ["Materiale", n.materiale],
      ["Misura nominale della stecca", mm(f.misura)],
      ["Barre per 1 m di altezza", String(f.barre)],
      [n.larghezza ?? "Larghezza massima", `${f.larghezzaMax} mm`],
      ["Densità", n.densita],
      ["Tappo", n.tappo],
      ["Fornitura", FORNITURA],
      ["Guide compatibili", f.guide.join(" · ")],
      ["Terminali compatibili", f.terminali.map((t) => t.replace("TI09REVERSE", "TI09 REVERSE")).join(" · ")],
      ["Misura fatturata", n.minimo],
    ],
    diametri: coppie(d60), foto: n.foto, colori: n.colori, nota: n.nota ?? NOTA_COLORI,
    sezione: n.sezione, rullo: n.id === "E12" ? 70 : 60, guidaMotore: n.guidaMotore,
    diametriRullo40: f.diametri["40"] ? coppie(f.diametri["40"]) : undefined,
  };
}

const NUOVE: FamigliaCatalogo[] = [
  nuova({
    id: "ALEA", slug: "alea", nome: "Tapparella Aléa", sezione: "ALLUMINIO", foto: "/immagini/tapparelle/pracal/alea.jpg",
    sottotitolo: "Alluminio coibentato dal design compatto: profilo sottile e piatto, ingombro ridotto nel cassonetto",
    cliente: "Tapparella in alluminio coibentato con profilo sottile e piatto: avvolgimento rapido e ingombro ridotto, ideale per cassonetti compatti. Con l'asola Maxi (4 × 160 mm) entrano più luce e più aria anche a telo abbassato.",
    punti: [
      "Profilo sottile e piatto: avvolgimento rapido e ingombro ridotto, ideale dove lo spazio nel cassonetto è poco.",
      "Tre varianti: Essential, Maxi e Screen. L'asola Maxi (4 × 160 mm) dà più luce naturale e un ottimo ricircolo d'aria, anche a telo abbassato.",
      "Più luce, più aria, più design: stile contemporaneo, ecologica ed efficiente.",
      "Alta o media densità della schiuma; disponibile in 70 colori.",
    ],
    materiale: "Alluminio coibentato", densita: "Alta o media", tappo: "Spillato o avvitato", minimo: MINIMO_15, larghezza: "Larghezza massima consigliata",
    colori: [{ titolo: "70 colori", testo: "Tinte unite, colori particolari, Raffaello ed effetto legno; guide e terminali in colori RAL o ossidati." }, { titolo: "Nelle varianti", testo: "Alcuni colori del campionario Aléa non sono disponibili e il Matt non è disponibile (Essential e Maxi). Aléa Screen: i colori con asterisco hanno un aumento del 15%." }],
    nota: "Colori a video e in stampa indicativi: fa fede il campionario. Il catalogo non riporta la guida alla scelta del motore per Aléa: chiedere all'ufficio tecnico.",
    prefisso: "TAPPARELLE_PRC_ALEA",
  }),
  nuova({
    id: "L08", slug: "l08", nome: "Tapparella L08", sezione: "ALLUMINIO", foto: "/immagini/tapparelle/pracal/l08.jpg", guidaMotore: "L08",
    sottotitolo: "Profilo in alluminio coibentato di media densità, il classico per cassonetti e rulli ridotti",
    cliente: "Tapparella in alluminio coibentato di media densità: isolamento termico e acustico e più sicurezza. Adatta anche ai rulli da 40 mm.",
    punti: ["Profilo in alluminio coibentato, disponibile in media densità.", "Isolamento termico, isolamento acustico e più sicurezza.", "Avvolgimento compatto: diametri contenuti sia sul rullo da 60 sia su quello da 40 mm.", "Tappo spillato; si fornisce come tapparella finita, stecca su misura o barra."],
    materiale: "Alluminio coibentato", densita: "Media", tappo: "Spillato", minimo: MINIMO_12, colori: [COLORI_ALU, { titolo: "Guide", testo: "Dalle più sottili (14 × 28 mm) alle guide da cassonetto: l'elenco compatibile è nella scheda e nella sezione Guide." }],
  }),
  nuova({
    id: "L8P", slug: "l8p", nome: "Tapparella L8P", sezione: "ALLUMINIO", foto: "/immagini/tapparelle/pracal/l8p.jpg", guidaMotore: "L8P",
    sottotitolo: "Alluminio coibentato in media e alta densità, con tappo spillato o avvitato",
    cliente: "Tapparella in alluminio coibentato in media o alta densità, con tappo spillato o avvitato: isolamento termico e acustico e più sicurezza.",
    punti: ["Profilo in alluminio coibentato, disponibile in media e in alta densità.", "Isolamento termico, isolamento acustico e più sicurezza.", "Tappo spillato (media densità) o avvitato (alta densità).", "Si fornisce come tapparella finita, stecca su misura o barra."],
    materiale: "Alluminio coibentato", densita: "Media o alta", tappo: "Spillato o avvitato", minimo: MINIMO_12, colori: [COLORI_ALU, { titolo: "Diametri", testo: "Il catalogo riporta i diametri di avvolgimento per il rullo da 60 mm (nella tabella)." }],
  }),
  nuova({
    id: "L09", slug: "l09", nome: "Tapparella L09", sezione: "ALLUMINIO", foto: "/immagini/tapparelle/pracal/l09.jpg", guidaMotore: "L09",
    sottotitolo: "Alluminio coibentato fino a 3,5 m di larghezza, in media e alta densità",
    cliente: "Tapparella in alluminio coibentato in media o alta densità, fino a 3,5 m di larghezza: isolamento termico e acustico e più sicurezza.",
    punti: ["Profilo in alluminio coibentato, in media e in alta densità.", "Isolamento termico, isolamento acustico e più sicurezza.", "Larghezza massima 3,5 m; rullo da 60 o da 40 mm.", "Tappo spillato o avvitato; tapparella finita, stecca su misura o barra."],
    materiale: "Alluminio coibentato", densita: "Media o alta", tappo: "Spillato o avvitato", minimo: MINIMO_12, colori: [COLORI_ALU, { titolo: "Cassonetti piccoli", testo: "Compatibile con i minicassonetti (guida GU5322): vedi la sezione Minicassonetti." }],
  }),
  nuova({
    id: "L14", slug: "l14", nome: "Tapparella L14", sezione: "ALLUMINIO", foto: "/immagini/tapparelle/pracal/l14.jpg", guidaMotore: "L14",
    sottotitolo: "Alluminio coibentato fino a 4,2 m di larghezza, con tappo antivento o a scarpetta",
    cliente: "Tapparella in alluminio coibentato per grandi aperture (fino a 4,2 m), con tappo spillato, avvitato, antivento o a scarpetta.",
    punti: ["Profilo in alluminio coibentato, in media e in alta densità.", "Per grandi aperture: larghezza massima 4,2 m.", "Tappi a scelta: spillato, avvitato, antivento o a scarpetta.", "Più design, isolamento termico e isolamento acustico."],
    materiale: "Alluminio coibentato", densita: "Media o alta", tappo: "Spillato, avvitato, antivento o a scarpetta", minimo: MINIMO_12, colori: [COLORI_ALU, { titolo: "Catenacciolo di sicurezza", testo: "Per il terminale in alluminio e per la stecca: codici nella sezione Accessori." }],
  }),
  nuova({
    id: "L15", slug: "l15", nome: "Tapparella L15", sezione: "ALLUMINIO", foto: "/immagini/tapparelle/pracal/l15.jpg", guidaMotore: "L15",
    sottotitolo: "Alluminio coibentato fino a 4,2 m, disponibile anche nella colorazione Matt",
    cliente: "Tapparella in alluminio coibentato per grandi aperture (fino a 4,2 m), disponibile anche nella colorazione Matt: più design, isolamento termico e acustico.",
    punti: ["Profilo in alluminio coibentato, in media e in alta densità.", "Disponibile anche nella colorazione Matt.", "Per grandi aperture: larghezza massima 4,2 m.", "Tappo spillato, avvitato o antivento; più design e isolamento termico e acustico."],
    materiale: "Alluminio coibentato", densita: "Media o alta", tappo: "Spillato, avvitato o antivento", minimo: MINIMO_12, colori: [COLORI_ALU, { titolo: "Finitura Matt", testo: "Disponibile nella colorazione Matt: da verificare con il campionario." }],
  }),
  nuova({
    id: "C09", slug: "c09", nome: "Tapparella in acciaio C09", sezione: "ACCIAIO", foto: "/immagini/tapparelle/pracal/c09.jpg", guidaMotore: "C09",
    sottotitolo: "Acciaio coibentato in media e alta densità, più sicurezza e isolamento",
    cliente: "Tapparella in acciaio coibentato, in media o alta densità: più sicurezza, isolamento termico e isolamento acustico.",
    punti: ["Profilo in acciaio coibentato, disponibile in media e in alta densità.", "Più sicurezza, isolamento termico e isolamento acustico.", "Larghezza massima 3,5 m; rullo da 60 o da 40 mm.", "Tappo spillato o avvitato; tapparella finita, stecca su misura o barra."],
    materiale: "Acciaio coibentato", densita: "Media o alta", tappo: "Spillato o avvitato", minimo: MINIMO_12,
    colori: [{ titolo: "Colori dell'acciaio", testo: "Tinte unite, colori particolari, Superior, Raffaello ed effetto legno. Guide e terminali in colori RAL o ossidati." }, { titolo: "Guide con zanzariera", testo: "Compatibile con la guida G85I predisposta per le zanzariere." }],
  }),
  nuova({
    id: "C12", slug: "c12", nome: "Tapparella in acciaio C12", sezione: "ACCIAIO", foto: "/immagini/tapparelle/pracal/c12.jpg", guidaMotore: "C12",
    sottotitolo: "Acciaio coibentato fino a 4,2 m: più luce, più sicurezza e più ventilazione",
    cliente: "Tapparella in acciaio coibentato per grandi aperture (fino a 4,2 m), in media o alta densità: più luce, più sicurezza e più ventilazione.",
    punti: ["Profilo in acciaio coibentato, in media e in alta densità.", "Più luce, più sicurezza, più ventilazione.", "Per grandi aperture: larghezza massima 4,2 m.", "Tappo spillato o avvitato; tapparella finita, stecca su misura o barra."],
    materiale: "Acciaio coibentato", densita: "Media o alta", tappo: "Spillato o avvitato", minimo: MINIMO_12,
    colori: [{ titolo: "Colori dell'acciaio", testo: "Tinte unite, colori particolari, Superior, Raffaello ed effetto legno. Guide e terminali in colori RAL o ossidati." }, { titolo: "Catenacciolo di sicurezza", testo: "Per il terminale e per la stecca: codici nella sezione Accessori." }],
  }),
  nuova({
    id: "E09", slug: "secure-e09", nome: "Tapparella blindata Secure E09", sezione: "ESTRUSI", foto: "/immagini/tapparelle/pracal/secure09.jpg", guidaMotore: "E09",
    sottotitolo: "Avvolgibile blindato in alluminio estruso, linea Secure: più luce, più sicurezza, più ventilazione",
    cliente: "Avvolgibile blindato in alluminio estruso della linea Secure, pensato per proteggere gli spazi interni: resistente alle intemperie, durevole e senza manutenzione. Certificazioni antieffrazione su richiesta.",
    punti: ["Alluminio estruso, completamente riciclabile: impatto ambientale zero.", "Resistente alle intemperie, durevole nel tempo e senza manutenzione.", "Più luce, più sicurezza, più ventilazione.", "Certificazioni antieffrazione su richiesta all'ufficio tecnico."],
    materiale: "Alluminio estruso", densita: "—", tappo: "—", minimo: MINIMO_12,
    colori: [{ titolo: "Colori Secure", testo: "Tinte unite, colori particolari, Raffaello ed effetto legno. Guide e terminali in colori RAL o ossidati." }, { titolo: "Rullo", testo: "Rullo da 60 mm: diametri di avvolgimento nella tabella." }],
  }),
  nuova({
    id: "E11", slug: "secure-e11", nome: "Tapparella blindata Secure E11", sezione: "ESTRUSI", foto: "/immagini/tapparelle/pracal/secure11.jpg", guidaMotore: "E11",
    sottotitolo: "Avvolgibile blindato in alluminio estruso, fino a 4,2 m di larghezza",
    cliente: "Avvolgibile blindato in alluminio estruso della linea Secure, per grandi aperture (fino a 4,2 m): resistente alle intemperie, durevole e senza manutenzione. Certificazioni su richiesta.",
    punti: ["Alluminio estruso, completamente riciclabile.", "Per grandi aperture: larghezza massima 4,2 m.", "Più luce, più sicurezza, più ventilazione; tappo avvitato.", "Certificazioni antieffrazione su richiesta all'ufficio tecnico."],
    materiale: "Alluminio estruso", densita: "—", tappo: "Avvitato", minimo: MINIMO_12,
    colori: [{ titolo: "Colori Secure", testo: "Tinte unite, colori particolari, Raffaello ed effetto legno. Guide e terminali in colori RAL o ossidati." }, { titolo: "Rullo", testo: "Rullo da 60 mm: diametri di avvolgimento nella tabella." }],
  }),
  nuova({
    id: "E12", slug: "secure-e12", nome: "Tapparella blindata Secure E12", sezione: "ESTRUSI", foto: "/immagini/tapparelle/pracal/secure12.jpg", guidaMotore: "E12",
    sottotitolo: "Avvolgibile blindato in alluminio estruso, per rullo da 70 mm e grandi aperture",
    cliente: "Avvolgibile blindato in alluminio estruso della linea Secure per grandi aperture (fino a 4,2 m), con rullo da 70 mm e rostro antivento. Certificazioni su richiesta.",
    punti: ["Alluminio estruso, completamente riciclabile.", "Per grandi aperture: larghezza massima 4,2 m; rullo da 70 mm.", "Tappo avvitato e rostro antivento; più luce, più sicurezza, più ventilazione.", "Certificazioni antieffrazione su richiesta all'ufficio tecnico."],
    materiale: "Alluminio estruso", densita: "—", tappo: "Avvitato, con rostro antivento", minimo: MINIMO_12,
    colori: [{ titolo: "Colori Secure", testo: "Tinte unite, colori particolari, Raffaello ed effetto legno. Guide e terminali in colori RAL o ossidati." }, { titolo: "Rullo da 70 mm", testo: "I diametri di avvolgimento in tabella sono calcolati sul rullo da 70 mm." }],
  }),
  nuova({
    id: "E13", slug: "secure-e13", nome: "Tapparella blindata Secure E13", sezione: "ESTRUSI", foto: "/immagini/tapparelle/pracal/secure13.jpg", guidaMotore: "E13",
    sottotitolo: "Avvolgibile blindato in alluminio estruso, fino a 4,2 m di larghezza",
    cliente: "Avvolgibile blindato in alluminio estruso della linea Secure, per grandi aperture (fino a 4,2 m): resistente alle intemperie, durevole e senza manutenzione. Certificazioni su richiesta.",
    punti: ["Alluminio estruso, completamente riciclabile.", "Per grandi aperture: larghezza massima 4,2 m.", "Più luce, più sicurezza, più ventilazione; tappo avvitato.", "Certificazioni antieffrazione su richiesta all'ufficio tecnico."],
    materiale: "Alluminio estruso", densita: "—", tappo: "Avvitato", minimo: MINIMO_12,
    colori: [{ titolo: "Colori Secure", testo: "Tinte unite, colori particolari, Raffaello ed effetto legno. Guide e terminali in colori RAL o ossidati." }, { titolo: "Rullo", testo: "Rullo da 60 mm: diametri di avvolgimento nella tabella." }],
  }),
];

/** Chiave della guida alla scelta del motore e sezione delle 8 famiglie che hanno già la scheda. */
const GIA_FATTE: Record<string, { sezione: SezioneFamiglie; guidaMotore: string; guide: string }> = {
  "tapparelle-ariel": { sezione: "ALLUMINIO", guidaMotore: "ARIEL", guide: "ARIEL" },
  "tapparelle-zaza": { sezione: "ALLUMINIO", guidaMotore: "ZAZA", guide: "ZAZA" },
  "tapparelle-bicolore": { sezione: "ALLUMINIO", guidaMotore: "BICOLORE", guide: "BICOLORE" },
  "tapparelle-panoramica": { sezione: "ALLUMINIO", guidaMotore: "PANORAMICA", guide: "PANORAMICA" },
  "tapparelle-obliqua": { sezione: "ESTRUSI", guidaMotore: "OBLIQUA", guide: "OBLIQUA" },
  "tapparelle-lupin": { sezione: "ESTRUSI", guidaMotore: "LUPIN", guide: "LUPIN" },
  "tapparelle-soleil": { sezione: "PVC", guidaMotore: "SOLEIL", guide: "SOLEIL" },
  "tapparelle-vega": { sezione: "PVC", guidaMotore: "VEGA", guide: "VEGA" },
};

function dellaScheda(s: SchedaTapparella): FamigliaCatalogo {
  const x = GIA_FATTE[s.slug];
  const guide = D.guideFamiglie[x.guide] ?? [];
  const dati = [...s.dati];
  const i = dati.findIndex(([k]) => k.startsWith("Misura fatturata"));
  const riga: [string, string] = ["Guide compatibili", guide.join(" · ")];
  if (guide.length) dati.splice(i < 0 ? dati.length : i, 0, riga);
  return { ...s, dati, sezione: x.sezione, rullo: 60, guidaMotore: x.guidaMotore };
}

/** Nell'ordine in cui compaiono nel catalogo, sezione per sezione. */
export const FAMIGLIE_CATALOGO: FamigliaCatalogo[] = (() => {
  const gia = SCHEDE_TAPPARELLE.map(dellaScheda);
  const per = (slug: string) => [...gia, ...NUOVE].find((f) => f.slug === slug)!;
  const ordine: Record<SezioneFamiglie, string[]> = {
    ALLUMINIO: ["tapparelle-ariel", "tapparelle-zaza", "alea", "tapparelle-bicolore", "tapparelle-panoramica", "l08", "l8p", "l09", "l14", "l15"],
    ACCIAIO: ["c09", "c12"],
    ESTRUSI: ["tapparelle-obliqua", "tapparelle-lupin", "secure-e09", "secure-e11", "secure-e12", "secure-e13"],
    PVC: ["tapparelle-soleil", "tapparelle-vega"],
  };
  return SEZIONI_FAMIGLIE.flatMap((s) => ordine[s.id].map(per));
})();

// ---------- motori ----------
export type MotoreCatalogo = { codice: string; tipo: string; coppia: number; rullo: number; giri: number; watt: string; ampere: string; kg: string };

/** Per MOT120FE il catalogo riporta gli stessi valori elettrici del 50 Nm (228 W, 0,99 A, 2,85 kg): non si scrivono finché non sono confermati. */
const DA_CONFERMARE = new Set(["MOT120FE"]);

export function tipoMotore(codice: string): string {
  if (/FESHORT$/.test(codice)) return "3 fine corsa elettrici, versione corta";
  if (/SMSHORT$/.test(codice)) return "Senza manovra di soccorso, versione corta";
  if (/FE$/.test(codice)) return "3 fine corsa elettrici (con radiocomando)";
  if (/RM$/.test(codice)) return "Con radiocomando";
  if (/CM$/.test(codice)) return "Con manovra di soccorso";
  if (/SM$/.test(codice)) return "Senza manovra di soccorso";
  return "";
}

export const MOTORI: MotoreCatalogo[] = D.motori.map((m) => ({
  codice: m.codice, tipo: tipoMotore(m.codice), coppia: m.coppia, rullo: m.rullo, giri: m.giri,
  watt: DA_CONFERMARE.has(m.codice) ? "da confermare" : String(m.watt), ampere: DA_CONFERMARE.has(m.codice) ? "—" : m.ampere, kg: DA_CONFERMARE.has(m.codice) ? "—" : m.kg,
}));

// ---------- guida alla scelta del motore ----------
export const ALTEZZE_GUIDA = Array.from({ length: 21 }, (_, i) => 100 + i * 10);
export const LARGHEZZE_GUIDA = Array.from({ length: 24 }, (_, i) => 70 + i * 10);
export const COPPIE_GUIDA = D.coppie;

const NOMI_GUIDA: Record<string, string> = {
  L08: "L08", L8P: "L8P", L09: "L09", L14: "L14", L15: "L15", ZAZA: "Zazà", ARIEL: "Ariel", BICOLORE: "Bicolore", OBLIQUA: "Obliqua",
  E09: "Secure E09", LUPIN: "Lupin", E11: "Secure E11", E12: "Secure E12", C09: "C09 acciaio", E13: "Secure E13", C12: "C12 acciaio",
  VEGA: "Vega (profilo M13)", PANORAMICA: "Panoramica", SOLEIL: "Soleil (profilo MSO)",
};
export type GuidaMotore = { chiave: string; nome: string; rullo: number; coppie: number[]; righe: number[][] };

export const GUIDA_MOTORI: GuidaMotore[] = D.guida.map((g) => ({
  chiave: g.profilo, nome: NOMI_GUIDA[g.profilo] ?? g.profilo, rullo: g.rullo, coppie: COPPIE_GUIDA.slice(0, g.livelli),
  righe: g.righe.map((r) => r.split("").map(Number)),
}));

/** Coppia minima (Nm) consigliata dalla guida per una tapparella larga `larghezzaCm` e alta `altezzaCm`; la misura si arrotonda per eccesso ai 10 cm. */
export function coppiaConsigliata(chiave: string, larghezzaCm: number, altezzaCm: number): number | null {
  const g = GUIDA_MOTORI.find((x) => x.chiave === chiave);
  if (!g) return null;
  const col = Math.ceil((Math.max(larghezzaCm, 70) - 70) / 10);
  const riga = Math.ceil((Math.max(altezzaCm, 100) - 100) / 10);
  if (col > 23 || riga > 20) return null;
  return g.coppie[g.righe[riga][col]] ?? null;
}
