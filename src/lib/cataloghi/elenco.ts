// Cataloghi e schede P&C a portata di mano dei commerciali (Ugo 17/12/2026): tutte le schede tecniche fatte da noi (con logo e dati P&C,
// mai il nome del fornitore) divise per tipo di prodotto, più i cataloghi completi. Modulo puro e testato.
import { tutteLeSchede, type SchedaCliente } from "../preventivi/scheda-cliente";

/** Pagine del catalogo serramenti (si aggiorna quando si rigenera il PDF). */
const PAGINE_CATALOGO_SERRAMENTI = 29;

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

export type Famiglia = "INDOOR" | "OUTDOOR";
// Stessa struttura del sito gruppopec.com (Catalogo › Prodotti Indoor / Prodotti Outdoor) e del listino delle offerte: una linea unica,
// poi le categorie del sito nello stesso ordine. Le categorie senza schede (Inferriate, Persiane, Zanzariere, Piscine) compaiono da sole quando arrivano.
const GRUPPI: { famiglia: Famiglia; gruppo: string; icona: string; chiavi: (c: string) => boolean }[] = [
  { famiglia: "INDOOR", gruppo: "Infissi", icona: "🪟", chiavi: (c) => /^(OPTIMA|ZENITH|FIDRA|PLASMA30|PLASMAWOOD|FENIX|FENIXTV|PLASMASLIM|PLASMASLIMK|CELINI|ALZANTE_)/.test(c) },
  { famiglia: "INDOOR", gruppo: "Porte", icona: "🚪", chiavi: (c) => ["KOPEN", "PORTEECO"].includes(c) },
  { famiglia: "INDOOR", gruppo: "Tapparelle", icona: "🎚️", chiavi: (c) => c.startsWith("TAPPARELLE_") },
  { famiglia: "INDOOR", gruppo: "Tende per infissi", icona: "🪟", chiavi: (c) => ["ECLYPSER", "FOXGARDEN"].includes(c) },
  { famiglia: "INDOOR", gruppo: "Persiane", icona: "🏠", chiavi: () => false },
  { famiglia: "INDOOR", gruppo: "Zanzariere", icona: "🦟", chiavi: () => false },
  { famiglia: "OUTDOOR", gruppo: "Inferriate", icona: "🔒", chiavi: () => false },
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

/** Tutti i cataloghi, per gruppo, con i cataloghi completi in testa a ogni gruppo; ricerca facoltativa (tutte le parole, senza accenti). */
export function elencoCataloghi(ricerca = ""): GruppoCatalogo[] {
  const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const parole = norm(ricerca).split(/\s+/).filter(Boolean);
  const ok = (v: VoceCatalogo) => { const t = norm(`${v.titolo} ${v.descrizione}`); return parole.every((p) => t.includes(p)); };
  const schede = tutteLeSchede().filter((s) => !fuoriElenco(s.chiave));
  const gruppi: GruppoCatalogo[] = GRUPPI.map((g) => ({
    famiglia: g.famiglia, gruppo: g.gruppo, icona: g.icona,
    voci: [...CATALOGHI_COMPLETI.filter((c) => c.gruppo === g.gruppo), ...schede.filter((s) => g.chiavi(s.chiave)).map(daScheda)].filter(ok),
  }));
  const usate = new Set(GRUPPI.flatMap((g) => schede.filter((s) => g.chiavi(s.chiave)).map((s) => s.chiave)));
  const altre = schede.filter((s) => !usate.has(s.chiave)).map(daScheda).filter(ok);
  if (altre.length) gruppi.push({ famiglia: "OUTDOOR", gruppo: "Altri prodotti", icona: "📦", voci: altre });
  return gruppi.filter((g) => g.voci.length > 0);
}
