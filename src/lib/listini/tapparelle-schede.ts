// Schede tecniche delle tapparelle avvolgibili (Ugo 16/12/2026, «produci le schede tecniche»): una scheda P&C di 1 pagina per famiglia
// (Ariel, Zazà, Obliqua, Lupin, Bicolore, Panoramica, Soleil, Vega) con logo e dati di P&C; il fornitore non è mai nominato.
// I dati vengono dalle pagine descrittive e dalle tabelle tecniche del catalogo 2026 (misure nominali, barre al metro, larghezza massima,
// diametro di avvolgimento sul rullo da Ø 60). Quello che il catalogo non dice (certificazioni, numero dei colori di alcune famiglie) non è scritto.
// Modulo puro: lo usano `scheda-cliente.ts` (voci in SCHEDE) e lo script `scripts/listini/genera_schede_tapparelle.ts` che crea PDF e pagine JPG.
// (il prefisso è scritto qui e non importato da pracal.ts: quel modulo porta con sé i grandi file dei listini e questo finisce anche nel browser)
const PREFISSO_PRACAL = "TAPPARELLE_PRC_";

export type SchedaTapparella = {
  /** nome della cartella in public/cataloghi e base della chiave della scheda */
  slug: string;
  /** chiave della scheda in SCHEDE (una per famiglia) */
  chiave: string;
  /** prefisso delle tipologie di listino della famiglia (una scheda per tutte le versioni) */
  prefisso: string;
  nome: string;
  sottotitolo: string;
  /** descrizione breve per il cliente, sotto il prodotto nell'offerta stampata */
  descrizioneCliente: string;
  /** punti di forza (elenco puntato nella scheda) */
  punti: string[];
  /** dati tecnici: etichetta, valore */
  dati: [string, string][];
  /** altezza telo (mm) → diametro di avvolgimento sul rullo Ø 60 (mm) */
  diametri: [number, number][];
  diametriNota?: string;
  /** foto della famiglia (cartella public) */
  foto: string;
  /** colori e finiture */
  colori: { titolo: string; testo: string }[];
  nota?: string;
};

const pf = (id: string) => `${PREFISSO_PRACAL}${id}`;

/** Altezze e diametri comuni ad Ariel e Zazà. */
const DIAMETRI_ARIEL: [number, number][] = [[1000, 145], [1200, 155], [1300, 155], [1400, 160], [1500, 170], [1600, 170], [1700, 175], [1800, 180], [1900, 190], [2000, 190], [2200, 200], [2400, 205], [2600, 210], [2800, 220], [3000, 230], [3300, 240]];
/** Altezze e diametri comuni a Soleil e Vega (PVC). */
const DIAMETRI_PVC: [number, number][] = [[1000, 155], [1200, 165], [1300, 170], [1400, 175], [1500, 180], [1600, 185], [1700, 190], [1800, 190], [1900, 195], [2000, 200], [2200, 210], [2400, 220], [2600, 230], [2800, 240], [3000, 245], [3300, 255]];

const MINIMO = "Minimo fatturabile per telo finito: 1,5 m²";
const NOTA_COLORI = "Colori a video e in stampa indicativi: fa fede il campionario.";

export const SCHEDE_TAPPARELLE: SchedaTapparella[] = [
  {
    slug: "tapparelle-ariel", chiave: "TAPPARELLE_ARIEL", prefisso: pf("ARIEL_"), nome: "Tapparella Ariel",
    sottotitolo: "Tapparella in alluminio coibentato con asole larghe: più luce e più aria anche a telo abbassato",
    descrizioneCliente:
      "Tapparella in alluminio coibentato con schiuma poliuretanica ecologica, senza manutenzione. Le asole larghe (4 × 160 mm) fanno entrare più luce e " +
      "garantiscono il ricircolo dell'aria anche a telo abbassato. Media o alta densità, terminale in PVC o in alluminio, fino a 70 colori.",
    punti: [
      "Asole larghe 4 × 160 mm, contro i 2 × 17 mm di quelle tradizionali: oltre il 60% di luce in più a telo abbassato.",
      "Buon ricircolo dell'aria, utile negli ambienti molto umidi.",
      "Stecche in alluminio coibentato con schiuma poliuretanica ecologica: stabili nel tempo e senza manutenzione.",
      "Media o alta densità della schiuma; disponibile anche nella finitura Matt.",
    ],
    dati: [
      ["Materiale", "Alluminio coibentato con schiuma poliuretanica"],
      ["Misura nominale della stecca", "12,2 × 61,7 mm"],
      ["Barre per 1 m di altezza", "20"],
      ["Larghezza massima consigliata", "4200 mm"],
      ["Densità", "Media o alta"],
      ["Terminale", "In PVC o in alluminio"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: DIAMETRI_ARIEL,
    foto: "/immagini/tapparelle/pracal/ariel.jpg",
    colori: [
      { titolo: "Fino a 70 colori", testo: "Tinte unite, effetto legno e altre finiture del campionario, anche nella finitura Matt." },
      { titolo: "Più design", testo: "Colore scelto in tinta con il serramento o con la facciata." },
    ],
    nota: `${NOTA_COLORI} P&C verifica le misure in fase di rilievo.`,
  },
  {
    slug: "tapparelle-zaza", chiave: "TAPPARELLE_ZAZA", prefisso: pf("ZAZA_"), nome: "Tapparella antizanzara Zazà",
    sottotitolo: "Tapparella in alluminio coibentato con ganci microforati: luce e aria entrano, gli insetti no",
    descrizioneCliente:
      "Tapparella antizanzara in alluminio coibentato con schiuma poliuretanica ecologica, ottimo isolamento termico e acustico. I ganci microforati, " +
      "più alti e resistenti dei tradizionali, fanno da barriera agli insetti senza fermare aria e luce. Media o alta densità, fino a 70 colori.",
    punti: [
      "Ganci microforati più alti e resistenti dei tradizionali: fanno da barriera contro zanzare e insetti.",
      "Lasciano passare l'aria e la luce naturale a telo parzialmente chiuso.",
      "Profili in alluminio coibentato con schiuma poliuretanica ecologica: ottimo isolamento termico e acustico.",
      "Media o alta densità della schiuma; disponibile anche nella finitura Matt.",
    ],
    dati: [
      ["Materiale", "Alluminio coibentato con schiuma poliuretanica"],
      ["Misura nominale della stecca", "12,2 × 61,7 mm"],
      ["Barre per 1 m di altezza", "20"],
      ["Larghezza massima consigliata", "4200 mm"],
      ["Densità", "Media o alta"],
      ["Terminale", "In PVC o in alluminio"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: DIAMETRI_ARIEL,
    foto: "/immagini/tapparelle/pracal/zaza.jpg",
    colori: [
      { titolo: "Fino a 70 colori", testo: "Tinte unite, effetto legno e altre finiture del campionario, anche nella finitura Matt." },
      { titolo: "Zero insetti, meno allergie", testo: "La barriera microforata tiene fuori gli insetti indesiderati senza ostruire aria e luce." },
    ],
    nota: `${NOTA_COLORI} P&C verifica le misure in fase di rilievo.`,
  },
  {
    slug: "tapparelle-obliqua", chiave: "TAPPARELLE_OBLIQUA", prefisso: pf("OBLIQUA_"), nome: "Tapparella Obliqua",
    sottotitolo: "Frangisole in alluminio estruso a lamelle orientabili: si usa come una tapparella",
    descrizioneCliente:
      "Avvolgibile frangisole in alluminio estruso con lamelle orientabili: unisce i vantaggi di una tapparella e di una persiana, illumina, arieggia e scherma dal sole. " +
      "Si installa come una normale tapparella, senza meccanismi nelle guide e senza manutenzione periodica.",
    punti: [
      "Lamelle orientabili: si regolano luce, aria e schermatura dal sole (per esempio con le lamelle inclinate a 60°).",
      "Nessun meccanismo dentro le guide: si installa come un normale avvolgibile, in nuove costruzioni e in ristrutturazione.",
      "Non richiede manutenzione periodica e mantiene le prestazioni nel tempo.",
      "Più luce, più discrezione e più ventilazione di una tapparella tradizionale.",
    ],
    dati: [
      ["Materiale", "Alluminio estruso"],
      ["Barre per 1 m di altezza", "18"],
      ["Interasse stecca a stecca (orientata)", "54,9 mm"],
      ["Interasse stecca a stecca (in tiro)", "63,5 mm"],
      ["Larghezza massima consigliata", "3000 mm"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: [[1600, 175], [1800, 185], [2000, 200], [2200, 205], [2400, 220], [2500, 225], [2800, 240], [3000, 250]],
    foto: "/immagini/tapparelle/pracal/obliqua.jpg",
    colori: [
      { titolo: "Colori del campionario", testo: "Tinte unite, finiture particolari ed effetto legno." },
      { titolo: "Spazio nel cassonetto", testo: "Serve più spazio di una tapparella tradizionale: si parte dalla misura luce e si aggiungono 20-25 cm (al massimo 40) per l'avvolgimento." },
    ],
    nota: `${NOTA_COLORI} P&C verifica le misure in fase di rilievo.`,
  },
  {
    slug: "tapparelle-lupin", chiave: "TAPPARELLE_LUPIN", prefisso: pf("LUPIN_"), nome: "Tapparella di sicurezza Lupin",
    sottotitolo: "Avvolgibile autobloccante in alluminio estruso, certificata in Classe 4 antieffrazione",
    descrizioneCliente:
      "Avvolgibile autobloccante di sicurezza in alluminio estruso, con agganci a «s» tra i profili che impediscono il sollevamento dall'esterno. " +
      "Certificazione in Classe 4 per le prove antieffrazione UNI EN 1630. La struttura microforata dà aerazione e luce senza far entrare gli insetti.",
    punti: [
      "Agganci a «s» tra i profili: sistema autobloccante contro i tentativi di sollevamento dall'esterno.",
      "Classe 4 nelle prove antieffrazione UNI EN 1630.",
      "In posizione di chiusura parziale la struttura microforata lascia passare aria e luce, ma non zanzare e insetti.",
      "Più sicurezza e più discrezione, con il design di una normale tapparella.",
    ],
    dati: [
      ["Materiale", "Alluminio estruso"],
      ["Lamella chiusa", "49 mm"],
      ["Lamella estesa", "71,5 mm"],
      ["Superficie microforata", "0,078 m² per m²"],
      ["Larghezza massima consigliata", "2750 mm"],
      ["Altezza massima consigliata", "3000 mm"],
      ["Sicurezza", "Classe 4 – UNI EN 1630"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: [[1000, 150], [1200, 170], [1400, 180], [1700, 190], [2000, 200], [2300, 215], [2600, 225], [3000, 230]],
    foto: "/immagini/tapparelle/pracal/lupin.jpg",
    colori: [
      { titolo: "Colori del campionario", testo: "Tinte unite, finiture particolari ed effetto legno." },
      { titolo: "Certificazione", testo: "Classe 4 antieffrazione UNI EN 1630. Documentazione su richiesta a P&C." },
    ],
    nota: `${NOTA_COLORI} P&C verifica le misure in fase di rilievo.`,
  },
  {
    slug: "tapparelle-bicolore", chiave: "TAPPARELLE_BICOLORE", prefisso: pf("BICOLORE_"), nome: "Tapparella Bicolore",
    sottotitolo: "Alluminio coibentato con due colori: uno per l'esterno, uno per l'interno",
    descrizioneCliente:
      "Tapparella in alluminio coibentato a due colori: uno per il lato esterno, in armonia con l'ambiente e con le regole del condominio, " +
      "e uno per l'interno, in tinta con l'arredamento. Buon isolamento termico e meno rumore. Media o alta densità.",
    punti: [
      "Due colori distinti: esterno in linea con la facciata o con le norme condominiali, interno a scelta secondo l'arredamento.",
      "Alluminio coibentato: isolamento termico e meno rumore.",
      "Media o alta densità della schiuma.",
      "Si rispettano le linee guida condominiali o urbanistiche senza rinunciare allo stile della casa.",
    ],
    dati: [
      ["Materiale", "Alluminio coibentato"],
      ["Misura nominale della stecca", "13,5 × 62,9 mm"],
      ["Barre per 1 m di altezza", "19"],
      ["Larghezza massima", "4200 mm"],
      ["Densità", "Media o alta"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: [[1000, 180], [1300, 185], [1600, 195], [1900, 205], [2200, 220], [2500, 230], [2700, 255], [3000, 260]],
    foto: "/immagini/tapparelle/pracal/bicolore.jpg",
    colori: [
      { titolo: "Colore esterno", testo: "Scelto fra i colori del campionario, in armonia con l'ambiente circostante." },
      { titolo: "Colore interno", testo: "Scelto fra i colori del campionario, in stile con l'arredamento." },
    ],
    nota: `${NOTA_COLORI} P&C verifica le misure in fase di rilievo.`,
  },
  {
    slug: "tapparelle-panoramica", chiave: "TAPPARELLE_PANORAMICA", prefisso: pf("PANORAMICA_"), nome: "Tapparella frangisole Panoramica",
    sottotitolo: "Alluminio coibentato con distanza fra le stecche a scelta: più luce e più vista",
    descrizioneCliente:
      "Tapparella frangisole in alluminio coibentato: unisce la schermatura solare di un frangisole alla protezione di una tapparella. " +
      "Quattro distanze configurabili fra le stecche (0,5 · 1,5 · 2,0 · 2,7 cm), profilo leggero e robusto adatto a motori compatti. Disponibile in 70 colori.",
    punti: [
      "Quattro distanze fra le stecche a scelta: 0,5 · 1,5 · 2,0 · 2,7 cm.",
      "A telo abbassato la miglior vista possibile dall'interno, senza che da fuori si veda dentro.",
      "Profilo leggero e robusto, in alluminio coibentato: consente motori compatti ed efficienti, con risparmio energetico.",
      "Più luce, più ventilazione e più visibilità.",
    ],
    dati: [
      ["Materiale", "Alluminio coibentato"],
      ["Misura nominale della stecca", "11,6 × 65 mm"],
      ["Barre per 1 m di altezza", "15"],
      ["Peso del telo", "3,3 kg/m² circa"],
      ["Larghezza massima", "2000 mm"],
      ["Densità", "Media"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: [[1000, 155], [1200, 165], [1300, 170], [1400, 190], [1500, 190], [1600, 190], [1700, 195], [1800, 200], [1900, 210], [2000, 210], [2200, 225], [2400, 225], [2600, 240], [2800, 245], [3000, 255], [3300, 255]],
    diametriNota: "Diametri con distanza fra le stecche di 0,5 cm; per le altre distanze verificare con P&C.",
    foto: "/immagini/tapparelle/pracal/panoramica.jpg",
    colori: [
      { titolo: "70 colori", testo: "Tinte unite, effetto legno e altre finiture del campionario, anche nella finitura Matt." },
      { titolo: "4 distanze fra le stecche", testo: "0,5 · 1,5 · 2,0 · 2,7 cm, da scegliere in base alla luce e alla visuale che si vogliono ottenere." },
    ],
    nota: `${NOTA_COLORI} P&C verifica le misure in fase di rilievo.`,
  },
  {
    slug: "tapparelle-soleil", chiave: "TAPPARELLE_SOLEIL", prefisso: pf("SOLEIL_"), nome: "Tapparella in PVC Soleil",
    sottotitolo: "Avvolgibile in PVC rinforzato con fibra di vetro: indeformabile, isolante, riciclabile al 100%",
    descrizioneCliente:
      "Tapparella in PVC rinforzato con fibra di vetro, indeformabile anche con forte irraggiamento solare, vento e grandine. " +
      "Buon isolamento termico e acustico, riciclabile al 100%. Disponibile la blindatura del profilo per un rinforzo interno in più.",
    punti: [
      "PVC rinforzato con fibra di vetro e con un rinforzo speciale: resiste a forte sole, vento e grandine.",
      "Buon isolamento termico e acustico: più comfort e risparmio energetico.",
      "Riciclabile al 100%.",
      "Disponibile la blindatura del profilo per un ulteriore rinforzo interno.",
    ],
    dati: [
      ["Materiale", "PVC rinforzato con fibra di vetro"],
      ["Misura nominale della stecca", "13,2 × 55 mm"],
      ["Barre per 1 m di altezza", "18"],
      ["Peso del telo", "5 kg/m² circa"],
      ["Larghezza massima consigliata", "2400 mm"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: DIAMETRI_PVC,
    foto: "/immagini/tapparelle/pracal/soleil.jpg",
    colori: [
      { titolo: "Colori del campionario", testo: "Tinte unite, finiture particolari ed effetto legno." },
      { titolo: "Blindatura del profilo", testo: "Rinforzo interno facoltativo, disponibile come optional." },
    ],
    nota: `${NOTA_COLORI} P&C verifica le misure in fase di rilievo.`,
  },
  {
    slug: "tapparelle-vega", chiave: "TAPPARELLE_VEGA", prefisso: pf("VEGA"), nome: "Tapparella in PVC Vega",
    sottotitolo: "Avvolgibile in PVC pratico ed economico, in cinque pesi del telo",
    descrizioneCliente:
      "Tapparella in PVC pratica e dai costi contenuti, riciclabile al 100%, in cinque pesi del telo (4 · 4,2 · 4,5 · 5 · 6 kg/m²). " +
      "Per ridurre il rischio di imbarcamento si consiglia il rinforzo ad H del profilo.",
    punti: [
      "Costi contenuti e grande praticità: la soluzione in PVC per ogni finestra.",
      "Cinque pesi del telo, per scegliere la robustezza giusta: 4 · 4,2 · 4,5 · 5 · 6 kg/m².",
      "Riciclabile al 100%; tappo fermastecca e sistema di bloccaggio.",
      "Con il rinforzo ad H si riduce il rischio di imbarcamento del profilo.",
    ],
    dati: [
      ["Materiale", "PVC"],
      ["Barre per 1 m di altezza", "18"],
      ["Peso del telo", "4 kg/m² circa (versione base)"],
      ["Pesi disponibili", "4 · 4,2 · 4,5 · 5 · 6 kg/m²"],
      ["Larghezza massima", "2400 mm"],
      ["Misura fatturata", MINIMO],
    ],
    diametri: DIAMETRI_PVC,
    foto: "/immagini/tapparelle/pracal/vega.jpg",
    colori: [
      { titolo: "Colori del campionario", testo: "Tinte unite, finiture particolari ed effetto legno." },
      { titolo: "Rinforzo ad H", testo: "Consigliato per ridurre il rischio di imbarcamento delle stecche." },
    ],
    nota: `${NOTA_COLORI} Nel PVC possono verificarsi imbarcamenti o scolorimenti delle stecche: P&C consiglia il rinforzo ad H. P&C verifica le misure in fase di rilievo.`,
  },
];

export const CATALOGHI_TAPPARELLE = Object.fromEntries(
  SCHEDE_TAPPARELLE.map((s) => [s.chiave, [{ nome: `Scheda tecnica ${s.nome}`, url: `/cataloghi/${s.slug}/${s.nome.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "")}-scheda-tecnica.pdf` }]]),
) as Record<string, { nome: string; url: string }[]>;
