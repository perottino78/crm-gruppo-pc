// Tapparelle avvolgibili: catalogo rifatto dal listino 2026 del fornitore (Ugo 16/12/2026; il nome del fornitore non va mai mostrato al cliente).
// Prezzi: listino fornitore − 55% = costo; vendita = costo × 3,2 (cioè listino × 1,44). Il modello tiene `scontoAcquisto` 68,75
// così il costo previsto negli ordini ritorna al listino × 0,45. Tariffa al m² con minimo fatturabile (MQ_CON_MINIMI, misure in cm):
// il motore pesca UNA riga Prodotto per tipologia, quindi ogni fascia colore / densità / terminale è una tipologia a sé.
// Dati grezzi del fornitore (tabelle degli avvolgibili e dei profili) in prisma/seed-data/pracal_avvolgibili.json
// (`scripts/listini/estrai_pracal.py`), articoli (motori, comandi, minicassonetti, serrande, accessori) in pracal_articoli.json
// (`scripts/listini/estrai_pracal_articoli.py`). Dei vecchi listini tapparelle restano SOLO i due kit di manovra (cinghia e motorizzato).
import avvolgibiliData from "../../../prisma/seed-data/pracal_avvolgibili.json";
import articoliData from "../../../prisma/seed-data/pracal_articoli.json";

export const PREFISSO_PRACAL = "TAPPARELLE_PRC_";
export const LISTINO_PRACAL = "TAPPARELLE_PRC";
export const VERSIONE_PRACAL = "2026-12-17";
/** Listino × 0,45 (−55%) × 3,2 */
export const RICARICO_PRACAL = 1.44;
/** Sconto d'acquisto del modello (%) che, applicato alla vendita, ridà il costo (listino × 0,45). */
export const SCONTO_MODELLO_PRACAL = 68.75;
export const ePracal = (t: string) => t.startsWith(PREFISSO_PRACAL);
/** Tipologie dei vecchi listini che restano a catalogo: i due kit di manovra. */
export const eKitVecchio = (t: string) => t === "TAPPARELLE_KIT_CINGHIA" || t === "TAPPARELLE_KIT_MOTORIZZATO";
/** Vecchie tipologie tapparelle da togliere dal listino (tutto ciò che non è nuovo né kit). */
export const eTapparellaVecchia = (t: string) => t.startsWith("TAPPARELLE_") && !ePracal(t) && !eKitVecchio(t);

const arr2 = (n: number) => Math.round(n * 100) / 100;
export const venditaPracal = (listino: number) => arr2(listino * RICARICO_PRACAL);
export const costoPracal = (listino: number) => arr2(listino * 0.45);

type RigaGrezza = { famiglia: string; categoria: string; um: string; prezzi: (number | null)[]; tipo: string; sez: string };
type FamigliaGrezza = { id: string; nome: string; materiale: string; tipo: string };
const dati = avvolgibiliData as unknown as { famiglie: FamigliaGrezza[]; mq: RigaGrezza[]; ml: RigaGrezza[] };

// ---- famiglie ----
const MATERIALE_LABEL: Record<string, string> = { ALLUMINIO: "Alluminio coibentato", ACCIAIO: "Acciaio", PVC: "PVC", ESTRUSO: "Alluminio estruso (sicurezza)", SERRANDE: "Serrande avvolgibili" };
const ORDINE_MATERIALI = ["ALLUMINIO", "ESTRUSO", "ACCIAIO", "PVC", "SERRANDE"];
/** Minimo fatturabile in m² per famiglia (dal listino; Aléa e serrande L19/C19 senza nota: valore da confermare). */
const MINIMO_MQ: Record<string, number> = { ARIEL: 1.5, ZAZA: 1.5, OBLIQUA: 1.5, LUPIN: 1.5, BICOLORE: 1.5, PANORAMICA: 1.5, SOLEIL: 1.5, VEGA4: 1.5, VEGA42: 1.5, VEGA45: 1.5, VEGA5: 1.5, VEGA6: 1.5, VEGATL: 1.5, ALEAES: 1.5, ALEAMAXI: 1.5, ALEASCREEN: 1.5, SECURE09: 1.2, SECURE11: 1.2, SECURE12: 1.2, SECURE13: 1.2, L08: 1.2, L8P: 1.2, L09: 1.2, L14: 1.2, L14S: 1.2, L15: 1.2, C09: 1.2, C12: 1.2, L19: 1.2, C19: 1.2 };
const NOTE_FAMIGLIA: Record<string, string> = {
  ARIEL: "Tapparella con asole di aerazione, media o alta densità, terminale in PVC o in alluminio.",
  ALEASCREEN: "I colori con asterisco del campionario hanno un aumento del 15%.",
  ALEAES: "Alcuni colori del campionario Aléa non sono disponibili e il Matt non è disponibile.",
  ALEAMAXI: "Alcuni colori del campionario Aléa non sono disponibili e il Matt non è disponibile.",
  L14S: "Versione con tappo laterale a scarpetta.",
  VEGATL: "Tapparella in PVC con tappo laterale, in cinque pesi del telo (4 / 4,2 / 4,5 / 5 / 6 kg/m²).",
  L19: "Serranda avvolgibile.",
  C19: "Serranda avvolgibile in acciaio.",
};
const NOME_FAMIGLIA: Record<string, string> = { VEGATL: "Vega con tappo laterale" };

export type FamigliaPracal = { id: string; nome: string; materiale: string; materialeLabel: string; minimoMq: number; tipo: string };
export const FAMIGLIE_PRACAL: FamigliaPracal[] = dati.famiglie.map((f) => {
  const materiale = f.id === "L19" || f.id === "C19" ? "SERRANDE" : f.materiale;
  return { id: f.id, nome: NOME_FAMIGLIA[f.id] ?? f.nome, materiale, materialeLabel: MATERIALE_LABEL[materiale] ?? materiale, minimoMq: MINIMO_MQ[f.id] ?? 1.5, tipo: f.tipo };
});
const famiglia = (id: string) => FAMIGLIE_PRACAL.find((f) => f.id === id)!;

// ---- colonne di prezzo -> varianti ----
type Variante = { chiave: string; label: string };
function varianti(tipo: string, sez: string): Variante[] {
  switch (tipo) {
    case "4": return [{ chiave: "MD_PVC", label: "media densità · terminale PVC" }, { chiave: "MD_ALU", label: "media densità · terminale alluminio" }, { chiave: "HD_PVC", label: "alta densità · terminale PVC" }, { chiave: "HD_ALU", label: "alta densità · terminale alluminio" }];
    case "bic": return [{ chiave: "MD", label: "media densità" }, { chiave: "HD", label: "alta densità" }];
    case "vega": return [{ chiave: "TELO", label: "telo completo" }, { chiave: "STECCHE", label: "solo stecche" }];
    case "tl": return [{ chiave: "4KG", label: "telo 4 kg" }, { chiave: "42KG", label: "telo 4,2 kg" }, { chiave: "45KG", label: "telo 4,5 kg" }, { chiave: "5KG", label: "telo 5 kg" }, { chiave: "6KG", label: "telo 6 kg" }];
    case "2md": return [{ chiave: "PVC", label: "terminale PVC" }, { chiave: "ALU", label: "terminale alluminio" }];
    case "pan": return sez === "pro" ? [{ chiave: "BARRE", label: "barre" }, { chiave: "SU_MISURA", label: "su misura" }] : [{ chiave: "", label: "" }];
    default: return [{ chiave: "", label: "" }];
  }
}
const CATEGORIA_LABEL: Record<string, string> = {
  "START": "Start", "TINTA UNITA": "Tinta unita", "SUPERIOR": "Superior", "PARTICOLARI": "Particolari", "SUPER PARTICOLARI": "Super particolari", "RAFFAELLO": "Raffaello",
  "EFFETTO LEGNO": "Effetto legno", "SUPER EFFETTO LEGNO": "Super effetto legno", "MATT": "Matt", "LEGNO": "Legno", "GREZZO": "Grezzo",
  "PARTICOLARI / RAFFAELLO": "Particolari / Raffaello", "EFFETTO LEGNO / MATT": "Effetto legno / Matt", "MATT / MATT": "Matt / Matt",
  "STANDARD / STANDARD": "Standard / Standard", "A SCELTA / STANDARD": "A scelta / Standard", "STANDARD / A SCELTA": "Standard / A scelta", "A SCELTA / A SCELTA": "A scelta / A scelta",
};
const etichettaCategoria = (c: string) => CATEGORIA_LABEL[c] ?? (c.charAt(0) + c.slice(1).toLowerCase());
const codiceCategoria = (c: string) => c.replace(/[^A-Z0-9]+/g, "");

export type TipologiaPracal = {
  tipologia: string; famigliaId: string; nomeModello: string; modelloChiave: string; materiale: string; materialeLabel: string;
  categoria: string; categoriaLabel: string; varianteLabel: string; listino: number; vendita: number; minimoMq: number;
};
const tipologiaId = (fam: string, variante: string, categoria: string) => `${PREFISSO_PRACAL}${fam}_${variante ? variante + "_" : ""}${codiceCategoria(categoria)}`;

/** Tutte le tipologie di avvolgibile a tariffa al m² (una per famiglia × variante × fascia colore). */
export const TIPOLOGIE_PRACAL: TipologiaPracal[] = (() => {
  const out: TipologiaPracal[] = [];
  for (const r of dati.mq) {
    const f = famiglia(r.famiglia);
    const vs = varianti(r.tipo, r.sez);
    r.prezzi.forEach((prezzo, i) => {
      const v = vs[i];
      if (prezzo == null || !v) return;
      out.push({
        tipologia: tipologiaId(f.id, v.chiave, r.categoria), famigliaId: f.id,
        nomeModello: v.label ? `${f.nome} — ${v.label}` : f.nome, modelloChiave: `${f.id}_${v.chiave}`,
        materiale: f.materiale, materialeLabel: f.materialeLabel, categoria: r.categoria, categoriaLabel: etichettaCategoria(r.categoria),
        varianteLabel: v.label, listino: prezzo, vendita: venditaPracal(prezzo), minimoMq: f.minimoMq,
      });
    });
  }
  return out;
})();
export const TIPOLOGIE_PRACAL_ID = TIPOLOGIE_PRACAL.map((t) => t.tipologia);
const perTipologia = new Map(TIPOLOGIE_PRACAL.map((t) => [t.tipologia, t]));
export const infoTipologiaPracal = (t: string) => perTipologia.get(t) ?? null;

export function descrizionePracal(t: TipologiaPracal): string {
  const f = famiglia(t.famigliaId);
  const parti = [
    `${t.nomeModello}. ${t.materialeLabel}, fascia colore «${t.categoriaLabel}».`,
    `Prezzo al m² con minimo fatturabile di ${String(t.minimoMq).replace(".", ",")} m²; misure in cm, arrotondate ai 5 cm.`,
    NOTE_FAMIGLIA[f.id] ?? "",
  ];
  return parti.filter(Boolean).join(" ");
}

// ---- assi di selezione (materiale → modello → colore) ----
export type AssiPracal = { materiale: { valore: string; label: string }; modello: { valore: string; label: string }; colore: { valore: string; label: string }; etichette: [string, string, string] };
export function assiSelezionePracal(tipologia: string): AssiPracal | null {
  const t = perTipologia.get(tipologia);
  if (!t) return null;
  // aumento rispetto alla fascia più economica dello stesso modello
  const stessoModello = TIPOLOGIE_PRACAL.filter((x) => x.modelloChiave === t.modelloChiave);
  const base = Math.min(...stessoModello.map((x) => x.vendita));
  const aumento = t.vendita > base ? ` (+${arr2(t.vendita - base).toLocaleString("it-IT")} €/m²)` : "";
  return {
    materiale: { valore: t.materiale, label: t.materialeLabel },
    modello: { valore: t.modelloChiave, label: t.nomeModello },
    colore: { valore: tipologia, label: `${t.categoriaLabel}${aumento}` },
    etichette: ["Materiale", "Modello", "Fascia colore"],
  };
}
export const ordineMateriali = (m: string) => { const i = ORDINE_MATERIALI.indexOf(m); return i < 0 ? 99 : i; };

// ---- articoli (acquistabili a parte) ----
type ArticoloGrezzo = { codice: string; descrizione: string; um: string; listino: number; sezione: string; categoria: string; pagina: number };
export type ArticoloPracal = { codice: string; codiceFornitore: string; descrizione: string; um: string; listino: number; costo: number; vendita: number; sezione: string; categoria: string; note: string };
const maiuscola = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const um = (u: string) => (u === "cd" || u === "pz" ? "pz" : u);

/** Profili e stecche al metro lineare delle tabelle degli avvolgibili: articoli «Profili e stecche». */
function profili(): ArticoloPracal[] {
  const out: ArticoloPracal[] = [];
  for (const r of dati.ml) {
    const f = famiglia(r.famiglia);
    const vs = varianti(r.tipo, r.sez);
    r.prezzi.forEach((prezzo, i) => {
      const v = vs[i];
      if (prezzo == null || !v) return;
      const codice = `PRC-PROF-${f.id}${v.chiave ? "-" + v.chiave : ""}-${codiceCategoria(r.categoria)}`;
      out.push({
        codice, codiceFornitore: "", descrizione: `Profilo ${f.nome}${v.label ? " — " + v.label : ""}, fascia colore «${etichettaCategoria(r.categoria)}» (al metro)`,
        um: "ml", listino: prezzo, costo: costoPracal(prezzo), vendita: venditaPracal(prezzo), sezione: "Profili e stecche", categoria: f.nome, note: "Prezzo al metro lineare (profilo / doga sciolta).",
      });
    });
  }
  return out;
}

/** Tutti gli articoli: profili al metro + motori, comandi, minicassonetti, serrande e accessori del listino. */
export const ARTICOLI_PRACAL: ArticoloPracal[] = (() => {
  const lista: ArticoloPracal[] = (articoliData as ArticoloGrezzo[]).map((a) => ({
    codice: `PRC-${a.codice}`, codiceFornitore: a.codice, descrizione: maiuscola(a.descrizione), um: um(a.um), listino: a.listino,
    costo: costoPracal(a.listino), vendita: venditaPracal(a.listino), sezione: a.sezione, categoria: a.categoria, note: "",
  }));
  return [...lista, ...profili()];
})();

/** Sezioni di articoli che diventano anche optional di ogni tapparella (motori e comandi + accessori). */
const SEZIONI_OPTIONAL = new Set(["Motori e comandi", "Accessori per tapparelle"]);
export type OptionalPracal = { categoria: string; nome: string; tipoPrezzo: "FISSO" | "PERCENTUALE"; valore: number; unita: string | null; listino: string; note: string | null };
export function optionalPracal(): OptionalPracal[] {
  const out: OptionalPracal[] = ARTICOLI_PRACAL.filter((a) => SEZIONI_OPTIONAL.has(a.sezione)).map((a) => ({
    categoria: a.sezione === "Motori e comandi" ? `Motori e comandi — ${a.categoria}` : `Accessori — ${a.categoria}`,
    nome: `${a.descrizione}${a.um === "ml" ? " (al metro)" : a.um === "kg" ? " (al kg)" : a.um === "coppia" ? " (coppia)" : ""} [${a.codiceFornitore}]`,
    tipoPrezzo: "FISSO", valore: a.vendita, unita: null, listino: LISTINO_PRACAL, note: null,
  }));
  // Aléa Screen: i colori con asterisco del campionario costano il 15% in più
  out.push({ categoria: "Colori", nome: "Colore con asterisco del campionario (Aléa Screen) +15%", tipoPrezzo: "PERCENTUALE", valore: 15, unita: null, listino: LISTINO_PRACAL, note: "Solo per Aléa Screen." });
  // PVC Vega: blindatura del telo (€/m², per fascia di larghezza del listino)
  for (const [nome, listino] of [["Blindatura telo PVC — larghezza da 1,00 a 1,19 m", 5], ["Blindatura telo PVC — larghezza da 1,20 a 1,69 m", 6.08], ["Blindatura telo PVC — larghezza da 1,70 a 2,40 m", 9.08]] as [string, number][]) {
    out.push({ categoria: "Blindatura PVC", nome: `${nome} (al m²)`, tipoPrezzo: "FISSO", valore: venditaPracal(listino), unita: "mq", listino: LISTINO_PRACAL, note: "Per le tapparelle in PVC Vega." });
  }
  return out;
}

/** Foto dal catalogo del fornitore per le famiglie che ce l'hanno; per le altre un render nostro simile. */
const FOTO_FAMIGLIA: Record<string, string> = { ARIEL: "ariel", ZAZA: "zaza", OBLIQUA: "obliqua", LUPIN: "lupin", BICOLORE: "bicolore", PANORAMICA: "panoramica", SOLEIL: "soleil", VEGA4: "vega", VEGA42: "vega", VEGA45: "vega", VEGA5: "vega", VEGA6: "vega", VEGATL: "vega" };
export function immagineModelloPracal(t: TipologiaPracal): string {
  const foto = FOTO_FAMIGLIA[t.famigliaId];
  if (foto) return `/immagini/tapparelle/pracal/${foto}.jpg`;
  if (t.materiale === "ESTRUSO") return "/immagini/tapparelle/obliqua-raffaello.webp";
  return "/immagini/tapparelle/l14-media-tintaunita.webp";
}
