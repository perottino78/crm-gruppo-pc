import { ePracal, infoTipologiaPracal, assiSelezionePracal, LISTINO_PRACAL } from "@/lib/listini/pracal";
import { WPC_TIPOLOGIE } from "@/lib/wpcCatalogo";
import { SOTTOGRUPPO_FIDRA, labelFidra, TIPOLOGIE_FIDRA } from "@/lib/listini/fidra";
import { SOTTOGRUPPO_OPTIMA, labelOptima, TIPOLOGIE_OPTIMA } from "@/lib/listini/optima";
import { SOTTOGRUPPO_PLASMA30, SOTTOGRUPPO_PLASMA30_TV, labelPlasma30, ePlasma30, triploVetro, TIPOLOGIE_PLASMA30 } from "@/lib/listini/plasma30";
import { SOTTOGRUPPO_FENIX, SOTTOGRUPPO_FENIX_TV, labelFenix, eFenix, triploVetroFenix, TIPOLOGIE_FENIX } from "@/lib/listini/fenix";
import { SOTTOGRUPPO_ALZANTI, materialeAlzante, labelAlzante, assiAlzante } from "@/lib/listini/alzanti";
import { SOTTOGRUPPO_LUMEN, TIPOLOGIE_LUMEN, eLumen, labelLumen } from "@/lib/listini/lumen";
import { SOTTOGRUPPO_PLASMA30WOOD, TIPOLOGIE_PLASMA30WOOD, ePlasma30Wood, labelPlasma30Wood } from "@/lib/listini/plasma30wood";
import { SOTTOGRUPPO_SLIM, TIPOLOGIE_PLASMA30SLIM, ePlasma30Slim, serieSlim, labelPlasma30Slim, listinoPlasma30Slim } from "@/lib/listini/plasma30slim";
import { SOTTOGRUPPO_SCURETTI, LISTINO_SCURETTI, eScuretto, labelScuretto } from "@/lib/listini/scuretti";
import { labelPortaVetro } from "@/lib/listini/porte-vetro";
import { SOTTOGRUPPO_TEMPRA, labelTempra, assiSelezioneTempra } from "@/lib/listini/tempra";
import { SOTTOGRUPPO_TAGLIO_FREDDO, labelTaglioFreddo, assiSelezioneTaglioFreddo } from "@/lib/listini/taglio-freddo";
import { SOTTOGRUPPO_CAMBI_TELI, LISTINO_CAMBI_TELI, labelCambiTeli, assiSelezioneCambiTeli, partiCambiTeli } from "@/lib/listini/cambi-teli";
import { PREFISSO_SERVIZI, labelServizio } from "@/lib/provvigioni/servizi";
import { SOTTOGRUPPO_PEDANE, labelPedana } from "@/lib/listini/pedane";
import { SOTTOGRUPPO_PAVGAL, labelPavgal } from "@/lib/listini/pavimenti-galleggianti";
import { sottogruppoLatt, labelLatt } from "@/lib/listini/lattoneria";
import { sottogruppoCoprifilo, labelCoprifilo } from "@/lib/listini/coprifili";
import { sottogruppoRasomuro, labelRasomuro, assiSelezioneRasomuro } from "@/lib/listini/rasomuro";
import { eChirenti, labelChirenti } from "@/lib/listini/chirenti";
import { eCelino, sottogruppoCelino, assiSelezioneCelini, labelCelino } from "@/lib/listini/celini";
import { ePortaEco, sottogruppoPortaEco, assiSelezionePortaEco, labelPortaEco, listinoPortaEco } from "@/lib/listini/porte-eco";
import { eRetra, etichettaInstallazioneRetra } from "@/lib/listini/retra";
import { eEclypserFoxGarden, sottogruppoEclypserFoxGarden, assiEclypserFoxGarden, labelEclypserFoxGarden, slugColoriEclypserFoxGarden, listinoEclypserFoxGarden } from "@/lib/listini/eclypser-foxgarden";
import { posizioneSolarisBC, labelSolarisBC, PREFISSO_SOLARIS_BC } from "@/lib/listini/solaris-bconsole";
// Le tipologie delle strutture da esterno (pergole, tende, ombreggianti) usano
// come unità di misura il centimetro nei listini fornitore; i serramenti (Illumia)
// usano il millimetro. altezzaMm/larghezzaMm restano i nomi dei campi a DB per
// compatibilità, ma il valore va interpretato secondo questa unità.
const TIPOLOGIE_IN_CM = ["RETRA_", "LUCILLA_", "NUVOLA_", "PANAREA_", "COMPSFUSI_", "WAWE_", "SOLARIA_", "RAINCOVER_", "ISCHIA_", "GIARDINO_PONZA", "CORFU_", "GIARDINO94_", "STANDARD35_", "GRADINI35", "PROLUNGATA35", "STANDARD50_", "GRADINI50", "PROLUNGATA50", "VOGUE", "DELTA_K35", "DELTA_K50", "BETA1002", "BETA1003", "BARLETTA", "CUPOLA", "TENDACADUTA_", "TELAIFISSI_", "TENDABRACCI_", "TENDAORIZZ_", "TENDABRACCICASS_", "TENDAVERANDA_", "VETRATA_", "FRANGISOLE_", "VENEZIANA_", "BEACHWAVE_", "CANCELLI_", "BLINDATI_", "KOPEN_", "SECURZIP85_", "SECURZIP100_", "SECURZIP125_", "EVOZIP100_", "EVOZIP125_", "EVOZIPDUO_",
  // Zanzariere plissettate: il listino a mq (calcolaMqConMinimi) interpreta le misure
  // digitate come centimetri (coerente con SCINTILLA/VETRATA_), quindi anche l'etichetta
  // del campo misura deve essere "cm" — prima mancava da questo elenco e il campo veniva
  // etichettato "mm", inducendo l'inserimento di misure 10x troppo grandi e mq/minimi
  // fatturabili completamente sballati.
  "PLISSE_",
  // Zanzariere P&C (Antarex/Alba/Pratik/Libra/Scorri): listino a mq con minimi
  // fatturabili (calcolaMqConMinimi), stessa convenzione cm delle altre zanzariere.
  "ZPC_",
  // Linea Uragano (Bora/Irene, dentro Zanzariere P&C): stesso motore MQ_CON_MINIMI,
  // stessa convenzione cm.
  // Zanzariere verticali a rullo (Incasso: Casper/Comoda/Wind Incas Verticale;
  // Scorrimento: Vera/Clik-Clak/Ketty/Wind Verticale), dentro Zanzariere P&C: stesso
  // motore MQ_CON_MINIMI, stessa convenzione cm.
  "VERTINC_", "VERTSCO_",
  // Scatolati (accessorio zanzariere venduto a metro lineare): stessa convenzione cm.
  "SCATOLATO_",
  // Persiane Blindate (ProArt, profilo Elegant): tariffa a mq con minimi fatturabili
  // per numero di ante, stessa convenzione cm dei cataloghi ProArt (Cancelli/Blindati).
  "PERSIANEBLINDATE_",
  // Infissi in Acciaio (ProArt, profilo Elegant): stessa convenzione cm dei cataloghi ProArt.
  "ACCIAIO_",
  // Pensiline (Outdoor): griglia larghezza x sporgenza, stessa convenzione cm.
  "PENSILINA_",
  // Tapparelle: tariffa a mq con minimi fatturabili (calcolaMqConMinimi), stessa
  // convenzione cm dei cataloghi con motore MQ_CON_MINIMI.
  "TAPPARELLE_",
  // Porte interne Isomax: modello + tipo apertura a prezzo fisso (misura standard
  // 60/70/80/90cm), stessa convenzione cm dei cataloghi porte/serramenti.
  "ISOMAX_",
  // Porte e chiusure raso muro (MYA, KIUSO, STRIP): misure di listino in cm.
  "RASOMURO_",
  // Serramenti in alluminio a taglio freddo e verande: tariffa al m² (MQ_CON_MINIMI), misure in cm.
  "TAGLIOFREDDO_",
  // Cambi teli e tessuti per tende: telo al m² a pezzatura (TELO_PEZZATURA), misure in cm.
  "CAMBIOTELO_",
  // Tende a rullo da interno (P&C): griglia larghezza x altezza in cm come da listino
  // fornitore (RULLO A CATENA, RULLO XS, LOOK IN, TAGLI TESSUTO — vedi task #283).
  "RULLOCATENA_", "RULLOXS_", "LOOKIN_", "TAGLIOTESSUTO_",
  // Tende plissé Eclypser (su vetro) e Fox Garden (lucernari): griglia in cm (Ugo 3/12/2026).
  "ECLYPSER_", "FOXGARDEN_",
  // Vetrate a copertura fissa/mobile per pergole (Nesos/Nubes/Ermes): stessa convenzione
  // cm delle altre pergole (Lucilla/Nuvola/Panarea).
  "NUBES_", "NESOS_", "ERMES_",
  // Pavimenti Outdoor: WPC Novowood (pavimenti/rivestimenti/soffitti/recinzioni) + segnaposto
  // galleggianti e gres porcellanato. Misure a m²/ml digitate in cm.
  "WPC_", "PAVGALLEGGIANTI_", "PAVGRES_",
  // Pedane autoportanti per dehors: griglia A × B in cm come il listino fornitore.
  "PEDANA_"];

export function unitaMisura(tipologia: string): "cm" | "mm" {
  return TIPOLOGIE_IN_CM.some((p) => tipologia.startsWith(p)) ? "cm" : "mm";
}

export function formatDimensioni(tipologia: string, larghezza: number, altezza: number): string {
  return `${larghezza}×${altezza}${unitaMisura(tipologia)}`;
}

export function listinoDiTipologia(tipologia: string): string | null {
  // Plissé Eclypser / Fox Garden: optional comuni della linea (gli altri da listiniEclypserFoxGarden).
  if (eEclypserFoxGarden(tipologia)) return listinoEclypserFoxGarden(tipologia);
  // Serramenti Fidra: optional comuni a tutte le tipologie (gli altri listini FIDRA_F/FIDRA_PF/FIDRA_WAS da listiniFidra).
  if (tipologia.startsWith("FIDRA_")) return "FIDRA";
  // Serramenti PVC Optima 70: optional comuni (gli altri listini OPTIMA_F/OPTIMA_PF/OPTIMA_WAS da listiniOptima).
  if (tipologia.startsWith("OPTIMA_")) return "OPTIMA";
  // Serramenti PVC Plasma 30 (doppio e triplo vetro): optional comuni (gli altri da listiniPlasma30).
  if (ePlasma30(tipologia)) return "PLASMA30";
  // Serramenti PVC Fenix (zona F, doppio e triplo vetro): optional comuni (gli altri da listiniFenix).
  if (eFenix(tipologia)) return "FENIX";
  // Serramenti PVC-alluminio Lumen K: colori e servizi comuni (i vetri di finestre e portefinestre da listiniLumen).
  if (eLumen(tipologia)) return "LUMENK";
  // Serramenti legno-alluminio Plasma 30 Wood: colori e servizi comuni (i vetri da listiniPlasma30Wood).
  if (ePlasma30Wood(tipologia)) return "PLASMAWOOD";
  // Serramenti Plasma 30 Slim in PVC / PVC-alluminio: colori e servizi comuni della serie (i vetri da listiniPlasma30Slim).
  if (ePlasma30Slim(tipologia)) return listinoPlasma30Slim(tipologia);
  // Alzanti scorrevoli PVC / PVC-alluminio / alluminio: optional comuni (i colori del materiale da listiniAlzanti).
  if (materialeAlzante(tipologia)) return "ALZANTI";
  // Scuretto interno in PVC: colore, accessori e forma speciale.
  if (eScuretto(tipologia)) return LISTINO_SCURETTI;
  // Porte a vetro per vetrate: optional comuni (gli specifici hanno listino = tipologia).
  if (tipologia.startsWith("PORTAVETRO_")) return "PORTAVETRO";
  // Pergola Tempra (STABYLA): optional comuni a tutti i modelli.
  if (tipologia.startsWith("STABYLA_")) return "TEMPRA";
  // Taglio freddo e verande: supplementi, colori e sconti comuni a tutti i sistemi.
  if (tipologia.startsWith("TAGLIOFREDDO_")) return "TAGLIOFREDDO";
  // Cambi teli: supplementi (rullo, guaina, zip, lavorazioni, finestre) solo sui teli confezionati
  // cambi teli: tutte le voci (telo, volant, tessuto al taglio e pezze) hanno rullo, guaina, zip, velcro, borchie… (Ugo 1/12/2026)
  if (tipologia.startsWith("CAMBIOTELO_")) return partiCambiTeli(tipologia) ? LISTINO_CAMBI_TELI : "CAMBITELI_NESSUNO";
  if (tipologia.startsWith("FRANGISOLE_")) return "FRANGISOLE_VERT";
  if (tipologia.startsWith("SERAFRANG_")) return "SERAFRANG";
  if (tipologia.startsWith("WPC_")) return tipologia.split("_").slice(0, 2).join("_");
  if (tipologia.startsWith("LUCILLA_")) return "LUCILLA";
  if (tipologia.startsWith("NUVOLA_")) return "NUVOLA";
  if (tipologia.startsWith("PANAREA_")) return "PANAREA";
  if (tipologia.startsWith("WAWE_")) return "WAWE";
  if (tipologia.startsWith("SOLARIA_")) return "SOLARIA";
  if (tipologia.startsWith("RAINCOVER_")) return "RAINCOVER";
  // Pergola Retra: gli optional (addossata) sono legati alla singola configurazione (listino = tipologia).
  if (eRetra(tipologia)) return tipologia;
  if (tipologia.startsWith("ISCHIA_")) return "AURORA";
  if (tipologia.startsWith("GIARDINO_PONZA")) return "GIARDINO_PONZA";
  if (tipologia.startsWith("CORFU_")) return "CORFU";
  if (tipologia.startsWith("GIARDINO94_")) return "GIARDINO94";
  if (tipologia.startsWith("STANDARD35_")) return "STANDARD35";
  if (tipologia.startsWith("GRADINI35")) return "GRADINI35";
  if (tipologia.startsWith("PROLUNGATA35")) return "PROLUNGATA35";
  if (tipologia.startsWith("STANDARD50_")) return "STANDARD50";
  if (tipologia.startsWith("GRADINI50")) return "GRADINI50";
  if (tipologia.startsWith("PROLUNGATA50")) return "PROLUNGATA50";
  if (tipologia.startsWith("VOGUE")) return "VOGUE";
  if (tipologia.startsWith("DELTA_K35")) return "DELTA_K35";
  if (tipologia.startsWith("DELTA_K50")) return "DELTA_K50";
  if (tipologia.startsWith("BETA1002")) return "BETA1002";
  if (tipologia.startsWith("BETA1003")) return "BETA1003";
  if (tipologia.startsWith("BARLETTA")) return "BARLETTA";
  // Nubes Mob (listino 2025): accessori comuni a tutte le 38 varianti apertura/copertura/installazione/movimento.
  if (tipologia.startsWith("NUBES_MOB_")) return "NUBES_MOB";
  // Portoncini PVC (1 e 2 ante): pannelli decorativi, maniglioni e finiture comuni.
  if (tipologia.startsWith("PORTONCINOPVC_")) return "PORTONCINOPVC";
  // Cassonetti PVC da restauro (2 profondita'): pellicolati comuni.
  if (tipologia.startsWith("CASSONETTOPVC_")) return "CASSONETTOPVC";
  if (tipologia.startsWith("CUPOLA")) return "CUPOLA";
  // --- Sezione 4 2026: 3000 (6 varianti) ---
  if (tipologia.startsWith("TENDACADUTA_3000_SENZACASS_BRACCI")) return "TENDACADUTA_3000_SENZACASS_BRACCI";
  if (tipologia.startsWith("TENDACADUTA_3000_SENZACASS")) return "TENDACADUTA_3000_SENZACASS";
  if (tipologia.startsWith("TENDACADUTA_3000_ROUND_BRACCI")) return "TENDACADUTA_3000_ROUND_BRACCI";
  if (tipologia.startsWith("TENDACADUTA_3000_SQUARE_BRACCI")) return "TENDACADUTA_3000_SQUARE_BRACCI";
  if (tipologia.startsWith("TENDACADUTA_3000_ROUND")) return "TENDACADUTA_3000_ROUND";
  if (tipologia.startsWith("TENDACADUTA_3000_SQUARE")) return "TENDACADUTA_3000_SQUARE";
  // --- Sezione 4 2026: 3000 con guide (3 varianti) ---
  if (tipologia.startsWith("TENDACADUTA_3000GUIDE_SENZACASS")) return "TENDACADUTA_3000GUIDE_SENZACASS";
  if (tipologia.startsWith("TENDACADUTA_3000GUIDE_ROUND")) return "TENDACADUTA_3000GUIDE_ROUND";
  if (tipologia.startsWith("TENDACADUTA_3000GUIDE_SQUARE")) return "TENDACADUTA_3000GUIDE_SQUARE";
  // --- Sezione 4 2026: 3000 cavetto (5 varianti) ---
  if (tipologia.startsWith("TENDACADUTA_3000CAVETTO_SENZACASS")) return "TENDACADUTA_3000CAVETTO_SENZACASS";
  if (tipologia.startsWith("TENDACADUTA_3000CAVETTO_ROUND_CAVETTO4")) return "TENDACADUTA_3000CAVETTO_ROUND_CAVETTO4";
  if (tipologia.startsWith("TENDACADUTA_3000CAVETTO_ROUND_TONDINO6")) return "TENDACADUTA_3000CAVETTO_ROUND_TONDINO6";
  if (tipologia.startsWith("TENDACADUTA_3000CAVETTO_SQUARE_CAVETTO4")) return "TENDACADUTA_3000CAVETTO_SQUARE_CAVETTO4";
  if (tipologia.startsWith("TENDACADUTA_3000CAVETTO_SQUARE_TONDINO6")) return "TENDACADUTA_3000CAVETTO_SQUARE_TONDINO6";
  if (tipologia.startsWith("TENDACADUTA_5000S")) return "TENDACADUTA_5000S";
  if (tipologia.startsWith("TENDACADUTA_7000T")) return "TENDACADUTA_7000T";
  if (tipologia.startsWith("TENDACADUTA_7000E")) return "TENDACADUTA_7000E";
  // --- Sezione 4 2026: T4 (2 varianti) ---
  if (tipologia.startsWith("TENDACADUTA_T4_SENZACASS")) return "TENDACADUTA_T4_SENZACASS";
  if (tipologia.startsWith("TENDACADUTA_T4_ROUND")) return "TENDACADUTA_T4_ROUND";
  // Ombra Box Inox: nessun optional, non necessita di scoping (ritorna null di default).
  // --- Sezione 5 2026: Orizzonte / New Orizzonte ---
  if (tipologia.startsWith("TENDACADUTA_ORIZZONTE_ROUND")) return "TENDACADUTA_ORIZZONTE_ROUND";
  if (tipologia.startsWith("TENDACADUTA_ORIZZONTE_SQUARE")) return "TENDACADUTA_ORIZZONTE_SQUARE";
  if (tipologia.startsWith("TENDACADUTA_NEWORIZZONTE")) return "TENDACADUTA_NEWORIZZONTE";
  if (tipologia.startsWith("TENDACADUTA_EVOZIP125_CRISTAL")) return "TENDACADUTA_EVOZIP125_CRISTAL";
  if (tipologia.startsWith("TENDACADUTA_EVOZIP125_SCREEN")) return "TENDACADUTA_EVOZIP125_SCREEN";
  if (tipologia.startsWith("TENDACADUTA_EVOZIP125_OPATEX")) return "TENDACADUTA_EVOZIP125_OPATEX";
  if (tipologia.startsWith("TENDACADUTA_EVOZIP100_SCREEN")) return "TENDACADUTA_EVOZIP100_SCREEN";
  if (tipologia.startsWith("TENDACADUTA_EVOZIP100_OPATEX")) return "TENDACADUTA_EVOZIP100_OPATEX";
  if (tipologia.startsWith("TELAIFISSI_ACRILICO_ORIZZ")) return "TELAIFISSI_ACRILICO_ORIZZ";
  if (tipologia.startsWith("TELAIFISSI_ACRILICO_VERT")) return "TELAIFISSI_ACRILICO_VERT";
  if (tipologia.startsWith("TELAIFISSI_PRECONTRAINT302_ORIZZ")) return "TELAIFISSI_PRECONTRAINT302_ORIZZ";
  if (tipologia.startsWith("TELAIFISSI_PRECONTRAINT302_VERT")) return "TELAIFISSI_PRECONTRAINT302_VERT";
  if (tipologia.startsWith("TELAIFISSI_CRISTAL500_ORIZZ")) return "TELAIFISSI_CRISTAL500_ORIZZ";
  if (tipologia.startsWith("TELAIFISSI_CRISTAL500_VERT")) return "TELAIFISSI_CRISTAL500_VERT";
  if (tipologia.startsWith("TELAIFISSI_VINITEX2102_ORIZZ")) return "TELAIFISSI_VINITEX2102_ORIZZ";
  if (tipologia.startsWith("TELAIFISSI_VINITEX9X9_ORIZZ")) return "TELAIFISSI_VINITEX9X9_ORIZZ";
  if (tipologia.startsWith("TELAIFISSI_SOLTIS92_ORIZZ")) return "TELAIFISSI_SOLTIS92_ORIZZ";
  if (tipologia.startsWith("TELAIFISSI_SOLTIS92_VERT")) return "TELAIFISSI_SOLTIS92_VERT";
  if (tipologia.startsWith("TELAIFISSI_POLICARBONATO")) return "TELAIFISSI_POLICARBONATO";
  if (tipologia.startsWith("TENDABRACCI_BILBAO")) return "TENDABRACCI_BILBAO";
  if (tipologia.startsWith("TENDABRACCI_MADRID")) return "TENDABRACCI_MADRID";
  if (tipologia.startsWith("TENDABRACCI_PANAMA")) return "TENDABRACCI_PANAMA";
  if (tipologia.startsWith("TENDABRACCI_SAMBASMART")) return "TENDABRACCI_SAMBASMART";
  if (tipologia.startsWith("TENDABRACCI_SAMBA")) return "TENDABRACCI_SAMBA";
  if (tipologia.startsWith("TENDABRACCI_AMERICA")) return "TENDABRACCI_AMERICA";
  // --- Sezione 5 2026: Tende classiche (Retro 6000 / Leuca / Classique) ---
  if (tipologia.startsWith("TENDABRACCI_RETRO6000_SENZACASS")) return "TENDABRACCI_RETRO6000_SENZACASS";
  if (tipologia.startsWith("TENDABRACCI_RETRO6000_ROUND")) return "TENDABRACCI_RETRO6000_ROUND";
  if (tipologia.startsWith("TENDABRACCI_LEUCA")) return "TENDABRACCI_LEUCA";
  if (tipologia.startsWith("TENDABRACCI_CLASSIQUE")) return "TENDABRACCI_CLASSIQUE";
  if (tipologia.startsWith("TENDAORIZZ_MILLENIUM")) return "TENDAORIZZ_MILLENIUM";
  if (tipologia.startsWith("TENDAORIZZ_TENDAROLL_SENZACASSONETTO")) return "TENDAORIZZ_TENDAROLL_SENZACASSONETTO";
  if (tipologia.startsWith("TENDAORIZZ_TENDAROLL_CONCASSONETTO")) return "TENDAORIZZ_TENDAROLL_CONCASSONETTO";
  if (tipologia.startsWith("TENDABRACCICASS_CARAIBISMART")) return "TENDABRACCICASS_CARAIBISMART";
  if (tipologia.startsWith("TENDABRACCICASS_CARAIBI")) return "TENDABRACCICASS_CARAIBI";
  if (tipologia.startsWith("TENDABRACCICASS_COVER400")) return "TENDABRACCICASS_COVER400";
  if (tipologia.startsWith("TENDABRACCICASS_EUROPA")) return "TENDABRACCICASS_EUROPA";
  if (tipologia.startsWith("TENDABRACCICASS_HAWAII")) return "TENDABRACCICASS_HAWAII";
  if (tipologia.startsWith("TENDAVERANDA_WINTERBALKON_TOP_FRANGIVENTO")) return "TENDAVERANDA_WINTERBALKON_TOP_FRANGIVENTO";
  if (tipologia.startsWith("TENDAVERANDA_WINTERBALKON_FRANGIVENTO")) return "TENDAVERANDA_WINTERBALKON_FRANGIVENTO";
  if (tipologia.startsWith("TENDAVERANDA_WINTERBALKON_TOP")) return "TENDAVERANDA_WINTERBALKON_TOP";
  if (tipologia.startsWith("TENDAVERANDA_WINTERBALKON")) return "TENDAVERANDA_WINTERBALKON";
  if (tipologia.startsWith("VETRATA_BRILLANTE")) return "VETRATA_BRILLANTE";
  if (tipologia.startsWith("VETRATA_SCINTILLA")) return "VETRATA_SCINTILLA";
  if (tipologia.startsWith("VETRATA_FISSO")) return "VETRATA_FISSO";
  if (tipologia.startsWith("VENEZIANA_50MM")) return "VENEZIANA_50MM_FAMIGLIA";
  if (tipologia.startsWith("VENEZIANA_70MM_SCUDO")) return "VENEZIANA_70_80MM_FAMIGLIA";
  if (tipologia.startsWith("VENEZIANA_80MM")) return "VENEZIANA_70_80MM_FAMIGLIA";
  if (tipologia.startsWith("BEACHWAVE_100")) return "BEACHWAVE_MOTORIZZABILE";
  if (tipologia.startsWith("BEACHWAVE_126")) return "BEACHWAVE_MOTORIZZABILE";
  if (tipologia.startsWith("BEACHWAVE_80")) return "BEACHWAVE_80";
  // Zenith (serramenti PVC): sotto-famiglie piu' specifiche vanno controllate PRIMA
  // della generica "ZENITH_" per poter scopare optional solo a wasistas o solo a PF3A.
  if (tipologia.startsWith("ZENITH_WASISTAS_")) return "ZENITH_WASISTAS";
  if (tipologia.startsWith("ZENITH_PF3A_SOGLIA_")) return "ZENITH_PF3A_SOGLIA";
  if (tipologia.startsWith("ZENITH_PF3A_")) return "ZENITH_PF3A";
  if (tipologia.startsWith("ZENITH_")) return "ZENITH";
  // Cancelli: APRIBILE e FISSO sono tipologie distinte (vincolo calcolo MQ_CON_MINIMI,
  // che pesca un'unica riga Prodotto di riferimento per tipologia), ma condividono lo
  // stesso gruppo di optional (pannelli decorativi), quindi un solo prefisso basta.
  if (tipologia.startsWith("CANCELLI_")) return "CANCELLI";
  // Persiane Blindate: un solo listino per tutte le varianti classe/dogatura/numero ante,
  // cosi' gli optional (accessori, colori, lavorazioni, trasporto) restano condivisi.
  if (tipologia.startsWith("PERSIANEBLINDATE_")) return "PERSIANE_BLINDATE";
  // Infissi in Acciaio: un solo listino per tutte le varianti/numero ante, cosi'
  // gli optional (vetri, accessori, colori, lavorazioni, trasporto) restano condivisi.
  if (tipologia.startsWith("ACCIAIO_")) return "ACCIAIO";
  // Persiane Orientabili a Goccia: un solo listino per tutte le 13 tipologie (FF,
  // Wasistas, Persiana/Portapersiana 1-4 ante, PF Soglia, Bilico, Traslante), cosi'
  // gli optional condivisi (varianti aletta/apertura, colore, ferramenta, profili,
  // motorizzazione) restano scopati su tutta la famiglia.
  if (tipologia.startsWith("PERSIANEGOCCIA_")) return "PERSIANE_GOCCIA";
  if (tipologia.startsWith("PENSILINA_")) return "PENSILINA_CURVA";
  if (ePracal(tipologia)) return LISTINO_PRACAL;
  if (tipologia.startsWith("TAPPARELLE_")) return "TAPPARELLE";
  // Zanzariere plissettate: ogni tipo prodotto ha il proprio "listino" cosi' gli optional
  // specifici (es. GIANIN/GIANSU/CA06 solo su Apertura Centrale, aumenti percentuali solo
  // su Portapliss) si possono scopare per prodotto, mentre gli optional trasversali (rete,
  // colori profilo, sistema a incasso) restano con listino=null sul gruppo ZANZARIERE_PLISSE.
  if (tipologia.startsWith("PLISSE_CAMBIORETE")) return "PLISSE_CAMBIORETE";
  if (tipologia.startsWith("PLISSE_XXL08_")) return "PLISSE_XXL08";
  if (tipologia.startsWith("PLISSE_08_")) return "PLISSE_08";
  if (tipologia.startsWith("PLISSE_APERTURACENTRALE_")) return "PLISSE_APERTURACENTRALE";
  if (tipologia.startsWith("PLISSE_BILATERALE08_")) return "PLISSE_BILATERALE08";
  if (tipologia.startsWith("PLISSE_DOPPIABILATERALE_")) return "PLISSE_DOPPIABILATERALE";
  if (tipologia.startsWith("PLISSE_TRIPLABILATERALE_")) return "PLISSE_TRIPLABILATERALE";
  if (tipologia.startsWith("PLISSE_PORTAPLISS_")) return "PLISSE_PORTAPLISS";
  // Blindati: CL3 e CL4 anta singola condividono lo stesso listino (fuori misura, sopraluce,
  // fianco luce, vetro, pannelli semplici sono identici tra le due classi); le due varianti
  // a due ante hanno invece tabelle proprie (sovrapprezzi "per ogni anta", pannelli con
  // prezzo differenziato per larghezza anta principale/antino). BUG STORICO corretto qui:
  // prima restituiva la stringa fissa "Portoncini Blindati" per tutte e 4 le tipologie, che
  // non corrisponde a NESSUN valore listino presente negli Optional (che usano invece le
  // chiavi "BLINDATI_SINGOLA"/"BLINDATI_DUEANTE") — di conseguenza tutte le righe Optional
  // con quel listino (fuori misura, vetro, sopraluce, fianco luce, alcuni pannelli, imbotte
  // a copiare) restavano invisibili nella tendina, per qualunque prodotto Blindati.
  if (tipologia === "BLINDATI_CL3" || tipologia === "BLINDATI_CL4") return "BLINDATI_SINGOLA";
  if (tipologia === "BLINDATI_CL3_DUEANTE_STD" || tipologia === "BLINDATI_CL3_DUEANTE_SIMMETRICA") return "BLINDATI_DUEANTE";
  if (tipologia.startsWith("BLINDATI_")) return "BLINDATI_SINGOLA";
  // Zanzariere P&C: un "listino" per famiglia (Antarex/Alba/Pratik/Libra/Scorri), così gli
  // optional/extra propri di ciascuna famiglia (es. Telaio chiuso solo su Antarex, Doppio
  // traverso per Pratik solo su Pratik) restano scoperti dalle famiglie che non li prevedono,
  // mentre gli extra davvero trasversali (es. rete Tuffscreen) sono comunque presenti una
  // volta per ciascuna famiglia interessata.
  if (tipologia.startsWith("ZPC_ANTAREX_")) return "ZPC_ANTAREX";
  if (tipologia.startsWith("ZPC_ALBA_")) return "ZPC_ALBA";
  if (tipologia.startsWith("ZPC_PRATIK_")) return "ZPC_PRATIK";
  if (tipologia.startsWith("ZPC_LIBRA_")) return "ZPC_LIBRA";
  if (tipologia.startsWith("ZPC_SCORRI_")) return "ZPC_SCORRI";
  // Linea Uragano (Bora/Irene): un "listino" per linea di modello, per scopare gli
  // extra propri di ciascuna linea (es. Bora Angolare solo su Bora, motorizzazione
  // solo su Irene 65 Square/Square Incas).
  if (tipologia.startsWith("URAGANO_BORA_")) return "URAGANO_BORA";
  if (tipologia.startsWith("URAGANO_IRENE45UP_")) return "URAGANO_IRENE45UP";
  if (tipologia.startsWith("URAGANO_IRENE45_")) return "URAGANO_IRENE45";
  if (tipologia.startsWith("URAGANO_IRENEINCAS50_")) return "URAGANO_IRENEINCAS50";
  if (tipologia.startsWith("URAGANO_IRENE65SQUAREINCAS_")) return "URAGANO_IRENE65SQUAREINCAS";
  if (tipologia.startsWith("URAGANO_IRENE65SQUARE_")) return "URAGANO_IRENE65SQUARE";
  // Zanzariere verticali a rullo (Incasso/Scorrimento): un "listino" per linea di
  // modello (21 linee totali), per scopare eventuali extra propri di una singola linea
  // (es. Catena per doppio comando solo su Ketty/Ketty Plus).
  const lineaVert = lineaVerticale(tipologia);
  if (lineaVert) return `${lineaVert.prefix}${lineaVert.linea}`;
  // Scatolati: un "listino" per formato (60x30/50x20), per scoperire l'optional
  // "Tappo per scatolato" che è specifico del formato e va bene per tutte le finiture.
  if (tipologia.startsWith("SCATOLATO_60X30_")) return "SCATOLATO_60X30";
  if (tipologia.startsWith("SCATOLATO_50X20_")) return "SCATOLATO_50X20";
  // Sezioni 7-8 2026: Linea Zip (New Securzip 85/100/125 x Argano/Motore, EvoZip 100/125, EvoZip Duo).
  // Un "listino" per famiglia+misura(+manovra), per scopare Optional/Motorizzazione condivisi
  // tra tutti i tessuti di quella famiglia (identico al pattern Tende a caduta/Tende orizzontali).
  if (tipologia.startsWith("SECURZIP85_ARGANO_")) return "SECURZIP85_ARGANO";
  if (tipologia.startsWith("SECURZIP85_MOTORE_")) return "SECURZIP85_MOTORE";
  if (tipologia.startsWith("SECURZIP100_ARGANO_")) return "SECURZIP100_ARGANO";
  if (tipologia.startsWith("SECURZIP100_MOTORE_")) return "SECURZIP100_MOTORE";
  if (tipologia.startsWith("SECURZIP125_ARGANO_")) return "SECURZIP125_ARGANO";
  if (tipologia.startsWith("SECURZIP125_MOTORE_")) return "SECURZIP125_MOTORE";
  if (tipologia.startsWith("EVOZIP100_")) return "EVOZIP100";
  if (tipologia.startsWith("EVOZIP125_")) return "EVOZIP125";
  if (tipologia.startsWith("EVOZIPDUO_")) return "EVOZIPDUO";
  // Isomax (Porte interne): un listino per gruppo colore/finitura (A = colori nominati
  // standard, B = RAL a scelta +100€, L = supplemento telaio/coprifili laccato +150€),
  // cosi' le maggiorazioni spessore muro (valori diversi tra A/B) e l'optional Colore
  // si scopano correttamente indipendentemente dal modello/apertura specifici.
  if (tipologia.startsWith("ISOMAX_")) return isomaxListino(tipologia);
  // Porte ECO P&C: un listino di optional per apertura (battente / scorrevole)
  if (ePortaEco(tipologia)) return listinoPortaEco(tipologia);
  return null;
}

const ISOMAX_GRUPPO_B = new Set(["PLL","P13","PT3","PT4","PT6","PT8","PPO","PP2","PP3","LL2","LL3","LL4","PLR",
  "BFV","BDQ","BDT","BDR","BFL","BQL","RLT","RLL","R1I","R1V","RIA","R2F","RSP","RVP"]);
const ISOMAX_GRUPPO_L = new Set(["F2L", "FLL"]);

function isomaxModello(tipologia: string): string | null {
  const match = tipologia.match(/^ISOMAX_([A-Z0-9]+)_/);
  return match ? match[1] : null;
}

function isomaxListino(tipologia: string): string {
  const modello = isomaxModello(tipologia);
  if (modello && ISOMAX_GRUPPO_B.has(modello)) return "ISOMAX_B";
  if (modello && ISOMAX_GRUPPO_L.has(modello)) return "ISOMAX_L";
  return "ISOMAX_A";
}

// Colori struttura tende da sole 2026 (task #209, catalogo sezione 12 "Colori
// disponibili"): chiave di famiglia dedicata ESCLUSIVAMENTE allo scoping
// dell'optional "Colore struttura" (categoria Optional, listino=questa chiave),
// indipendente da listinoDiTipologia() qui sopra — che serve a scopare optional
// di prezzo (maggiorazioni tessuto, motorizzazione, kit) con una granularità
// molto più fine (spesso una chiave diversa per ogni sotto-variante di
// cassonetto/comando/tessuto). Il catalogo colori invece elenca UNA sola riga
// di disponibilità per ciascun "modello" commerciale, che in DB può coprire
// più tipologie diverse (es. "OMBRA BOX INOX" = 72 tipologie per le sole
// combinazioni cassonetto/comando, tutte con la stessa tavolozza colori).
// Tutte le chiavi qui iniziano con "COLORE_" per non collidere mai con un
// valore reale di tipologia o con un ritorno di listinoDiTipologia().
export function famigliaColoreStruttura(tipologia: string): string | null {
  // Tende a caduta (sezione 4): più sotto-varianti condividono la stessa tavolozza.
  if (tipologia.startsWith("TENDACADUTA_3000GUIDE_")) return "COLORE_3000GUIDE";
  if (tipologia.startsWith("TENDACADUTA_3000CAVETTO_")) return "COLORE_3000CAVETTO";
  if (tipologia.startsWith("TENDACADUTA_3000_")) return "COLORE_3000";
  if (tipologia.startsWith("TENDACADUTA_T4_")) return "COLORE_T4";
  if (tipologia.startsWith("TENDACADUTA_ORIZZONTE_")) return "COLORE_ORIZZONTE";
  if (tipologia.startsWith("TENDACADUTA_OMBRABOXINOX_")) return "COLORE_OMBRABOXINOX";
  // Tende classiche (sezione 5): Retrò 6000 ha due varianti (senza cassonetto/round).
  if (tipologia.startsWith("TENDABRACCI_RETRO6000_")) return "COLORE_RETRO6000";
  // Tende veranda (Winter Balkon, 4 varianti: base/top/frangivento/top+frangivento).
  if (tipologia.startsWith("TENDAVERANDA_WINTERBALKON")) return "COLORE_WINTERBALKON";
  // Cappottine (sezione 3): il catalogo colori distingue solo profilo 35mm vs 50mm,
  // non i singoli modelli (Standard/Gradini/Prolungata/Barletta/Cupola). Delta K35/K50
  // e Vogue non compaiono nella tavola colori del catalogo 2026: nessuna chiave, quindi
  // restano senza optional colore struttura (dato non fabbricato).
  if (
    tipologia.startsWith("STANDARD35_") ||
    tipologia === "GRADINI35" ||
    tipologia === "PROLUNGATA35" ||
    tipologia.startsWith("BARLETTA35") ||
    tipologia.startsWith("CUPOLA35")
  )
    return "COLORE_CAPPOTTINE35";
  if (
    tipologia.startsWith("STANDARD50_") ||
    tipologia === "GRADINI50" ||
    tipologia === "PROLUNGATA50" ||
    tipologia.startsWith("BARLETTA50") ||
    tipologia.startsWith("CUPOLA50")
  )
    return "COLORE_CAPPOTTINE50";
  // Giardino e patio (sezione 6): Corfù e Giardino94 hanno più varianti di montaggio.
  if (tipologia.startsWith("CORFU_")) return "COLORE_CORFU";
  if (tipologia.startsWith("GIARDINO94_")) return "COLORE_GIARDINO94";
  // Tende orizzontali (sezioni 7-8): Tenda Roll ha 2 varianti (con/senza cassonetto).
  if (tipologia.startsWith("TENDAORIZZ_TENDAROLL_")) return "COLORE_TENDAROLL";
  // Telai fissi (sezione 11): un'unica tavolozza per tutte le 11 tipologie/tessuti.
  if (tipologia.startsWith("TELAIFISSI_")) return "COLORE_TELAIFISSI";
  // Linea Zip (sezioni 7-8): New Securzip copre le 3 larghezze cassonetto (85/100/125);
  // EvoZip copre le 2 larghezze (100/125) ma NON EvoZip Duo, che ha tavolozza propria
  // con maggiorazioni aggiuntive (i prefissi non collidono, "EVOZIPDUO_" != "EVOZIP100_"/"EVOZIP125_").
  if (
    tipologia.startsWith("SECURZIP85_") ||
    tipologia.startsWith("SECURZIP100_") ||
    tipologia.startsWith("SECURZIP125_")
  )
    return "COLORE_NEWSECURZIP";
  if (tipologia.startsWith("EVOZIPDUO_")) return "COLORE_EVOZIPDUO";
  if (tipologia.startsWith("EVOZIP100_") || tipologia.startsWith("EVOZIP125_")) return "COLORE_EVOZIP";
  return null;
}

// Sottogruppo di selezione a due passaggi (es. Zenith: prima si sceglie la variante
// Uw/zona climatica, poi la tipologia di serramento). Ritorna null per i prodotti che
// non hanno bisogno di questo secondo livello (la stragrande maggioranza dei cataloghi).
// Zanzariere P&C (Antarex/Alba/Pratik/Libra/Scorri): ogni tipologia codifica per
// intero la combinazione che determina il prezzo — famiglia, numero ante/variante,
// tipo di rete e fascia colore — perché il motore MQ_CON_MINIMI pesca un'unica riga
// Prodotto per tipologia (senza distinguere per colore) e perché il minimo fatturabile
// (parametriCalcolo.areaMinimaM2) varia da una combinazione all'altra. Il gruppo unico
// "ZANZARIERE_PC" raccoglie tutte le famiglie sotto Indoor; il "listino" (vedi
// listinoDiTipologia) resta invece per singola famiglia, per lo scoping degli optional.
const ZPC_FAMIGLIE = ["ANTAREX", "ALBA", "PRATIK", "LIBRA", "SCORRI"] as const;

function famigliaZpc(tipologia: string): string | null {
  const senzaPrefisso = tipologia.startsWith("ZPC_") ? tipologia.slice("ZPC_".length) : tipologia;
  for (const fam of ZPC_FAMIGLIE) {
    if (senzaPrefisso.startsWith(fam + "_")) return fam;
  }
  return null;
}

const ZPC_SOTTOGRUPPI: Record<string, string> = {
  ANTAREX: "Antarex (anta battente)",
  ALBA: "Alba (anta fissa)",
  PRATIK: "Pratik (anta fissa)",
  LIBRA: "Libra (anta scorrevole)",
  SCORRI: "Scorri (anta scorrevole)",
};

const ZPC_RETE_LABEL: Record<string, string> = {
  ALL: "Rete alluminio",
  INOX: "Rete inox",
  FIBRA: "Rete fibra",
  TUFF: "Rete Tuffscreen™/PetScreen™",
};

const ZPC_COLORE_LABEL: Record<string, string> = {
  BASE: "Base/RAL/Soft",
  RAFF: "Raffaello/Ossidate/Sablè",
  LEGNO: "Legno",
};

const ZPC_PRATIK_VARIANTE_LABEL: Record<string, string> = {
  MURO: "Fissaggio a muro",
  MAGGIORATO: "Profilo maggiorato",
  MAGNETICA: "Magnetica",
  UP: "Up",
};

const ZPC_SCORRI_VARIANTE_LABEL: Record<string, string> = {
  BASE: "Scorri semplice",
  COMP2: "Con compensatore 2 lati",
  COMP34: "Con compensatore 3/4 lati",
};

// Decompone una tipologia ZPC_ nei 3 assi di scelta (ante/variante → tipo di rete →
// colore) così l'interfaccia può mostrare 3 tendine a cascata invece di una lista piatta
// di 18-54 voci (una per ogni combinazione). Per Scorri, che ha 4 assi indipendenti
// (variante compensatore, numero ante, rete, colore), i primi due vengono uniti in un
// solo asse "modello" per restare a 3 tendine come richiesto.
export type AsseSelezione = { valore: string; label: string };
export type AssiZpc = { ante: AsseSelezione; rete: AsseSelezione; colore: AsseSelezione };

export function assiSelezioneZpc(tipologia: string): AssiZpc | null {
  const fam = famigliaZpc(tipologia);
  if (!fam) return null;
  const resto = tipologia.slice(("ZPC_" + fam + "_").length);
  const parti = resto.split("_");
  const colore = parti[parti.length - 1];
  const rete = parti[parti.length - 2];
  const coloreAsse: AsseSelezione = { valore: colore, label: ZPC_COLORE_LABEL[colore] ?? colore };
  const reteAsse: AsseSelezione = { valore: rete, label: ZPC_RETE_LABEL[rete] ?? rete };

  if (fam === "PRATIK") {
    const variante = parti[0];
    return {
      ante: { valore: variante, label: ZPC_PRATIK_VARIANTE_LABEL[variante] ?? variante },
      rete: reteAsse,
      colore: coloreAsse,
    };
  }
  if (fam === "SCORRI") {
    const variante = parti[0];
    const anteToken = parti[1];
    const varianteLabel = ZPC_SCORRI_VARIANTE_LABEL[variante] ?? variante;
    return {
      ante: { valore: `${variante}_${anteToken}`, label: `${varianteLabel} — ${anteToken.replace("ANTE", " ante")}` },
      rete: reteAsse,
      colore: coloreAsse,
    };
  }
  // ANTAREX / ALBA / LIBRA: parti[0] è "NANTA" o "NANTE"
  const anteToken = parti[0];
  return {
    ante: { valore: anteToken, label: anteToken.replace("ANTA", " anta").replace("ANTE", " ante") },
    rete: reteAsse,
    colore: coloreAsse,
  };
}

// Etichetta breve leggibile per una tipologia ZPC_, es. "2 ante · Rete alluminio ·
// Base/RAL/Soft" oppure, per Pratik/Scorri che hanno una variante di modello al posto
// (o in aggiunta) del numero di ante, "Fissaggio a muro · Rete fibra · Legno".
function labelBreveZpc(tipologia: string): string {
  const fam = famigliaZpc(tipologia);
  if (!fam) return tipologia.replace(/_/g, " ");
  const resto = tipologia.slice(("ZPC_" + fam + "_").length);
  const parti = resto.split("_");
  const colore = parti[parti.length - 1];
  const rete = parti[parti.length - 2];
  const coloreLabel = ZPC_COLORE_LABEL[colore] ?? colore;
  const reteLabel = ZPC_RETE_LABEL[rete] ?? rete;

  if (fam === "PRATIK") {
    const variante = parti[0];
    const varianteLabel = ZPC_PRATIK_VARIANTE_LABEL[variante] ?? variante;
    return `${varianteLabel} · ${reteLabel} · ${coloreLabel}`;
  }
  if (fam === "SCORRI") {
    const variante = parti[0];
    const anteToken = parti[1]; // es. "2ANTE"
    const varianteLabel = ZPC_SCORRI_VARIANTE_LABEL[variante] ?? variante;
    return `${varianteLabel} · ${anteToken.replace("ANTE", " ante")} · ${reteLabel} · ${coloreLabel}`;
  }
  // ANTAREX / ALBA / LIBRA: parti[0] è "NANTA" o "NANTE"
  const anteToken = parti[0].replace("ANTA", " anta").replace("ANTE", " ante");
  return `${anteToken} · ${reteLabel} · ${coloreLabel}`;
}

// Linea Uragano (Bora/Irene): zanzariere a rullo verticale/laterale, meccanicamente
// diverse dalle famiglie ad anta (Antarex/Alba/Pratik/Libra/Scorri) ma sempre parte
// del catalogo Zanzariere P&C secondo il fornitore. Ogni tipologia codifica linea di
// modello, eventuale montaggio (verticale/laterale/laterale doppia), tipo di
// rete/telo e fascia colore — stesso vincolo di MQ_CON_MINIMI (un'unica riga Prodotto
// per tipologia, nessuna distinzione per colore) delle altre famiglie a mq.
const URAGANO_LINEE = ["BORA", "IRENE45UP", "IRENE45", "IRENEINCAS50", "IRENE65SQUAREINCAS", "IRENE65SQUARE"] as const;

function lineaUragano(tipologia: string): string | null {
  const senzaPrefisso = tipologia.startsWith("URAGANO_") ? tipologia.slice("URAGANO_".length) : tipologia;
  for (const linea of URAGANO_LINEE) {
    if (senzaPrefisso.startsWith(linea + "_")) return linea;
  }
  return null;
}

// Tutta la Linea Uragano (Bora + Irene) sta in UN SOLO sottogruppo dentro Zanzariere
// P&C: "Scorrevole laterale a molla" — il meccanismo a rullo con richiamo a molla che
// la distingue dalle famiglie ad anta (Antarex/Alba/Pratik/Libra/Scorri). La linea di
// modello (Bora/Irene 45/Irene 45 Up/Irene Incas 50/Irene 65 Square/Irene 65 Square
// Incas) diventa quindi il primo asse di scelta dentro questo sottogruppo, non un
// sottogruppo a sé — vedi assiSelezioneUragano.
const URAGANO_SOTTOGRUPPO_UNICO = "Scorrevole laterale a molla";

const URAGANO_LINEA_LABEL: Record<string, string> = {
  BORA: "Bora",
  IRENE45: "Irene 45",
  IRENE45UP: "Irene 45 Up",
  IRENEINCAS50: "Irene Incas 50",
  IRENE65SQUARE: "Irene 65 Square",
  IRENE65SQUAREINCAS: "Irene 65 Square Incas",
};

const URAGANO_BORA_VARIANTE_LABEL: Record<string, string> = {
  TOP: "Top / Top Up / Top Incas",
  TOPDOPPIA: "Top Doppia / Top Incas Doppia",
  STD: "Standard / Up / SR / Incas",
  STDDOPPIA: "Standard Doppia / Incas Doppia",
};

const URAGANO_MONT_LABEL: Record<string, string> = {
  VERT: "Verticale",
  LAT: "Laterale",
  LATDOPPIA: "Laterale doppia",
};

const URAGANO_RETE_LABEL: Record<string, string> = {
  STRONG: "Rete nera Strong / Fibra",
  STRISCE: "Rete a strisce",
  TUFF: "Rete Tuffscreen™",
  OSCUR: "Telo oscurante (Tecnic Oscura)",
  FILTR: "Telo filtrante (Line Screen 3%)",
  OPATEX: "Oscurante Opatex Pro (solo motorizzata)",
  SCREENOSC: "Screen oscurante (solo motorizzata)",
  SCREEN5500: "Screen 5500",
};

// Decompone una tipologia URAGANO_ nei 3 assi di scelta per il selettore a cascata.
// Siccome tutte le linee condividono un solo sottogruppo, il primo asse ("ante") deve
// includere anche la linea di modello (Bora/Irene 45/Irene 45 Up/...) e non solo la
// variante/montaggio, altrimenti valori come "VERT" comparirebbero identici per più
// linee diverse mescolando reti e prezzi non pertinenti. Bora non ha un vero asse
// "rete" (rete inclusa fissa), quindi il secondo asse è segnaposto a valore unico; le
// linee 65 Square non hanno un asse "montaggio" (solo verticale), quindi il primo asse
// coincide con la linea stessa.
export function assiSelezioneUragano(tipologia: string): AssiZpc | null {
  const linea = lineaUragano(tipologia);
  if (!linea) return null;
  const resto = tipologia.slice(("URAGANO_" + linea + "_").length);
  const parti = resto.split("_");
  const lineaLabel = URAGANO_LINEA_LABEL[linea] ?? linea;

  if (linea === "BORA") {
    const [variante, colore] = parti;
    return {
      ante: {
        valore: `${linea}_${variante}`,
        label: `${lineaLabel} ${URAGANO_BORA_VARIANTE_LABEL[variante] ?? variante}`,
      },
      rete: { valore: "FISSA", label: "Rete nera Strong / rete in Fibra (inclusa)" },
      colore: { valore: colore, label: ZPC_COLORE_LABEL[colore] ?? colore },
    };
  }
  if (linea === "IRENE65SQUARE" || linea === "IRENE65SQUAREINCAS") {
    const [rete, colore] = parti;
    return {
      ante: { valore: linea, label: lineaLabel },
      rete: { valore: rete, label: URAGANO_RETE_LABEL[rete] ?? rete },
      colore: { valore: colore, label: ZPC_COLORE_LABEL[colore] ?? colore },
    };
  }
  // IRENE45 / IRENE45UP / IRENEINCAS50: montaggio + rete + colore
  const [mont, rete, colore] = parti;
  return {
    ante: {
      valore: `${linea}_${mont}`,
      label: `${lineaLabel} — ${URAGANO_MONT_LABEL[mont] ?? mont}`,
    },
    rete: { valore: rete, label: URAGANO_RETE_LABEL[rete] ?? rete },
    colore: { valore: colore, label: ZPC_COLORE_LABEL[colore] ?? colore },
  };
}

// Etichetta breve leggibile per una tipologia URAGANO_ (include sempre la linea di
// modello, dato che tutte le linee condividono un solo sottogruppo).
function labelBreveUragano(tipologia: string): string {
  const linea = lineaUragano(tipologia);
  if (!linea) return tipologia.replace(/_/g, " ");
  const resto = tipologia.slice(("URAGANO_" + linea + "_").length);
  const parti = resto.split("_");
  const lineaLabel = URAGANO_LINEA_LABEL[linea] ?? linea;

  if (linea === "BORA") {
    const [variante, colore] = parti;
    return `${lineaLabel} ${URAGANO_BORA_VARIANTE_LABEL[variante] ?? variante} · ${ZPC_COLORE_LABEL[colore] ?? colore}`;
  }
  if (linea === "IRENE65SQUARE" || linea === "IRENE65SQUAREINCAS") {
    const [rete, colore] = parti;
    return `${lineaLabel} · ${URAGANO_RETE_LABEL[rete] ?? rete} · ${ZPC_COLORE_LABEL[colore] ?? colore}`;
  }
  const [mont, rete, colore] = parti;
  return `${lineaLabel} ${URAGANO_MONT_LABEL[mont] ?? mont} · ${URAGANO_RETE_LABEL[rete] ?? rete} · ${ZPC_COLORE_LABEL[colore] ?? colore}`;
}

// Zanzariere verticali a rullo (dentro Zanzariere P&C, come Uragano), in due
// sottogruppi distinti per meccanismo di montaggio: "Incasso verticale" (Casper,
// Comoda, Wind Incas Verticale — cassonetto incassato nel vano) e "Scorrimento
// verticale" (Vera, Clik-Clak, Ketty, Wind Verticale — cassonetto a vista con guide
// esterne). A differenza di Uragano, ogni linea di modello (21 in totale) è già
// completa in sé — non ha un'ulteriore variante di montaggio — quindi la tipologia
// ha sempre e solo 3 parti dopo il prefisso: LINEA_TESSUTO_COLORE.
const VERTICALE_PREFISSI = ["VERTINC_", "VERTSCO_"] as const;

const VERTICALE_SOTTOGRUPPI: Record<string, string> = {
  VERTINC_: "Incasso verticale",
  VERTSCO_: "Scorrimento verticale",
};

const VERTICALE_LINEE: Record<string, string> = {
  // Incasso verticale
  CASPERTOP50: "Casper Top 50",
  CASPERSTD: "Casper 50 Vert. / Casper 45 / Casper 2 / Casper 3",
  CASPERPLUS50CATENA: "Casper Plus 50 Catena",
  CASPER50CATENA: "Casper 50 Catena",
  COMODASTD: "Comoda 50 Verticale",
  COMODASMART: "Comoda 50 Verticale Smart",
  WINDINCASSTD: "Wind 42 Incas / 45 Incas Verticale",
  WINDINCASSMART: "Wind 42 Incas Smart",
  // Scorrimento verticale
  VERATOP: "Vera Top 45/55 - 40/50",
  VERASTD: "Vera 45/55 - Vera Basic 40/45/50/55",
  VERATELESCOPICA: "Vera Telescopica 40/50 - 45/55",
  CLIKCLAK: "Clik-Clak",
  KETTYSTD: "Ketty 50/55",
  KETTYPLUS: "Ketty Plus 50/55",
  WINDSTD: "Wind 32/42/42 Tel./Simply/45",
  WINDMOLLACATENA: "Wind 42 Molla/Catena",
  WINDCRICCHETTO: "Wind Cricchetto (32-42-42 telesc.)",
  WINDSMART: "Wind Smart (42)",
  WINDFAST: "Wind Fast (42)",
  WINDUP: "Wind Up (45) — solo applicazione frontale",
  WINDUPCRICCHETTO: "Wind Up Cricchetto (45) — solo applicazione frontale",
};

const VERTICALE_TESSUTO_LABEL: Record<string, string> = {
  FIBRA: "Rete in fibra",
  STRISCE: "Rete a strisce",
  OSCURANTE: "Telo oscurante (Tecnic Oscura)",
  FILTRANTE: "Telo filtrante (Line Screen 3%)",
};

function lineaVerticale(tipologia: string): { prefix: string; linea: string } | null {
  for (const prefix of VERTICALE_PREFISSI) {
    if (!tipologia.startsWith(prefix)) continue;
    const resto = tipologia.slice(prefix.length);
    for (const linea of Object.keys(VERTICALE_LINEE)) {
      if (resto.startsWith(linea + "_")) return { prefix, linea };
    }
  }
  return null;
}

// Decompone una tipologia VERTINC_/VERTSCO_ nei 3 assi di scelta: la linea di
// modello fa direttamente da "ante" (ogni linea è già un modello completo), il tipo
// di tessuto (rete in fibra/a strisce/telo oscurante/filtrante) da "rete", la fascia
// colore da "colore" — stessa convenzione ZPC_COLORE_LABEL delle altre zanzariere P&C.
export function assiSelezioneVerticale(tipologia: string): AssiZpc | null {
  const trovata = lineaVerticale(tipologia);
  if (!trovata) return null;
  const { prefix, linea } = trovata;
  const resto = tipologia.slice((prefix + linea + "_").length);
  const [tessuto, colore] = resto.split("_");
  return {
    ante: { valore: `${prefix}${linea}`, label: VERTICALE_LINEE[linea] ?? linea },
    rete: { valore: tessuto, label: VERTICALE_TESSUTO_LABEL[tessuto] ?? tessuto },
    colore: { valore: colore, label: ZPC_COLORE_LABEL[colore] ?? colore },
  };
}

function labelBreveVerticale(tipologia: string): string {
  const assi = assiSelezioneVerticale(tipologia);
  if (!assi) return tipologia.replace(/_/g, " ");
  return `${assi.ante.label} · ${assi.rete.label} · ${assi.colore.label}`;
}

const PLISSE_SOTTOGRUPPI: Record<string, string> = {
  "08": "Plisse 08",
  XXL08: "XXL Plisse 08",
  APERTURACENTRALE: "Apertura Centrale (04 o 08)",
  BILATERALE08: "Bilaterale 08",
  DOPPIABILATERALE: "Doppia Bilaterale",
  TRIPLABILATERALE: "Tripla Bilaterale",
  PORTAPLISS: "Porta a Soffietto in Tessuto (Portapliss)",
  CAMBIORETE: "Cambio rete (kit)",
};

const LAMBORGHINI_SOTTOGRUPPI: Record<string, string> = {
  SOLARIS_MINI_7: "Addolcitori d'acqua",
  SOLARIS_TAUROSOFT: "Addolcitori d'acqua",
  SOLARIS_DOUBLE_SOFT: "Addolcitori d'acqua",
  SOLARIS_MICRO: "Addolcitori d'acqua",
  SOLARIS_ECO_FVT: "Addolcitori d'acqua",
  SOLARIS_ECO_GREEN_SVT: "Addolcitori d'acqua",
  SOLARIS_DOUBLE_SVT_N: "Addolcitori d'acqua",
  SOLARIS_DOUBLE_PLUS_SVT_N: "Addolcitori d'acqua",
  SOLARIS_BASE: "Filtri meccanici autopulenti",
  SOLARIS_INOX_NET_PLUS: "Filtri meccanici autopulenti",
  SOLARIS_STOPPER_PLUS: "Filtri meccanici autopulenti",
  SOLARIS_DOSACOMPACT: "Dosatori e filtri dosatori",
  SOLARIS_DOSAFLU: "Dosatori e filtri dosatori",
  SOLARIS_DOSAPLUS: "Dosatori e filtri dosatori",
  SOLARIS_DOSAFIL_BIG: "Dosatori e filtri dosatori",
  SOLARIS_DEFENDER: "Defangatori, separatori e disareatori",
  SOLARIS_PRO2_BOX: "Defangatori, separatori e disareatori",
  SOLARIS_BIG_MAGNETO: "Defangatori, separatori e disareatori",
  SOLARIS_MAXIMAG: "Defangatori, separatori e disareatori",
  SOLARIS_SDV_C: "Defangatori, separatori e disareatori",
  SOLARIS_PRODOTTI_CHIMICI: "Prodotti chimici",
  SOLARIS_SENSE_005: "Filtrazione acqua potabile",
  SOLARIS_OSMOSENSE: "Filtrazione acqua potabile",
  SOLARIS_WATERBOX: "Filtrazione acqua potabile",
  SOLARIS_ALHENA_TECH_45_H: "Caldaie e generatori a condensazione alta potenza",
  SOLARIS_MODULO_TECH_H: "Caldaie e generatori a condensazione alta potenza",
  SOLARIS_TORO_W: "Caldaie e generatori a condensazione alta potenza",
  SOLARIS_TITAN: "Caldaie e generatori a condensazione alta potenza",
  SOLARIS_CLOVER: "Caldaie e generatori a condensazione alta potenza",
  SOLARIS_PREX_H_3_COND_65_1000: "Caldaie e generatori a condensazione alta potenza",
  SOLARIS_MEGAPREX_N_N: "Caldaie e generatori a condensazione alta potenza",
  SOLARIS_SATELLITE_COMANDI_EVOLUTO: "Termoregolazione e gestione cascata generatori",
  SOLARIS_SATELLITE_COMANDI_TERMOSTATICO: "Termoregolazione e gestione cascata generatori",
  SOLARIS_THETA_GENERATORI: "Termoregolazione e gestione cascata generatori",
  SOLARIS_COLLETTORE_INAIL: "Componenti idraulici per centrali termiche",
  SOLARIS_SCAMBIATORI_DI_CALORE_START: "Componenti idraulici per centrali termiche",
  SOLARIS_SEPARATORI_IDRAULICI: "Componenti idraulici per centrali termiche",
  SOLARIS_NEUTRALIZZATORI: "Componenti idraulici per centrali termiche",
  SOLARIS_IDOLA_LIFE_M: "Pompe di calore Idola",
  SOLARIS_IDOLA_LIFE_M_26T_35T: "Pompe di calore Idola",
  SOLARIS_IDOLA_M_3_2: "Pompe di calore Idola",
  SOLARIS_IDOLA_S_3_2: "Pompe di calore Idola",
  SOLARIS_IDOLA_ST_3_2: "Pompe di calore Idola",
  SOLARIS_IDOLA_S_IN_3_2: "Pompe di calore Idola",
  SOLARIS_IDOLA_SW_T_3_2: "Pompe di calore Idola",
  SOLARIS_IDOLA_FT_R290: "Unità interne idroniche Idola",
  SOLARIS_IDOLA_FT_R32: "Unità interne idroniche Idola",
  SOLARIS_LFI_1P_35_40: "Pompe di calore aria-acqua Lfi/Lfa",
  SOLARIS_LFA_1P_50_100: "Pompe di calore aria-acqua Lfi/Lfa",
  SOLARIS_SOLEXTECH_NAT: "Collettori e kit solari",
  SOLARIS_KIT_MONOBLOCCO: "Collettori e kit solari",
  SOLARIS_SOLEXTECH_V: "Collettori e kit solari",
  SOLARIS_COLONNA_SOLARE: "Collettori e kit solari",
  SOLARIS_IDRO: "Collettori e kit solari",
  SOLARIS_VASO_DI_ESPANSIONE: "Componenti e accessori solari",
  SOLARIS_SONDA_SOLARE_PT_1000: "Componenti e accessori solari",
  SOLARIS_SONDA_BOLLITORE_NTC: "Componenti e accessori solari",
  SOLARIS_FLUIDO_SOLARE_PROSUN: "Componenti e accessori solari",
  SOLARIS_MISCELATORE_TERMOSTATICO: "Componenti e accessori solari",
};


export function sottogruppoDiTipologia(tipologia: string): string | null {
  if (tipologia.startsWith(PREFISSO_SOLARIS_BC)) return posizioneSolarisBC(tipologia)?.sottogruppo ?? null;
  if (tipologia.startsWith("RASOMURO_")) return sottogruppoRasomuro(tipologia);
  if (tipologia.startsWith("FIDRA_")) return SOTTOGRUPPO_FIDRA;
  if (tipologia.startsWith("OPTIMA_")) return SOTTOGRUPPO_OPTIMA;
  if (ePlasma30(tipologia)) return triploVetro(tipologia) ? SOTTOGRUPPO_PLASMA30_TV : SOTTOGRUPPO_PLASMA30;
  // Fenix: un solo prodotto, la zona climatica (Uw 1,2 doppio / Uw 1,0 triplo vetro) è il sottogruppo, come per lo Zenith.
  if (eFenix(tipologia)) return triploVetroFenix(tipologia) ? SOTTOGRUPPO_FENIX_TV : SOTTOGRUPPO_FENIX;
  if (eLumen(tipologia)) return SOTTOGRUPPO_LUMEN;
  if (ePlasma30Wood(tipologia)) return SOTTOGRUPPO_PLASMA30WOOD;
  if (ePlasma30Slim(tipologia)) return SOTTOGRUPPO_SLIM[serieSlim(tipologia)!];
  // Alzanti scorrevoli: una famiglia per materiale (SERRAMENTI · PVC / · PVC Alluminio / · Alluminio › Alzante scorrevole).
  { const m = materialeAlzante(tipologia); if (m) return SOTTOGRUPPO_ALZANTI[m]; }
  if (eScuretto(tipologia)) return SOTTOGRUPPO_SCURETTI;
  if (tipologia.startsWith("STABYLA_")) return SOTTOGRUPPO_TEMPRA;
  if (tipologia.startsWith("TAGLIOFREDDO_")) return SOTTOGRUPPO_TAGLIO_FREDDO;
  if (tipologia.startsWith("CAMBIOTELO_")) return SOTTOGRUPPO_CAMBI_TELI;
  if (tipologia.startsWith("PEDANA_")) return SOTTOGRUPPO_PEDANE;
  if (tipologia.startsWith("PAVGAL_")) return SOTTOGRUPPO_PAVGAL;
  if (tipologia.startsWith("LATT_")) return sottogruppoLatt(tipologia);
  if (tipologia.startsWith("COPRIF_")) return sottogruppoCoprifilo(tipologia);
  if (tipologia.startsWith("FRANGISOLE_")) return "Frangisole Verticale (pale)";
  if (tipologia.startsWith("SERAFRANG_")) return "Frangisole Seraplastic (veneziane esterne)";
  if (tipologia.startsWith("WPC_")) return "WPC (Novowood)";
  if (tipologia === "PAVGRES_PLACEHOLDER") return "Gres porcellanato";
  if (LAMBORGHINI_SOTTOGRUPPI[tipologia]) return LAMBORGHINI_SOTTOGRUPPI[tipologia];
  // Persiane: organizzate per materiale — "ACCIAIO (Blindate)" per il catalogo
  // Persiane Blindate (classe 3/4), e sotto "ALLUMINIO" i vari tipi di lavorazione
  // affiancati. Orientabile a Goccia e' gia' a listino, con le 2 tendine modello
  // (Persiana/Portapersiana) -> numero ante gia' costruite in
  // assiSelezioneModelloAnte; "Paletta fissa" (lamella fissa anziche' orientabile)
  // NON e' una famiglia a parte ma un optional a percentuale su Persiana/
  // Portapersiana orientabile (vedi persianegoccia_optional.json). Tabelloni
  // verticali resta per ora solo segnaposto "in arrivo" (vedi IN_ARRIVO), in
  // attesa che arrivi un vero listino con misure e prezzi propri.
  if (tipologia.startsWith("PERSIANEBLINDATE_")) return "ACCIAIO (Blindate)";
  if (tipologia.startsWith("PERSIANEGOCCIA_DOGHEVERTICALI_")) return "ALLUMINIO — Doghe verticali";
  if (tipologia.startsWith("PERSIANEGOCCIA_")) return "ALLUMINIO — Orientabile a Goccia";
  // Cassonetti PVC da restauro: dentro SERRAMENTI › PVC, insieme alle altre famiglie in PVC (Ugo 9/12/2026).
  if (tipologia.startsWith("CASSONETTOPVC_")) return "PVC — Cassonetti da restauro";
  // Infissi in Acciaio: sottogruppo dentro SERRAMENTI, accanto a Zenith (PVC).
  if (tipologia.startsWith("ACCIAIO_")) return "Infissi in Acciaio (ProArt)";
  // Pensiline: tendina Curva / Dritta dentro il gruppo PENSILINE. "Dritta" e' per ora
  // solo un segnaposto disabilitato (vedi IN_ARRIVO) in attesa del listino.
  if (tipologia.startsWith("PENSILINA_CURVA_")) return "Curva";
  if (tipologia.startsWith("PENSILINA_DRITTA_")) return "Dritta";
  // Tapparelle: sottogruppo "Tapparelle in PVC e Alluminio" per i modelli veri e
  // propri (L14, Obliqua e futuri); "Accessori" (guide, kit di manovra) seguira' a
  // parte nello stesso gruppo TAPPARELLE, cosi' da poterli ordinare come voci separate.
  if (ePracal(tipologia)) return "Tapparelle avvolgibili";
  if (tipologia.startsWith("TAPPARELLE_L14_") || tipologia.startsWith("TAPPARELLE_OBLIQUA_") || tipologia.startsWith("TAPPARELLE_LUPIN_") || tipologia === "TAPPARELLE_PVC_PLACEHOLDER") return "Tapparelle in PVC e Alluminio";
  if (tipologia.startsWith("TAPPARELLE_GUIDA_") || tipologia.startsWith("TAPPARELLE_ACCESSORIO_") || tipologia.startsWith("TAPPARELLE_KIT_")) return "Accessori";
  // Minibox: un unico sottogruppo per tutte le misure di cassonetto (165/185/205/250),
  // cosi' la selezione avviene con 2 tendine a cascata (misura -> tipologia tapparella)
  // invece di 4 sottogruppi separati con liste piatte da 13 a 69 voci ciascuno. Gli
  // accessori cassonetto (catenacciolo/serratura) sono ora Optional, non piu' Prodotto,
  // quindi non compaiono qui.
  if (/^TAPPARELLE_MINIBOX\d+_/.test(tipologia)) return "Minibox";
  if (tipologia.startsWith("ZENITH_")) {
    if (tipologia.endsWith("_UKW13")) return "PVC — Zenith Uw 1,3 — zona climatica E (vetrocamera doppio)";
    if (tipologia.endsWith("_UKW10")) return "PVC — Zenith Uw 1,0 — zona climatica F (vetrocamera triplo)";
  }
  if (tipologia.startsWith("PLISSE_")) {
    const codice = tipologia.slice("PLISSE_".length).replace(/_(STD|STDPLUS|MICH|FL)$/, "");
    return PLISSE_SOTTOGRUPPI[codice] ?? null;
  }
  if (tipologia.startsWith("ZPC_")) {
    const fam = famigliaZpc(tipologia);
    return fam ? ZPC_SOTTOGRUPPI[fam] ?? null : null;
  }
  if (tipologia.startsWith("URAGANO_")) {
    return lineaUragano(tipologia) ? URAGANO_SOTTOGRUPPO_UNICO : null;
  }
  const vert = lineaVerticale(tipologia);
  if (vert) return VERTICALE_SOTTOGRUPPI[vert.prefix] ?? null;
  if (tipologia.startsWith("SCATOLATO_60X30_")) return "Scatolato 60x30 (ZAP010)";
  if (tipologia.startsWith("SCATOLATO_50X20_")) return "Scatolato 50x20 (ZAP070)";
  // Pergole: un unico sottogruppo per Lucilla/Nuvola/Panarea,
  // cosi' la selezione avviene con 2 tendine a cascata (modello -> installazione)
  // tramite assiSelezionePergola, invece della lista piatta di 21 voci mischiate.
  if (tipologia.startsWith("LUCILLA_") || tipologia.startsWith("NUVOLA_") || tipologia.startsWith("PANAREA_")) {
    return "Pergole";
  }
  // Pergole a copertura vetrata/fissa (Nesos/Nubes/Ermes): un unico sottogruppo,
  // la selezione vera e propria avviene con 2 tendine a cascata (linea -> declinazione)
  // tramite assiSelezioneVetrata, stesso pattern di assiSelezionePergola. Nesos ed Ermes
  // sono per ora solo segnaposto "in arrivo" (vedi IN_ARRIVO). Nubes Mob ha il listino
  // reale 2025 (NUBES_MOB_*); Nubes Fix/TT restano con prezzo su richiesta.
  if (tipologia.startsWith("NUBES_") || tipologia.startsWith("NESOS_") || tipologia.startsWith("ERMES_")) {
    return "Pergole Vetrate";
  }
  // Bioclimatiche (Wawe/Solaria/Raincover/Aurora): un unico sottogruppo, la selezione
  // avviene con 2 tendine a cascata (linea -> installazione) tramite
  // assiSelezioneBioclimatica, stesso pattern di assiSelezionePergola, invece della
  // lista piatta di 20 voci mischiate sotto il gruppo BIOCLIMATICA.
  if (tipologia.startsWith("WAWE_") || tipologia.startsWith("SOLARIA_") || tipologia.startsWith("RAINCOVER_") || tipologia.startsWith("ISCHIA_") || eRetra(tipologia)) {
    return "Bioclimatiche";
  }
  if (tipologia.startsWith("KOPEN_")) {
    // Un unico sottogruppo per tutti i portoncini Kopen: la selezione vera e propria
    // avviene con 2 tendine a cascata (linea -> combinazione materiali) tramite
    // assiSelezioneKopen, invece dei 13 sottogruppi piatti usati in precedenza.
    return "Portoncini Kopen";
  }
  if (tipologia.startsWith("ISOMAX_")) {
    // Un unico sottogruppo per tutti i modelli Isomax: la selezione vera e propria
    // avviene con 2 tendine a cascata (modello -> tipo apertura) tramite
    // assiSelezioneIsomax, stesso pattern di assiSelezioneKopen.
    return "Isomax";
  }
  // Tende a rullo da interno: un sottogruppo per ciascuna linea/meccanismo, cosi'
  // la selezione avviene con 2 tendine a cascata (tessuto -> variante) invece della
  // lista piatta (fino a 34 voci per linea) — vedi assiSelezioneRullo.
  if (tipologia.startsWith("RULLOCATENA_")) return "Rullo a Catena";
  if (tipologia.startsWith("RULLOXS_")) return "Rullo XS";
  if (tipologia.startsWith("LOOKIN_")) return "Look In";
  if (tipologia.startsWith("TAGLIOTESSUTO_")) return "Tagli Tessuto";
  if (eEclypserFoxGarden(tipologia)) return sottogruppoEclypserFoxGarden(tipologia);
  if (eCelino(tipologia)) return sottogruppoCelino(tipologia);
  if (ePortaEco(tipologia)) return sottogruppoPortaEco(tipologia);
  if (tipologia === "PORTEPC_PLACEHOLDER") return "Porte P&C";
  // Serramenti: segnaposto "in arrivo" per i materiali oltre al PVC (gia' a listino
  // come Zenith) — ciascuno appare come proprio sottogruppo dentro SERRAMENTI, cosi'
  // la prima scelta del commerciale e' il materiale (PVC/PVC-Alluminio/Alluminio/
  // Alluminio a taglio freddo/Legno/Legno-Alluminio), come nei cataloghi cartacei.
  if (SERRAMENTI_MATERIALE_LABELS[tipologia]) return SERRAMENTI_MATERIALE_LABELS[tipologia];
  return null;
}

// Segnaposto "in arrivo" per i materiali Serramenti non ancora a listino (vedi
// IN_ARRIVO piu' sotto per il messaggio mostrato al click).
const SERRAMENTI_MATERIALE_LABELS: Record<string, string> = {
  // PVC: Zenith, Optima 70 e Plasma 30 sono già a listino reale (vedi sottogruppoDiTipologia sopra);
  // Fenix è l'altra linea del materiale, ancora senza listino.
  SERRAMENTI_PVC_FENIX_PLACEHOLDER: "PVC — Fenix",
  // PVC-Alluminio: Fidra ora ha il listino vero (tipologie FIDRA_*, sottogruppo «Alluminio — Fidra»).
  SERRAMENTI_PVCALLUMINIO_PLASMA30_PLACEHOLDER: "PVC-Alluminio — Plasma 30",
  SERRAMENTI_PVCALLUMINIO_FENIXK_PLACEHOLDER: "PVC-Alluminio — Fenix K",
  // Alluminio a taglio freddo: listino vero (tipologie TAGLIOFREDDO_*, sottogruppo «Alluminio — Taglio freddo e verande»).
  SERRAMENTI_LEGNO_PLACEHOLDER: "Legno",
  // Alluminio: unica linea comunicata finora (Plasma 30 Alu).
  SERRAMENTI_ALLUMINIO_PLASMA30ALU_PLACEHOLDER: "Alluminio — Plasma 30 Alu",
  // Legno-Alluminio: unica linea comunicata finora (Plasma 30 Wood).
  SERRAMENTI_LEGNOALLUMINIO_PLASMA30WOOD_PLACEHOLDER: "Legno-Alluminio — Plasma 30 Wood",
};

const ZENITH_DESCRIZIONI: Record<string, string> = {
  FF: "Specchiatura fissa (FF)",
  WASISTAS: "Wasistas",
  F1A: "Finestra 1 anta (F1A)",
  F2A: "Finestra 2 ante (F2A)",
  F3A: "Finestra 3 ante (F3A)",
  PF1A: "Portafinestra 1 anta (PF1A)",
  PF2A: "Portafinestra 2 ante (PF2A)",
  PF2A_SOGLIA: "Portafinestra 2 ante con soglia (PF2A Soglia)",
  PF3A: "Portafinestra 3 ante (PF3A)",
  PF3A_SOGLIA: "Portafinestra 3 ante con soglia (PF3A Soglia)",
  TRASLANTE: "Traslante",
};

// Etichetta breve da mostrare dentro un sottogruppo (senza ripetere marca/variante,
// gia' indicate dal sottogruppo stesso). Se la tipologia non ha un sottogruppo, si
// continua a usare l'etichetta "grezza" (tipologia con gli underscore sostituiti da spazi).
const PLISSE_FINITURE: Record<string, string> = {
  STD: "Standard",
  STDPLUS: "Standard Plus",
  MICH: "Michelangelo",
  FL: "Finto Legno",
};

const SCATOLATO_FINITURA_LABEL: Record<string, string> = {
  BASE: "Base",
  VERNICIATO: "Verniciato",
  RAFFAELLO: "Raffaello",
  SABLE: "Sablé",
  LEGNO: "Legno tinte",
};

const KOPEN_SOTTOGRUPPI: Record<string, string> = {
  LISCIO: "Modello liscio",
  FRESATURE: "Modelli con fresature",
  BUGNATI: "Modelli bugnati ciechi",
  INSERTI: "Lisci con inserti",
  STYLE: "Style modelli con inserti",
  VITRUM: "Vitrum — modelli fresati con vetro",
  VITRUMINS: "Vitrum — modelli fresati con vetro e inserti",
  VITRUMBUG: "Vitrum — modelli bugnati con vetro e inserti",
  FRAME: "Frame bugnati con vetro e inglesina decorata oro esterno",
  LUMIERE: "Lumiere",
  CLASSIC: "Classic bugnati con cornice riportata",
  EFFECT: "Linea Effect — modelli multicolor",
  EFFECTVETRO: "Effect multicolor con vetro e inserti",
};

const KOPEN_LABELS: Record<string, string> = {
  KOPEN_LISCIO_ALU_LISCIO_INT: "ALU / liscio interno",
  KOPEN_LISCIO_ALU_ALU: "ALU / ALU",
  KOPEN_FRESATURE_ALU_EST_LEGNO_INT: "ALU fresato est. / legno liscio int.",
  KOPEN_FRESATURE_ALU_EST_ALU_INT: "ALU fresato est. / ALU liscio int.",
  KOPEN_FRESATURE_ALU_EST_INT: "ALU fresato est. e int. (stesso disegno)",
  KOPEN_BUGNATI_ALU_EST_LEGNO_INT: "ALU bugnato est. / legno liscio int.",
  KOPEN_BUGNATI_ALU_EST_ALU_INT: "ALU bugnato est. / ALU liscio int.",
  KOPEN_BUGNATI_ALU_EST_INT: "ALU bugnato est. e int. (stesso disegno)",
  KOPEN_INSERTI_ALU_EST_LEGNO_INT: "ALU fresato c/inserti est. / legno liscio int.",
  KOPEN_INSERTI_ALU_EST_ALU_INT: "ALU fresato c/inserti est. / ALU liscio int.",
  KOPEN_INSERTI_ALU_EST_INT: "ALU fresato c/inserti est. e int. (stesso disegno)",
  KOPEN_STYLE_ALLUMINIO: "Alluminio liscio interno ed esterno",
  KOPEN_VITRUM_ALU_EST_ALLUM_INT: "ALU fresato est. / alluminio liscio int.",
  KOPEN_VITRUM_ALU_EST_INT: "ALU fresato est. e int. (stesso disegno)",
  KOPEN_VITRUMINS_ALU_EST_ALLUM_INT: "ALU fresato c/inserti est. / alluminio liscio int.",
  KOPEN_VITRUMINS_ALU_EST_INT: "ALU fresato c/inserti est. e int. (stesso disegno)",
  KOPEN_VITRUMBUG_ALU_EST_ALLUM_INT: "ALU bugnato est. / alluminio liscio int.",
  KOPEN_VITRUMBUG_ALU_EST_INT: "ALU bugnato est. e int. (stesso disegno)",
  KOPEN_FRAME_ALU_EST_ALLUM_INT: "ALU bugnato est. / alluminio liscio int.",
  KOPEN_FRAME_ALU_EST_INT: "ALU bugnato est. e int. (stesso disegno)",
  KOPEN_LUMIERE_ALLUMINIO: "Alluminio interno / esterno",
  KOPEN_CLASSIC_ALU_EST_LEGNO_INT: "ALU bugnato c/cornice est. / legno liscio int.",
  KOPEN_CLASSIC_ALU_EST_ALU_INT: "ALU bugnato c/cornice est. / ALU liscio int.",
  KOPEN_EFFECT_ALU_EST_LEGNO_INT: "ALU effect est. / legno liscio int.",
  KOPEN_EFFECT_ALU_EST_ALU_INT: "ALU effect est. / ALU liscio int.",
  KOPEN_EFFECT_ALU_EST_INT: "ALU effect est. e int. (stesso disegno)",
  KOPEN_EFFECTVETRO_ALU_EST_ALU_INT: "ALU effect est. / ALU liscio int.",
  KOPEN_EFFECTVETRO_ALU_EST_INT: "ALU effect est. e int. (stesso disegno, stessi colori)",
};

const BLINDATI_LABELS: Record<string, string> = {
  BLINDATI_CL3: "Classe 3 - Anta Singola",
  BLINDATI_CL4: "Classe 4 - Anta Singola",
  BLINDATI_CL3_DUEANTE_STD: "Classe 3 - Due Ante (80/85/90 + 30/35/40/45)",
  BLINDATI_CL3_DUEANTE_SIMMETRICA: "Classe 3 - Due Ante Simmetriche (55/60/65 + 55/60/65)",
};

const HISENSE_LABELS: Record<string, string> = {
  SOLARIS_HISENSE_FRESH_MASTER: "Fresh Master",
  SOLARIS_HISENSE_IQ_PLUS: "IQ Plus",
  SOLARIS_HISENSE_UNITA_ESTERNE_MULTISPLIT: "Unità esterne multisplit",
};

const ACCIAIO_LABELS: Record<string, string> = {
  PROFILO_FERRO_FINESTRA: "Profilo ferro finestra",
  CORNICE_LISCIA_SORMONTO: "Infisso con cornice liscia a sormonto",
  CORNICE_LAVORATA_SORMONTO: "Infisso con cornice lavorata a sormonto",
  CORNICE_LISCIA_COMPLANARE: "Infisso con cornice liscia complanare",
  CORNICE_LAVORATA_COMPLANARE: "Infisso con cornice lavorata complanare",
  FISSO_CORNICE_LISCIA: "Fisso con cornice liscia",
  FISSO_CORNICE_LAVORATA: "Fisso con cornice lavorata",
};

const ACCIAIO_ANTA_LABELS: Record<string, string> = {
  "1ANTA": "apribile a 1 anta",
  "2ANTE": "apribile a 2 ante",
  "3ANTE": "apribile a 3 ante",
  "4ANTE": "apribile a 4 ante",
  WASISTAS: "wasistas",
};

const PERSIANE_BLINDATE_LABELS: Record<string, string> = {
  STECCA_APERTA_CL3: "Persiana stecca aperta — Classe 3",
  STECCA_APERTA_CL4: "Persiana stecca aperta — Classe 4",
  DOGATA_VERT_CL3_50_120: "Dogata verticale Cl.3 — doghe 50-120mm",
  DOGATA_VERT_CL3_120_200: "Dogata verticale Cl.3 — doghe 120-200mm",
  DOGATA_VERT_CL3_OLTRE200: "Dogata verticale Cl.3 — doghe oltre 200mm",
  DOGATA_VERT_CL4_50_120: "Dogata verticale Cl.4 — doghe 50-120mm",
  DOGATA_VERT_CL4_120_200: "Dogata verticale Cl.4 — doghe 120-200mm",
  DOGATA_VERT_CL4_OLTRE200: "Dogata verticale Cl.4 — doghe oltre 200mm",
  DOGATA_ORIZZ_CL3_50_120: "Dogata orizzontale Cl.3 — doghe 50-120mm",
  DOGATA_ORIZZ_CL3_120_200: "Dogata orizzontale Cl.3 — doghe 120-200mm",
  DOGATA_ORIZZ_CL3_OLTRE200: "Dogata orizzontale Cl.3 — doghe oltre 200mm",
  DOGATA_ORIZZ_CL4_50_120: "Dogata orizzontale Cl.4 — doghe 50-120mm",
  DOGATA_ORIZZ_CL4_120_200: "Dogata orizzontale Cl.4 — doghe 120-200mm",
  DOGATA_ORIZZ_CL4_OLTRE200: "Dogata orizzontale Cl.4 — doghe oltre 200mm",
  ANTONE_MONOLAMIERA_CL3: "Antone cieco monolamiera 20/10 — Classe 3",
  ANTONE_DOPPIALAMIERA_CL3: "Antone cieco doppia lamiera 20/10 — Classe 3",
  ANTONE_DOPPIALAMIERA_CL4: "Antone cieco doppia lamiera 20/10 — Classe 4",
};

const PERSIANE_BLINDATE_ANTE_LABELS: Record<string, string> = {
  "1ANTA": "apribile a 1 anta",
  "2ANTE": "apribile a 2 ante",
  "3ANTE": "apribile a 3 ante",
  "4ANTE": "apribile a 4 ante",
};

// Persiane Orientabili a Goccia: etichette brevi per le 9 tipologie rimaste (tolte su
// richiesta le 4 che non c'entravano nella tendina: Specchiatura fissa, Portafinestra
// con soglia ribassata 2/3 ante, Traslante). Restano Persiana/Portapersiana orientabile
// (1-4 ante), Wasistas e Bilico, selezionate con le 2 tendine a cascata modello -> n.
// ante (vedi assiSelezioneModelloAnte) invece della lista piatta usata prima.
const PERSIANEGOCCIA_LABELS: Record<string, string> = {
  PERSIANEGOCCIA_PERSIANA1A: "Persiana orientabile 1 anta",
  PERSIANEGOCCIA_PERSIANA2A: "Persiana orientabile 2 ante",
  PERSIANEGOCCIA_PERSIANA3A: "Persiana orientabile 3 ante",
  PERSIANEGOCCIA_PORTAPERSIANA1A: "Portapersiana orientabile 1 anta",
  PERSIANEGOCCIA_PORTAPERSIANA2A: "Portapersiana orientabile 2 ante",
  PERSIANEGOCCIA_PORTAPERSIANA3A: "Portapersiana orientabile 3 ante",
  PERSIANEGOCCIA_PORTAPERSIANA4A: "Portapersiana orientabile 4 ante",
  // Doghe verticali: stessa serie ma aletta a doghe verticali anziche' a goccia
  // orientabile; maggiorazione +15% da listino ("PERSIANA DOGHE VERTICALI + 15%",
  // nota presente su tutti i fogli 1/2/3/4 ante del listino originale) applicata
  // sul prezzo base lamelle orientabili.
  PERSIANEGOCCIA_DOGHEVERTICALI_PERSIANA1A: "Persiana a doghe verticali 1 anta",
  PERSIANEGOCCIA_DOGHEVERTICALI_PERSIANA2A: "Persiana a doghe verticali 2 ante",
  PERSIANEGOCCIA_DOGHEVERTICALI_PERSIANA3A: "Persiana a doghe verticali 3 ante",
  PERSIANEGOCCIA_DOGHEVERTICALI_PORTAPERSIANA1A: "Portapersiana a doghe verticali 1 anta",
  PERSIANEGOCCIA_DOGHEVERTICALI_PORTAPERSIANA2A: "Portapersiana a doghe verticali 2 ante",
  PERSIANEGOCCIA_DOGHEVERTICALI_PORTAPERSIANA3A: "Portapersiana a doghe verticali 3 ante",
  PERSIANEGOCCIA_DOGHEVERTICALI_PORTAPERSIANA4A: "Portapersiana a doghe verticali 4 ante",
};

const PERSIANEGOCCIA_MODELLO_LABELS: Record<string, string> = {
  PERSIANA: "Persiana orientabile",
  PORTAPERSIANA: "Portapersiana orientabile",
  DOGHEVERTICALI_PERSIANA: "Persiana a doghe verticali",
  DOGHEVERTICALI_PORTAPERSIANA: "Portapersiana a doghe verticali",
};

const PERSIANEGOCCIA_ANTA_LABELS: Record<string, string> = {
  "1A": "1 anta",
  "2A": "2 ante",
  "3A": "3 ante",
  "4A": "4 ante",
  UNICA: "misura unica",
};

// Decompone una tipologia PERSIANEBLINDATE_/ACCIAIO_ nei 2 assi "modello" e "numero
// ante", cosi' il selettore puo' mostrare 2 tendine a cascata (prima il modello, poi
// il numero di ante) invece della lista piatta di tutte le combinazioni (68 voci per
// Persiane Blindate, 27 per Infissi in Acciaio) — facilita la scelta e resta il
// pattern di riferimento per i prossimi cataloghi Serramenti con la stessa struttura
// modello + numero ante. I due infissi "Fisso" (senza apertura) di Infissi in Acciaio
// non hanno un vero numero di ante, ma per restare nello stesso meccanismo a 2 tendine
// ricevono un asse ante fittizio a valore unico "FISSO".
export type AssiModelloAnte = { modello: AsseSelezione; ante: AsseSelezione };

export function assiSelezioneModelloAnte(tipologia: string): AssiModelloAnte | null {
  if (tipologia.startsWith("ACCIAIO_")) {
    const match = tipologia.match(/^ACCIAIO_(.+)_(1ANTA|2ANTE|3ANTE|4ANTE|WASISTAS)$/);
    if (match) {
      const base = ACCIAIO_LABELS[match[1]] ?? match[1].replace(/_/g, " ");
      return {
        modello: { valore: match[1], label: base },
        ante: { valore: match[2], label: ACCIAIO_ANTA_LABELS[match[2]] ?? match[2] },
      };
    }
    const fissoKey = tipologia.slice("ACCIAIO_".length);
    if (ACCIAIO_LABELS[fissoKey]) {
      return {
        modello: { valore: fissoKey, label: ACCIAIO_LABELS[fissoKey] },
        ante: { valore: "FISSO", label: "Fisso (senza apertura)" },
      };
    }
  }
  // Persiane Blindate ha ora un proprio selettore a 4 assi (vedi
  // assiSelezionePersianeBlindate piu' sotto: tipo -> classe -> misura doghe (se
  // presente) -> ante) cosi' "monolamiera" e "doppia lamiera" non sono piu' due righe
  // qualsiasi mescolate in un'unica tendina "modello" da 17 voci, ma una scelta
  // esplicita e distinta dalle altre tipologie (stecca aperta, dogata verticale/
  // orizzontale) — vedi richiesta utente.
  // Persiane Orientabili a Goccia: Persiana/Portapersiana hanno un vero numero di
  // ante (1-4) nel nome tipologia (es. PERSIANA2A, PORTAPERSIANA4A), scomposto con
  // la stessa regex di Persiane Blindate/Acciaio. Wasistas e Bilico non hanno varianti
  // di ante nel listino (una sola misura/apertura a modello), quindi ricevono un asse
  // ante fittizio "UNICA" per restare nello stesso meccanismo a 2 tendine.
  if (tipologia.startsWith("PERSIANEGOCCIA_")) {
    const dvMatch = tipologia.match(/^PERSIANEGOCCIA_DOGHEVERTICALI_(PERSIANA|PORTAPERSIANA)(1A|2A|3A|4A)$/);
    if (dvMatch) {
      const modelloKey = `DOGHEVERTICALI_${dvMatch[1]}`;
      return {
        modello: { valore: modelloKey, label: PERSIANEGOCCIA_MODELLO_LABELS[modelloKey] ?? modelloKey },
        ante: { valore: dvMatch[2], label: PERSIANEGOCCIA_ANTA_LABELS[dvMatch[2]] ?? dvMatch[2] },
      };
    }
    const match = tipologia.match(/^PERSIANEGOCCIA_(PERSIANA|PORTAPERSIANA)(1A|2A|3A|4A)$/);
    if (match) {
      return {
        modello: { valore: match[1], label: PERSIANEGOCCIA_MODELLO_LABELS[match[1]] ?? match[1] },
        ante: { valore: match[2], label: PERSIANEGOCCIA_ANTA_LABELS[match[2]] ?? match[2] },
      };
    }
    const unicaKey = tipologia.slice("PERSIANEGOCCIA_".length);
    if (PERSIANEGOCCIA_MODELLO_LABELS[unicaKey]) {
      return {
        modello: { valore: unicaKey, label: PERSIANEGOCCIA_MODELLO_LABELS[unicaKey] },
        ante: { valore: "UNICA", label: PERSIANEGOCCIA_ANTA_LABELS.UNICA },
      };
    }
  }
  return null;
}

// Persiane Blindate: decompone le tipologie PERSIANEBLINDATE_<tipo>_<classe>[_<misura>]_
// <nAnte> in 4 assi -- 1) tipo (Stecca aperta / Dogata verticale / Dogata
// orizzontale / Antone monolamiera / Antone doppia lamiera), 2) classe (3/4),
// 3) misura doghe (solo per le dogate: 50-120/120-200/oltre200mm), 4) numero ante --
// cosi' il selettore mostra tendine a cascata separate invece dell'unica tendina
// "modello" piatta da 17 voci mescolate usata in precedenza, dove "monolamiera" e
// "doppia lamiera" erano righe qualsiasi in mezzo alle dogate. La tendina misura
// compare solo quando il tipo scelto la prevede (le dogate), esattamente come la
// variante opzionale di assiSelezioneBlindati per i Portoncini Blindati — vedi
// richiesta utente del 05/10/2026.
export type AssiPersianeBlindate = {
  tipo: AsseSelezione;
  classe: AsseSelezione;
  misura?: AsseSelezione;
  ante: AsseSelezione;
};

const PERSIANE_BLINDATE_TIPO_LABELS: Record<string, string> = {
  STECCA_APERTA: "Persiana a stecca aperta",
  DOGATA_VERT: "Persiana dogata verticale",
  DOGATA_ORIZZ: "Persiana dogata orizzontale",
  ANTONE_MONOLAMIERA: "Antone cieco monolamiera 20/10",
  ANTONE_DOPPIALAMIERA: "Antone cieco doppia lamiera 20/10",
};

const PERSIANE_BLINDATE_MISURA_LABELS: Record<string, string> = {
  "50_120": "doghe 50-120mm",
  "120_200": "doghe 120-200mm",
  OLTRE200: "doghe oltre 200mm",
};

export function assiSelezionePersianeBlindate(tipologia: string): AssiPersianeBlindate | null {
  if (!tipologia.startsWith("PERSIANEBLINDATE_")) return null;
  const match = tipologia.match(/^PERSIANEBLINDATE_(.+)_(1ANTA|2ANTE|3ANTE|4ANTE)$/);
  if (!match) return null;
  const [, chiaveModello, anteKey] = match;
  const ante: AsseSelezione = { valore: anteKey, label: PERSIANE_BLINDATE_ANTE_LABELS[anteKey] ?? anteKey };

  const dogataMatch = chiaveModello.match(/^(DOGATA_VERT|DOGATA_ORIZZ)_(CL3|CL4)_(50_120|120_200|OLTRE200)$/);
  if (dogataMatch) {
    const [, tipoKey, classeKey, misuraKey] = dogataMatch;
    return {
      tipo: { valore: tipoKey, label: PERSIANE_BLINDATE_TIPO_LABELS[tipoKey] ?? tipoKey },
      classe: { valore: classeKey, label: classeKey === "CL3" ? "Classe 3" : "Classe 4" },
      misura: { valore: misuraKey, label: PERSIANE_BLINDATE_MISURA_LABELS[misuraKey] ?? misuraKey },
      ante,
    };
  }
  const semplice = chiaveModello.match(/^(STECCA_APERTA|ANTONE_MONOLAMIERA|ANTONE_DOPPIALAMIERA)_(CL3|CL4)$/);
  if (semplice) {
    const [, tipoKey, classeKey] = semplice;
    return {
      tipo: { valore: tipoKey, label: PERSIANE_BLINDATE_TIPO_LABELS[tipoKey] ?? tipoKey },
      classe: { valore: classeKey, label: classeKey === "CL3" ? "Classe 3" : "Classe 4" },
      ante,
    };
  }
  return null;
}

// Kopen: decompone una tipologia KOPEN_<codice>_<combinazione> nei 2 assi "linea"
// (codice del gruppo finitura: Liscio/Fresature/Bugnati/Inserti/Style/Vitrum/
// VitrumIns/VitrumBug/Frame/Lumiere/Classic/Effect/EffectVetro, etichette gia'
// in KOPEN_SOTTOGRUPPI) e "combinazione" (la specifica accoppiata est./int., es.
// "ALU fresato est. / legno liscio int.", etichette gia' in KOPEN_LABELS), cosi'
// il selettore mostra 2 tendine a cascata invece della lista piatta per sottogruppo
// usata in precedenza — stessa logica di assiSelezioneModelloAnte per Acciaio/
// Persiane Blindate.
export type AssiKopen = { linea: AsseSelezione; combinazione: AsseSelezione };

export function assiSelezioneKopen(tipologia: string): AssiKopen | null {
  if (!tipologia.startsWith("KOPEN_")) return null;
  const codice = tipologia.split("_")[1];
  const lineaLabel = KOPEN_SOTTOGRUPPI[codice];
  if (!lineaLabel) return null;
  const combinazioneLabel = KOPEN_LABELS[tipologia] ?? tipologia.replace(/_/g, " ");
  return {
    linea: { valore: codice, label: lineaLabel },
    combinazione: { valore: tipologia, label: combinazioneLabel },
  };
}

// Isomax: decompone una tipologia ISOMAX_<MODELLO>_<APERTURA> nei 2 assi "modello"
// (codice del modello porta, es. SKL/S1I/RLT/PT4...) e "apertura" (tipo di apertura
// scelta per quel modello: Battente, Scorrevole interno, Libro simmetrica...), stesso
// pattern di assiSelezioneKopen (linea -> combinazione).
export type AssiIsomax = { modello: AsseSelezione; apertura: AsseSelezione };

const ISOMAX_APERTURA_LABELS: Record<string, string> = {
  BATT: "Battente", BATT2A: "Battente 2 ante",
  SCI: "Scorrevole interno", SCI2A: "Scorrevole interno 2 ante",
  SCIS: "Scorrevole interno con serratura", SCIS2A: "Scorrevole interno con serratura 2 ante",
  SCE: "Scorrevole esterno", SCE2A: "Scorrevole esterno 2 ante",
  SCES: "Scorrevole esterno con serratura", SCES2A: "Scorrevole esterno con serratura 2 ante",
  LSIM: "Libro simmetrica", LASIM: "Libro asimmetrica",
  LRIB: "Libro a ribalta", ROTO: "Rototraslante",
  VENT: "Ventola", VENT2A: "Ventola 2 ante",
  ESL: "E-slide", ESL2A: "E-slide 2 ante",
  ESLS: "E-slide con serratura", ESLS2A: "E-slide 2 ante con serratura",
};

export function assiSelezioneIsomax(tipologia: string): AssiIsomax | null {
  // Porte raso muro: stesse 2 tendine (modello/apertura -> misura).
  if (tipologia.startsWith("RASOMURO_")) return assiSelezioneRasomuro(tipologia);
  // Pergola Tempra: stesse 2 tendine (modello -> installazione).
  if (tipologia.startsWith("STABYLA_")) return assiSelezioneTempra(tipologia);
  // Taglio freddo e verande: 2 tendine (sistema -> vetro).
  if (tipologia.startsWith("TAGLIOFREDDO_")) return assiSelezioneTaglioFreddo(tipologia);
  // Cambi teli e tessuti: 2 tendine (tessuto -> telo/volant/tessuto e lavorazione).
  if (tipologia.startsWith("CAMBIOTELO_")) return assiSelezioneCambiTeli(tipologia);
  // Celini in PVC: 2 tendine (celino -> colore).
  if (eCelino(tipologia)) return assiSelezioneCelini(tipologia);
  // Porte ECO: 2 tendine (finitura -> apertura).
  if (ePortaEco(tipologia)) return assiSelezionePortaEco(tipologia);
  if (!tipologia.startsWith("ISOMAX_")) return null;
  const match = tipologia.match(/^ISOMAX_([A-Z0-9]+)_([A-Z0-9]+)$/);
  if (!match) return null;
  const [, modello, apertura] = match;
  return {
    modello: { valore: modello, label: modello },
    apertura: { valore: apertura, label: ISOMAX_APERTURA_LABELS[apertura] ?? apertura },
  };
}

// Tende a rullo da interno (P&C): 17 tessuti condivisi tra le 4 linee (RULLO A
// CATENA, RULLO XS, LOOK IN, TAGLI TESSUTO), ciascuno con un proprio slug usato sia
// nella tipologia (RULLOCATENA_<slug>[_CASSONETTO], RULLOXS_<slug>_CATENA|MOLLA,
// LOOKIN_<slug>_MOLLA|CATENELLA, TAGLIOTESSUTO_<slug>) sia come chiave della
// categoria Optional "Colore - <slug>" (vedi seed-tende-rullo e
// SelettoreColoreTessutoRullo). Nomi ed elenco colori vengono dal catalogo
// "TESSUTI DA INTERNO" del fornitore (task #286); non tutti i tessuti hanno prezzo
// in tutte le 4 linee (es. TULIPANO non e' in LOOK IN), e SOLTIS 92/SERGE non hanno
// ancora un campionario colori disponibile (solo prezzo, tendina colore vuota).
export const RULLO_TESSUTO_LABELS: Record<string, string> = {
  PRESTIGEBO: "Prestige B.O.",
  ORCHIDEA: "Orchidea",
  GIRASOLE: "Girasole",
  IRIS: "Iris",
  LIBERTYBO: "Liberty B.O.",
  PRESTIGE: "Prestige",
  PRIMULA: "Primula",
  TULIPANO: "Tulipano",
  CONFORT: "Confort",
  SILENZIO: "Silenzio",
  IDEA: "Idea / Idea Legno / Idea Plus",
  MICROTEX: "Microtex",
  TEXNET: "Texnet",
  FUTURO: "Futuro",
  NATTE: "Nattè",
  SOLTIS99: "Soltis 99",
  SOLTIS92: "Soltis 92",
  SERGE: "Serge",
};

export type AssiRullo = { tessuto: AsseSelezione; variante?: AsseSelezione };

export function assiSelezioneRullo(tipologia: string): AssiRullo | null {
  if (eEclypserFoxGarden(tipologia)) return assiEclypserFoxGarden(tipologia);
  let m = tipologia.match(/^RULLOCATENA_([A-Z0-9]+?)(_CASSONETTO)?$/);
  if (m) {
    const [, slug, cassonetto] = m;
    return {
      tessuto: { valore: slug, label: RULLO_TESSUTO_LABELS[slug] ?? slug },
      variante: cassonetto
        ? { valore: "CASSONETTO", label: "Con cassonetto" }
        : { valore: "SENZACASSONETTO", label: "Senza cassonetto" },
    };
  }
  m = tipologia.match(/^RULLOXS_([A-Z0-9]+)_(CATENA|MOLLA)$/);
  if (m) {
    const [, slug, com] = m;
    return {
      tessuto: { valore: slug, label: RULLO_TESSUTO_LABELS[slug] ?? slug },
      variante: { valore: com, label: com === "CATENA" ? "Comando a catena" : "Comando a molla" },
    };
  }
  m = tipologia.match(/^LOOKIN_([A-Z0-9]+)_(MOLLA|CATENELLA)$/);
  if (m) {
    const [, slug, com] = m;
    return {
      tessuto: { valore: slug, label: RULLO_TESSUTO_LABELS[slug] ?? slug },
      variante: { valore: com, label: com === "MOLLA" ? "Comando a molla" : "Comando a catenella" },
    };
  }
  m = tipologia.match(/^TAGLIOTESSUTO_([A-Z0-9]+)$/);
  if (m) {
    const [, slug] = m;
    return { tessuto: { valore: slug, label: RULLO_TESSUTO_LABELS[slug] ?? slug } };
  }
  return null;
}

// Slug tessuto per una qualunque tipologia Rullo/Look In/Tagli Tessuto — usato per
// scoperire la tendina colore ("Colore - <slug>") in base al prodotto gia' scelto.
export function slugTessutoRullo(tipologia: string): string | null {
  if (eEclypserFoxGarden(tipologia)) return slugColoriEclypserFoxGarden(tipologia);
  return assiSelezioneRullo(tipologia)?.tessuto.valore ?? null;
}

// Pergole (Lucilla/Nuvola/Panarea): decompone la tipologia
// nei 2 assi "modello" (LUCILLA/NUVOLA/PANAREA) e "installazione" (a parete/
// addossata, isola/autoportante, patio — con le varianti di configurazione
// singola/doppia/tripla e i casi speciali tiranti/trapezoidale/NL140/Easy-Standard
// gia' incorporati nell'etichetta), cosi' il selettore mostra 2 tendine a cascata
// (modello -> installazione) invece della lista piatta di 21 voci mischiate sotto
// il gruppo PERGOLE — stesso pattern di assiSelezioneKopen.
export type AssiPergola = { modello: AsseSelezione; installazione: AsseSelezione };

const PERGOLA_MODELLO_LABELS: Record<string, string> = {
  LUCILLA: "Lucilla",
  NUVOLA: "Nuvola",
  PANAREA: "Panarea",
};

const PERGOLA_INSTALLAZIONE_LABELS: Record<string, string> = {
  LUCILLA_PARETE_SINGOLA: "A parete (addossata) — Singola, 2 guide, fino a 500cm",
  LUCILLA_PARETE_DOPPIA: "A parete (addossata) — Doppia, 3 guide, fino a 900cm",
  LUCILLA_PARETE_TRIPLA: "A parete (addossata) — Tripla, 4 guide, oltre 900cm",
  LUCILLA_ISOLA_SINGOLA: "Isola (autoportante, non addossata) — Singola",
  LUCILLA_ISOLA_DOPPIA: "Isola (autoportante, non addossata) — Doppia",
  LUCILLA_ISOLA_TRIPLA: "Isola (autoportante, non addossata) — Tripla",
  LUCILLA_PATIO_SINGOLA: "Patio (senza piantoni anteriori) — Singola",
  LUCILLA_PATIO_DOPPIA: "Patio (senza piantoni anteriori) — Doppia",
  LUCILLA_PATIO_TRIPLA: "Patio (senza piantoni anteriori) — Tripla",
  LUCILLA_PATIO_SINGOLA_TIRANTI: "Patio con tiranti — Singola",
  LUCILLA_TRAPEZOIDALE_PARETE_SINGOLA: "Trapezoidale a parete (addossata) — Singola",
  NUVOLA_PARETE: "A parete (addossata)",
  NUVOLA_ISOLA: "Isola (autoportante, non addossata)",
  NUVOLA_PATIO_SOFFITTO: "Patio a soffitto",
  NUVOLA_NL140: "NL140 (variante speciale)",
  PANAREA_STANDARD_PARETE: "Standard — A parete (addossata)",
  PANAREA_STANDARD_ISOLA: "Standard — Isola (autoportante, non addossata)",
  PANAREA_STANDARD_PATIO: "Standard — Patio",
  PANAREA_EASY_PARETE: "Easy — A parete (addossata)",
  PANAREA_EASY_ISOLA: "Easy — Isola (autoportante, non addossata)",
  PANAREA_EASY_PATIO: "Easy — Patio",
};

export function assiSelezionePergola(tipologia: string): AssiPergola | null {
  let modelloCodice: string | null = null;
  if (tipologia.startsWith("LUCILLA_")) modelloCodice = "LUCILLA";
  else if (tipologia.startsWith("NUVOLA_")) modelloCodice = "NUVOLA";
  else if (tipologia.startsWith("PANAREA_")) modelloCodice = "PANAREA";
  if (!modelloCodice) return null;
  const installazioneLabel = PERGOLA_INSTALLAZIONE_LABELS[tipologia];
  if (!installazioneLabel) return null;
  return {
    modello: { valore: modelloCodice, label: PERGOLA_MODELLO_LABELS[modelloCodice] },
    installazione: { valore: tipologia, label: installazioneLabel },
  };
}

// Bioclimatiche (Wawe/Solaria/Raincover/Aurora): decompone la tipologia nei 2 assi
// "linea" (WAWE/SOLARIA/RAINCOVER/AURORA) e "installazione" (a parete/isola/patio,
// con le varianti Singola/Doppia/Standard/Star/affiancata gia' incorporate
// nell'etichetta), cosi' il selettore mostra 2 tendine a cascata (linea ->
// installazione) invece della lista piatta di 20 voci mischiate sotto il gruppo
// BIOCLIMATICA — stesso pattern di assiSelezionePergola. Nota: la linea Aurora usa
// il prefisso tipologia ISCHIA_ (nome commerciale del modello), non AURORA_.
export type AssiBioclimatica = { linea: AsseSelezione; installazione: AsseSelezione };

const BIOCLIMATICA_LINEA_LABELS: Record<string, string> = {
  WAWE: "Wawe",
  SOLARIA: "Solaria",
  RAINCOVER: "Rain Cover",
  AURORA: "Aurora",
  RETRA: "Cielo (tetto retrattile)",
};

const BIOCLIMATICA_INSTALLAZIONE_LABELS: Record<string, string> = {
  WAWE_PATIO: "Patio (autoportante, con lamelle orientabili)",
  WAWE_STRUTTURA_SINGOLA: "Struttura a parete — Singola (senza lamelle, da abbinare al patio)",
  WAWE_STRUTTURA_SINGOLA_AFFIANCATA: "Struttura a parete — Singola affiancata (moduli accostati)",
  WAWE_STRUTTURA_DOPPIA: "Struttura a parete — Doppia (senza lamelle, da abbinare al patio)",
  WAWE_STRUTTURA_DOPPIA_AFFIANCATA: "Struttura a parete — Doppia affiancata (moduli accostati)",
  SOLARIA_PARETE_STANDARD: "Standard — A parete",
  SOLARIA_PARETE_STANDARD_AFFIANCATA: "Standard — A parete, modulo affiancato",
  SOLARIA_PARETE_STAR: "Star — A parete (arretramento piantoni)",
  SOLARIA_PARETE_STAR_AFFIANCATA: "Star — A parete, modulo affiancato",
  SOLARIA_PATIO: "Patio (autoportante su 4 piedi)",
  SOLARIA_PATIO_TIRANTI: "Patio con tiranti",
  RAINCOVER_PATIO: "Patio (grondaia compresa)",
  RAINCOVER_STRUTTURA: "Struttura a parete (senza lamelle, da abbinare al patio)",
  RAINCOVER_STRUTTURA_DOPPIA: "Struttura a parete — Doppia",
  RAINCOVER_STRUTTURA_DOPPIA_AFFIANCATA: "Struttura a parete — Doppia affiancata",
  ISCHIA_PARETE: "Standard — A parete",
  ISCHIA_PARETE_AFFIANCATA: "Standard — A parete, modulo affiancato",
  ISCHIA_ISOLA: "Standard — Isola (autoportante su 4 lati)",
  ISCHIA_ISOLA_AFFIANCATA: "Standard — Isola, moduli affiancati",
  ISCHIA_PATIO: "Patio (autoportante su 4 piedi)",
};

export function assiSelezioneBioclimatica(tipologia: string): AssiBioclimatica | null {
  let lineaCodice: string | null = null;
  if (tipologia.startsWith("WAWE_")) lineaCodice = "WAWE";
  else if (tipologia.startsWith("SOLARIA_")) lineaCodice = "SOLARIA";
  else if (tipologia.startsWith("RAINCOVER_")) lineaCodice = "RAINCOVER";
  else if (tipologia.startsWith("ISCHIA_")) lineaCodice = "AURORA";
  else if (eRetra(tipologia)) lineaCodice = "RETRA";
  if (!lineaCodice) return null;
  const installazioneLabel = BIOCLIMATICA_INSTALLAZIONE_LABELS[tipologia] ?? etichettaInstallazioneRetra(tipologia);
  if (!installazioneLabel) return null;
  return {
    linea: { valore: lineaCodice, label: BIOCLIMATICA_LINEA_LABELS[lineaCodice] },
    installazione: { valore: tipologia, label: installazioneLabel },
  };
}

// Pergole a copertura vetrata/fissa (Nesos/Nubes/Ermes): decompone la tipologia nei
// 2 assi "linea" (NESOS/NUBES/ERMES) e "declinazione" (per Nubes: Mob/Fix/TT; per
// Nesos/Ermes, per ora, un unico segnaposto "in arrivo" finche' non arrivano i
// rispettivi listini/schede prodotto), cosi' il selettore mostra 2 tendine a cascata
// (linea -> declinazione) invece di una lista piatta — stesso pattern di
// assiSelezionePergola. A differenza di Nesos/Ermes (interamente "in arrivo"),
// Nubes ha gia' scheda tecnica e immagini reali per tutte e 3 le declinazioni: solo
// il prezzo e' segnaposto rosso "su richiesta all'ufficio tecnico" (vedi IN_ARRIVO),
// finche' non arriva il listino ufficiale.
// Nubes Mob ha un listino reale (2025): la declinazione diventa "Mob — apertura NN%" e
// compare una terza tendina "configurazione" (copertura — installazione — movimentazione),
// stesso pattern della terza tendina opzionale dei Blindati.
export type AssiVetrata = { linea: AsseSelezione; declinazione: AsseSelezione; configurazione?: AsseSelezione };

const NUBES_MOB_APERTURA_LABELS: Record<string, string> = {
  "50": "Mob — apertura 50% (solo manuale)",
  "66": "Mob — apertura 66%",
  "75": "Mob — apertura 75%",
  "80": "Mob — apertura 80%",
};
const NUBES_MOB_COPERTURA_LABELS: Record<string, string> = {
  PC: "Policarbonato alveolare opale 16 mm",
  SW: "Pannello sandwich bianco 16 mm",
  VT: "Vetro stratificato 44.2",
};
const NUBES_MOB_INSTALLAZIONE_LABELS: Record<string, string> = {
  STD: "Standard (profilo di ancoraggio)",
  ADD: "Addossata (gronda + piantoni)",
};
const NUBES_MOB_MOVIMENTO_LABELS: Record<string, string> = {
  MAN: "manuale",
  MOT: "motorizzata Somfy",
};

function assiNubesMob(tipologia: string): AssiVetrata | null {
  const m = tipologia.match(/^NUBES_MOB_(50|66|75|80)_(PC|SW|VT)_(STD|ADD)_(MAN|MOT)$/);
  if (!m) return null;
  const [, ap, cop, inst, mov] = m;
  let movimento = NUBES_MOB_MOVIMENTO_LABELS[mov];
  if (ap === "75" && cop === "VT" && mov === "MAN") movimento += " (max sporgenza 300 cm)";
  if (ap === "80" && cop === "VT") movimento += " (inclusa)";
  return {
    linea: { valore: "NUBES", label: VETRATA_LINEA_LABELS.NUBES },
    declinazione: { valore: `NUBES_MOB_${ap}`, label: NUBES_MOB_APERTURA_LABELS[ap] },
    configurazione: {
      valore: tipologia,
      label: `${NUBES_MOB_COPERTURA_LABELS[cop]} — ${NUBES_MOB_INSTALLAZIONE_LABELS[inst]} — ${movimento}`,
    },
  };
}

const VETRATA_LINEA_LABELS: Record<string, string> = {
  NESOS: "Nesos",
  NUBES: "Nubes",
  ERMES: "Ermes",
};

const VETRATA_DECLINAZIONE_LABELS: Record<string, string> = {
  NESOS_PLACEHOLDER: "Listino non ancora disponibile",
  ERMES_PLACEHOLDER: "Listino non ancora disponibile",
  // Vecchio segnaposto "prezzo su richiesta", sostituito dalle varianti NUBES_MOB_* del
  // listino 2025 (la route seed-vetrate lo elimina se nessun preventivo lo usa).
  NUBES_MOB: "Mob — voce precedente (prezzo su richiesta)",
  NUBES_FIX: "Fix — copertura fissa panoramica",
  NUBES_TT: "TT — copertura fissa a taglio termico (isolamento)",
};

export function assiSelezioneVetrata(tipologia: string): AssiVetrata | null {
  if (tipologia.startsWith("NUBES_MOB_")) return assiNubesMob(tipologia);
  let lineaCodice: string | null = null;
  if (tipologia.startsWith("NESOS_")) lineaCodice = "NESOS";
  else if (tipologia.startsWith("NUBES_")) lineaCodice = "NUBES";
  else if (tipologia.startsWith("ERMES_")) lineaCodice = "ERMES";
  if (!lineaCodice) return null;
  const declinazioneLabel = VETRATA_DECLINAZIONE_LABELS[tipologia];
  if (!declinazioneLabel) return null;
  return {
    linea: { valore: lineaCodice, label: VETRATA_LINEA_LABELS[lineaCodice] },
    declinazione: { valore: tipologia, label: declinazioneLabel },
  };
}

// Blindati: decompone le 4 tipologie reali (BLINDATI_CL3, BLINDATI_CL4,
// BLINDATI_CL3_DUEANTE_STD, BLINDATI_CL3_DUEANTE_SIMMETRICA) in 3 assi — 1) classe
// (3/4), 2) numero ante (1 anta/2 ante), 3) variante due ante (Standard asimmetriche
// vs Simmetriche, solo per Classe 3 a 2 ante: la Classe 4 non esiste a 2 ante nel
// listino fornitore) — cosi' il selettore mostra 3 tendine a cascata invece della
// lista piatta divisa per sottogruppo (BLINDATI_SINGOLA/BLINDATI_DUEANTE) usata in
// precedenza. La terza tendina compare solo quando la combinazione classe+ante
// scelta ha davvero piu' di una variante a listino.
export type AssiBlindati = { classe: AsseSelezione; nAnte: AsseSelezione; variante?: AsseSelezione };

export function assiSelezioneBlindati(tipologia: string): AssiBlindati | null {
  if (tipologia === "BLINDATI_CL3") {
    return { classe: { valore: "CL3", label: "Classe 3" }, nAnte: { valore: "1ANTA", label: "1 Anta" } };
  }
  if (tipologia === "BLINDATI_CL4") {
    return { classe: { valore: "CL4", label: "Classe 4" }, nAnte: { valore: "1ANTA", label: "1 Anta" } };
  }
  if (tipologia === "BLINDATI_CL3_DUEANTE_STD") {
    return {
      classe: { valore: "CL3", label: "Classe 3" },
      nAnte: { valore: "2ANTE", label: "2 Ante" },
      variante: { valore: "STD", label: "Standard (asimmetriche, es. 80+30)" },
    };
  }
  if (tipologia === "BLINDATI_CL3_DUEANTE_SIMMETRICA") {
    return {
      classe: { valore: "CL3", label: "Classe 3" },
      nAnte: { valore: "2ANTE", label: "2 Ante" },
      variante: { valore: "SIMMETRICA", label: "Simmetriche (es. 60+60)" },
    };
  }
  return null;
}

// Zenith (Serramenti PVC): decompone una tipologia ZENITH_<modello>_UKW<10|13> nei 2
// assi "categoria" (Finestre/Portefinestre) e "modello" (FF/F1A/.../TRASLANTE/
// WASISTAS), cosi' il selettore mostra 2 tendine a cascata invece della lista piatta
// di 11 pulsanti per ciascuno dei 2 sottogruppi Uw. La zona climatica/Uw resta il
// sottogruppo (vedi sottogruppoDiTipologia), non fa parte di questa cascata.
export type AssiZenith = { categoria: AsseSelezione; modello: AsseSelezione };

const ZENITH_CATEGORIA_DI_MODELLO: Record<string, string> = {
  FF: "FINESTRE",
  WASISTAS: "FINESTRE",
  F1A: "FINESTRE",
  F2A: "FINESTRE",
  F3A: "FINESTRE",
  TRASLANTE: "FINESTRE",
  PF1A: "PORTEFINESTRE",
  PF2A: "PORTEFINESTRE",
  PF2A_SOGLIA: "PORTEFINESTRE",
  PF3A: "PORTEFINESTRE",
  PF3A_SOGLIA: "PORTEFINESTRE",
};

const ZENITH_CATEGORIA_LABEL: Record<string, string> = {
  FINESTRE: "Finestre",
  PORTEFINESTRE: "Portefinestre",
};

/**
 * Serramenti Optima 70, Fidra e Plasma 30: le stesse 2 tendine dello Zenith (Finestre / Portefinestre → tipo di anta), richiesta di Ugo
 * 16/11/2026 («unifichiamo i listini serramenti»). Il modello è la sigla dell'apertura (F1A, PF2A_SOGLIA…) con l'etichetta del listino.
 */
function assiSerramentoListino(tipologia: string): AssiZenith | null {
  const t = TIPOLOGIE_OPTIMA[tipologia] ?? TIPOLOGIE_FIDRA[tipologia] ?? TIPOLOGIE_PLASMA30[tipologia] ?? TIPOLOGIE_FENIX[tipologia] ?? TIPOLOGIE_LUMEN[tipologia] ?? TIPOLOGIE_PLASMA30WOOD[tipologia] ?? TIPOLOGIE_PLASMA30SLIM[tipologia];
  if (!t) return null;
  const sigla = tipologia.replace(/^(OPTIMA|FIDRA|PLASMA30TV|PLASMA30|FENIXTV|FENIX|LUMENK|PLASMAWOOD|PLASMASLIMK|PLASMASLIM)_/, "");
  const categoria = t.portafinestra ? "PORTEFINESTRE" : "FINESTRE";
  return { categoria: { valore: categoria, label: ZENITH_CATEGORIA_LABEL[categoria] }, modello: { valore: sigla, label: t.label } };
}

export function assiSelezioneZenith(tipologia: string): AssiZenith | null {
  const listino = assiSerramentoListino(tipologia);
  if (listino) return listino;
  const alzante = assiAlzante(tipologia);
  if (alzante) return alzante;
  const match = tipologia.match(/^ZENITH_(.+)_UKW1[03]$/);
  if (!match) return null;
  const base = match[1];
  const categoria = ZENITH_CATEGORIA_DI_MODELLO[base];
  if (!categoria) return null;
  return {
    categoria: { valore: categoria, label: ZENITH_CATEGORIA_LABEL[categoria] },
    modello: { valore: base, label: ZENITH_DESCRIZIONI[base] ?? base.replace(/_/g, " ") },
  };
}


// Tapparelle — Accessori (Guide su misura / Accessori vari / Kit di manovra): assi
// categoria -> voce -> finitura (solo per le guide con scelta colore), per mostrare
// tendine a cascata invece della lista piatta di 24 voci nel sottogruppo "Accessori".
export type AssiAccessoriTapparelle = { categoria: AsseSelezione; voce: AsseSelezione; finitura?: AsseSelezione };

const ACCESSORI_TAPPARELLE_CATEGORIA_LABEL: Record<string, string> = {
  GUIDA: "Guide su misura",
  ACCESSORIO: "Accessori vari",
  KIT: "Kit di manovra",
};
const ACCESSORI_TAPPARELLE_VOCE_LABEL: Record<string, string> = {
  A50: "Guida A50",
  A80: "Guida A80",
  A60: "Guida A60",
  A14: "Guida A14",
  A16: "Guida A16",
  A25: "Guida A25",
  A27: "Guida A27",
  A28: "Guida A28",
  A30: "Guida A30",
  A40: "Guida A40",
  FERRO_ZINCATO: "Guida in Ferro Zincato 22x19mm",
  SPAZZOLINO_48X3: "Spazzolino 4,8x3mm",
  SPAZZOLINO_48X5: "Spazzolino 4,8x5mm",
  GUARNIZIONE_E13: "Guarnizione profilo E13",
  INVITO_GUIDA: "Invito guida per guida in ferro (cadauno)",
  CINGHIA: "Kit completo manovra a cinghia (con supporto a murare)",
  MOTORIZZATO: "Kit completo con motoriduttore",
};
const ACCESSORI_TAPPARELLE_FINITURA_LABEL: Record<string, string> = { RAL: "RAL", ARGENTOBRONZO: "Argento-Bronzo" };

export function assiSelezioneAccessoriTapparelle(tipologia: string): AssiAccessoriTapparelle | null {
  if (tipologia === "TAPPARELLE_GUIDA_FERRO_ZINCATO") {
    return {
      categoria: { valore: "GUIDA", label: ACCESSORI_TAPPARELLE_CATEGORIA_LABEL.GUIDA },
      voce: { valore: "FERRO_ZINCATO", label: ACCESSORI_TAPPARELLE_VOCE_LABEL.FERRO_ZINCATO },
    };
  }
  let match = tipologia.match(/^TAPPARELLE_GUIDA_(A\d+)_(RAL|ARGENTOBRONZO)$/);
  if (match) {
    const [, modello, finitura] = match;
    return {
      categoria: { valore: "GUIDA", label: ACCESSORI_TAPPARELLE_CATEGORIA_LABEL.GUIDA },
      voce: { valore: modello, label: ACCESSORI_TAPPARELLE_VOCE_LABEL[modello] ?? `Guida ${modello}` },
      finitura: { valore: finitura, label: ACCESSORI_TAPPARELLE_FINITURA_LABEL[finitura] ?? finitura },
    };
  }
  match = tipologia.match(/^TAPPARELLE_ACCESSORIO_(.+)$/);
  if (match) {
    const voce = match[1];
    return {
      categoria: { valore: "ACCESSORIO", label: ACCESSORI_TAPPARELLE_CATEGORIA_LABEL.ACCESSORIO },
      voce: { valore: voce, label: ACCESSORI_TAPPARELLE_VOCE_LABEL[voce] ?? voce.replace(/_/g, " ") },
    };
  }
  match = tipologia.match(/^TAPPARELLE_KIT_(.+)$/);
  if (match) {
    const voce = match[1];
    return {
      categoria: { valore: "KIT", label: ACCESSORI_TAPPARELLE_CATEGORIA_LABEL.KIT },
      voce: { valore: voce, label: ACCESSORI_TAPPARELLE_VOCE_LABEL[voce] ?? voce.replace(/_/g, " ") },
    };
  }
  return null;
}

// Minibox: decompone una tipologia TAPPARELLE_MINIBOX<misura>_<resto> nei 2 assi
// "misura cassonetto" (165/185/205/250mm) e "tipologia tapparella" (marca + tipo di
// manovra, es. "OR Mini Orienta (motorizzata)", o "Solo struttura"), cosi' il
// selettore mostra 2 tendine a cascata invece della lista piatta di tutte le
// combinazioni (fino a 69 voci per misura). L'etichetta del secondo asse riusa
// TAPPARELLE_LABELS togliendo il prefisso "Minibox NNN - " gia' presente, per
// restare sempre coerente con l'etichetta piena mostrata altrove (es. ricerca).
export type AssiMinibox = { misura: AsseSelezione; tipologia: AsseSelezione };

export function assiSelezioneMinibox(tipologia: string): AssiMinibox | null {
  const match = tipologia.match(/^TAPPARELLE_MINIBOX(\d+)_/);
  if (!match) return null;
  const misura = match[1];
  const label = TAPPARELLE_LABELS[tipologia] ?? tipologia.replace(/_/g, " ");
  const tipologiaLabel = label.replace(/^Minibox \d+ - /, "");
  return {
    misura: { valore: misura, label: `Cassonetto ${misura} mm` },
    tipologia: { valore: tipologia, label: tipologiaLabel },
  };
}

// Tapparelle in PVC e Alluminio: decompone una tipologia TAPPARELLE_<modello>_<colore>
// (con densita' opzionale per L14) nei 3 assi "materiale", "modello" e "colore", cosi'
// il selettore mostra 3 tendine a cascata (per ora con una sola opzione ciascuna in
// materiale/modello, in attesa di Obliqua/Lupin) invece della lista piatta. La tendina
// colore riporta anche l'aumento di prezzo rispetto alla Tinta Unita della stessa
// densita' (dati listino: L14 Media 96/101/102 €/mq, L14 Alta 116/121/121 €/mq),
// cosi' l'aumento e' visibile senza dover aprire ogni singola tipologia.
export type AssiTapparelle = {
  materiale: AsseSelezione;
  modello: AsseSelezione;
  colore: AsseSelezione;
  // etichette personalizzate delle 3 tendine (default: Materiale / Modello / Colore)
  etichette?: [string, string, string];
};

const TAPPARELLE_MODELLO_LABELS: Record<string, string> = { L14: "L14", OBLIQUA: "Obliqua", LUPIN: "Lupin" };
const TAPPARELLE_FINITURA_LABELS: Record<string, string> = {
  TINTAUNITA: "Tinta Unita",
  FINTOLEGNO: "Finto Legno",
  RAFFAELLO: "Raffaello / Particolari",
};
// prezzi €/mq a listino, usati solo per calcolare l'aumento mostrato in tendina colore.
const TAPPARELLE_L14_PREZZI_MQ: Record<string, number> = {
  MEDIA_TINTAUNITA: 96,
  MEDIA_FINTOLEGNO: 101,
  MEDIA_RAFFAELLO: 102,
  ALTA_TINTAUNITA: 116,
  ALTA_FINTOLEGNO: 121,
  ALTA_RAFFAELLO: 121,
};

export function assiSelezioneTapparelle(tipologia: string): AssiTapparelle | null {
  const prc = assiSelezionePracal(tipologia);
  if (prc) return prc;
  // Segnaposto Tapparelle in PVC: nessun modello/colore reale finche' non arriva il
  // listino (prezzo a mq con colori), ma compare nella stessa tendina Materiale delle
  // tipologie in Alluminio gia' caricate (L14/Obliqua/Lupin), disabilitato (vedi IN_ARRIVO).
  if (tipologia === "TAPPARELLE_PVC_PLACEHOLDER") {
    return {
      materiale: { valore: "PVC", label: "PVC" },
      modello: { valore: "PLACEHOLDER", label: "—" },
      colore: { valore: tipologia, label: "—" },
    };
  }
  const match = tipologia.match(/^TAPPARELLE_(L14|OBLIQUA|LUPIN)_(?:(MEDIA|ALTA)_)?(TINTAUNITA|FINTOLEGNO|RAFFAELLO)$/);
  if (!match) return null;
  const [, modelloKey, densita, finituraKey] = match;
  const densitaLabel = densita === "MEDIA" ? "Media Densità" : densita === "ALTA" ? "Alta Densità" : null;
  const finituraLabel = TAPPARELLE_FINITURA_LABELS[finituraKey] ?? finituraKey;
  let aumento = "";
  if (modelloKey === "L14" && densita) {
    const chiave = `${densita}_${finituraKey}`;
    const chiaveBase = `${densita}_TINTAUNITA`;
    const prezzo = TAPPARELLE_L14_PREZZI_MQ[chiave];
    const prezzoBase = TAPPARELLE_L14_PREZZI_MQ[chiaveBase];
    if (prezzo !== undefined && prezzoBase !== undefined && prezzo > prezzoBase) {
      aumento = ` (+${prezzo - prezzoBase}€/mq)`;
    }
  }
  const coloreLabel = `${densitaLabel ? densitaLabel + " — " : ""}${finituraLabel}${aumento}`;
  return {
    materiale: { valore: "ALLUMINIO", label: "Alluminio" },
    modello: { valore: modelloKey, label: TAPPARELLE_MODELLO_LABELS[modelloKey] ?? modelloKey },
    colore: { valore: tipologia, label: coloreLabel },
  };
}

// WPC Novowood (Outdoor > Pavimenti): riusa il selettore a 3 tendine delle Tapparelle con
// assi categoria (Pavimenti/Rivestimenti/Soffitti e frangisole/Recinzioni) -> prodotto -> variante
// (colore/lunghezza/pilastro). La mappa e' generata dallo script di seed (wpcCatalogo.ts).
export function assiSelezioneWpc(tipologia: string): AssiTapparelle | null {
  const w = WPC_TIPOLOGIE[tipologia];
  if (!w) return null;
  return {
    materiale: { valore: w.cat, label: w.catLabel },
    modello: { valore: w.prod, label: w.prodLabel },
    colore: { valore: tipologia, label: w.varLabel },
    etichette: ["Categoria", "Prodotto", "Colore / variante"],
  };
}

const WSPOSA_LABELS: Record<string, string> = {
  "WSPOSA_RILIEVO_VETRATE_PANORAMICHE": "Rilievo Vetrate Panoramiche",
  "WSPOSA_RILIEVO_PERGOTENDE_E_BIOCLIMATICHE": "Rilievo Pergotende e Bioclimatiche",
  "WSPOSA_NOTE_TRASFERTA_RILIEVI_PERGOLE_VETRATE": "Note Trasferta Rilievi Pergole/Vetrate",
  "WSPOSA_POSA_IN_OPERA_PERGOTENDE_E_BIOCLIMATICHE": "Posa in Opera Pergotende e Bioclimatiche",
  "WSPOSA_NOTE_POSA_PERGOTENDE_E_BIOCLIMATICHE": "Note Posa Pergotende e Bioclimatiche",
  "WSPOSA_POSA_IN_OPERA_VETRATE_VEPA": "Posa in Opera Vetrate Vepa",
  "WSPOSA_COMPLEMENTI_E_LAVORAZIONI_EXTRA_VETRATE": "Complementi e Lavorazioni Extra Vetrate",
  "WSPOSA_NOTE_LOGISTICHE_VETRATE": "Note Logistiche Vetrate",
  "WSPOSA_RILIEVO_SERRAMENTI_E_AFFINI": "Rilievo Serramenti e affini",
  "WSPOSA_NOTE_TRASFERTA_RILIEVI_SERRAMENTI": "Note Trasferta Rilievi Serramenti",
  "WSPOSA_POSA_IN_OPERA_FINESTRE_E_PORTE_FINESTRE": "Posa in Opera Finestre e Porte Finestre",
  "WSPOSA_POSA_IN_OPERA_PORTE_INTERNE": "Posa in Opera Porte Interne",
  "WSPOSA_POSA_IN_OPERA_PORTONCINI": "Posa in Opera Portoncini",
  "WSPOSA_POSA_IN_OPERA_PORTE_BLINDATE": "Posa in Opera Porte Blindate",
  "WSPOSA_POSA_IN_OPERA_TAPPARELLE": "Posa in Opera Tapparelle",
  "WSPOSA_POSA_IN_OPERA_PERSIANE": "Posa in Opera Persiane",
  "WSPOSA_POSA_IN_OPERA_INFERRIATE": "Posa in Opera Inferriate",
  "WSPOSA_POSA_IN_OPERA_ZANZARIERE": "Posa in Opera Zanzariere",
  "WSPOSA_POSA_IN_OPERA_PENSILINE": "Posa in Opera Pensiline",
  "WSPOSA_POSA_IN_OPERA_ACCESSORI": "Posa in Opera Accessori",
  "WSPOSA_NOTE_POSA_SERRAMENTI": "Note Posa Serramenti",
  "WSPOSA_POSA_IN_OPERA_TENDE_DA_SOLE": "Posa in Opera Tende da Sole",
  "WSPOSA_COSTI_AGGIUNTIVI_E_SERVIZI_ACCESSORI": "Costi Aggiuntivi e Servizi Accessori",
  "WSPOSA_SPESE_MAGAZZINO": "Spese Magazzino",
};

const PENSILINA_LABELS: Record<string, string> = {
  PENSILINA_CURVA_COMPATTO: "Pensilina Curva — Policarbonato Compatto (3mm)",
  PENSILINA_CURVA_ALVEOLARE: "Pensilina Curva — Policarbonato Alveolare (6mm)",
};

const TAPPARELLE_LABELS: Record<string, string> = {
  TAPPARELLE_L14_MEDIA_TINTAUNITA: "L14 Media Densità — Tinta Unita",
  TAPPARELLE_L14_ALTA_TINTAUNITA: "L14 Alta Densità — Tinta Unita",
  TAPPARELLE_L14_MEDIA_FINTOLEGNO: "L14 Media Densità — Finto Legno",
  TAPPARELLE_L14_ALTA_FINTOLEGNO: "L14 Alta Densità — Finto Legno",
  TAPPARELLE_L14_MEDIA_RAFFAELLO: "L14 Media Densità — Raffaello / Particolari",
  TAPPARELLE_L14_ALTA_RAFFAELLO: "L14 Alta Densità — Raffaello / Particolari",
  TAPPARELLE_OBLIQUA_TINTAUNITA: "Obliqua — Tinta Unita",
  TAPPARELLE_OBLIQUA_FINTOLEGNO: "Obliqua — Finto Legno",
  TAPPARELLE_OBLIQUA_RAFFAELLO: "Obliqua — Raffaello / Particolari",
  TAPPARELLE_LUPIN_TINTAUNITA: "Lupin — Tinta Unita",
  TAPPARELLE_LUPIN_FINTOLEGNO: "Lupin — Finto Legno",
  TAPPARELLE_LUPIN_RAFFAELLO: "Lupin — Raffaello / Particolari",
  TAPPARELLE_PVC_PLACEHOLDER: "Tapparelle in PVC (listino in arrivo)",

  TAPPARELLE_GUIDA_A50_RAL: "Guida A50 su misura — RAL",
  TAPPARELLE_GUIDA_A80_RAL: "Guida A80 su misura — RAL",
  TAPPARELLE_GUIDA_A60_ARGENTOBRONZO: "Guida A60 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A60_RAL: "Guida A60 su misura — RAL",
  TAPPARELLE_GUIDA_A14_ARGENTOBRONZO: "Guida A14 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A14_RAL: "Guida A14 su misura — RAL",
  TAPPARELLE_GUIDA_A16_ARGENTOBRONZO: "Guida A16 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A16_RAL: "Guida A16 su misura — RAL",
  TAPPARELLE_GUIDA_A25_ARGENTOBRONZO: "Guida A25 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A25_RAL: "Guida A25 su misura — RAL",
  TAPPARELLE_GUIDA_A27_ARGENTOBRONZO: "Guida A27 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A27_RAL: "Guida A27 su misura — RAL",
  TAPPARELLE_GUIDA_A28_ARGENTOBRONZO: "Guida A28 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A28_RAL: "Guida A28 su misura — RAL",
  TAPPARELLE_GUIDA_A30_ARGENTOBRONZO: "Guida A30 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A30_RAL: "Guida A30 su misura — RAL",
  TAPPARELLE_GUIDA_A40_ARGENTOBRONZO: "Guida A40 su misura — Argento-Bronzo",
  TAPPARELLE_GUIDA_A40_RAL: "Guida A40 su misura — RAL",
  TAPPARELLE_GUIDA_FERRO_ZINCATO: "Guida in Ferro Zincato 22x19mm su misura",
  TAPPARELLE_ACCESSORIO_SPAZZOLINO_48X3: "Spazzolino 4,8x3mm",
  TAPPARELLE_ACCESSORIO_SPAZZOLINO_48X5: "Spazzolino 4,8x5mm",
  TAPPARELLE_ACCESSORIO_GUARNIZIONE_E13: "Guarnizione profilo E13",
  TAPPARELLE_ACCESSORIO_INVITO_GUIDA: "Invito guida per guida in ferro (cadauno)",
  TAPPARELLE_KIT_CINGHIA: "Kit completo manovra a cinghia (con supporto a murare)",
  TAPPARELLE_KIT_MOTORIZZATO: "Kit completo con motoriduttore",
  TAPPARELLE_MINIBOX165_OR_MINIORIENTA: "Minibox 165 - OR Mini Orienta",
  TAPPARELLE_MINIBOX165_OR_SEKURCLIM: "Minibox 165 - OR Sekurclim",
  TAPPARELLE_MINIBOX165_OR_SEKURLOOK: "Minibox 165 - OR Sekurlook",
  TAPPARELLE_MINIBOX165_OR_SEKURSTOP: "Minibox 165 - OR Sekurstop",
  TAPPARELLE_MINIBOX165_OR_SEKURMIDI: "Minibox 165 - OR Sekur Midi",
  TAPPARELLE_MINIBOX165_OR_LITELOOK: "Minibox 165 - OR Lite Look",
  TAPPARELLE_MINIBOX165_TA_P08: "Minibox 165 - TA P/08",
  TAPPARELLE_MINIBOX165_TA_I05: "Minibox 165 - TA I/05",
  TAPPARELLE_MINIBOX165_TA_F09: "Minibox 165 - TA F/09",
  TAPPARELLE_MINIBOX165_TA_S11: "Minibox 165 - TA S/11",
  TAPPARELLE_MINIBOX165_TA_SF19: "Minibox 165 - TA SF/19",
  TAPPARELLE_MINIBOX165_TA_SP14: "Minibox 165 - TA SP/14",
  TAPPARELLE_MINIBOX165_ST: "Minibox 165 - Solo struttura",
  TAPPARELLE_MINIBOX_ACCESSORIO_CATENACCIOLO_ORIENTA: "Minibox - Catenacciolo sicurezza Orienta",
  TAPPARELLE_MINIBOX_ACCESSORIO_CATENACCIOLO_TERMINALE: "Minibox - Catenacciolo sicurezza terminale",
  TAPPARELLE_MINIBOX_ACCESSORIO_CATENACCIOLO_INTERMEDIO: "Minibox - Catenacciolo intermedio",
  TAPPARELLE_MINIBOX_ACCESSORIO_SERRATURA_CHIAVE: "Minibox - Serratura a chiave",
  TAPPARELLE_MINIBOX_ACCESSORIO_SERRATURA_POMELLO: "Minibox - Serratura a pomello",
  TAPPARELLE_MINIBOX185_OR_MINIORIENTA_MOTORE: "Minibox 185 - OR Mini Orienta (motorizzata)",
  TAPPARELLE_MINIBOX185_OR_SEKURCLIM_MOTORE: "Minibox 185 - OR Sekurclim (motorizzata)",
  TAPPARELLE_MINIBOX185_OR_SEKURLOOK_MOTORE: "Minibox 185 - OR Sekurlook (motorizzata)",
  TAPPARELLE_MINIBOX185_OR_SEKURSTOP_MOTORE: "Minibox 185 - OR Sekurstop (motorizzata)",
  TAPPARELLE_MINIBOX185_OR_SEKURMIDI_MOTORE: "Minibox 185 - OR Sekur Midi (motorizzata)",
  TAPPARELLE_MINIBOX185_OR_LITELOOK_MOTORE: "Minibox 185 - OR Lite Look (motorizzata)",
  TAPPARELLE_MINIBOX185_OR_MINIORIENTA_ARGANO: "Minibox 185 - OR Mini Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_OR_SEKURCLIM_ARGANO: "Minibox 185 - OR Sekurclim (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_OR_SEKURLOOK_ARGANO: "Minibox 185 - OR Sekurlook (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_OR_SEKURSTOP_ARGANO: "Minibox 185 - OR Sekurstop (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_OR_SEKURMIDI_ARGANO: "Minibox 185 - OR Sekur Midi (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_OR_LITELOOK_ARGANO: "Minibox 185 - OR Lite Look (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_OZ_MINIORIENTA: "Minibox 185 - OZ Mini Orienta",
  TAPPARELLE_MINIBOX185_OZ_SEKURCLIM: "Minibox 185 - OZ Sekurclim",
  TAPPARELLE_MINIBOX185_OZ_SEKURLOOK: "Minibox 185 - OZ Sekurlook",
  TAPPARELLE_MINIBOX185_OZ_SEKURSTOP: "Minibox 185 - OZ Sekurstop",
  TAPPARELLE_MINIBOX185_OZ_SEKURMIDI: "Minibox 185 - OZ Sekur Midi",
  TAPPARELLE_MINIBOX185_OZ_LITELOOK: "Minibox 185 - OZ Lite Look",
  TAPPARELLE_MINIBOX185_TA_P08_MOTORE: "Minibox 185 - TA P/08 (motorizzata)",
  TAPPARELLE_MINIBOX185_TA_I05_MOTORE: "Minibox 185 - TA I/05 (motorizzata)",
  TAPPARELLE_MINIBOX185_TA_F09_MOTORE: "Minibox 185 - TA F/09 (motorizzata)",
  TAPPARELLE_MINIBOX185_TA_S11_MOTORE: "Minibox 185 - TA S/11 (motorizzata)",
  TAPPARELLE_MINIBOX185_TA_SF19_MOTORE: "Minibox 185 - TA SF/19 (motorizzata)",
  TAPPARELLE_MINIBOX185_TA_SP14_MOTORE: "Minibox 185 - TA SP/14 (motorizzata)",
  TAPPARELLE_MINIBOX185_TA_P08_ARGANO: "Minibox 185 - TA P/08 (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_TA_I05_ARGANO: "Minibox 185 - TA I/05 (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_TA_F09_ARGANO: "Minibox 185 - TA F/09 (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_TA_S11_ARGANO: "Minibox 185 - TA S/11 (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_TA_SF19_ARGANO: "Minibox 185 - TA SF/19 (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_TA_SP14_ARGANO: "Minibox 185 - TA SP/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX185_TZ_P08: "Minibox 185 - TZ P/08",
  TAPPARELLE_MINIBOX185_TZ_I05: "Minibox 185 - TZ I/05",
  TAPPARELLE_MINIBOX185_TZ_F09: "Minibox 185 - TZ F/09",
  TAPPARELLE_MINIBOX185_TZ_S11: "Minibox 185 - TZ S/11",
  TAPPARELLE_MINIBOX185_TZ_SF19: "Minibox 185 - TZ SF/19",
  TAPPARELLE_MINIBOX185_TZ_SP14: "Minibox 185 - TZ SP/14",
  TAPPARELLE_MINIBOX185_ST: "Minibox 185 - Solo struttura",
  TAPPARELLE_MINIBOX205_OR_ORIENTA_MOTORE: "Minibox 205 - OR Orienta (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_MINIORIENTA_MOTORE: "Minibox 205 - OR Mini Orienta (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_SEKURCLIM_MOTORE: "Minibox 205 - OR Sekurclim (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_SEKURLOOK_MOTORE: "Minibox 205 - OR Sekurlook (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_SEKURSTOP_MOTORE: "Minibox 205 - OR Sekurstop (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_SEKURMIDI_MOTORE: "Minibox 205 - OR Sekur Midi (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_LITELOOK_MOTORE: "Minibox 205 - OR Lite Look (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_SEKURLINE_MOTORE: "Minibox 205 - OR Sekur Line (motorizzata)",
  TAPPARELLE_MINIBOX205_OR_ORIENTA_ARGANO: "Minibox 205 - OR Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OR_MINIORIENTA_ARGANO: "Minibox 205 - OR Mini Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OR_SEKURCLIM_ARGANO: "Minibox 205 - OR Sekurclim (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OR_SEKURLOOK_ARGANO: "Minibox 205 - OR Sekurlook (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OR_SEKURSTOP_ARGANO: "Minibox 205 - OR Sekurstop (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OR_SEKURMIDI_ARGANO: "Minibox 205 - OR Sekur Midi (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OR_LITELOOK_ARGANO: "Minibox 205 - OR Lite Look (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OR_SEKURLINE_ARGANO: "Minibox 205 - OR Sekur Line (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_ORIENTA_MOTORE: "Minibox 205 - OZ Orienta (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_MINIORIENTA_MOTORE: "Minibox 205 - OZ Mini Orienta (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_SEKURCLIM_MOTORE: "Minibox 205 - OZ Sekurclim (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_SEKURLOOK_MOTORE: "Minibox 205 - OZ Sekurlook (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_SEKURSTOP_MOTORE: "Minibox 205 - OZ Sekurstop (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_SEKURMIDI_MOTORE: "Minibox 205 - OZ Sekur Midi (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_LITELOOK_MOTORE: "Minibox 205 - OZ Lite Look (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_SEKURLINE_MOTORE: "Minibox 205 - OZ Sekur Line (motorizzata)",
  TAPPARELLE_MINIBOX205_OZ_ORIENTA_ARGANO: "Minibox 205 - OZ Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_MINIORIENTA_ARGANO: "Minibox 205 - OZ Mini Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_SEKURCLIM_ARGANO: "Minibox 205 - OZ Sekurclim (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_SEKURLOOK_ARGANO: "Minibox 205 - OZ Sekurlook (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_SEKURSTOP_ARGANO: "Minibox 205 - OZ Sekurstop (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_SEKURMIDI_ARGANO: "Minibox 205 - OZ Sekur Midi (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_LITELOOK_ARGANO: "Minibox 205 - OZ Lite Look (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_OZ_SEKURLINE_ARGANO: "Minibox 205 - OZ Sekur Line (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_P08_MOTORE: "Minibox 205 - TA P/08 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_I05_MOTORE: "Minibox 205 - TA I/05 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_F09_MOTORE: "Minibox 205 - TA F/09 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_S11_MOTORE: "Minibox 205 - TA S/11 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_SF19_MOTORE: "Minibox 205 - TA SF/19 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_SP14_MOTORE: "Minibox 205 - TA SP/14 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_M03_MOTORE: "Minibox 205 - TA M/03 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_M10_MOTORE: "Minibox 205 - TA M/10 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_S14_MOTORE: "Minibox 205 - TA S/14 (motorizzata)",
  TAPPARELLE_MINIBOX205_TA_P08_ARGANO: "Minibox 205 - TA P/08 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_I05_ARGANO: "Minibox 205 - TA I/05 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_F09_ARGANO: "Minibox 205 - TA F/09 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_S11_ARGANO: "Minibox 205 - TA S/11 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_SF19_ARGANO: "Minibox 205 - TA SF/19 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_SP14_ARGANO: "Minibox 205 - TA SP/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_M03_ARGANO: "Minibox 205 - TA M/03 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_M10_ARGANO: "Minibox 205 - TA M/10 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TA_S14_ARGANO: "Minibox 205 - TA S/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_P08_MOTORE: "Minibox 205 - TZ P/08 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_I05_MOTORE: "Minibox 205 - TZ I/05 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_F09_MOTORE: "Minibox 205 - TZ F/09 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_S11_MOTORE: "Minibox 205 - TZ S/11 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_SF19_MOTORE: "Minibox 205 - TZ SF/19 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_SP14_MOTORE: "Minibox 205 - TZ SP/14 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_M03_MOTORE: "Minibox 205 - TZ M/03 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_M10_MOTORE: "Minibox 205 - TZ M/10 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_S14_MOTORE: "Minibox 205 - TZ S/14 (motorizzata)",
  TAPPARELLE_MINIBOX205_TZ_P08_ARGANO: "Minibox 205 - TZ P/08 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_I05_ARGANO: "Minibox 205 - TZ I/05 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_F09_ARGANO: "Minibox 205 - TZ F/09 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_S11_ARGANO: "Minibox 205 - TZ S/11 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_SF19_ARGANO: "Minibox 205 - TZ SF/19 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_SP14_ARGANO: "Minibox 205 - TZ SP/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_M03_ARGANO: "Minibox 205 - TZ M/03 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_M10_ARGANO: "Minibox 205 - TZ M/10 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_TZ_S14_ARGANO: "Minibox 205 - TZ S/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX205_ST: "Minibox 205 - Solo struttura",
  TAPPARELLE_MINIBOX250_OR_ORIENTA_MOTORE: "Minibox 250 - OR Orienta (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_ORIENTA_ARGANO: "Minibox 250 - OR Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OR_MINIORIENTA_MOTORE: "Minibox 250 - OR Mini Orienta (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_MINIORIENTA_ARGANO: "Minibox 250 - OR Mini Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OR_SEKURCLIM_MOTORE: "Minibox 250 - OR Sekurclim (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_SEKURCLIM_ARGANO: "Minibox 250 - OR Sekurclim (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OR_SEKURLOOK_MOTORE: "Minibox 250 - OR Sekurlook (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_SEKURLOOK_ARGANO: "Minibox 250 - OR Sekurlook (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OR_SEKURSTOP_MOTORE: "Minibox 250 - OR Sekurstop (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_SEKURSTOP_ARGANO: "Minibox 250 - OR Sekurstop (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OR_SEKURMIDI_MOTORE: "Minibox 250 - OR Sekur Midi (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_SEKURMIDI_ARGANO: "Minibox 250 - OR Sekur Midi (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OR_LITELOOK_MOTORE: "Minibox 250 - OR Lite Look (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_LITELOOK_ARGANO: "Minibox 250 - OR Lite Look (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OR_SEKURLINE_MOTORE: "Minibox 250 - OR Sekur Line (motorizzata)",
  TAPPARELLE_MINIBOX250_OR_SEKURLINE_ARGANO: "Minibox 250 - OR Sekur Line (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_ORIENTA_MOTORE: "Minibox 250 - OZ Orienta (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_ORIENTA_ARGANO: "Minibox 250 - OZ Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_MINIORIENTA_MOTORE: "Minibox 250 - OZ Mini Orienta (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_MINIORIENTA_ARGANO: "Minibox 250 - OZ Mini Orienta (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_SEKURCLIM_MOTORE: "Minibox 250 - OZ Sekurclim (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_SEKURCLIM_ARGANO: "Minibox 250 - OZ Sekurclim (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_SEKURLOOK_MOTORE: "Minibox 250 - OZ Sekurlook (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_SEKURLOOK_ARGANO: "Minibox 250 - OZ Sekurlook (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_SEKURSTOP_MOTORE: "Minibox 250 - OZ Sekurstop (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_SEKURSTOP_ARGANO: "Minibox 250 - OZ Sekurstop (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_SEKURMIDI_MOTORE: "Minibox 250 - OZ Sekur Midi (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_SEKURMIDI_ARGANO: "Minibox 250 - OZ Sekur Midi (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_LITELOOK_MOTORE: "Minibox 250 - OZ Lite Look (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_LITELOOK_ARGANO: "Minibox 250 - OZ Lite Look (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_OZ_SEKURLINE_MOTORE: "Minibox 250 - OZ Sekur Line (motorizzata)",
  TAPPARELLE_MINIBOX250_OZ_SEKURLINE_ARGANO: "Minibox 250 - OZ Sekur Line (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_P08_MOTORE: "Minibox 250 - TA P/08 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_P08_ARGANO: "Minibox 250 - TA P/08 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_I05_MOTORE: "Minibox 250 - TA I/05 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_I05_ARGANO: "Minibox 250 - TA I/05 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_F09_MOTORE: "Minibox 250 - TA F/09 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_F09_ARGANO: "Minibox 250 - TA F/09 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_S11_MOTORE: "Minibox 250 - TA S/11 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_S11_ARGANO: "Minibox 250 - TA S/11 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_SF19_MOTORE: "Minibox 250 - TA SF/19 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_SF19_ARGANO: "Minibox 250 - TA SF/19 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_SP14_MOTORE: "Minibox 250 - TA SP/14 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_SP14_ARGANO: "Minibox 250 - TA SP/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_M03_MOTORE: "Minibox 250 - TA M/03 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_M03_ARGANO: "Minibox 250 - TA M/03 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_M10_MOTORE: "Minibox 250 - TA M/10 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_M10_ARGANO: "Minibox 250 - TA M/10 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TA_S14_MOTORE: "Minibox 250 - TA S/14 (motorizzata)",
  TAPPARELLE_MINIBOX250_TA_S14_ARGANO: "Minibox 250 - TA S/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_P08_MOTORE: "Minibox 250 - TZ P/08 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_P08_ARGANO: "Minibox 250 - TZ P/08 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_I05_MOTORE: "Minibox 250 - TZ I/05 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_I05_ARGANO: "Minibox 250 - TZ I/05 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_F09_MOTORE: "Minibox 250 - TZ F/09 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_F09_ARGANO: "Minibox 250 - TZ F/09 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_S11_MOTORE: "Minibox 250 - TZ S/11 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_S11_ARGANO: "Minibox 250 - TZ S/11 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_SF19_MOTORE: "Minibox 250 - TZ SF/19 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_SF19_ARGANO: "Minibox 250 - TZ SF/19 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_SP14_MOTORE: "Minibox 250 - TZ SP/14 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_SP14_ARGANO: "Minibox 250 - TZ SP/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_M03_MOTORE: "Minibox 250 - TZ M/03 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_M03_ARGANO: "Minibox 250 - TZ M/03 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_M10_MOTORE: "Minibox 250 - TZ M/10 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_M10_ARGANO: "Minibox 250 - TZ M/10 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_TZ_S14_MOTORE: "Minibox 250 - TZ S/14 (motorizzata)",
  TAPPARELLE_MINIBOX250_TZ_S14_ARGANO: "Minibox 250 - TZ S/14 (ad argano/manovella)",
  TAPPARELLE_MINIBOX250_ST: "Minibox 250 - Solo struttura",
};

// Tipologie "in arrivo": esistono gia' come voce di navigazione (cosi' il commerciale
// vede subito che l'opzione esistera') ma non hanno ancora un listino reale caricato —
// una singola riga Prodotto segnaposto (prezzo 0, senza misura) le fa comparire
// nell'albero, e il campo "disabilitato" su NodoTipologia le rende non selezionabili
// e le mostra in rosso nel selettore finche' non arriva il listino vero (a quel punto
// basta rimuovere la voce da questa mappa e sostituire il segnaposto con i dati reali).
const IN_ARRIVO: Record<string, string> = {
  PORTEPC_PLACEHOLDER: "Listino Porte P&C non ancora caricato — in arrivo",
  PENSILINA_DRITTA_PLACEHOLDER: "Listino Pensilina Dritta non ancora caricato — in arrivo",
  PAVGRES_PLACEHOLDER: "Listino Gres porcellanato non ancora caricato — in arrivo",
  SERRAMENTI_PVC_FENIX_PLACEHOLDER: "Listino Serramenti PVC Fenix non ancora caricato — in arrivo",
  SERRAMENTI_PVCALLUMINIO_PLASMA30_PLACEHOLDER: "Listino Serramenti PVC-Alluminio Plasma 30 non ancora caricato — in arrivo",
  SERRAMENTI_PVCALLUMINIO_FENIXK_PLACEHOLDER: "Listino Serramenti PVC-Alluminio Fenix K non ancora caricato — in arrivo",
  SERRAMENTI_LEGNO_PLACEHOLDER: "Listino Serramenti Legno non ancora caricato — in arrivo",
  SERRAMENTI_ALLUMINIO_PLASMA30ALU_PLACEHOLDER: "Listino Serramenti Alluminio Plasma 30 Alu non ancora caricato — in arrivo",
  SERRAMENTI_LEGNOALLUMINIO_PLASMA30WOOD_PLACEHOLDER: "Listino Serramenti Legno-Alluminio Plasma 30 Wood non ancora caricato — in arrivo",
  TAPPARELLE_PVC_PLACEHOLDER: "Listino Tapparelle in PVC (prezzo a mq con colori) non ancora caricato — in arrivo",
  // Vetrate pergole: Nesos ed Ermes non hanno ancora nessun dato (scheda ne' listino).
  // Nubes ha gia' scheda tecnica e immagini reali per tutte e 3 le declinazioni
  // (Mob/Fix/TT) — qui e' disabilitato SOLO il prezzo, in attesa del listino
  // ufficiale: il commerciale puo' comunque vedere la scheda tecnica completa (con
  // foto) dalla pagina "Prodotti & listini", ma non puo' ancora aggiungerlo a un
  // preventivo con un prezzo reale.
  NESOS_PLACEHOLDER: "Listino Nesos non ancora caricato — in arrivo",
  ERMES_PLACEHOLDER: "Listino Ermes non ancora caricato — in arrivo",
  NUBES_MOB: "Prezzo su richiesta — contattare l'ufficio tecnico per un preventivo Nubes Mob",
  NUBES_FIX: "Prezzo su richiesta — contattare l'ufficio tecnico per un preventivo Nubes Fix",
  NUBES_TT: "Prezzo su richiesta — contattare l'ufficio tecnico per un preventivo Nubes TT",
};

export function notaInArrivo(tipologia: string): string | null {
  return IN_ARRIVO[tipologia] ?? null;
}

export function labelBreveTipologia(tipologia: string): string {
  { const prc = infoTipologiaPracal(tipologia); if (prc) return `${prc.nomeModello} — ${prc.categoriaLabel}`; }
  if (tipologia === "PLISSE_CAMBIORETE") return "Cambio rete (kit)";
  if (eEclypserFoxGarden(tipologia)) { const l = labelEclypserFoxGarden(tipologia); if (l) return l; }
  if (eCelino(tipologia)) { const l = labelCelino(tipologia); if (l) return l; }
  if (ePortaEco(tipologia)) { const l = labelPortaEco(tipologia); if (l) return l; }
  if (tipologia.startsWith("SERAFRANG_")) {
    const a = assiSelezioneSeraFrangisole(tipologia);
    if (a) return a.materiale.valore === "VEL" ? `${a.materiale.label} — ${a.modello.label}` : `${a.materiale.label} — ${a.modello.label} — ${a.colore.label}`;
  }
  if (WPC_TIPOLOGIE[tipologia]) return `${WPC_TIPOLOGIE[tipologia].prodLabel} — ${WPC_TIPOLOGIE[tipologia].varLabel}`;
  if (tipologia === "PAVGRES_PLACEHOLDER") return "Gres porcellanato (listino in arrivo)";
  if (WSPOSA_LABELS[tipologia]) return WSPOSA_LABELS[tipologia];
  if (tipologia === "PORTEPC_PLACEHOLDER") return "Porte P&C (listino in arrivo)";
  if (tipologia.startsWith(PREFISSO_SOLARIS_BC)) return labelSolarisBC(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("RASOMURO_")) return labelRasomuro(tipologia) ?? tipologia.replace(/_/g, " ");
  if (eChirenti(tipologia)) return labelChirenti(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("FIDRA_")) return labelFidra(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("OPTIMA_")) return labelOptima(tipologia) ?? tipologia.replace(/_/g, " ");
  if (ePlasma30(tipologia)) return labelPlasma30(tipologia) ?? tipologia.replace(/_/g, " ");
  if (eFenix(tipologia)) return labelFenix(tipologia) ?? tipologia.replace(/_/g, " ");
  if (eLumen(tipologia)) return labelLumen(tipologia) ?? tipologia.replace(/_/g, " ");
  if (ePlasma30Wood(tipologia)) return labelPlasma30Wood(tipologia) ?? tipologia.replace(/_/g, " ");
  if (ePlasma30Slim(tipologia)) return labelPlasma30Slim(tipologia) ?? tipologia.replace(/_/g, " ");
  if (materialeAlzante(tipologia)) return labelAlzante(tipologia) ?? tipologia.replace(/_/g, " ");
  if (eScuretto(tipologia)) return labelScuretto(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("PORTAVETRO_")) return labelPortaVetro(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("STABYLA_")) return labelTempra(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("TAGLIOFREDDO_")) return labelTaglioFreddo(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("CAMBIOTELO_")) return labelCambiTeli(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith(PREFISSO_SERVIZI)) return labelServizio(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("PEDANA_")) return labelPedana(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("PAVGAL_")) return labelPavgal(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("LATT_")) return labelLatt(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("COPRIF_")) return labelCoprifilo(tipologia) ?? tipologia.replace(/_/g, " ");
  if (tipologia.startsWith("LUCILLA_") || tipologia.startsWith("NUVOLA_") || tipologia.startsWith("PANAREA_")) {
    const assi = assiSelezionePergola(tipologia);
    if (assi) return `${assi.modello.label} — ${assi.installazione.label}`;
  }
  if (tipologia.startsWith("WAWE_") || tipologia.startsWith("SOLARIA_") || tipologia.startsWith("RAINCOVER_") || tipologia.startsWith("ISCHIA_") || eRetra(tipologia)) {
    const assi = assiSelezioneBioclimatica(tipologia);
    if (assi) return `${assi.linea.label} — ${assi.installazione.label}`;
  }
  if (tipologia.startsWith("NUBES_") || tipologia.startsWith("NESOS_") || tipologia.startsWith("ERMES_")) {
    const assi = assiSelezioneVetrata(tipologia);
    if (assi?.configurazione) return `${assi.linea.label} ${assi.declinazione.label} — ${assi.configurazione.label}`;
    if (assi) return `${assi.linea.label} — ${assi.declinazione.label}`;
  }
  if (tipologia.startsWith("ISOMAX_")) {
    const assi = assiSelezioneIsomax(tipologia);
    if (assi) return `${assi.modello.label} — ${assi.apertura.label}`;
  }
  if (
    tipologia.startsWith("RULLOCATENA_") ||
    tipologia.startsWith("RULLOXS_") ||
    tipologia.startsWith("LOOKIN_") ||
    tipologia.startsWith("TAGLIOTESSUTO_")
  ) {
    const assi = assiSelezioneRullo(tipologia);
    if (assi) return assi.variante ? `${assi.tessuto.label} — ${assi.variante.label}` : assi.tessuto.label;
  }
  if (tipologia === "PENSILINA_DRITTA_PLACEHOLDER") return "Dritta (listino in arrivo)";
  if (SERRAMENTI_MATERIALE_LABELS[tipologia]) return `${SERRAMENTI_MATERIALE_LABELS[tipologia]} (listino in arrivo)`;
  if (PENSILINA_LABELS[tipologia]) return PENSILINA_LABELS[tipologia];
  { const prc = infoTipologiaPracal(tipologia); if (prc) return `${prc.nomeModello} — ${prc.categoriaLabel}`; }
  if (TAPPARELLE_LABELS[tipologia]) return TAPPARELLE_LABELS[tipologia];
  if (tipologia.startsWith("ACCIAIO_")) {
    const match = tipologia.match(/^ACCIAIO_(.+)_(1ANTA|2ANTE|3ANTE|4ANTE|WASISTAS)$/);
    if (match) {
      const base = ACCIAIO_LABELS[match[1]] ?? match[1].replace(/_/g, " ");
      return `${base} (${ACCIAIO_ANTA_LABELS[match[2]]})`;
    }
    const fissoKey = tipologia.slice("ACCIAIO_".length);
    if (ACCIAIO_LABELS[fissoKey]) return ACCIAIO_LABELS[fissoKey];
  }
  if (tipologia.startsWith("PERSIANEBLINDATE_")) {
    const match = tipologia.match(/^PERSIANEBLINDATE_(.+)_(1ANTA|2ANTE|3ANTE|4ANTE)$/);
    if (match) {
      const base = PERSIANE_BLINDATE_LABELS[match[1]] ?? match[1].replace(/_/g, " ");
      return `${base} (${PERSIANE_BLINDATE_ANTE_LABELS[match[2]]})`;
    }
  }
  if (tipologia.startsWith("ZENITH_")) {
    const senzaPrefisso = tipologia.slice("ZENITH_".length);
    const base = senzaPrefisso.replace(/_UKW1[03]$/, "");
    return ZENITH_DESCRIZIONI[base] ?? base.replace(/_/g, " ");
  }
  if (tipologia.startsWith("PLISSE_")) {
    const match = tipologia.match(/_(STD|STDPLUS|MICH|FL)$/);
    if (match) return PLISSE_FINITURE[match[1]] ?? match[1];
  }
  if (PERSIANEGOCCIA_LABELS[tipologia]) return PERSIANEGOCCIA_LABELS[tipologia];
  if (HISENSE_LABELS[tipologia]) return HISENSE_LABELS[tipologia];
  if (BLINDATI_LABELS[tipologia]) return BLINDATI_LABELS[tipologia];
  if (KOPEN_LABELS[tipologia]) return KOPEN_LABELS[tipologia];
  if (tipologia === "PORTONCINOPVC_1ANTA") return "Portoncino PVC bianco 1 anta";
  if (tipologia === "PORTONCINOPVC_2ANTE") return "Portoncino PVC bianco 2 ante";
  if (tipologia === "CASSONETTOPVC_P147") return "Cassonetto PVC — profondità fino a 147 mm";
  if (tipologia === "CASSONETTOPVC_P272") return "Cassonetto PVC — profondità da 147 a 272 mm";
  if (tipologia.startsWith("ZPC_")) return labelBreveZpc(tipologia);
  if (tipologia.startsWith("URAGANO_")) return labelBreveUragano(tipologia);
  if (lineaVerticale(tipologia)) return labelBreveVerticale(tipologia);
  if (tipologia.startsWith("SCATOLATO_")) {
    const match = tipologia.match(/_(BASE|VERNICIATO|RAFFAELLO|SABLE|LEGNO)$/);
    if (match) return SCATOLATO_FINITURA_LABEL[match[1]] ?? match[1];
  }
  return tipologia.replace(/_/g, " ");
}

// Estrae la finitura/profilo (STD/STDPLUS/MICH/FL) dalla tipologia di una zanzariera
// plissettata, per filtrare gli optional "Colore profilo" e "Sistema ad incasso" che
// hanno una riga per ciascuna finitura: senza questo filtro comparirebbero sempre
// tutte e 4 le varianti (Standard, Standard Plus, Michelangelo, Finto Legno) invece
// di solo quella coerente con la finitura già scelta scegliendo il modello.
export function finituraDiTipologia(tipologia: string): string | null {
  if (tipologia.startsWith("PLISSE_")) {
    const match = tipologia.match(/_(STD|STDPLUS|MICH|FL)$/);
    if (match) return match[1];
  }
  // Zanzariere P&C: la fascia colore (BASE/RAFF/LEGNO) in coda alla tipologia gioca lo
  // stesso ruolo della finitura plissettata, per scoperire correttamente gli optional
  // con prezzo differenziato per fascia colore (es. Telaio chiuso, Doppio traverso).
  if (tipologia.startsWith("ZPC_")) {
    const match = tipologia.match(/_(BASE|RAFF|LEGNO)$/);
    if (match) return match[1];
  }
  // Linea Uragano: stessa convenzione fascia colore in coda alla tipologia.
  if (tipologia.startsWith("URAGANO_")) {
    const match = tipologia.match(/_(BASE|RAFF|LEGNO)$/);
    if (match) return match[1];
  }
  // Zanzariere verticali a rullo: stessa convenzione fascia colore in coda alla tipologia.
  if (tipologia.startsWith("VERTINC_") || tipologia.startsWith("VERTSCO_")) {
    const match = tipologia.match(/_(BASE|RAFF|LEGNO)$/);
    if (match) return match[1];
  }
  return null;
}

export function etichetteDimensioni(tipologia: string): { larghezza: string; altezza: string } {
  if (tipologia.startsWith("STABYLA_") || tipologia.startsWith("PEDANA_")) return { larghezza: "Larghezza", altezza: "Sporgenza" };
  // cambi teli: altezza del telo (con il volant dello stesso tessuto) o altezza del volant
  if (tipologia.startsWith("CAMBIOTELO_")) return { larghezza: "Larghezza", altezza: /_V(SUN|TEN|SAL)$/.test(tipologia) ? "Altezza volant" : "Altezza (con volant)" };
  if (tipologia.startsWith("SCATOLATO_")) return { larghezza: "Lunghezza", altezza: "Non utilizzato — inserire 1" };
  if (eCelino(tipologia)) return { larghezza: "Lunghezza (L)", altezza: "Profondità (P)" };
  if (tipologia.startsWith("TAPPARELLE_GUIDA_") || tipologia.startsWith("TAPPARELLE_ACCESSORIO_SPAZZOLINO") || tipologia.startsWith("TAPPARELLE_ACCESSORIO_GUARNIZIONE")) return { larghezza: "Lunghezza", altezza: "Non utilizzato — inserire 1" };
  if (tipologia.startsWith("KOPEN_") || tipologia.startsWith("BLINDATI_") || tipologia.startsWith("PERSIANEBLINDATE_") || tipologia.startsWith("ACCIAIO_") || tipologia.startsWith("TAPPARELLE_") || tipologia.startsWith("ISOMAX_") || tipologia.startsWith("RASOMURO_") || tipologia.startsWith("PERSIANEGOCCIA_")) return { larghezza: "Larghezza", altezza: "Altezza" };
  if (unitaMisura(tipologia) === "cm") return { larghezza: "Larghezza", altezza: "Sporgenza" };
  return { larghezza: "Larghezza", altezza: "Altezza" };
}

export function haMisura(larghezza: number, altezza: number): boolean {
  return larghezza > 0 || altezza > 0;
}


// Frangisole Seraplastic (veneziane esterne a filo / a catena + velette).
// Tipologia: SERAFRANG_<LINEA>_<GUIDA>_<MOV> (a filo: Z90/Z70/S90/C80/C65 x GUI/CAV/KAP x MOT/MAN),
// SERAFRANG_<BOLD|ESSE|LIGHT>_<STD|TOP|MAR> (a catena), SERAFRANG_VEL_<A-D> (velette).
// Cascata a 3 tendine: Linea -> Guide / Versione -> Azionamento.
const SERAFRANG_LINEE: Record<string, string> = {
  Z90: "90-Z a filo (lama 90 mm)",
  Z70: "70-Z a filo (lama 70 mm)",
  S90: "90-S a filo (lama 90 mm)",
  C80: "80-C a filo (lama 80 mm)",
  C65: "65-C a filo (lama 65 mm)",
  BOLD: "Bold a catena (lama 1,3 mm)",
  ESSE: "Esse a catena (lama 1,3 mm)",
  LIGHT: "Light a catena (lama 0,75 mm)",
  VEL: "Velette",
};
const SERAFRANG_GUIDE: Record<string, string> = { GUI: "Guide estruse", CAV: "Guide a cavo", KAP: "Guide estruse autoportanti" };
const SERAFRANG_MOV: Record<string, string> = { MOT: "Motorizzata", MAN: "Manuale ad argano" };
const SERAFRANG_VERSIONI: Record<string, string> = { STD: "Versione Standard", TOP: "Versione Top", MAR: "Versione con Kit Mare" };

export function parteSeraFrangisole(tipologia: string): { linea: string; guida: string; mov: string } | null {
  const m = tipologia.match(/^SERAFRANG_([A-Z0-9]+)_([A-Z0-9]+)(?:_([A-Z0-9]+))?$/);
  if (!m) return null;
  const [, linea, a, b] = m;
  if (linea === "VEL") return { linea, guida: "-", mov: a };
  if (b) return { linea, guida: a, mov: b };
  return { linea, guida: "CAT", mov: a };
}

export function assiSelezioneSeraFrangisole(tipologia: string): AssiTapparelle | null {
  const p = parteSeraFrangisole(tipologia);
  if (!p || !SERAFRANG_LINEE[p.linea]) return null;
  const etichette: [string, string, string] = ["Linea", "Guide / Versione", "Azionamento"];
  if (p.linea === "VEL") {
    return {
      materiale: { valore: "VEL", label: SERAFRANG_LINEE.VEL },
      modello: { valore: tipologia, label: `Veletta Moda ${p.mov}` },
      colore: { valore: tipologia, label: "Colori standard" },
      etichette,
    };
  }
  if (p.guida === "CAT") {
    return {
      materiale: { valore: p.linea, label: SERAFRANG_LINEE[p.linea] },
      modello: { valore: `${p.linea}_CAT`, label: "A catena" },
      colore: { valore: tipologia, label: SERAFRANG_VERSIONI[p.mov] ?? p.mov },
      etichette,
    };
  }
  return {
    materiale: { valore: p.linea, label: SERAFRANG_LINEE[p.linea] },
    modello: { valore: `${p.linea}_${p.guida}`, label: SERAFRANG_GUIDE[p.guida] ?? p.guida },
    colore: { valore: tipologia, label: SERAFRANG_MOV[p.mov] ?? p.mov },
    etichette,
  };
}

// Optional Seraplastic con listino "SF:<linee>:<guide>:<mov>" (liste separate da virgola, * = tutti).
export function optionalSeraFrangisoleApplicabile(listino: string | null, tipologia: string): boolean {
  if (!listino || !listino.startsWith("SF:")) return false;
  const p = parteSeraFrangisole(tipologia);
  if (!p) return false;
  const [, l, g, m] = listino.split(":");
  const ok = (spec: string, v: string) => spec === "*" || spec.split(",").includes(v);
  return ok(l, p.linea) && ok(g, p.guida) && ok(m, p.mov);
}
