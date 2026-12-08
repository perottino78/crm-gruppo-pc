// Serramenti in PVC FENIX (Ugo 8/12/2026): due listini del fornitore con i prezzi già al cliente — «FENIX K 2026 UKW 1.2» (zona climatica F,
// vetrocamera doppio, prefisso FENIX_, garanzia 20 anni) e «FENIX 2026 UKW 1.0» (zona climatica F, triplo vetro, prefisso FENIXTV_, garanzia 15 anni).
// Nell'offerta il prodotto è UNO solo, «Fenix»: prima si sceglie la zona climatica (= sottogruppo, come per lo Zenith), poi Finestre/Portefinestre
// e il tipo di anta. Le griglie larghezza × altezza (mm) stanno in prisma/seed-data/fenix_prodotti.json (scripts/listini/estrai_fenix.py;
// «*» = primo prezzo disponibile). Optional sulla falsa riga di Optima e Plasma 30 (stessi accessori), con le regole dei colori dei fogli Fenix.
// Modulo puro: lo usano il caricamento automatico (fenix-server.ts), la rotta api/admin/seed-fenix, la pagina dell'offerta e il selettore.
import { formeSpeciali, vetriSpeciali } from "./serramenti-comuni";

export const PREFISSO_FENIX = "FENIX_";
export const PREFISSO_FENIX_TV = "FENIXTV_";
export const SOTTOGRUPPO_FENIX = "PVC — Fenix — zona climatica F · doppio vetro (Uw 1,2)";
export const SOTTOGRUPPO_FENIX_TV = "PVC — Fenix — zona climatica F · triplo vetro (Uw 1,0)";
export const VERSIONE_FENIX = "2026-12-08";

/** Tipologia del listino Fenix (doppio o triplo vetro)? «FENIX_» non comprende «FENIXTV_». */
export const eFenix = (tipologia: string) => tipologia.startsWith(PREFISSO_FENIX) || tipologia.startsWith(PREFISSO_FENIX_TV);
export const triploVetroFenix = (tipologia: string) => tipologia.startsWith(PREFISSO_FENIX_TV);

type Apertura = { label: string; foto: string; descrizione: string; portafinestra: boolean };
// Le chiavi senza prefisso valgono per le due versioni. Disegni = quelli di Fidra (stesse aperture; bilico e traslante ripartito usano i più vicini).
const APERTURE: Record<string, Apertura> = {
  F1A: { label: "Finestra 1 anta", foto: "f1a.png", portafinestra: false, descrizione: "Finestra 1 anta (anta-ribalta)" },
  F2A: { label: "Finestra 2 ante", foto: "f2a.png", portafinestra: false, descrizione: "Finestra 2 ante (anta-ribalta + anta)" },
  F3A: { label: "Finestra 3 ante", foto: "f3a.png", portafinestra: false, descrizione: "Finestra 3 ante" },
  FF: { label: "Fisso (specchiatura fissa)", foto: "ff.png", portafinestra: false, descrizione: "Specchiatura fissa; per 2 o più specchiature si somma la singola" },
  W: { label: "Wasistas", foto: "w.png", portafinestra: false, descrizione: "Specchiatura a wasistas" },
  BILICO: { label: "Bilico", foto: "w.png", portafinestra: false, descrizione: "Finestra a bilico" },
  PF1A: { label: "Portafinestra 1 anta", foto: "pf1a.png", portafinestra: true, descrizione: "Portafinestra 1 anta, tutto telaio" },
  PF1A_SOGLIA: { label: "Portafinestra 1 anta — soglia ribassata", foto: "pf1a-soglia.png", portafinestra: true, descrizione: "Portafinestra 1 anta con soglia in alluminio ribassata" },
  PF2A: { label: "Portafinestra 2 ante", foto: "pf2a.png", portafinestra: true, descrizione: "Portafinestra 2 ante" },
  PF2A_SOGLIA: { label: "Portafinestra 2 ante — soglia ribassata", foto: "pf2a-soglia.png", portafinestra: true, descrizione: "Portafinestra 2 ante con soglia in alluminio ribassata" },
  PF3A: { label: "Portafinestra 3 ante", foto: "pf3a.png", portafinestra: true, descrizione: "Portafinestra 3 ante" },
  PF3A_SOGLIA: { label: "Portafinestra 3 ante — soglia ribassata", foto: "pf3a-soglia.png", portafinestra: true, descrizione: "Portafinestra 3 ante con soglia in alluminio ribassata" },
  TRASLANTE: { label: "Traslante con fisso laterale", foto: "traslante.png", portafinestra: true, descrizione: "Scorrevole traslante: anta a ribalta che scorre su fisso laterale" },
  TRASLANTE_RIP: { label: "Traslante con anta fissa laterale ripartita", foto: "traslante.png", portafinestra: true, descrizione: "Scorrevole traslante con anta fissa laterale ripartita" },
};

export type TipologiaFenix = Apertura & { triplo: boolean; apertura: string };

/** Le 28 tipologie: 14 doppio vetro (FENIX_) + 14 triplo vetro (FENIXTV_). */
export const TIPOLOGIE_FENIX: Record<string, TipologiaFenix> = Object.fromEntries(
  [false, true].flatMap((triplo) =>
    Object.entries(APERTURE).map(([k, a]) => [`${triplo ? PREFISSO_FENIX_TV : PREFISSO_FENIX}${k}`, { ...a, triplo, apertura: k }]),
  ),
);

export const labelFenix = (tipologia: string) => {
  const t = TIPOLOGIE_FENIX[tipologia];
  return t ? `Fenix${t.triplo ? " triplo vetro" : ""} — ${t.label}` : null;
};

/** Listini degli optional per la tipologia: «FENIX» comune + colori della zona + finestre/portefinestre + wasistas + fuori misura. */
export function listiniFenix(tipologia: string): string[] {
  const t = TIPOLOGIE_FENIX[tipologia];
  if (!t) return [];
  return [
    "FENIX",
    t.triplo ? "FENIX_TV" : "FENIX_K",
    t.portafinestra ? "FENIX_PF" : "FENIX_F",
    ...(t.apertura === "W" ? ["FENIX_WAS"] : []),
    "FENIX_FUORI300",
  ];
}

export const GUIDA_FENIX =
  "Prezzo dalla griglia del listino Fenix (misura uguale o subito superiore). Doppio vetro (Uw 1,2): bianco e avorio in massa e altri colori interni compresi, colori esterni +35%. " +
  "Triplo vetro (Uw 1,0): bianco e avorio in massa compresi, altri colori +35%, bicolore +35%. " +
  "Misure speciali: chiedere fattibilità tecnica.";

const DESCRIZIONE_ZONA = (triplo: boolean) =>
  triplo
    ? "zona climatica F, vetrocamera con triplo vetro (trasmittanza Uw 1,0), garanzia 15 anni"
    : "zona climatica F, vetrocamera doppio (trasmittanza Uw 1,2), garanzia 20 anni";

/** Descrizione del modello (scheda interna): zona climatica e regole di prezzo dei colori. */
export function descrizioneFenix(tipologia: string): string {
  const t = TIPOLOGIE_FENIX[tipologia];
  if (!t) return "";
  const colori = t.triplo
    ? "Bianco e avorio in massa compresi, altri colori +35% (bicolore +35%)."
    : "Bianco e avorio in massa e altri colori interni compresi, colori esterni +35%.";
  return `Serramento in PVC Fenix — ${DESCRIZIONE_ZONA(t.triplo)}. ${t.descrizione}. Prezzo di listino. ${colori}`;
}

export type OptionalFenix = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string };

export function optionalFenix(): OptionalFenix[] {
  const o = (categoria: string, nome: string, valore: number, listino = "FENIX", tipoPrezzo: "FISSO" | "PERCENTUALE" = "FISSO", unita: string | null = null): OptionalFenix =>
    ({ categoria, nome, tipoPrezzo, valore, unita, listino });
  return [
    // Zona F, doppio vetro (Fenix K UKW 1.2): bianco, avorio e altri colori interni al prezzo standard, esterni «special» +35%
    o("Colore esterno", "Bianco massa", 0, "FENIX_K"),
    o("Colore esterno", "Avorio massa", 0, "FENIX_K"),
    o("Colore esterno", "Altri colori esterni (special, a campione)", 35, "FENIX_K", "PERCENTUALE"),
    o("Colore interno", "Bianco massa", 0, "FENIX_K"),
    o("Colore interno", "Avorio massa", 0, "FENIX_K"),
    o("Colore interno", "Altri colori interni (a campione)", 0, "FENIX_K"),
    o("Colore interno", "Uguale all'esterno", 0, "FENIX_K"),
    // Zona F, triplo vetro (Fenix UKW 1.0): bianco e avorio compresi, altri colori «special» +35%, bicolore +35% (una volta sola)
    o("Colore esterno", "Bianco massa", 0, "FENIX_TV"),
    o("Colore esterno", "Avorio massa", 0, "FENIX_TV"),
    o("Colore esterno", "Altri colori (special, a campione)", 35, "FENIX_TV", "PERCENTUALE"),
    o("Colore interno", "Bianco massa", 0, "FENIX_TV"),
    o("Colore interno", "Avorio massa", 0, "FENIX_TV"),
    o("Colore interno", "Uguale all'esterno", 0, "FENIX_TV"),
    o("Colore interno", "Altro colore con esterno bianco o avorio (bicolore)", 35, "FENIX_TV", "PERCENTUALE"),
    o("Colore interno", "Altro colore diverso dall'esterno colorato (bicolore: il +35% è già nel colore esterno)", 0, "FENIX_TV"),
    // Accessori e lavorazioni: gli stessi di Optima e Plasma 30
    o("Vetri", "Vetro STC (a vetro)", 150, "FENIX", "FISSO", "vetro"),
    o("Vetri", "Vetro satinato (ad anta)", 90, "FENIX_F", "FISSO", "anta"),
    o("Vetri", "Vetro satinato (ad anta)", 150, "FENIX_PF", "FISSO", "anta"),
    o("Maniglie e ferramenta", "Maniglia passante con cilindro europeo", 500),
    o("Maniglie e ferramenta", "Motore per wasistas (bianco o nero, con pulsante; corrente a carico del cliente)", 350, "FENIX_WAS"),
    o("Maniglie e ferramenta", "Antifurto con cavo da 3 m (non scontabile)", 45),
    o("Traversi e pannelli", "Traverso aggiuntivo laterale (cad.)", 90),
    o("Traversi e pannelli", "Traverso aggiuntivo verticale (cad.)", 120),
    o("Traversi e pannelli", "Pannello fisso aggiuntivo (cad.)", 100, "FENIX_PF"),
    o("Traversi e pannelli", "Foro per passagatto (il cliente fornisce il passagatto, o traverso + pannello fisso)", 150),
    o("Misure e lavorazioni", "Oltre le misure di listino: ogni 10 cm in più (L o H)", 300, "FENIX_FUORI300"),
    o("Misure e lavorazioni", "Serramento curvo o sagomato", 40, "FENIX", "PERCENTUALE"),
    ...formeSpeciali("FENIX", false),
    ...vetriSpeciali("FENIX"),
    o("Misure e lavorazioni", "Minimo di produzione (meno di 3 pezzi, fissi meno di 2)", 450),
    o("Misure e lavorazioni", "Trasporto pezzi fuori sagoma", 350),
    o("Servizi al contratto", "Autoscala dal 3° piano in su", 700),
    o("Servizi al contratto", "Autoscala dal 7° piano in su", 900),
    o("Servizi al contratto", "Autoscala su suolo pubblico senza parcheggio interno (in più)", 500),
    o("Servizi al contratto", "Pratica ENEA (gestione e presentazione)", 350),
    o("Servizi al contratto", "Smaltimento cartongesso (al mq)", 300, "FENIX", "FISSO", "mq"),
    o("Servizi al contratto", "Smontaggio e smaltimento veranda esistente (a corpo)", 500),
  ];
}

export const CATALOGHI_FENIX = [{ nome: "Scheda tecnica Fenix K (PVC-alluminio, doppio vetro)", url: "/cataloghi/fenix-k/Fenix-K-scheda-tecnica.pdf" }];
export const CATALOGHI_FENIX_TV = [{ nome: "Scheda tecnica Fenix triplo vetro", url: "/cataloghi/fenix-triplo/Fenix-triplo-vetro-scheda-tecnica.pdf" }];

/** Descrizioni tecniche brevi per il cliente, stampate nell'offerta sotto l'elenco puntato (dalle schede tecniche P&C di Ugo, 8/12/2026). */
export const DESCRIZIONE_CLIENTE_FENIX =
  "Serramento Fenix K in PVC-alluminio, zona climatica F: profilo a 6 camere con cartelline in alluminio sul lato esterno, rinforzi in acciaio zincato, " +
  "tre guarnizioni di battuta, telaio fisso 82 mm, vetrocamera da 28 a 44 mm (Ug 0,6-1,1 W/m²K). Trasmittanza telaio Uf 1,1 W/m²K, " +
  "permeabilità all'aria classe 4, tenuta all'acqua 9A, resistenza al vento C4. Ferramenta perimetrale antieffrazione, colori interno ed esterno combinabili. Garanzia 20 anni.";
export const DESCRIZIONE_CLIENTE_FENIX_TV =
  "Serramento Fenix in PVC con triplo vetro di serie, zona climatica F: profilo a 6 camere con rinforzi in acciaio zincato, tre guarnizioni di battuta, " +
  "telaio 76 mm con schiuma poliuretanica nell'anta, vetrocamera da 28 a 44 mm. Trasmittanza telaio Uf 1,02 W/m²K (centro telaio 0,83), " +
  "permeabilità all'aria classe 4, tenuta all'acqua 9A, resistenza al vento C4. Ferramenta perimetrale antieffrazione. Garanzia 15 anni.";
