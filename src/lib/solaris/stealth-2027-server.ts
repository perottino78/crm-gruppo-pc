// Applica il listino Stealth 2027 (stealth-2027.ts) una volta per versione: aprendo Solaris Studio, un'offerta o il listino della pratica.
// Solaris Studio: costo = listino 2027, prezzo al cliente = costo × 3,2; i modelli nuovi si creano. Listino Solaris delle offerte:
// prezzo di vendita = costo × 3,2 e sconto d'acquisto del modello che dà il costo 2027 (richiesta di Ugo: si sovrascrivono anche i prezzi già presenti).
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "@/lib/listini/cache";
import { FAMIGLIA_SOLARIS, posizioneSolarisBC } from "@/lib/listini/solaris-bconsole";
import { CATALOGO_STEALTH } from "./stealth";
import { FORNITORE_STEALTH, LISTINO_STEALTH_2027, scontoStealth, venditaStealth } from "./stealth-2027";

export const VERSIONE_STEALTH = "2027-01";
const CHIAVE = "stealth_listino_versione";
const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function caricaStealth2027() {
  const brand = await prisma.brand.findUnique({ where: { nome: "Solaris" }, select: { id: true } });
  if (!brand) return null;
  const st = { studioAggiornati: 0, studioCreati: 0, prezziAggiornati: 0, prezziCreati: 0, modelliAggiornati: 0, modelliCreati: 0 };

  // ── Solaris Studio
  const nomi = LISTINO_STEALTH_2027.map((v) => v.studio);
  const esistenti = await prisma.solarisComponente.findMany({ where: { nome: { in: nomi } }, select: { id: true, nome: true } });
  for (const v of LISTINO_STEALTH_2027) {
    const prezzi = { costoAcquisto: v.costo, prezzoVendita: venditaStealth(v.costo) };
    const righe = esistenti.filter((e) => e.nome === v.studio);
    if (righe.length) {
      await prisma.solarisComponente.updateMany({ where: { id: { in: righe.map((r) => r.id) } }, data: prezzi });
      st.studioAggiornati += righe.length;
      continue;
    }
    const c = CATALOGO_STEALTH.find((x) => x.nome === v.studio);
    if (!c) continue;
    await prisma.solarisComponente.create({
      data: { brandId: brand.id, categoria: c.categoria, nome: c.nome, potenzaW: c.potenzaW, faseTipo: c.faseTipo, ibrido: c.ibrido, note: c.note, misureJson: c.misureJson as object, ...prezzi },
    });
    st.studioCreati++;
  }
  // schede tecniche dei modelli già caricati: quelle del catalogo (dati del produttore), i prezzi non si toccano qui
  for (const c of CATALOGO_STEALTH.filter((x) => nomi.includes(x.nome))) {
    await prisma.solarisComponente.updateMany({ where: { nome: c.nome }, data: { misureJson: c.misureJson as object, note: c.note } });
  }

  // ── Listino Solaris delle offerte
  const fornitori = await prisma.soggetto.findMany({ where: { ruoli: { has: "FORNITORE" } }, select: { id: true, ragioneSociale: true } });
  const fornitore = fornitori.find((f) => norm(f.ragioneSociale).startsWith("STEALTHENERGY")) ?? null;
  const tipologie = LISTINO_STEALTH_2027.map((v) => v.tipologia);
  const prodotti = await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { id: true, tipologia: true } });
  const modelli = await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { in: tipologie } }, select: { id: true, tipologia: true, fornitoreId: true, codiceFornitore: true } });
  for (const v of LISTINO_STEALTH_2027) {
    const vendita = venditaStealth(v.costo);
    const pos = posizioneSolarisBC(v.tipologia);
    if (!pos) continue;
    const ps = prodotti.filter((p) => p.tipologia === v.tipologia);
    if (ps.length) {
      await prisma.prodotto.updateMany({ where: { id: { in: ps.map((p) => p.id) } }, data: { prezzoBase: vendita } });
      st.prezziAggiornati += ps.length;
    } else {
      await prisma.prodotto.create({ data: { brandId: brand.id, tipologia: v.tipologia, colore: "Standard", altezzaMm: 0, larghezzaMm: 0, prezzoBase: vendita, coefficienteRicarico: 1, descrizione: `Stealth ${v.codice} — ${v.descrizione}` } });
      st.prezziCreati++;
    }
    const m = modelli.find((x) => x.tipologia === v.tipologia);
    if (m) {
      await prisma.modelloProdotto.update({
        where: { id: m.id },
        data: { scontoAcquisto: scontoStealth(v.costo), ...(m.codiceFornitore ? {} : { codiceFornitore: v.codice }), ...(m.fornitoreId || !fornitore ? {} : { fornitoreId: fornitore.id }) },
      });
      st.modelliAggiornati++;
    } else {
      await prisma.modelloProdotto.create({
        data: {
          brandId: brand.id, tipologia: v.tipologia, modalitaCalcolo: "GRIGLIA", famiglia: FAMIGLIA_SOLARIS, gruppo: pos.gruppo, immagineUrl: v.immagine,
          descrizioneTecnica: `Stealth ${v.codice} — ${v.descrizione} — Fornitore: ${FORNITORE_STEALTH}`, fornitoreId: fornitore?.id ?? null,
          codiceFornitore: v.codice, scontoAcquisto: scontoStealth(v.costo),
        },
      });
      st.modelliCreati++;
    }
  }
  svuotaCacheListino();
  return st;
}

/** Una volta per versione del listino. Mai bloccante. */
export async function assicuraStealth2027() {
  const c = await prisma.configurazione.findUnique({ where: { chiave: CHIAVE }, select: { valore: true } });
  if (c?.valore === VERSIONE_STEALTH) return null;
  try {
    const r = await caricaStealth2027();
    if (r) await prisma.configurazione.upsert({ where: { chiave: CHIAVE }, create: { chiave: CHIAVE, valore: VERSIONE_STEALTH }, update: { valore: VERSIONE_STEALTH } });
    return r;
  } catch (e) { console.error("assicuraStealth2027", e); return null; }
}
