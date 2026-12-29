// Cataloghi e schede P&C a portata di mano dei commerciali (Ugo 17/12/2026): tutte le schede tecniche fatte da noi (con logo e dati P&C,
// mai il nome del fornitore) divise per tipo di prodotto, più i cataloghi completi. Modulo puro e testato.
import { tutteLeSchede, type SchedaCliente } from "../preventivi/scheda-cliente";

/** Pagine del catalogo serramenti (si aggiorna quando si rigenera il PDF). */
const PAGINE_CATALOGO_SERRAMENTI = 29;

/** I tre marchi con il loro catalogo: ognuno ha il suo permesso (Ugo 29/12/2026: «ogni catalogo lo può leggere il commerciale con i permessi diversi»). */
export type Marchio = "PEC" | "PURAFONTE" | "SOLARIS";
export const MARCHI: { chiave: Marchio; nome: string; icona: string; permesso: string }[] = [
  { chiave: "PEC", nome: "P&C", icona: "🏠", permesso: "cataloghi.pec" },
  { chiave: "PURAFONTE", nome: "Purafonte", icona: "💧", permesso: "cataloghi.purafonte" },
  { chiave: "SOLARIS", nome: "Solaris", icona: "☀️", permesso: "cataloghi.solaris" },
];
export const eMarchio = (x: unknown): x is Marchio => x === "PEC" || x === "PURAFONTE" || x === "SOLARIS";
/** Gruppo dei cataloghi generali (uno per marchio): in cima alla pagina, fuori da Indoor e Outdoor. */
export const GRUPPO_GENERALE = "Catalogo generale";

export type VoceCatalogo = {
  chiave: string;
  titolo: string;
  descrizione: string;
  pdf: string;
  /** anteprima (prima pagina) */
  copertina: string | null;
  pagine: number;
  /** catalogo completo di una famiglia (in evidenza) */
  completo?: boolean;
  /** INTEGRATO = fatto da noi e dentro il CRM; CARICATO = PDF messo dalla pagina «Gestisci cataloghi» */
  origine?: "INTEGRATO" | "CARICATO";
  /** di quale marchio è (di serie P&C) */
  marchio?: Marchio;
};
export type GruppoCatalogo = { famiglia: Famiglia; gruppo: string; icona: string; voci: VoceCatalogo[] };

/** Cataloghi completi (più pagine, fatti da noi con le schede). */
export const CATALOGHI_COMPLETI: (VoceCatalogo & { gruppo: string })[] = [
  {
    gruppo: "Zanzariere", chiave: "CATALOGO_ZANZARIERE", titolo: "Catalogo zanzariere P&C",
    descrizione: "Tutte le zanzariere in un unico catalogo da sfogliare con il cliente: per le finestre il pannello fisso Pratik, le verticali a molla e quelle da incasso; per porte-finestre e porte l'antivento Irene, i pannelli scorrevoli, le plissé, le laterali a rullo Bora e l'anta battente Antarex, con reti, colori, accessori, montaggio e cambio rete.",
    pdf: "/cataloghi/catalogo-zanzariere/Catalogo-zanzariere-PC.pdf", copertina: "/cataloghi/catalogo-zanzariere/copertina.jpg", pagine: 25, completo: true,
  },
  {
    gruppo: "Tende per infissi", chiave: "CATALOGO_TENDE_INTERNE", titolo: "Catalogo tende interne P&C",
    descrizione: "Tutte le tende interne in un unico catalogo da sfogliare con il cliente: Rullo XS, Rullo a catena, Look In e Rullo con cassonetto, le plissé Eclypser sul vetro e Fox Garden per lucernari, con i 17 tessuti a rullo e i loro colori, i tessuti plissé, comandi, montaggio e cambio tessuto.",
    pdf: "/cataloghi/catalogo-tende-interne/Catalogo-tende-interne-PC.pdf", copertina: "/cataloghi/catalogo-tende-interne/copertina.jpg", pagine: 25, completo: true,
  },
  {
    gruppo: "Porte", chiave: "CATALOGO_PORTE", titolo: "Catalogo porte interne P&C",
    descrizione: "Tutte le porte interne in un unico catalogo da sfogliare con il cliente: dalle Porte ECO all'effetto legno, alle laccate opache, pantografate e lucide, fino al raso muro, con i 54 modelli, le finiture, i vetri, le aperture, le misure, gli accessori e le maniglie.",
    pdf: "/cataloghi/catalogo-porte/Catalogo-porte-interne-PC.pdf", copertina: "/cataloghi/catalogo-porte/copertina.jpg", pagine: 34, completo: true,
  },
  {
    gruppo: "Porte", chiave: "CATALOGO_BLINDATI", titolo: "Catalogo porte blindate P&C",
    descrizione: "Tutte le porte blindate in un unico catalogo da sfogliare con il cliente: Classe 3, Classe 4 e due ante, le soluzioni su richiesta (cerniere a scomparsa, taglio termico, taglio fuoco), i pannelli esterni (pantografati, Reno, Etern-all) e interni, i vetri, le serrature, i controtelai, le prestazioni e il confronto.",
    pdf: "/cataloghi/catalogo-blindati/Catalogo-blindati-PC.pdf", copertina: "/cataloghi/catalogo-blindati/copertina.jpg", pagine: 21, completo: true,
  },
  {
    gruppo: "Porte", chiave: "CATALOGO_PORTONCINI", titolo: "Catalogo portoncini d'ingresso P&C",
    descrizione: "Tutti i portoncini d'ingresso in alluminio in un unico catalogo da sfogliare con il cliente: Sistema 100 e Sistema 90, cerniere a scomparsa e bilico, misure, sicurezza RC2-RC4, controllo accessi con impronta e smartphone, le dieci linee di design (Effect, Form, Materika, Vitrum, Lumière, Style, Pure, Classic, Frame, Natural), finiture, vetri, maniglioni e accessori.",
    pdf: "/cataloghi/catalogo-portoncini/Catalogo-portoncini-PC.pdf", copertina: "/cataloghi/catalogo-portoncini/copertina.jpg", pagine: 25, completo: true,
  },
  {
    gruppo: "Pavimenti", chiave: "CATALOGO_PAVIMENTI_GALLEGGIANTI", titolo: "Catalogo pavimenti galleggianti P&C",
    descrizione: "I pavimenti galleggianti per esterni in un unico catalogo da sfogliare con il cliente: gres porcellanato da 20 mm antiscivolo R11 posato a secco su piedini regolabili, dati tecnici, formati 60×60, 90×90 e 30×120, le nove collezioni con colori e pezzi speciali (square border, gradone, bordo e griglia piscina), posa e manutenzione.",
    pdf: "/cataloghi/catalogo-pavimenti-galleggianti/Catalogo-pavimenti-galleggianti-PC.pdf", copertina: "/cataloghi/catalogo-pavimenti-galleggianti/copertina.jpg", pagine: 20, completo: true,
  },
  {
    gruppo: "Persiane", chiave: "CATALOGO_PERSIANE", titolo: "Catalogo persiane in alluminio P&C",
    descrizione: "Tutte le persiane in alluminio in un unico catalogo da sfogliare con il cliente: Persiana 50 e Persiana 45 (a telaio, a cardini, telaio rustico), Nuova Genova, la scorrevole Diana e lo scurone Crono, con le lamelle, le applicazioni, ante e forme, i colori, la verniciatura con 30 anni di garanzia e il confronto.",
    pdf: "/cataloghi/catalogo-persiane/Catalogo-persiane-PC.pdf", copertina: "/cataloghi/catalogo-persiane/copertina.jpg", pagine: 17, completo: true,
  },
  {
    gruppo: "Inferriate", chiave: "CATALOGO_INFERRIATE", titolo: "Catalogo inferriate P&C",
    descrizione: "Tutte le inferriate in un unico catalogo da sfogliare con il cliente: le quattro collezioni di disegni (Trend, Storica, Liberty, Luxury, 33 modelli), le costruzioni, i sistemi di apertura (Cardine, Dual, Dual Jolly, Sbalzo, Pivot, scorrevoli), le grate fisse e spanciate, le forme del vano, la sicurezza, i colori e le certificazioni.",
    pdf: "/cataloghi/catalogo-inferriate/Catalogo-inferriate-PC.pdf", copertina: "/cataloghi/catalogo-inferriate/copertina.jpg", pagine: 23, completo: true,
  },
  {
    gruppo: "Vetrate", chiave: "CATALOGO_VETRATE", titolo: "Catalogo vetrate panoramiche P&C",
    descrizione: "Tutte le vetrate in un unico catalogo da sfogliare con il cliente: Fisso, Scintilla e Brillante a vetro singolo, Solco Pro Cam e Book Pro Cam con vetrocamera, con aperture, pomoli, serrature, chiusure, configurazioni, vetri, colori, porte a vetro e ricambi.",
    pdf: "/cataloghi/catalogo-vetrate/Catalogo-vetrate-PC.pdf", copertina: "/cataloghi/catalogo-vetrate/copertina.jpg", pagine: 26, completo: true,
  },
  {
    gruppo: "Tende da sole", chiave: "CATALOGO_TENDE", titolo: "Catalogo tende da sole P&C",
    descrizione: "Tutte le tende da esterno in un unico catalogo da sfogliare con il cliente: cappottine, tende a caduta, classiche, a bracci, orizzontali per pergolati, tecniche Zip, tenda veranda e tende con cassonetto, con tessuti, comandi e colori.",
    pdf: "/cataloghi/catalogo-tende/Catalogo-tende-PC.pdf", copertina: "/cataloghi/catalogo-tende/copertina.jpg", pagine: 36, completo: true,
  },
  {
    gruppo: "Pergole", chiave: "CATALOGO_PERGOLE", titolo: "Catalogo pergole P&C",
    descrizione: "Tutte le pergole in un unico catalogo da sfogliare con il cliente: tende a pergola (Nuvola, Lucilla, Panarea), Tempra coibentata, bioclimatiche (Wawe, Rain Cover, Solaria, Cielo, Aurora) e coperture All Season Nubes.",
    pdf: "/cataloghi/catalogo-pergole/Catalogo-pergole-PC.pdf", copertina: "/cataloghi/catalogo-pergole/copertina.jpg", pagine: 30, completo: true,
  },
  {
    gruppo: "Infissi", chiave: "CATALOGO_SERRAMENTI", titolo: "Catalogo serramenti P&C",
    descrizione: "Il catalogo unico di finestre e portefinestre, dalla serie più accessibile alla più prestigiosa: Optima 70, Zenith 72, Fidra, Fenix, Plasma 30, Plasma 30 Slim, Plasma 30 K, Linea Acciaio, Plasma 30 Wood e, in fondo, gli alzanti scorrevoli. Da sfogliare con il cliente.",
    pdf: "/cataloghi/catalogo-serramenti/Catalogo-serramenti-PC.pdf", copertina: "/cataloghi/catalogo-serramenti/copertina.jpg", pagine: PAGINE_CATALOGO_SERRAMENTI, completo: true,
  },
  {
    gruppo: "Tapparelle", chiave: "CATALOGO_TAPPARELLE", titolo: "Catalogo tapparelle avvolgibili P&C",
    descrizione: "Il catalogo unico di tutte le tapparelle, dalla più semplice alla più evoluta: PVC, alluminio e acciaio coibentati, linee di design (Ariel, Bicolore, Aléa, Zazà, Panoramica), sicurezza e frangisole; colori, comandi e motori con la guida alla scelta, accessori, confronto e glossario.",
    pdf: "/cataloghi/catalogo-tapparelle/Catalogo-tapparelle-PC.pdf", copertina: "/cataloghi/catalogo-tapparelle/copertina.jpg", pagine: 30, completo: true,
  },
];

/** Cataloghi generali dei tre marchi (uno per marchio, in cima alla loro pagina). */
export const CATALOGHI_MARCHI: (VoceCatalogo & { marchio: Marchio })[] = [
  { marchio: "PEC", chiave: "CATALOGO_PEC_GENERALE", titolo: "Catalogo generale P&C", completo: true, pagine: 9,
    descrizione: "Tutta la gamma P&C in 9 pagine: indice ragionato dei 13 cataloghi di dettaglio per famiglia (infissi e porte, schermature e sicurezza, pergole e tende, vetrate e pavimenti), il Gruppo e come lavoriamo. Senza prezzi.",
    pdf: "/cataloghi/catalogo-pec/Catalogo-PC-generale.pdf", copertina: "/cataloghi/catalogo-pec/copertina.jpg" },
  { marchio: "SOLARIS", chiave: "CATALOGO_SOLARIS", titolo: "Catalogo Solaris", completo: true, pagine: 17,
    descrizione: "Tutta la gamma Solaris in 17 pagine: pacchetti fotovoltaici, pannelli, inverter, batterie di accumulo, pergola fotovoltaica, pompe di calore, climatizzatori, incentivi, comunità energetiche e noleggio operativo. Senza prezzi.",
    pdf: "/cataloghi/catalogo-solaris/Catalogo-Solaris.pdf", copertina: "/cataloghi/catalogo-solaris/copertina.jpg" },
  { marchio: "PURAFONTE", chiave: "CATALOGO_PURAFONTE", titolo: "Catalogo Purafonte", completo: true, pagine: 18,
    descrizione: "Tutta la gamma Purafonte in 18 pagine: frigogasatori sotto e sopra lavello, sistemi di filtrazione, rubinetti e miscelatori, intelligenza Eco-Logic, casa smart, installazione e manutenzione. Senza prezzi.",
    pdf: "/cataloghi/catalogo-purafonte/Catalogo-Purafonte.pdf", copertina: "/cataloghi/catalogo-purafonte/copertina.jpg" },
];

export type Famiglia = "INDOOR" | "OUTDOOR";
// Stessa struttura del sito gruppopec.com (Catalogo › Prodotti Indoor / Prodotti Outdoor) e del listino delle offerte: una linea unica,
// poi le categorie del sito nello stesso ordine. Le categorie senza schede (Inferriate, Persiane, Zanzariere, Piscine) compaiono da sole quando arrivano.
const GRUPPI: { famiglia: Famiglia; gruppo: string; icona: string; chiavi: (c: string) => boolean }[] = [
  { famiglia: "INDOOR", gruppo: "Infissi", icona: "🪟", chiavi: (c) => /^(OPTIMA|ZENITH|FIDRA|PLASMA30|PLASMAWOOD|FENIX|FENIXTV|PLASMASLIM|PLASMASLIMK|CELINI|ALZANTE_)/.test(c) },
  { famiglia: "INDOOR", gruppo: "Porte", icona: "🚪", chiavi: (c) => ["KOPEN", "PORTEECO"].includes(c) },
  { famiglia: "INDOOR", gruppo: "Tapparelle", icona: "🎚️", chiavi: (c) => c.startsWith("TAPPARELLE_") },
  { famiglia: "INDOOR", gruppo: "Tende per infissi", icona: "🪟", chiavi: (c) => ["ECLYPSER", "FOXGARDEN"].includes(c) },
  { famiglia: "INDOOR", gruppo: "Persiane", icona: "🏠", chiavi: () => false },
  { famiglia: "INDOOR", gruppo: "Inferriate", icona: "🔒", chiavi: () => false },
  { famiglia: "INDOOR", gruppo: "Zanzariere", icona: "🦟", chiavi: () => false },
  { famiglia: "OUTDOOR", gruppo: "Pergole", icona: "⛱️", chiavi: (c) => ["LUCILLA", "NUVOLA", "PANAREA", "TEMPRA", "RETRA"].includes(c) },
  { famiglia: "OUTDOOR", gruppo: "Tende da sole", icona: "☂️", chiavi: (c) => c === "VERANDA" },
  { famiglia: "OUTDOOR", gruppo: "Vetrate", icona: "🔲", chiavi: (c) => ["SCINTILLA", "BRILLANTE", "BOOKPROCAM", "SOLCOPROCAM"].includes(c) },
  { famiglia: "OUTDOOR", gruppo: "Pavimenti", icona: "🧱", chiavi: (c) => c === "PAVGAL" },
];

/** Schede di prodotti tolti dal listino (restano nelle offerte già fatte): Lumen K, per noi è il Fenix K (Ugo 17/12/2026). */
export const SCHEDE_NASCOSTE = ["LUMENK"];

/** Schede dei serramenti raccolte nel catalogo unico (Ugo 17/12/2026: «al posto delle schede tecniche sciolte»): nei Cataloghi non compaiono
 *  più da sole. Restano allegabili alle offerte (spunta «Allega la scheda tecnica» sulla riga). */
export const NEL_CATALOGO_SERRAMENTI = (chiave: string) => /^(OPTIMA|ZENITH|FIDRA|PLASMA30|PLASMAWOOD|FENIX|FENIXTV|PLASMASLIM|PLASMASLIMK|ALZANTE_)/.test(chiave);
/** Schede di tapparelle e pergole raccolte nei loro cataloghi unici (Ugo 17/12/2026: «lasciale solo nella scheda prodotto»). */
export const NEL_CATALOGO_TAPPARELLE_PERGOLE = (chiave: string) =>
  chiave.startsWith("TAPPARELLE_") || ["LUCILLA", "NUVOLA", "PANAREA", "TEMPRA", "RETRA", "VERANDA", "SCINTILLA", "BRILLANTE", "BOOKPROCAM", "SOLCOPROCAM", "PORTEECO", "ECLYPSER", "FOXGARDEN"].includes(chiave);
/** Schede che nella pagina Cataloghi non si mostrano da sole (restano nel prodotto e allegabili alle offerte). */
export const fuoriElenco = (chiave: string) =>
  SCHEDE_NASCOSTE.includes(chiave) || NEL_CATALOGO_SERRAMENTI(chiave) || NEL_CATALOGO_TAPPARELLE_PERGOLE(chiave);

export const titoloPulito = (nome: string) => nome.replace(/^Scheda tecnica\s+/i, "").replace(/^./, (c) => c.toUpperCase());

function daScheda(s: SchedaCliente): VoceCatalogo {
  return { chiave: s.chiave, titolo: titoloPulito(s.nome), descrizione: s.descrizione, pdf: s.pdf, copertina: s.pagine[0] ?? null, pagine: s.pagine.length };
}

/** Spostamenti e nascondimenti scelti dalla pagina «Gestisci cataloghi» sui cataloghi integrati (chiave = chiave del catalogo o della scheda). */
export type Modifiche = Record<string, { famiglia?: Famiglia; gruppo?: string; nascosto?: boolean }>;
/** Un catalogo caricato a mano (il PDF sta nel database, si apre da /api/cataloghi/file/<id>). */
export type CatalogoCaricatoVoce = { id: string; titolo: string; descrizione: string; famiglia: string; gruppo: string; pagine: number; haCopertina: boolean };
export type OpzioniElenco = { modifiche?: Modifiche; caricati?: CatalogoCaricatoVoce[]; mostraNascosti?: boolean; /** quale marchio mostrare (di serie P&C; «TUTTI» per la gestione) */ marchio?: Marchio | "TUTTI" };
export type VocePosizionata = VoceCatalogo & { famiglia: Famiglia; gruppo: string; nascosto: boolean; marchio: Marchio };

export const eFamiglia = (x: unknown): x is Famiglia => x === "INDOOR" || x === "OUTDOOR";
export const percorsoCatalogoCaricato = (id: string) => `/api/cataloghi/file/${id}`;
export const percorsoCopertinaCaricata = (id: string) => `/api/cataloghi/copertina/${id}`;

const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Ogni catalogo con la sua posizione (di partenza o scelta dalla gestione), compresi quelli nascosti. */
export function vociPosizionate(opz: OpzioniElenco = {}): VocePosizionata[] {
  const mod = opz.modifiche ?? {};
  const schede = tutteLeSchede().filter((s) => !fuoriElenco(s.chiave));
  const dove = (chiave: string, famiglia: Famiglia, gruppo: string) => {
    const m = mod[chiave];
    return { famiglia: m?.famiglia && eFamiglia(m.famiglia) ? m.famiglia : famiglia, gruppo: m?.gruppo?.trim() || gruppo, nascosto: !!m?.nascosto };
  };
  const out: VocePosizionata[] = [];
  const usate = new Set<string>();
  for (const c of CATALOGHI_COMPLETI) {
    const g = GRUPPI.find((x) => x.gruppo === c.gruppo);
    const { gruppo: _g, ...voce } = c;
    out.push({ ...voce, origine: "INTEGRATO", marchio: "PEC", ...dove(c.chiave, g?.famiglia ?? "OUTDOOR", c.gruppo) });
  }
  for (const g of GRUPPI) for (const s of schede.filter((x) => g.chiavi(x.chiave))) { usate.add(s.chiave); out.push({ ...daScheda(s), origine: "INTEGRATO", marchio: "PEC", ...dove(s.chiave, g.famiglia, g.gruppo) }); }
  for (const s of schede.filter((x) => !usate.has(x.chiave))) out.push({ ...daScheda(s), origine: "INTEGRATO", marchio: "PEC", ...dove(s.chiave, "OUTDOOR", "Altri prodotti") });
  for (const c of opz.caricati ?? []) {
    out.push({
      chiave: `CARICATO:${c.id}`, titolo: c.titolo, descrizione: c.descrizione, pdf: percorsoCatalogoCaricato(c.id),
      copertina: c.haCopertina ? percorsoCopertinaCaricata(c.id) : null, pagine: c.pagine, completo: true, origine: "CARICATO",
      famiglia: eFamiglia(c.famiglia) ? c.famiglia : "INDOOR", gruppo: c.gruppo, nascosto: false, marchio: "PEC",
    });
  }
  for (const c of CATALOGHI_MARCHI) out.push({ ...c, origine: "INTEGRATO", completo: true, ...dove(c.chiave, "INDOOR", GRUPPO_GENERALE) });
  return out;
}

/** Tutti i cataloghi, per gruppo, con i cataloghi completi in testa a ogni gruppo; ricerca facoltativa (tutte le parole, senza accenti).
 *  Con `modifiche` e `caricati` tiene conto di quanto fatto dalla pagina «Gestisci cataloghi». */
export function elencoCataloghi(ricerca = "", opz: OpzioniElenco = {}): GruppoCatalogo[] {
  const parole = norm(ricerca).split(/\s+/).filter(Boolean);
  const ok = (v: VoceCatalogo) => { const t = norm(`${v.titolo} ${v.descrizione}`); return parole.every((p) => t.includes(p)); };
  const marchio = opz.marchio ?? "PEC";
  const tutte = vociPosizionate(opz).filter((v) => (marchio === "TUTTI" || v.marchio === marchio) && (opz.mostraNascosti || !v.nascosto) && ok(v));
  const gruppi: GruppoCatalogo[] = [];
  const cerca = (famiglia: Famiglia, gruppo: string) => gruppi.find((g) => g.famiglia === famiglia && g.gruppo === gruppo);
  // prima i gruppi di sempre, nel loro ordine, poi quelli nuovi (in ordine alfabetico) in fondo alla loro famiglia
  for (const g of GRUPPI) gruppi.push({ famiglia: g.famiglia, gruppo: g.gruppo, icona: g.icona, voci: [] });
  const nuovi = [...new Set(tutte.filter((v) => !cerca(v.famiglia, v.gruppo)).map((v) => `${v.famiglia}|${v.gruppo}`))].sort((a, b) => a.localeCompare(b, "it"));
  for (const n of nuovi) { const [famiglia, gruppo] = n.split("|"); gruppi.push({ famiglia: famiglia as Famiglia, gruppo, icona: gruppo === "Altri prodotti" ? "📦" : "📚", voci: [] }); }
  for (const v of tutte) cerca(v.famiglia, v.gruppo)?.voci.push(v);
  // in ogni gruppo: prima i cataloghi completi, poi le schede; a pari merito resta l'ordine di partenza
  for (const g of gruppi) g.voci = [...g.voci.filter((v) => v.completo), ...g.voci.filter((v) => !v.completo)];
  return gruppi.filter((g) => g.voci.length > 0);
}
