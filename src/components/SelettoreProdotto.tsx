"use client";

import RicambiDelGruppo from "@/components/preventivi/RicambiDelGruppo";
import ConfiguraAngolare from "@/components/ordini/ConfiguraAngolare";
import { aggiungiAngolarePreventivo, aggiungiLegnoPreventivo } from "@/app/actions";
import { complementoAngolareDaListino, complementoLegnoDaListino } from "@/app/commesse-actions";
import ConfiguraLegno from "@/components/ordini/ConfiguraLegno";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { misureRasomuro } from "@/lib/listini/rasomuro";
import { lattAlMetro, GUIDA_LATTONERIA } from "@/lib/listini/lattoneria";
import { GUIDA_COPRIFILI } from "@/lib/listini/coprifili";
import { GUIDA_COPRIFILI_K2 } from "@/lib/listini/coprifili-k2";
import { minimoProducibile } from "@/lib/listini/accessori-pvc";
import { unitaMisura, etichetteDimensioni, type AssiZpc, type AssiModelloAnte, type AssiPersianeBlindate, type AssiKopen, type AssiIsomax, type AssiBlindati, type AssiZenith, type AssiMinibox, type AssiTapparelle, type AssiAccessoriTapparelle, type AssiRullo, type AssiPergola, type AssiVetrata, type AssiBioclimatica } from "@/lib/prodotti";
import { galleriaKopenPerTipologia, lineaRealeDiTipologiaKopen, KOPEN_LINEA_NOME } from "@/lib/kopenGalleria";
import { schedaCliente } from "@/lib/preventivi/scheda-cliente";
import { immagineGruppo, immagineFamiglia, eRenderCategoria } from "@/lib/listini/immagini-categorie";

export type NodoTipologia = {
  value: string;
  label: string;
  /** foto del modello per le tessere della finestra «negozio» */
  immagine?: string;
  haMisura: boolean;
  varianti?: { id: string; colore: string; prezzoBase: number }[];
  // range di misure effettivamente a listino (solo per i modelli con haMisura=true)
  misure?: {
    larghezzaMin: number;
    larghezzaMax: number;
    altezzaMin: number;
    altezzaMax: number;
    // Solo Portoncini Blindati: le combinazioni larghezza×altezza realmente "standard"
    // (nessun sovrapprezzo Fuori Misura), distinte dal range min-max che include anche
    // 2 righe "corner" usate solo per delimitare la misura massima producibile.
    standard?: { larghezza: number; altezza: number }[];
  };
  // Zanzariere P&C: assi ante/variante → rete → colore, per mostrare 3 tendine a cascata
  // invece della lista piatta (18-54 voci per famiglia) quando presente su tutte le
  // tipologie di un sottogruppo.
  assi?: AssiZpc;
  // Infissi in Acciaio: assi modello → numero ante, per mostrare 2 tendine a
  // cascata invece della lista piatta (27 voci). Persiane Blindate usa invece
  // assiPersianeBlindate qui sotto (4 tendine).
  assiModelloAnte?: AssiModelloAnte;
  // Persiane Blindate: assi tipo (incl. antone monolamiera/doppia lamiera) → classe
  // → misura doghe (se presente) → numero ante, per mostrare una cascata di tendine
  // distinte invece dell'unica tendina "modello" piatta da 17 voci mescolate — vedi
  // richiesta utente.
  assiPersianeBlindate?: AssiPersianeBlindate;
  // Kopen: assi linea -> combinazione materiali, per mostrare 2 tendine a cascata
  // invece della lista piatta per sottogruppo.
  assiKopen?: AssiKopen;
  // Isomax (Porte interne): assi modello -> tipo apertura, per mostrare 2 tendine
  // a cascata invece della lista piatta (fino a 20 voci per modello).
  assiIsomax?: AssiIsomax;
  // Blindati: assi classe -> numero ante -> variante due ante, per mostrare 3
  // tendine a cascata invece della lista piatta divisa per sottogruppo.
  assiBlindati?: AssiBlindati;
  assiZenith?: AssiZenith;
  // Minibox: assi misura cassonetto → tipologia tapparella, per mostrare 2 tendine
  // a cascata invece della lista piatta (fino a 69 voci per misura).
  assiMinibox?: AssiMinibox;
  // Tapparelle in PVC e Alluminio: assi materiale → modello → colore, per mostrare
  // 3 tendine a cascata (la tendina colore riporta anche l'aumento di prezzo).
  assiTapparelle?: AssiTapparelle;
  // Tapparelle Accessori: assi categoria (Guide/Accessori vari/Kit) → voce → finitura
  // (solo per le guide con scelta colore), per mostrare tendine a cascata invece
  // della lista piatta di 24 voci.
  assiAccessoriTapparelle?: AssiAccessoriTapparelle;
  // Tende a rullo da interno: assi tessuto → variante (meccanismo/cassonetto), per
  // mostrare 2 tendine a cascata (1 sola per Tagli Tessuto) invece della lista piatta
  // (fino a 34 voci per linea).
  assiRullo?: AssiRullo;
  // Pergole (Lucilla/Nuvola/Panarea): assi modello →
  // installazione (a parete/isola/patio), per mostrare 2 tendine a cascata invece
  // della lista piatta di 21 voci mischiate sotto il gruppo PERGOLE.
  assiPergola?: AssiPergola;
  // Vetrate pergole (Nesos/Nubes/Ermes): assi linea -> declinazione (Mob/Fix/TT per
  // Nubes), per mostrare 2 tendine a cascata invece della lista piatta. Nesos/Ermes
  // restano "in arrivo" (disabilitato), Nubes ha scheda tecnica reale ma prezzo
  // ancora "in arrivo" (disabilitato) finche' non arriva il listino ufficiale.
  assiVetrata?: AssiVetrata;
  // Bioclimatiche (Wawe/Solaria/Raincover/Aurora): assi linea -> installazione, per
  // mostrare 2 tendine a cascata invece della lista piatta di 20 voci mischiate sotto
  // il gruppo BIOCLIMATICA.
  assiBioclimatica?: AssiBioclimatica;
  // Tipologie "in arrivo" (es. Pensilina Dritta prima che arrivi il listino): mostrate
  // in tendina per farsi vedere, ma non selezionabili — il testo qui e' il motivo da
  // mostrare al click invece di aprire la selezione.
  disabilitato?: string;
};
export type SottogruppoNodo = { nome: string; tipologie: NodoTipologia[] };
export type GruppoNodo = { nome: string; tipologie: NodoTipologia[]; sottogruppi?: SottogruppoNodo[] };
export type FamigliaNodo = { nome: string; gruppi: GruppoNodo[] };

// Tendine a cascata: 1) numero ante/variante, 2) tipo di rete, 3) colore. Ogni scelta
// filtra le opzioni successive alle sole combinazioni che esistono davvero a listino
// (es. la variante Pratik "profilo maggiorato" ha solo 2 tipi di rete, non 4), ed evita
// così di dover scorrere una lista piatta con decine di voci.
function SelettoreCascata({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [ante, setAnte] = useState("");
  const [rete, setRete] = useState("");
  const [colore, setColore] = useState("");

  const opzioniAnte = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assi) mappa.set(t.assi.ante.valore, t.assi.ante.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerAnte = useMemo(() => tipologie.filter((t) => t.assi?.ante.valore === ante), [tipologie, ante]);
  const opzioniRete = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerAnte) if (t.assi) mappa.set(t.assi.rete.valore, t.assi.rete.label);
    return [...mappa.entries()];
  }, [filtratePerAnte]);

  const filtratePerRete = useMemo(() => filtratePerAnte.filter((t) => t.assi?.rete.valore === rete), [filtratePerAnte, rete]);
  const opzioniColore = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerRete) if (t.assi) mappa.set(t.assi.colore.valore, t.assi.colore.label);
    return [...mappa.entries()];
  }, [filtratePerRete]);

  const trovato = useMemo(
    () => filtratePerRete.find((t) => t.assi?.colore.valore === colore) ?? null,
    [filtratePerRete, colore]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Numero ante / variante</label>
        <select
          value={ante}
          onChange={(e) => {
            setAnte(e.target.value);
            setRete("");
            setColore("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniAnte.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {ante && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Tipo di rete</label>
          <select
            value={rete}
            onChange={(e) => {
              setRete(e.target.value);
              setColore("");
            }}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniRete.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {ante && rete && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">3. Colore</label>
          <select
            value={colore}
            onChange={(e) => setColore(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniColore.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata piu' semplici, per i cataloghi Serramenti strutturati come
// "modello + numero ante" (Persiane Blindate, Infissi in Acciaio): 1) modello,
// 2) numero ante. Ogni scelta di modello filtra le opzioni di ante alle sole
// combinazioni davvero a listino (es. i due infissi "Fisso" hanno solo l'opzione
// fittizia "Fisso (senza apertura)").
function SelettoreCascataModelloAnte({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [modello, setModello] = useState("");
  const [ante, setAnte] = useState("");

  const opzioniModello = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiModelloAnte) mappa.set(t.assiModelloAnte.modello.valore, t.assiModelloAnte.modello.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerModello = useMemo(
    () => tipologie.filter((t) => t.assiModelloAnte?.modello.valore === modello),
    [tipologie, modello]
  );
  const opzioniAnte = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerModello) if (t.assiModelloAnte) mappa.set(t.assiModelloAnte.ante.valore, t.assiModelloAnte.ante.label);
    return [...mappa.entries()];
  }, [filtratePerModello]);

  const trovato = useMemo(
    () => filtratePerModello.find((t) => t.assiModelloAnte?.ante.valore === ante) ?? null,
    [filtratePerModello, ante]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">{tipologie.some((t) => t.value.startsWith("CAMBIOTELO_")) ? "1. Tessuto" : "1. Modello"}</label>
        <select
          value={modello}
          onChange={(e) => {
            setModello(e.target.value);
            setAnte("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniModello.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {modello && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Numero ante</label>
          <select
            value={ante}
            onChange={(e) => setAnte(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniAnte.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata per i Portoncini Blindati: 1) numero ante (1 anta/2 ante),
// 2) classe (3/4), 3) variante due ante (Standard asimmetriche/Simmetriche) — la
// terza tendina compare solo quando la combinazione ante+classe scelta ha davvero
// piu' di una variante a listino (oggi solo Classe 3 a 2 ante: la Classe 4 esiste
// solo ad anta singola). N. ante e' la prima scelta (invece della classe) perche'
// e' la decisione architettonica di partenza per il commerciale — la classe di
// sicurezza si sceglie dopo, a parita' di apertura. Sostituisce i 2 sottogruppi
// piatti BLINDATI_SINGOLA/BLINDATI_DUEANTE usati in precedenza.
// Persiane Blindate: tendine a cascata tipo (incl. antone monolamiera/doppia
// lamiera) -> classe -> misura doghe (solo se il tipo la prevede) -> numero ante,
// al posto dell'unica tendina "modello" piatta da 17 voci che mescolava stecca
// aperta, dogate verticali/orizzontali e i due antoni — rendendo "fuori standard"
// cercare monolamiera/doppia lamiera in mezzo a tutto il resto. Stesso pattern di
// SelettoreCascataBlindati, con una tendina in piu' per la misura doghe.
function SelettoreCascataPersianeBlindate({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [tipo, setTipo] = useState("");
  const [classe, setClasse] = useState("");
  const [misura, setMisura] = useState("");
  const [ante, setAnte] = useState("");

  const opzioniTipo = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiPersianeBlindate) mappa.set(t.assiPersianeBlindate.tipo.valore, t.assiPersianeBlindate.tipo.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerTipo = useMemo(
    () => tipologie.filter((t) => t.assiPersianeBlindate?.tipo.valore === tipo),
    [tipologie, tipo]
  );
  const opzioniClasse = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerTipo) if (t.assiPersianeBlindate) mappa.set(t.assiPersianeBlindate.classe.valore, t.assiPersianeBlindate.classe.label);
    return [...mappa.entries()];
  }, [filtratePerTipo]);

  const filtratePerClasse = useMemo(
    () => filtratePerTipo.filter((t) => t.assiPersianeBlindate?.classe.valore === classe),
    [filtratePerTipo, classe]
  );
  const richiedeMisura = useMemo(
    () => filtratePerClasse.some((t) => t.assiPersianeBlindate?.misura),
    [filtratePerClasse]
  );
  const opzioniMisura = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerClasse) if (t.assiPersianeBlindate?.misura) mappa.set(t.assiPersianeBlindate.misura.valore, t.assiPersianeBlindate.misura.label);
    return [...mappa.entries()];
  }, [filtratePerClasse]);

  const filtratePerMisura = useMemo(
    () => (richiedeMisura ? filtratePerClasse.filter((t) => t.assiPersianeBlindate?.misura?.valore === misura) : filtratePerClasse),
    [filtratePerClasse, richiedeMisura, misura]
  );
  const opzioniAnte = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerMisura) if (t.assiPersianeBlindate) mappa.set(t.assiPersianeBlindate.ante.valore, t.assiPersianeBlindate.ante.label);
    return [...mappa.entries()];
  }, [filtratePerMisura]);

  const trovato = useMemo(
    () => filtratePerMisura.find((t) => t.assiPersianeBlindate?.ante.valore === ante) ?? null,
    [filtratePerMisura, ante]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Tipo</label>
        <select
          value={tipo}
          onChange={(e) => {
            setTipo(e.target.value);
            setClasse("");
            setMisura("");
            setAnte("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniTipo.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {tipo && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Classe</label>
          <select
            value={classe}
            onChange={(e) => {
              setClasse(e.target.value);
              setMisura("");
              setAnte("");
            }}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniClasse.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {tipo && classe && richiedeMisura && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">3. Misura doghe</label>
          <select
            value={misura}
            onChange={(e) => {
              setMisura(e.target.value);
              setAnte("");
            }}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniMisura.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {tipo && classe && (!richiedeMisura || misura) && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">{richiedeMisura ? "4" : "3"}. Numero ante</label>
          <select
            value={ante}
            onChange={(e) => setAnte(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniAnte.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

function SelettoreCascataAccessoriTapparelle({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [categoria, setCategoria] = useState("");
  const [voce, setVoce] = useState("");
  const [finitura, setFinitura] = useState("");

  const opzioniCategoria = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiAccessoriTapparelle) mappa.set(t.assiAccessoriTapparelle.categoria.valore, t.assiAccessoriTapparelle.categoria.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerCategoria = useMemo(
    () => tipologie.filter((t) => t.assiAccessoriTapparelle?.categoria.valore === categoria),
    [tipologie, categoria]
  );
  const opzioniVoce = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerCategoria) if (t.assiAccessoriTapparelle) mappa.set(t.assiAccessoriTapparelle.voce.valore, t.assiAccessoriTapparelle.voce.label);
    return [...mappa.entries()];
  }, [filtratePerCategoria]);

  const filtratePerVoce = useMemo(
    () => filtratePerCategoria.filter((t) => t.assiAccessoriTapparelle?.voce.valore === voce),
    [filtratePerCategoria, voce]
  );
  const richiedeFinitura = useMemo(
    () => filtratePerVoce.some((t) => t.assiAccessoriTapparelle?.finitura),
    [filtratePerVoce]
  );
  const opzioniFinitura = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerVoce) if (t.assiAccessoriTapparelle?.finitura) mappa.set(t.assiAccessoriTapparelle.finitura.valore, t.assiAccessoriTapparelle.finitura.label);
    return [...mappa.entries()];
  }, [filtratePerVoce]);

  const trovato = useMemo(() => {
    if (richiedeFinitura) {
      return filtratePerVoce.find((t) => t.assiAccessoriTapparelle?.finitura?.valore === finitura) ?? null;
    }
    return filtratePerVoce.length === 1 ? filtratePerVoce[0] : null;
  }, [filtratePerVoce, richiedeFinitura, finitura]);

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Categoria</label>
        <select
          value={categoria}
          onChange={(e) => {
            setCategoria(e.target.value);
            setVoce("");
            setFinitura("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniCategoria.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {categoria && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Voce</label>
          <select
            value={voce}
            onChange={(e) => {
              setVoce(e.target.value);
              setFinitura("");
            }}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniVoce.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {categoria && voce && richiedeFinitura && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">3. Finitura</label>
          <select
            value={finitura}
            onChange={(e) => setFinitura(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniFinitura.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

function SelettoreCascataBlindati({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [nAnte, setNAnte] = useState("");
  const [classe, setClasse] = useState("");
  const [variante, setVariante] = useState("");

  const opzioniNAnte = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiBlindati) mappa.set(t.assiBlindati.nAnte.valore, t.assiBlindati.nAnte.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerNAnte = useMemo(
    () => tipologie.filter((t) => t.assiBlindati?.nAnte.valore === nAnte),
    [tipologie, nAnte]
  );
  const opzioniClasse = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerNAnte) if (t.assiBlindati) mappa.set(t.assiBlindati.classe.valore, t.assiBlindati.classe.label);
    return [...mappa.entries()];
  }, [filtratePerNAnte]);

  const filtratePerClasse = useMemo(
    () => filtratePerNAnte.filter((t) => t.assiBlindati?.classe.valore === classe),
    [filtratePerNAnte, classe]
  );
  const richiedeVariante = useMemo(
    () => filtratePerClasse.some((t) => t.assiBlindati?.variante),
    [filtratePerClasse]
  );
  const opzioniVariante = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerClasse) if (t.assiBlindati?.variante) mappa.set(t.assiBlindati.variante.valore, t.assiBlindati.variante.label);
    return [...mappa.entries()];
  }, [filtratePerClasse]);

  const trovato = useMemo(() => {
    if (richiedeVariante) {
      return filtratePerClasse.find((t) => t.assiBlindati?.variante?.valore === variante) ?? null;
    }
    return filtratePerClasse.length === 1 ? filtratePerClasse[0] : null;
  }, [filtratePerClasse, richiedeVariante, variante]);

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Numero ante</label>
        <select
          value={nAnte}
          onChange={(e) => {
            setNAnte(e.target.value);
            setClasse("");
            setVariante("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniNAnte.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {nAnte && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Classe</label>
          <select
            value={classe}
            onChange={(e) => {
              setClasse(e.target.value);
              setVariante("");
            }}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniClasse.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {nAnte && classe && richiedeVariante && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">3. Variante</label>
          <select
            value={variante}
            onChange={(e) => setVariante(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniVariante.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata per i Serramenti PVC (Zenith): 1) categoria (Finestre/
// Portefinestre), 2) modello (FF/F1A/.../TRASLANTE dentro Finestre; PF1A/.../
// PF3A_SOGLIA dentro Portefinestre). Sostituisce la lista piatta di 11 pulsanti
// usata finora dentro ciascuno dei 2 sottogruppi Uw (1,0/1,3) — la zona
// climatica/Uw resta il sottogruppo, non fa parte di questa cascata.
function SelettoreCascataZenith({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [categoria, setCategoria] = useState("");
  const [modello, setModello] = useState("");

  const opzioniCategoria = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiZenith) mappa.set(t.assiZenith.categoria.valore, t.assiZenith.categoria.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerCategoria = useMemo(
    () => tipologie.filter((t) => t.assiZenith?.categoria.valore === categoria),
    [tipologie, categoria]
  );
  const opzioniModello = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerCategoria) if (t.assiZenith) mappa.set(t.assiZenith.modello.valore, t.assiZenith.modello.label);
    return [...mappa.entries()];
  }, [filtratePerCategoria]);

  const trovato = useMemo(
    () => filtratePerCategoria.find((t) => t.assiZenith?.modello.valore === modello) ?? null,
    [filtratePerCategoria, modello]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Categoria</label>
        <select
          value={categoria}
          onChange={(e) => {
            setCategoria(e.target.value);
            setModello("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniCategoria.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {categoria && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Modello</label>
          <select
            value={modello}
            onChange={(e) => setModello(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniModello.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata per Kopen: 1) linea (Modello liscio/Fresature/Bugnati/Inserti/
// Style/Vitrum/.../Effect — le stesse etichette gia' usate per la galleria foto
// reali), 2) combinazione materiali est./int. specifica di quella linea (es. "ALU
// fresato est. / legno liscio int."). Sostituisce la lista piatta di 1-3 voci per
// ciascuno dei 13 sottogruppi usata in precedenza con 2 tendine, come per Acciaio/
// Persiane Blindate.
function SelettoreCascataKopen({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [linea, setLinea] = useState("");
  const [combinazione, setCombinazione] = useState("");

  const opzioniLinea = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiKopen) mappa.set(t.assiKopen.linea.valore, t.assiKopen.linea.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerLinea = useMemo(
    () => tipologie.filter((t) => t.assiKopen?.linea.valore === linea),
    [tipologie, linea]
  );
  const opzioniCombinazione = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerLinea) if (t.assiKopen) mappa.set(t.assiKopen.combinazione.valore, t.assiKopen.combinazione.label);
    return [...mappa.entries()];
  }, [filtratePerLinea]);

  const trovato = useMemo(
    () => filtratePerLinea.find((t) => t.assiKopen?.combinazione.valore === combinazione) ?? null,
    [filtratePerLinea, combinazione]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Linea</label>
        <select
          value={linea}
          onChange={(e) => {
            setLinea(e.target.value);
            setCombinazione("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniLinea.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {linea && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Combinazione materiali (est. / int.)</label>
          <select
            value={combinazione}
            onChange={(e) => setCombinazione(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniCombinazione.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata per le pergole (Lucilla/Nuvola/Panarea):
// 1) modello, 2) installazione (a parete/addossata, isola/autoportante, patio — con
// la configurazione singola/doppia/tripla e i casi speciali gia' incorporati
// nell'etichetta). Sostituisce la lista piatta di 21 voci mischiate sotto il
// gruppo PERGOLE. Stesso pattern di SelettoreCascataKopen.
function SelettoreCascataPergola({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [modello, setModello] = useState("");
  const [installazione, setInstallazione] = useState("");

  const opzioniModello = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiPergola) mappa.set(t.assiPergola.modello.valore, t.assiPergola.modello.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerModello = useMemo(
    () => tipologie.filter((t) => t.assiPergola?.modello.valore === modello),
    [tipologie, modello]
  );
  const opzioniInstallazione = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerModello) if (t.assiPergola) mappa.set(t.assiPergola.installazione.valore, t.assiPergola.installazione.label);
    return [...mappa.entries()];
  }, [filtratePerModello]);

  const trovato = useMemo(
    () => filtratePerModello.find((t) => t.assiPergola?.installazione.valore === installazione) ?? null,
    [filtratePerModello, installazione]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Modello</label>
        <select
          value={modello}
          onChange={(e) => {
            setModello(e.target.value);
            setInstallazione("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniModello.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {modello && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Installazione (addossata/isola/patio)</label>
          <select
            value={installazione}
            onChange={(e) => setInstallazione(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniInstallazione.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Bioclimatiche (Wawe/Solaria/Raincover/Aurora): 2 tendine a cascata
// (1. Linea, 2. Installazione) invece della lista piatta di 20 voci mischiate sotto
// il gruppo BIOCLIMATICA. Stesso pattern di SelettoreCascataPergola.
function SelettoreCascataBioclimatica({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [linea, setLinea] = useState("");
  const [installazione, setInstallazione] = useState("");

  const opzioniLinea = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiBioclimatica) mappa.set(t.assiBioclimatica.linea.valore, t.assiBioclimatica.linea.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerLinea = useMemo(
    () => tipologie.filter((t) => t.assiBioclimatica?.linea.valore === linea),
    [tipologie, linea]
  );
  const opzioniInstallazione = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerLinea) if (t.assiBioclimatica) mappa.set(t.assiBioclimatica.installazione.valore, t.assiBioclimatica.installazione.label);
    return [...mappa.entries()];
  }, [filtratePerLinea]);

  const trovato = useMemo(
    () => filtratePerLinea.find((t) => t.assiBioclimatica?.installazione.valore === installazione) ?? null,
    [filtratePerLinea, installazione]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Linea</label>
        <select
          value={linea}
          onChange={(e) => {
            setLinea(e.target.value);
            setInstallazione("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniLinea.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {linea && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Installazione (parete/isola/patio)</label>
          <select
            value={installazione}
            onChange={(e) => setInstallazione(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniInstallazione.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Vetrate pergole (Nesos/Nubes/Ermes): 2 tendine a cascata (1. Linea, 2. Declinazione)
// invece della lista piatta. A differenza di SelettoreCascataPergola, qui il click su
// una declinazione "in arrivo" (Nesos/Ermes senza dati, o Nubes con prezzo ancora da
// listinare) NON chiude la selezione: mostra solo l'avviso rosso inline, cosi' il
// commerciale capisce subito che serve contattare l'ufficio tecnico invece di
// ritrovarsi in una griglia prezzi vuota o a zero. Stesso pattern di
// SelettoreCascataTapparelle.
function SelettoreCascataVetrata({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [linea, setLinea] = useState("");
  const [declinazione, setDeclinazione] = useState("");
  // Terza tendina (solo Nubes Mob): copertura — installazione — movimentazione.
  const [configurazione, setConfigurazione] = useState("");

  const opzioniLinea = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiVetrata) mappa.set(t.assiVetrata.linea.valore, t.assiVetrata.linea.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerLinea = useMemo(
    () => tipologie.filter((t) => t.assiVetrata?.linea.valore === linea),
    [tipologie, linea]
  );
  const opzioniDeclinazione = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerLinea) if (t.assiVetrata) mappa.set(t.assiVetrata.declinazione.valore, t.assiVetrata.declinazione.label);
    return [...mappa.entries()];
  }, [filtratePerLinea]);

  const filtratePerDeclinazione = useMemo(
    () => filtratePerLinea.filter((t) => t.assiVetrata?.declinazione.valore === declinazione),
    [filtratePerLinea, declinazione]
  );
  const richiedeConfigurazione = useMemo(
    () => filtratePerDeclinazione.some((t) => t.assiVetrata?.configurazione),
    [filtratePerDeclinazione]
  );
  const opzioniConfigurazione = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerDeclinazione)
      if (t.assiVetrata?.configurazione) mappa.set(t.assiVetrata.configurazione.valore, t.assiVetrata.configurazione.label);
    return [...mappa.entries()];
  }, [filtratePerDeclinazione]);

  const trovato = useMemo(() => {
    if (richiedeConfigurazione) {
      return filtratePerDeclinazione.find((t) => t.assiVetrata?.configurazione?.valore === configurazione) ?? null;
    }
    return filtratePerDeclinazione[0] ?? null;
  }, [filtratePerDeclinazione, richiedeConfigurazione, configurazione]);

  useEffect(() => {
    if (trovato && !trovato.disabilitato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Linea</label>
        <select
          value={linea}
          onChange={(e) => {
            setLinea(e.target.value);
            setDeclinazione("");
            setConfigurazione("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniLinea.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {linea && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Declinazione</label>
          <select
            value={declinazione}
            onChange={(e) => {
              setDeclinazione(e.target.value);
              setConfigurazione("");
            }}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniDeclinazione.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {declinazione && richiedeConfigurazione && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">3. Copertura, installazione e movimentazione</label>
          <select
            value={configurazione}
            onChange={(e) => setConfigurazione(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniConfigurazione.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && trovato.disabilitato ? (
        <div className="text-xs font-medium text-red-500 bg-red-50 border border-red-100 rounded px-2 py-1.5">
          ⚠️ {trovato.disabilitato}
          <p className="text-[11px] text-red-400 font-normal mt-0.5">
            Scheda tecnica e foto disponibili in "Prodotti &amp; listini" — {trovato.label}.
          </p>
        </div>
      ) : trovato ? (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      ) : null}
    </div>
  );
}

// Tendine a cascata per le tende a rullo da interno: 1) tessuto (17 tessuti
// condivisi tra le 4 linee), 2) variante di meccanismo/cassonetto (assente solo per
// Tagli Tessuto, che e' pura fornitura del tessuto senza meccanismo — in quel caso
// la selezione si conclude gia' al passo 1). Stesso pattern di SelettoreCascataKopen.
function SelettoreCascataRullo({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [tessuto, setTessuto] = useState("");
  const [variante, setVariante] = useState("");

  const haVarianti = useMemo(() => tipologie.some((t) => t.assiRullo?.variante), [tipologie]);

  const opzioniTessuto = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiRullo) mappa.set(t.assiRullo.tessuto.valore, t.assiRullo.tessuto.label);
    return [...mappa.entries()].sort((a, b) => a[1].localeCompare(b[1], "it"));
  }, [tipologie]);

  const filtratePerTessuto = useMemo(
    () => tipologie.filter((t) => t.assiRullo?.tessuto.valore === tessuto),
    [tipologie, tessuto]
  );
  const opzioniVariante = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerTessuto) if (t.assiRullo?.variante) mappa.set(t.assiRullo.variante.valore, t.assiRullo.variante.label);
    return [...mappa.entries()];
  }, [filtratePerTessuto]);

  const trovato = useMemo(() => {
    if (!haVarianti) return filtratePerTessuto[0] ?? null;
    return filtratePerTessuto.find((t) => t.assiRullo?.variante?.valore === variante) ?? null;
  }, [filtratePerTessuto, variante, haVarianti]);

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Tessuto</label>
        <select
          value={tessuto}
          onChange={(e) => {
            setTessuto(e.target.value);
            setVariante("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniTessuto.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {tessuto && haVarianti && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Meccanismo</label>
          <select
            value={variante}
            onChange={(e) => setVariante(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniVariante.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata per Isomax (Porte interne): 1) modello (codice porta, es. SKL/
// S1I/RLT/PT4...), 2) tipo di apertura specifico di quel modello (Battente, Scorrevole
// interno, Libro simmetrica, ecc. - alcuni modelli non offrono tutte le aperture).
// Sostituisce la lista piatta fino a 20 voci per modello con 2 tendine, come per Kopen.
function SelettoreCascataIsomax({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [modello, setModello] = useState("");
  const [apertura, setApertura] = useState("");

  const opzioniModello = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiIsomax) mappa.set(t.assiIsomax.modello.valore, t.assiIsomax.modello.label);
    return [...mappa.entries()].sort(([, a], [, b]) => a.localeCompare(b));
  }, [tipologie]);

  const filtratePerModello = useMemo(
    () => tipologie.filter((t) => t.assiIsomax?.modello.valore === modello),
    [tipologie, modello]
  );
  const opzioniApertura = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerModello) if (t.assiIsomax) mappa.set(t.assiIsomax.apertura.valore, t.assiIsomax.apertura.label);
    return [...mappa.entries()];
  }, [filtratePerModello]);

  const trovato = useMemo(
    () => filtratePerModello.find((t) => t.assiIsomax?.apertura.valore === apertura) ?? null,
    [filtratePerModello, apertura]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Modello</label>
        <select
          value={modello}
          onChange={(e) => {
            setModello(e.target.value);
            setApertura("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniModello.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {modello && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">{tipologie.some((t) => t.value.startsWith("RASOMURO_")) ? "2. Misura" : tipologie.some((t) => t.value.startsWith("STABYLA_")) ? "2. Installazione" : tipologie.some((t) => t.value.startsWith("TAGLIOFREDDO_")) ? "2. Vetro" : tipologie.some((t) => t.value.startsWith("CAMBIOTELO_")) ? "2. Telo, volant o tessuto" : "2. Tipo apertura"}</label>
          <select
            value={apertura}
            onChange={(e) => setApertura(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniApertura.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata per Minibox: 1) misura cassonetto (165/185/205/250mm), 2) tipologia
// di tapparella (marca + tipo di manovra, o "Solo struttura"). Ogni misura filtra la
// tendina successiva alle sole tipologie effettivamente a listino per quel cassonetto
// (es. il 165 non ha manovra motorizzata/ad argano separata, il 250 ha marche in piu'
// rispetto al 185), evitando la lista piatta di 13-69 voci per misura.
function SelettoreCascataMinibox({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [misura, setMisura] = useState("");
  const [tipo, setTipo] = useState("");

  const opzioniMisura = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiMinibox) mappa.set(t.assiMinibox.misura.valore, t.assiMinibox.misura.label);
    return [...mappa.entries()].sort(([a], [b]) => Number(a) - Number(b));
  }, [tipologie]);

  const filtratePerMisura = useMemo(
    () => tipologie.filter((t) => t.assiMinibox?.misura.valore === misura),
    [tipologie, misura]
  );
  const opzioniTipo = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerMisura) if (t.assiMinibox) mappa.set(t.assiMinibox.tipologia.valore, t.assiMinibox.tipologia.label);
    return [...mappa.entries()];
  }, [filtratePerMisura]);

  const trovato = useMemo(
    () => filtratePerMisura.find((t) => t.assiMinibox?.tipologia.valore === tipo) ?? null,
    [filtratePerMisura, tipo]
  );

  useEffect(() => {
    if (trovato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. Misura cassonetto</label>
        <select
          value={misura}
          onChange={(e) => {
            setMisura(e.target.value);
            setTipo("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniMisura.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {misura && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. Tipologia tapparella</label>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniTipo.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      )}
    </div>
  );
}

// Tendine a cascata per Tapparelle in PVC e Alluminio: 1) materiale, 2) modello
// (per ora solo L14, altri modelli in arrivo), 3) colore/finitura — quest'ultima
// tendina riporta anche l'aumento di prezzo rispetto alla Tinta Unita della stessa
// densita', cosi' e' visibile senza dover confrontare le tipologie una per una.
function SelettoreCascataTapparelle({
  tipologie,
  selezionato,
  onScegli,
  onReset,
}: {
  tipologie: NodoTipologia[];
  selezionato: string | null;
  onScegli: (nodo: NodoTipologia) => void;
  onReset: () => void;
}) {
  const [materiale, setMateriale] = useState("");
  const [modello, setModello] = useState("");
  const [colore, setColore] = useState("");
  const et = tipologie.find((t) => t.assiTapparelle)?.assiTapparelle?.etichette;

  const opzioniMateriale = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of tipologie) if (t.assiTapparelle) mappa.set(t.assiTapparelle.materiale.valore, t.assiTapparelle.materiale.label);
    return [...mappa.entries()];
  }, [tipologie]);

  const filtratePerMateriale = useMemo(
    () => tipologie.filter((t) => t.assiTapparelle?.materiale.valore === materiale),
    [tipologie, materiale]
  );
  const opzioniModello = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerMateriale) if (t.assiTapparelle) mappa.set(t.assiTapparelle.modello.valore, t.assiTapparelle.modello.label);
    return [...mappa.entries()];
  }, [filtratePerMateriale]);

  const filtratePerModello = useMemo(
    () => filtratePerMateriale.filter((t) => t.assiTapparelle?.modello.valore === modello),
    [filtratePerMateriale, modello]
  );
  const opzioniColore = useMemo(() => {
    const mappa = new Map<string, string>();
    for (const t of filtratePerModello) if (t.assiTapparelle) mappa.set(t.assiTapparelle.colore.valore, t.assiTapparelle.colore.label);
    return [...mappa.entries()];
  }, [filtratePerModello]);

  const trovato = useMemo(
    () => filtratePerModello.find((t) => t.assiTapparelle?.colore.valore === colore) ?? null,
    [filtratePerModello, colore]
  );

  useEffect(() => {
    if (trovato && !trovato.disabilitato) {
      onScegli(trovato);
    } else if (selezionato && tipologie.some((t) => t.value === selezionato)) {
      onReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trovato]);

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      <div className="flex flex-col gap-1">
        <label className="text-[11px] text-neutral-600">1. {et?.[0] ?? "Materiale"}</label>
        <select
          value={materiale}
          onChange={(e) => {
            setMateriale(e.target.value);
            setModello("");
            setColore("");
          }}
          className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
        >
          <option value="">— seleziona —</option>
          {opzioniMateriale.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      {materiale && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">2. {et?.[1] ?? "Modello"}</label>
          <select
            value={modello}
            onChange={(e) => {
              setModello(e.target.value);
              setColore("");
            }}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniModello.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {materiale && modello && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] text-neutral-600">3. {et?.[2] ?? "Colore"}</label>
          <select
            value={colore}
            onChange={(e) => setColore(e.target.value)}
            className="border border-neutral-200 rounded px-2 py-1.5 text-xs"
          >
            <option value="">— seleziona —</option>
            {opzioniColore.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {trovato && trovato.disabilitato ? (
        <p className="text-xs font-medium text-red-500">⚠️ {trovato.disabilitato}</p>
      ) : trovato ? (
        <p className="text-xs font-medium text-green-700">✓ {trovato.label} selezionato</p>
      ) : null}
    </div>
  );
}

export default function SelettoreProdotto({
  preventivoId,
  brandId,
  brandColor,
  tassonomia,
  azionePerMisura,
  azionePerProdotto,
  sezioneId = null,
  finestra = false,
  sezioni = [],
}: {
  /** stanza dell'offerta in cui mettere il prodotto scelto (pulsante «🧩 Prodotto» di una sezione) */
  sezioneId?: string | null;
  /** finestra «negozio» (richiesta di Rocco): Indoor/Outdoor → categorie → prodotti → configuratore → «Aggiungi al preventivo» */
  finestra?: boolean;
  /** stanze dell'offerta, per scegliere dove va il prodotto dentro la finestra */
  sezioni?: { id: string; nome: string }[];
  preventivoId: string;
  brandId: string;
  brandColor: string;
  tassonomia: FamigliaNodo[];
  azionePerMisura: (formData: FormData) => void | Promise<unknown>;
  azionePerProdotto: (formData: FormData) => void | Promise<unknown>;
}) {
  const [query, setQuery] = useState("");
  const [famigliaAperta, setFamigliaAperta] = useState<string | null>(null);
  const [gruppoAperto, setGruppoAperto] = useState<string | null>(null);
  const [sottogruppoAperto, setSottogruppoAperto] = useState<string | null>(null);
  const [scelto, setScelto] = useState<NodoTipologia | null>(null);
  const [larghezzaVal, setLarghezzaVal] = useState("");
  const [altezzaVal, setAltezzaVal] = useState("");
  const [erroreMisura, setErroreMisura] = useState<string | null>(null);
  const [aperto, setAperto] = useState(false);
  const [sezioneCorrente, setSezioneCorrente] = useState<string | null>(sezioneId);
  const [aggiunto, setAggiunto] = useState<{ label: string; rigaId?: string } | null>(null);
  useEffect(() => setSezioneCorrente(sezioneId), [sezioneId]);
  // il pulsante «🧩 Prodotto» di una stanza apre la finestra già sulla stanza giusta
  useEffect(() => {
    if (!finestra) return;
    const apri = (e: Event) => {
      const d = (e as CustomEvent<{ sezioneId: string | null }>).detail;
      setSezioneCorrente(d?.sezioneId ?? null);
      setAggiunto(null);
      setAperto(true);
    };
    window.addEventListener("scegli-prodotto", apri);
    return () => window.removeEventListener("scegli-prodotto", apri);
  }, [finestra]);
  useEffect(() => {
    if (!aperto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAperto(false); };
    window.addEventListener("keydown", esc);
    const prima = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = prima; };
  }, [aperto]);
  // dopo «Aggiungi al preventivo» nella finestra: riepilogo con «Scegli gli optional» / «Altro prodotto»
  const invia = (azione: (fd: FormData) => void | Promise<unknown>) =>
    (finestra
      ? async (fd: FormData) => {
          const r = (await azione(fd)) as { rigaId?: string } | undefined;
          setAggiunto({ label: scelto?.label ?? "Prodotto", rigaId: r?.rigaId });
          setScelto(null);
          setLarghezzaVal("");
          setAltezzaVal("");
        }
      : azione) as (fd: FormData) => void;

  const risultatiRicerca = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const out: { famiglia: string; gruppo: string; sottogruppo?: string; nodo: NodoTipologia }[] = [];
    for (const f of tassonomia) {
      for (const g of f.gruppi) {
        const liste = g.sottogruppi
          ? g.sottogruppi.map((sg) => ({ sottogruppo: sg.nome as string | undefined, tipologie: sg.tipologie }))
          : [{ sottogruppo: undefined as string | undefined, tipologie: g.tipologie }];
        for (const { sottogruppo, tipologie } of liste) {
          for (const t of tipologie) {
            if (t.label.toLowerCase().includes(q) || t.value.toLowerCase().includes(q)) {
              out.push({ famiglia: f.nome, gruppo: g.nome, sottogruppo, nodo: t });
            }
          }
        }
      }
    }
    return out;
  }, [query, tassonomia]);

  function scegli(nodo: NodoTipologia) {
    setScelto(nodo);
    setLarghezzaVal("");
    // Profili sfusi a metraggio (es. COMPSFUSI Profilo L/M/S, Piantone): il listino e'
    // monodimensionale (altezzaMm sempre 0, "sporgenza" non si usa). Precompiliamo il
    // campo a 0 invece di lasciarlo vuoto, cosi' l'utente inserisce solo la lunghezza
    // e il campo (reso sola-lettura piu' sotto) non genera un valore incoerente.
    const altezzaNonUsata = !!nodo.misure && nodo.misure.altezzaMin === 0 && nodo.misure.altezzaMax === 0;
    setAltezzaVal(altezzaNonUsata ? "0" : "");
    setErroreMisura(null);
  }

  function azzeraScelta() {
    setScelto(null);
    setLarghezzaVal("");
    setAltezzaVal("");
    setErroreMisura(null);
  }

  // controlla che la misura inserita sia un numero valido e rientri nel range di produzione
  // del modello scelto; restituisce il messaggio di errore da mostrare, o null se tutto ok
  function controllaMisure(nodo: NodoTipologia, larghezzaStr: string, altezzaStr: string): string | null {
    const larghezza = parseFloat(larghezzaStr.replace(",", "."));
    const altezza = parseFloat(altezzaStr.replace(",", "."));
    if (!larghezzaStr.trim() || !altezzaStr.trim() || !Number.isFinite(larghezza) || !Number.isFinite(altezza)) {
      return "Misura non valida: inserisci solo numeri per larghezza e altezza.";
    }
    // Vedi nota in scegli(): per i profili sfusi a metraggio l'altezza/sporgenza non si
    // usa ed e' sempre 0 a listino, quindi qui si accetta 0 solo per quel campo.
    const altezzaNonUsata = !!nodo.misure && nodo.misure.altezzaMin === 0 && nodo.misure.altezzaMax === 0;
    if (larghezza <= 0 || (!altezzaNonUsata && altezza <= 0)) {
      return "Misura non valida: i valori devono essere maggiori di zero.";
    }
    const unit = unitaMisura(nodo.value);
    if (nodo.misure) {
      const { larghezzaMin, larghezzaMax, altezzaMin, altezzaMax } = nodo.misure;
      // Profili sfusi (barre COMPSFUSI, es. Profilo L/M/S, Piantone): il fornitore
      // consegna solo barre nelle lunghezze fisse a listino (4/5/6/7 m) e un pezzo
      // richiesto piu' corto viene sempre tagliato internamente da una barra della
      // lunghezza standard immediatamente superiore (es. 2 m -> barra da 4 m, 4,5 m ->
      // barra da 5 m). Quindi per queste tipologie NON si blocca una misura sotto il
      // minimo: trovaFasciaPrezzo() applica comunque la fascia superiore piu' vicina.
      // Resta bloccato solo il superamento del massimo, perche' non esiste una barra
      // abbastanza lunga da coprire la richiesta.
      const profiloSfuso = nodo.value.startsWith("COMPSFUSI_");
      // Blocco rigido sugli altri listini: la misura inserita deve rientrare nel range
      // effettivamente a listino (min-max delle fasce di prezzo caricate), sia per evitare
      // di andare sotto la misura minima prodotta sia per evitare di sforare il massimo —
      // altrimenti si rischia di applicare comunque il prezzo della fascia piu' vicina,
      // che per alcuni listini (es. un'unica fascia "fino a") puo' risultare un prezzo
      // sproporzionato rispetto alla misura realmente richiesta.
      // Fenix, Zenith e Lumen K: sotto la prima misura di listino si accetta fino al minimo producibile e si paga la prima misura (minimo fatturabile)
      const minProd = minimoProducibile(nodo.value);
      const lMin = minProd ? Math.min(minProd.larghezza, larghezzaMin) : larghezzaMin;
      const hMin = minProd ? Math.min(minProd.altezza, altezzaMin) : altezzaMin;
      if ((!profiloSfuso && larghezza < lMin) || larghezza > larghezzaMax) {
        return `Larghezza fuori listino: per questo modello va da ${lMin} a ${larghezzaMax} ${unit}${minProd ? ` (sotto ${larghezzaMin} si paga la misura minima di listino)` : ""}.`;
      }
      if ((!profiloSfuso && altezza < hMin) || altezza > altezzaMax) {
        return `Altezza/sporgenza fuori listino: per questo modello va da ${hMin} a ${altezzaMax} ${unit}${minProd ? ` (sotto ${altezzaMin} si paga la misura minima di listino)` : ""}.`;
      }
    }
    return null;
  }

  function tesseraTipologia(t: NodoTipologia) {
    const sel = scelto?.value === t.value;
    return (
      <button
        key={t.value}
        type="button"
        onClick={() => (t.disabilitato ? window.alert(t.disabilitato) : scegli(t))}
        title={t.disabilitato}
        className={`group text-left rounded-xl border overflow-hidden bg-white transition ${t.disabilitato ? "opacity-50 cursor-not-allowed" : "hover:shadow-md hover:border-neutral-400"} ${sel ? "ring-2 ring-blue-500" : "border-neutral-200"}`}
      >
        <div className="h-24 bg-neutral-50 flex items-center justify-center overflow-hidden">
          {t.immagine ? <img src={t.immagine} alt="" className={`h-full w-full ${(t.immagine.startsWith("/immagini/serramenti/") || t.immagine.startsWith("/immagini/persiane/") || t.immagine.startsWith("/immagini/tapparelle/") || t.immagine.startsWith("/immagini/coprifili/")) ? "object-contain p-0.5" : "object-cover"} group-hover:scale-105 transition`} /> : <span className="text-3xl text-neutral-300">🧩</span>}
        </div>
        <p className="px-2.5 py-2 text-xs font-semibold text-neutral-800 leading-snug">{t.label}{t.disabilitato ? " · in arrivo" : ""}</p>
      </button>
    );
  }

  // modelli di un gruppo/sottogruppo: tendine a cascata quando il listino le prevede, altrimenti l'elenco
  // (nella finestra «negozio» l'elenco diventa una griglia di tessere con la foto)
  function elencoTipologie(tipologie: NodoTipologia[], griglia: boolean) {
    return (
      <>
                                          {tipologie.length > 0 && tipologie.every((t) => t.assi) ? (
                                              <SelettoreCascata
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiModelloAnte) ? (
                                              <SelettoreCascataModelloAnte
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiPersianeBlindate) ? (
                                              <SelettoreCascataPersianeBlindate
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiKopen) ? (
                                              <SelettoreCascataKopen
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiPergola) ? (
                                              <SelettoreCascataPergola
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiVetrata) ? (
                                              <SelettoreCascataVetrata
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiBioclimatica) ? (
                                              <SelettoreCascataBioclimatica
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiIsomax) ? (
                                              <SelettoreCascataIsomax
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiRullo) ? (
                                              <SelettoreCascataRullo
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiZenith) ? (
                                              <SelettoreCascataZenith
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiBlindati) ? (
                                              <SelettoreCascataBlindati
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiMinibox) ? (
                                              <SelettoreCascataMinibox
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiTapparelle) ? (
                                              <SelettoreCascataTapparelle
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
                                            ) : tipologie.length > 0 && tipologie.every((t) => t.assiAccessoriTapparelle) ? (
                                              <SelettoreCascataAccessoriTapparelle
                                                tipologie={tipologie}
                                                selezionato={scelto?.value ?? null}
                                                onScegli={scegli}
                                                onReset={azzeraScelta}
                                              />
        ) : griglia ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">{tipologie.map(tesseraTipologia)}</div>
        ) : (
          tipologie.map((t) =>
            t.disabilitato ? (
              <button key={t.value} type="button" onClick={() => window.alert(t.disabilitato)} className="text-left px-2 py-1.5 text-xs rounded bg-red-50 text-red-400 cursor-not-allowed" title={t.disabilitato}>
                {t.label}
              </button>
            ) : (
              <button key={t.value} type="button" onClick={() => scegli(t)} className={`text-left px-2 py-1.5 text-xs rounded hover:bg-neutral-50 ${scelto?.value === t.value ? "bg-neutral-100 font-medium" : "text-neutral-700"}`}>
                {t.label}
              </button>
            )
          )
        )}
      </>
    );
  }

  function alSubmitMisura(e: FormEvent<HTMLFormElement>) {
    if (!scelto) return;
    const errore = controllaMisure(scelto, larghezzaVal, altezzaVal);
    setErroreMisura(errore);
    if (errore) {
      e.preventDefault();
      // Pop-up vero e proprio, non solo il testo sotto al campo: cosi' non passa
      // inosservato ed evita di procedere con una misura fuori listino.
      window.alert(`⚠️ Misura fuori listino\n\n${errore}`);
    }
  }

  // ===== Finestra «negozio» (richiesta di Rocco) =====
  const nomeFamiglia = (n: string) => (n === "INDOOR" ? "🏠 Indoor" : n === "OUTDOOR" ? "🌤️ Outdoor" : n === "SERVIZI" ? "🧾 Servizi e pratiche" : n);
  // copertina di una tessera: per i serramenti il disegno della finestra a 1 anta (poi portafinestra), altrimenti la prima immagine
  const copertina = (tipologie: NodoTipologia[]) =>
    (["f1a", "pf1a", "f2a"].map((a) => tipologie.find((t) => t.immagine === `/immagini/serramenti/${a}.webp`)).find(Boolean) ?? tipologie.find((t) => t.immagine))?.immagine;
  // copertina del gruppo: prima il render 3D della categoria, poi la prima immagine dei suoi modelli
  const primaFoto = (g: GruppoNodo) => immagineGruppo(g.nome) ?? copertina([...g.tipologie, ...(g.sottogruppi ?? []).flatMap((sg) => sg.tipologie)]);
  const classeFoto = (foto: string) => (foto.startsWith("/immagini/serramenti/") || foto.startsWith("/immagini/persiane/") || foto.startsWith("/immagini/tapparelle/") || foto.startsWith("/immagini/coprifili/") || eRenderCategoria(foto) ? "object-contain p-1" : "object-cover");
  const quanti = (g: GruppoNodo) => (g.sottogruppi ? g.sottogruppi.reduce((t, sg) => t + sg.tipologie.length, 0) : g.tipologie.length);
  function tessera(chiave: string, titolo: string, sotto: string | null, foto: string | undefined, onClick: () => void, grande = false) {
    return (
      <button key={chiave} type="button" onClick={onClick} className="group text-left rounded-xl border border-neutral-200 overflow-hidden bg-white hover:shadow-md hover:border-neutral-400 transition">
        <div className={`${grande ? "h-36" : "h-24"} bg-gradient-to-br from-neutral-50 to-neutral-100 flex items-center justify-center overflow-hidden`}>
          {foto ? <img src={foto} alt="" className={`h-full w-full ${classeFoto(foto)} group-hover:scale-105 transition`} /> : <span className={`${grande ? "text-5xl" : "text-3xl"} text-neutral-300`}>{grande ? titolo.slice(0, 2) : "📦"}</span>}
        </div>
        <div className="px-3 py-2">
          <p className={`${grande ? "text-lg" : "text-sm"} font-bold text-neutral-900 leading-snug`}>{titolo}</p>
          {sotto && <p className="text-[11px] text-neutral-500">{sotto}</p>}
        </div>
      </button>
    );
  }
  const ricambi = (famiglia: string, gruppo: string | null) => <RicambiDelGruppo key={`${famiglia}|${gruppo ?? ""}`} famiglia={famiglia} gruppo={gruppo} preventivoId={preventivoId} sezioneId={sezioneCorrente} />;
  function navigazioneGriglia() {
    const f = tassonomia.find((x) => x.nome === famigliaAperta) ?? null;
    const g = f?.gruppi.find((x) => x.nome === gruppoAperto) ?? null;
    const sg = g?.sottogruppi?.find((x) => `${g.nome}|${x.nome}` === sottogruppoAperto) ?? null;
    const briciole = (
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-neutral-600">
        <button type="button" onClick={() => { setFamigliaAperta(null); setGruppoAperto(null); setSottogruppoAperto(null); }} className="underline">Tutti i prodotti</button>
        {f && <><span>›</span><button type="button" onClick={() => { setGruppoAperto(null); setSottogruppoAperto(null); }} className="underline">{nomeFamiglia(f.nome)}</button></>}
        {g && <><span>›</span><button type="button" onClick={() => setSottogruppoAperto(null)} className="underline">{g.nome}</button></>}
        {sg && <><span>›</span><span className="font-semibold text-neutral-800">{sg.nome}</span></>}
      </nav>
    );
    if (!f) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
          {tassonomia.map((x) => tessera(x.nome, nomeFamiglia(x.nome), `${x.gruppi.length} categorie`, immagineFamiglia(x.nome) ?? x.gruppi.map(primaFoto).find(Boolean), () => setFamigliaAperta(x.nome), true))}
        </div>
      );
    }
    // OUTDOOR: «Angolari in alluminio» su misura e «Legni piallati» (Ugo 20/11/2026), fuori dall'albero dei modelli
    // nell'offerta (finestra) vanno in vendita; nella pratica (preventivoId = commessa) vanno al costo, solo acquisto
    const extraOutdoor = f.nome === "OUTDOOR";
    const inPratica = !finestra;
    if (extraOutdoor && (gruppoAperto === "ANGOLARI IN ALLUMINIO" || gruppoAperto === "LEGNI PIALLATI")) {
      return (
        <>
          <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-neutral-600">
            <button type="button" onClick={() => { setFamigliaAperta(null); setGruppoAperto(null); }} className="underline">Tutti i prodotti</button><span>›</span>
            <button type="button" onClick={() => setGruppoAperto(null)} className="underline">{nomeFamiglia(f.nome)}</button><span>›</span>
            <span className="font-semibold text-neutral-800">{gruppoAperto}</span>
          </nav>
          {gruppoAperto === "ANGOLARI IN ALLUMINIO" ? (
            <form action={inPratica ? complementoAngolareDaListino : aggiungiAngolarePreventivo} className="rounded-xl border-2 border-slate-300 bg-slate-50 p-3">
              <p className="mb-2 text-sm font-bold text-slate-900">🔩 Angolare in alluminio su misura (Il Mastro): {inPratica ? "costo a peso, solo acquisto" : "prezzo di vendita a peso"}</p>
              <input type="hidden" name="preventivoId" value={preventivoId} />
              {sezioneCorrente && <input type="hidden" name="sezioneId" value={sezioneCorrente} />}
              <ConfiguraAngolare prezzo={inPratica ? "costo" : "vendita"} nomi testoPulsante={inPratica ? "➕ Aggiungi al materiale" : "🛒 Aggiungi al preventivo"} />
            </form>
          ) : (
            <>
              <form action={inPratica ? complementoLegnoDaListino : aggiungiLegnoPreventivo} className="rounded-xl border-2 border-amber-300 bg-amber-50 p-3">
                <p className="mb-2 text-sm font-bold text-amber-950">🪵 Legno piallato su misura: {inPratica ? "costo sullo sviluppo (m³), solo acquisto" : "prezzo di vendita sullo sviluppo (m³)"}</p>
                <input type="hidden" name="preventivoId" value={preventivoId} />
                {sezioneCorrente && <input type="hidden" name="sezioneId" value={sezioneCorrente} />}
                <ConfiguraLegno prezzo={inPratica ? "costo" : "vendita"} nomi testoPulsante={inPratica ? "➕ Aggiungi al materiale" : "🛒 Aggiungi al preventivo"} />
              </form>
              {!inPratica && ricambi(f.nome, "LEGNI PIALLATI")}
            </>
          )}
        </>
      );
    }
    if (!g) {
      return (
        <>
          {briciole}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-3">
            {f.gruppi.map((x) => tessera(x.nome, x.nome, `${quanti(x)} prodotti`, primaFoto(x), () => { setGruppoAperto(x.nome); setSottogruppoAperto(null); }))}
            {extraOutdoor && tessera("ANGOLARI IN ALLUMINIO", "ANGOLARI IN ALLUMINIO", "su misura: forma, lati, bello", undefined, () => setGruppoAperto("ANGOLARI IN ALLUMINIO"))}
            {extraOutdoor && tessera("LEGNI PIALLATI", "LEGNI PIALLATI", "su misura o 30×50 … 50×170", undefined, () => setGruppoAperto("LEGNI PIALLATI"))}
          </div>
          {ricambi(f.nome, null)}
        </>
      );
    }
    // «RICAMBI VETRATE» dentro VETRATE (Ugo 25/11/2026): ricambi divisi per Scintilla e Brillante; solo nell'offerta (in pratica si cercano nel materiale)
    const ricambiVetrate = extraOutdoor && finestra && g?.nome === "VETRATE";
    const tesseraRicambi = ricambiVetrate ? tessera("RICAMBI VETRATE", "RICAMBI VETRATE", "Scintilla e Brillante", "/immagini/ricambi-vetrate/ricambi.svg", () => setSottogruppoAperto("VETRATE|RICAMBI VETRATE")) : null;
    if (ricambiVetrate && sottogruppoAperto === "VETRATE|RICAMBI VETRATE") {
      return (
        <>
          <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-neutral-600">
            <button type="button" onClick={() => { setFamigliaAperta(null); setGruppoAperto(null); setSottogruppoAperto(null); }} className="underline">Tutti i prodotti</button><span>›</span>
            <button type="button" onClick={() => { setGruppoAperto(null); setSottogruppoAperto(null); }} className="underline">{nomeFamiglia(f.nome)}</button><span>›</span>
            <button type="button" onClick={() => setSottogruppoAperto(null)} className="underline">VETRATE</button><span>›</span>
            <span className="font-semibold text-neutral-800">RICAMBI VETRATE</span>
          </nav>
          {ricambi(f.nome, "RICAMBI VETRATE")}
        </>
      );
    }
    if (g.sottogruppi && !sg) {
      return (
        <>
          {briciole}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-3">
            {g.sottogruppi.map((x) => tessera(x.nome, x.nome, `${x.tipologie.length} prodotti`, copertina(x.tipologie), () => setSottogruppoAperto(`${g.nome}|${x.nome}`)))}
            {tesseraRicambi}
          </div>
          {ricambi(f.nome, g.nome)}
        </>
      );
    }
    return (
      <>
        {briciole}
        {!sg && tesseraRicambi && <div className="mb-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">{tesseraRicambi}</div>}
        <div className="mb-3 flex flex-col">{elencoTipologie(sg ? sg.tipologie : g.tipologie, true)}</div>
        {ricambi(f!.nome, g.nome)}
      </>
    );
  }

  const contenuto = (
    <>
      {!finestra && <h2 className="text-base font-bold text-neutral-900 mb-1">Aggiungi prodotto</h2>}
      <p className={`text-xs text-neutral-600 mb-3 ${finestra ? "hidden" : ""}`}>
        Sfoglia Indoor / Outdoor per famiglia e modello, oppure cerca direttamente il nome se lo conosci già.
      </p>

      <div className="relative mb-3">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500 text-sm">🔍</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca modello per nome..."
          className="w-full border border-neutral-200 rounded px-2 py-1.5 pl-8 text-sm"
        />
      </div>

      {finestra && scelto ? null : risultatiRicerca ? (
        <div className="border border-neutral-100 rounded-lg divide-y divide-neutral-50 max-h-72 overflow-y-auto mb-3">
          {risultatiRicerca.length === 0 && (
            <p className="px-3 py-3 text-sm text-neutral-600">Nessun modello corrisponde a &quot;{query}&quot;.</p>
          )}
          {risultatiRicerca.map(({ famiglia, gruppo, sottogruppo, nodo }) =>
            nodo.disabilitato ? (
              <button
                key={nodo.value}
                type="button"
                onClick={() => window.alert(nodo.disabilitato)}
                className="w-full text-left px-3 py-2 text-sm bg-red-50 text-red-400 cursor-not-allowed"
                title={nodo.disabilitato}
              >
                <span className="font-medium">{nodo.label}</span>
                <span className="block text-[11px] text-red-400">{famiglia} · {gruppo}{sottogruppo ? ` · ${sottogruppo}` : ""} · {nodo.disabilitato}</span>
              </button>
            ) : (
              <button
                key={nodo.value}
                type="button"
                onClick={() => scegli(nodo)}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-neutral-50 ${scelto?.value === nodo.value ? "bg-neutral-50" : ""}`}
              >
                <span className="font-medium">{nodo.label}</span>
                <span className="block text-[11px] text-neutral-600">{famiglia} · {gruppo}{sottogruppo ? ` · ${sottogruppo}` : ""}</span>
              </button>
            )
          )}
        </div>
      ) : finestra ? (
        navigazioneGriglia()
      ) : (
        <div className="border border-neutral-100 rounded-lg divide-y divide-neutral-50 mb-3">
          {tassonomia.map((f) => {
            const apertaF = famigliaAperta === f.nome;
            return (
              <div key={f.nome}>
                <button
                  type="button"
                  onClick={() => {
                    setFamigliaAperta(apertaF ? null : f.nome);
                    setGruppoAperto(null);
                    setSottogruppoAperto(null);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-base font-bold text-neutral-900 hover:bg-neutral-50"
                >
                  <span>{f.nome === "INDOOR" ? "🏠 Indoor" : f.nome === "OUTDOOR" ? "🌤️ Outdoor" : f.nome === "SERVIZI" ? "🧾 Servizi e pratiche" : f.nome}</span>
                  <span className="text-neutral-500 text-xs">{apertaF ? "▲" : "▼"}</span>
                </button>
                {apertaF && (
                  <div className="pl-3 pb-1">
                    {f.gruppi.map((g) => {
                      const apertoG = gruppoAperto === g.nome;
                      const conteggioGruppo = g.sottogruppi
                        ? g.sottogruppi.reduce((tot, sg) => tot + sg.tipologie.length, 0)
                        : g.tipologie.length;
                      return (
                        <div key={g.nome} className="border-t border-neutral-50 first:border-t-0">
                          <button
                            type="button"
                            onClick={() => {
                              setGruppoAperto(apertoG ? null : g.nome);
                              setSottogruppoAperto(null);
                            }}
                            className="w-full flex items-center justify-between px-2 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
                          >
                            <span>{g.nome} <span className="text-neutral-500 font-normal">({conteggioGruppo})</span></span>
                            <span className="text-neutral-500">{apertoG ? "▲" : "▼"}</span>
                          </button>
                          {apertoG && (
                            <div className="pl-3 pb-1">
                              {g.sottogruppi ? (
                                g.sottogruppi.map((sg) => {
                                  const chiaveSg = `${g.nome}|${sg.nome}`;
                                  const apertoSg = sottogruppoAperto === chiaveSg;
                                  return (
                                    <div key={sg.nome} className="border-t border-neutral-50 first:border-t-0">
                                      <button
                                        type="button"
                                        onClick={() => setSottogruppoAperto(apertoSg ? null : chiaveSg)}
                                        className="w-full flex items-center justify-between px-2 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                                      >
                                        <span>{sg.nome} <span className="text-neutral-500 font-normal">({sg.tipologie.length})</span></span>
                                        <span className="text-neutral-500">{apertoSg ? "▲" : "▼"}</span>
                                      </button>
                                      {apertoSg && (
                                        <div className="pl-3 pb-1 flex flex-col">
                                          {elencoTipologie(sg.tipologie, false)}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              ) : (
                                <div className="flex flex-col">
                                  {g.tipologie.map((t) =>
                                    t.disabilitato ? (
                                      <button
                                        key={t.value}
                                        type="button"
                                        onClick={() => window.alert(t.disabilitato)}
                                        className="text-left px-2 py-1.5 text-xs rounded bg-red-50 text-red-400 cursor-not-allowed"
                                        title={t.disabilitato}
                                      >
                                        {t.label}
                                      </button>
                                    ) : (
                                      <button
                                        key={t.value}
                                        type="button"
                                        onClick={() => scegli(t)}
                                        className={`text-left px-2 py-1.5 text-xs rounded hover:bg-neutral-50 ${scelto?.value === t.value ? "bg-neutral-100 font-medium" : "text-neutral-700"}`}
                                      >
                                        {t.label}
                                      </button>
                                    )
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {f.nome === "OUTDOOR" && !finestra && (
                      <>
              <details className="border-t border-neutral-50">
                <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50">🔩 ANGOLARI IN ALLUMINIO <span className="text-xs font-normal text-neutral-500">su misura: forma, lati, bello</span></summary>
                <form action={complementoAngolareDaListino} className="m-2 rounded-xl border-2 border-slate-300 bg-slate-50 p-3">
                  <p className="mb-2 text-sm font-bold text-slate-900">Angolare in alluminio su misura (Il Mastro): costo a peso, solo acquisto</p>
                  <input type="hidden" name="preventivoId" value={preventivoId} />
                  <ConfiguraAngolare prezzo="costo" nomi testoPulsante="➕ Aggiungi al materiale" />
                </form>
              </details>
              <details className="border-t border-neutral-50">
                <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50">🪵 LEGNI PIALLATI <span className="text-xs font-normal text-neutral-500">su misura, spessore × larghezza × lunghezza</span></summary>
                <form action={complementoLegnoDaListino} className="m-2 rounded-xl border-2 border-amber-300 bg-amber-50 p-3">
                  <p className="mb-2 text-sm font-bold text-amber-950">Legno piallato su misura: costo sullo sviluppo (m³), solo acquisto</p>
                  <input type="hidden" name="preventivoId" value={preventivoId} />
                  <ConfiguraLegno prezzo="costo" nomi testoPulsante="➕ Aggiungi al materiale" />
                </form>
              </details>
                                  </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {scelto && finestra && (
        <button type="button" onClick={azzeraScelta} className="mb-2 text-xs text-blue-700 underline">← torna ai prodotti</button>
      )}
      {scelto && (
        <div className="border border-neutral-200 rounded-lg p-3 bg-neutral-50">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium">{scelto.label}</p>
            <button type="button" onClick={azzeraScelta} className="text-xs text-neutral-600 hover:text-neutral-700">✕ cambia modello</button>
          </div>

          {lineaRealeDiTipologiaKopen(scelto.value) && galleriaKopenPerTipologia(scelto.value) && (
            <div className="mb-3 bg-white border border-neutral-200 rounded-lg p-2.5">
              <p className="text-xs font-bold text-neutral-700 mb-0.5">
                Modelli reali Kopen — linea {KOPEN_LINEA_NOME[lineaRealeDiTipologiaKopen(scelto.value)!]}
              </p>
              <p className="text-[11px] text-neutral-600 mb-2">
                Foto ufficiali dal sito Kopen per riconoscere il disegno del pannello — clicca una foto per aprire la scheda reale del modello.
              </p>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {galleriaKopenPerTipologia(scelto.value)!.map((m) => (
                  <a
                    key={m.codice}
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 w-20 text-center group"
                    title={`Apri la scheda reale di ${m.codice} su kopendoors.com`}
                  >
                    <img
                      src={m.immagineUrl}
                      alt={m.codice}
                      className="w-20 h-20 object-cover rounded border border-neutral-200 group-hover:border-neutral-400"
                    />
                    <span className="text-[10px] text-neutral-600 block mt-0.5">{m.codice}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* scheda tecnica del listino (es. Optima 70): il commerciale la vede mentre configura il prodotto */}
          {(() => {
            const scheda = schedaCliente(scelto.value);
            if (!scheda) return null;
            return (
              <div className="mb-3 flex gap-3 rounded-lg border border-blue-200 bg-blue-50 p-2.5">
                <a href={scheda.pdf} target="_blank" rel="noopener noreferrer" className="shrink-0" title="Apri la scheda tecnica">
                  <img src={scheda.pagine[0]} alt="" className="h-24 w-[68px] rounded border border-blue-200 bg-white object-cover object-top" />
                </a>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-blue-900">📄 {scheda.nome}</p>
                  <p className="text-[11px] text-neutral-700 mt-0.5">{scheda.descrizione}</p>
                  <a href={scheda.pdf} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-semibold text-blue-700 underline">Apri la scheda tecnica</a>
                  <span className="text-[11px] text-neutral-500"> · per mandarla al cliente spunta «Allega la scheda tecnica» sul prodotto nell&apos;offerta</span>
                </div>
              </div>
            );
          })()}

          {scelto.haMisura ? (
            <>
              {scelto.misure && (
                <p className="text-xs mb-2">
                  <span className="font-bold text-neutral-700">
                    Misure di produzione: {etichetteDimensioni(scelto.value).larghezza.toLowerCase()}{" "}
                    {scelto.misure.larghezzaMin === scelto.misure.larghezzaMax
                      ? `esattamente ${scelto.misure.larghezzaMax}`
                      : `${scelto.misure.larghezzaMin}–${scelto.misure.larghezzaMax}`}{" "}
                    {unitaMisura(scelto.value)}
                    {" "}· {etichetteDimensioni(scelto.value).altezza.toLowerCase()}{" "}
                    {scelto.misure.altezzaMin === scelto.misure.altezzaMax
                      ? `esattamente ${scelto.misure.altezzaMax}`
                      : `${scelto.misure.altezzaMin}–${scelto.misure.altezzaMax}`}{" "}
                    {unitaMisura(scelto.value)}
                  </span>
                </p>
              )}
              {scelto.misure?.standard && scelto.misure.standard.length > 0 && (
                <div className="mb-2">
                  <p className="text-[11px] text-neutral-600 mb-1">
                    Misure standard (nessun sovrapprezzo) — clicca per compilare i campi:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {scelto.misure.standard.map((m) => (
                      <button
                        key={`${m.larghezza}x${m.altezza}`}
                        type="button"
                        onClick={() => {
                          setLarghezzaVal(String(m.larghezza));
                          setAltezzaVal(String(m.altezza));
                          if (erroreMisura) setErroreMisura(null);
                        }}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                          larghezzaVal === String(m.larghezza) && altezzaVal === String(m.altezza)
                            ? "bg-neutral-800 text-white border-neutral-800"
                            : "bg-white text-neutral-700 border-neutral-300 hover:border-neutral-500"
                        }`}
                      >
                        {m.larghezza}×{m.altezza}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <form action={invia(azionePerMisura)} onSubmit={alSubmitMisura} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="preventivoId" value={preventivoId} />
                {sezioneCorrente && <input type="hidden" name="sezioneId" value={sezioneCorrente} />}
                <input type="hidden" name="brandId" value={brandId} />
                <input type="hidden" name="tipologia" value={scelto.value} />
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-700">{etichetteDimensioni(scelto.value).larghezza} ({unitaMisura(scelto.value)})</label>
                  <input
                    name="larghezza"
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    placeholder="es. 380"
                    value={larghezzaVal}
                    onChange={(e) => {
                      setLarghezzaVal(e.target.value);
                      if (erroreMisura) setErroreMisura(null);
                    }}
                    className={`border rounded px-2 py-1.5 text-sm w-28 ${erroreMisura ? "border-red-300" : "border-neutral-200"}`}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-700">
                    {etichetteDimensioni(scelto.value).altezza} ({unitaMisura(scelto.value)})
                    {scelto.misure && scelto.misure.altezzaMin === 0 && scelto.misure.altezzaMax === 0 && (
                      <span className="text-neutral-400"> — non utilizzata</span>
                    )}
                  </label>
                  <input
                    name="altezza"
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    readOnly={!!scelto.misure && scelto.misure.altezzaMin === 0 && scelto.misure.altezzaMax === 0}
                    placeholder="es. 250"
                    value={altezzaVal}
                    onChange={(e) => {
                      setAltezzaVal(e.target.value);
                      if (erroreMisura) setErroreMisura(null);
                    }}
                    className={`border rounded px-2 py-1.5 text-sm w-28 ${erroreMisura ? "border-red-300" : "border-neutral-200"} ${
                      scelto.misure && scelto.misure.altezzaMin === 0 && scelto.misure.altezzaMax === 0 ? "bg-neutral-50 text-neutral-400" : ""
                    }`}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-neutral-700">Quantità</label>
                  <input name="quantita" type="number" defaultValue={1} min={1} className="border border-neutral-200 rounded px-2 py-1.5 text-sm w-20" />
                </div>
                <button className="btn-3d text-sm px-4 py-2" style={{ background: brandColor, color: "#fff", borderColor: brandColor }}>
                  {finestra ? "🛒 Aggiungi al preventivo" : "Calcola e aggiungi"}
                </button>
                {erroreMisura && (
                  <div className="w-full flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2 text-xs font-medium">
                    <span>⚠️</span>
                    <span>{erroreMisura}</span>
                  </div>
                )}
                <p className="text-[11px] text-neutral-600 w-full">
                  {scelto.value.startsWith("CAMBIOTELO_") ? "Il prezzo conta i teli interi necessari per la larghezza (pezzatura del tessuto) × l'altezza, con minimo 150 cm per i teli." : "Il prezzo viene calcolato dalla fascia di listino più vicina alla misura inserita."}
                </p>
              </form>
            </>
          ) : scelto.varianti && scelto.varianti.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] text-neutral-600 mb-1">{scelto.value.startsWith("LATT_") ? GUIDA_LATTONERIA : scelto.value.startsWith("COPRIF_K_") ? GUIDA_COPRIFILI_K2 : scelto.value.startsWith("COPRIF_") ? GUIDA_COPRIFILI : "Prodotto a prezzo fisso (senza misura) — scegli la variante:"}</p>
              {scelto.varianti.map((v) => (
                <form key={v.id} action={invia(azionePerProdotto)} className="flex items-center justify-between gap-2 bg-white border border-neutral-200 rounded px-2 py-1.5">
                  <input type="hidden" name="preventivoId" value={preventivoId} />
                {sezioneCorrente && <input type="hidden" name="sezioneId" value={sezioneCorrente} />}
                  <input type="hidden" name="prodottoId" value={v.id} />
                  <span className="text-xs flex-1">{v.colore} — {v.prezzoBase.toLocaleString("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" as unknown as boolean })}</span>
                  {scelto.value.startsWith("ISOMAX_") && (
                    <select name="luceNetta" defaultValue="80" aria-label="Larghezza luce netta" title="70 e 80 cm sono standard; 60 e 90 cm aggiungono la maggiorazione" className="border border-neutral-200 rounded px-1.5 py-1 text-xs">
                      <option value="70">70 × 210 (standard)</option>
                      <option value="80">80 × 210 (standard)</option>
                      <option value="60">60 × 210 (+ maggiorazione)</option>
                      <option value="90">90 × 210 (+ maggiorazione)</option>
                    </select>
                  )}
                  {(() => {
                    const m = misureRasomuro(scelto.value);
                    if (!m) return null;
                    return (
                      <>
                        <select name="rmL" defaultValue={String(m.larghezze[m.larghezze.length - 1])} aria-label="Larghezza" title={m.perAnta ? "Larghezza di ogni anta" : "Larghezza di listino"} className="border border-neutral-200 rounded px-1.5 py-1 text-xs">
                          {m.larghezze.map((l) => <option key={l} value={l}>L {l}{m.perAnta ? " (anta)" : ""}</option>)}
                        </select>
                        <select name="rmH" defaultValue={String(m.altezze[m.altezze.length - 1])} aria-label="Altezza" className="border border-neutral-200 rounded px-1.5 py-1 text-xs">
                          {m.altezze.map((h) => <option key={h} value={h}>H {h}</option>)}
                        </select>
                      </>
                    );
                  })()}
                  {lattAlMetro(scelto.value) && (
                    <input name="lattCm" type="number" step="0.1" min={1} max={2000} defaultValue={300} required aria-label="Lunghezza di ogni pezzo in cm" title="Lunghezza di ogni pezzo in cm (prezzo al metro × lunghezza)" placeholder="cm" className="border border-neutral-200 rounded px-1.5 py-1 text-xs w-16" />
                  )}
                  <input name="quantita" type="number" defaultValue={1} min={1} title={lattAlMetro(scelto.value) ? "Numero di pezzi" : scelto.value.startsWith("COPRIF_K_L_") ? "Metri" : scelto.value.startsWith("COPRIF_K_") ? "Numero di barre (lunghezza nella variante)" : scelto.value.startsWith("COPRIF_") ? "Numero di barre da 6 m" : scelto.value === "RASOMURO_STRIP" ? "Metri, pezzi o coppie" : scelto.value.startsWith("PAVGAL_") ? "Metri quadri" : "Quantità"} placeholder={scelto.value.startsWith("PAVGAL_") ? "m²" : undefined} className="border border-neutral-200 rounded px-1.5 py-1 text-xs w-16" />
                  <button className={finestra ? "btn-3d btn-3d-orange text-[11px] px-2.5 py-1" : "btn-3d btn-3d-outline text-[11px] px-2 py-1"}>{finestra ? "🛒 Aggiungi al preventivo" : "+ aggiungi"}</button>
                </form>
              ))}
            </div>
          ) : (
            <p className="text-xs text-neutral-600">Nessuna variante disponibile a listino per questo modello.</p>
          )}
        </div>
      )}
    </>
  );

  if (!finestra) return <div className="bg-white rounded-lg border border-neutral-200 p-4 mb-6">{contenuto}</div>;

  const nomeSezione = sezioni.find((x) => x.id === sezioneCorrente)?.nome;
  return (
    <>
      <div className="bg-white rounded-lg border border-neutral-200 p-4 mb-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { setAggiunto(null); setAperto(true); }} className="btn-3d btn-3d-blue px-5 py-2.5 text-sm">➕ Aggiungi prodotto</button>
        <span className="text-xs text-neutral-600">Si apre il catalogo: Indoor / Outdoor → categoria → prodotto → configuri e «Aggiungi al preventivo».</span>
      </div>
      {aperto && (
        <div className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-black/50 p-2 sm:p-6" onClick={() => setAperto(false)}>
          <div role="dialog" aria-modal="true" aria-label="Aggiungi prodotto" className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-t-2xl border-b border-neutral-200 bg-white px-4 py-3">
              <h2 className="text-lg font-bold text-neutral-900">🛒 Aggiungi prodotto</h2>
              {sezioni.length > 0 && (
                <label className="flex items-center gap-1.5 text-xs text-neutral-700">
                  va in
                  <select value={sezioneCorrente ?? ""} onChange={(e) => setSezioneCorrente(e.target.value || null)} className="rounded border border-blue-300 bg-blue-50 px-2 py-1 text-xs">
                    <option value="">— nessuna stanza —</option>
                    {sezioni.map((x) => <option key={x.id} value={x.id}>🏠 {x.nome}</option>)}
                  </select>
                </label>
              )}
              <button type="button" onClick={() => setAperto(false)} className="ml-auto rounded-full px-3 py-1 text-lg text-neutral-500 hover:bg-neutral-100" aria-label="Chiudi">✕</button>
            </div>
            <div className="p-4">
              {aggiunto ? (
                <div className="py-6 text-center">
                  <p className="text-4xl">✅</p>
                  <p className="mt-2 text-lg font-bold text-neutral-900">{aggiunto.label} aggiunto al preventivo{nomeSezione ? ` in «${nomeSezione}»` : ""}</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {aggiunto.rigaId && (
                      <button
                        type="button"
                        onClick={() => {
                          (window as unknown as { __apriOptional?: string }).__apriOptional = aggiunto.rigaId;
                          window.dispatchEvent(new CustomEvent("apri-optional", { detail: { rigaId: aggiunto.rigaId } }));
                          setAperto(false);
                        }}
                        className="btn-3d btn-3d-purple px-4 py-2 text-sm"
                      >
                        ⚙️ Scegli gli optional
                      </button>
                    )}
                    <button type="button" onClick={() => setAggiunto(null)} className="btn-3d btn-3d-blue px-4 py-2 text-sm">➕ Aggiungi un altro prodotto</button>
                    <button type="button" onClick={() => setAperto(false)} className="btn-3d btn-3d-outline px-4 py-2 text-sm">Chiudi</button>
                  </div>
                </div>
              ) : (
                contenuto
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
