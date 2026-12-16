import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import prodottiData from "../../../../../prisma/seed-data/persianegoccia_prodotti.json";
import modelliData from "../../../../../prisma/seed-data/persianegoccia_modelli.json";
import optionaliData from "../../../../../prisma/seed-data/persianegoccia_optional.json";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;
const BRAND = "P&C";
const GRUPPO = "PERSIANE";

type ProdottoRow = { tipologia: string; colore: string; altezzaMm: number; larghezzaMm: number; prezzoBase: number };
type ModelloRow = {
  tipologia: string;
  descrizioneTecnica: string;
  famiglia: string;
  gruppo: string;
  immagineUrl?: string | null;
  modalitaCalcolo: string;
  parametriCalcolo: Record<string, number>;
};
type OptionalRow = {
  categoria: string;
  nome: string;
  tipoPrezzo: string;
  valore: number;
  unita: string | null;
  sporgenzaMm: number | null;
  larghezzaMm: number | null;
  listino: string | null;
  note: string | null;
  gruppiApplicabili: string[];
};

const TIPOLOGIE_PREFIXES = ["PERSIANEGOCCIA_", "PERSIANEALLUMINIO_"];
const keyProdotto = (p: { tipologia: string; colore: string; altezzaMm: number; larghezzaMm: number }) =>
  `${p.tipologia}|${p.colore}|${p.altezzaMm}|${p.larghezzaMm}`;
const keyOptional = (o: { categoria: string; nome: string; listino: string | null }) => `${o.categoria}|${o.nome}|${o.listino ?? ""}`;

export async function POST(req: NextRequest) {
  const key = req.headers.get("x-seed-key");
  if (key !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const brand = await prisma.brand.findUnique({ where: { nome: BRAND } });
    if (!brand) return NextResponse.json({ error: "brand P&C non trovato" }, { status: 400 });

    const prodottiNuovi = prodottiData as ProdottoRow[];
    const prodottiEsistenti = await prisma.prodotto.findMany({
      where: { brandId: brand.id, OR: TIPOLOGIE_PREFIXES.map((p) => ({ tipologia: { startsWith: p } })) },
    });
    const mappaProdotti = new Map(prodottiEsistenti.map((p) => [keyProdotto(p), p]));

    let prodottiCreati = 0;
    let prodottiAggiornati = 0;
    let prodottiInvariati = 0;
    for (const p of prodottiNuovi) {
      const esistente = mappaProdotti.get(keyProdotto(p));
      if (!esistente) {
        await prisma.prodotto.create({
          data: {
            brandId: brand.id,
            tipologia: p.tipologia,
            colore: p.colore,
            altezzaMm: p.altezzaMm,
            larghezzaMm: p.larghezzaMm,
            prezzoBase: p.prezzoBase,
            coefficienteRicarico: 1,
          },
        });
        prodottiCreati++;
      } else if (esistente.prezzoBase !== p.prezzoBase || esistente.coefficienteRicarico !== 1) {
        await prisma.prodotto.update({
          where: { id: esistente.id },
          data: { prezzoBase: p.prezzoBase, coefficienteRicarico: 1 },
        });
        prodottiAggiornati++;
      } else {
        prodottiInvariati++;
      }
    }

    // Rimuove i Prodotto la cui tipologia non compare piu' nel JSON (es. le 4
    // tipologie tolte su richiesta: Specchiatura fissa, Portafinestra con soglia
    // ribassata 2/3 ante, Traslante), cosi' il seed resta sincronizzato col file
    // invece di lasciare righe orfane in DB.
    const tipologieProdottiAttuali = new Set(prodottiNuovi.map((p) => p.tipologia));
    const prodottiOrfani = prodottiEsistenti.filter((p) => !tipologieProdottiAttuali.has(p.tipologia));
    let prodottiRimossi = 0;
    if (prodottiOrfani.length > 0) {
      const res = await prisma.prodotto.deleteMany({ where: { id: { in: prodottiOrfani.map((p) => p.id) } } });
      prodottiRimossi = res.count;
    }

    const modelli = modelliData as ModelloRow[];
    const modelliEsistenti = await prisma.modelloProdotto.findMany({
      where: { brandId: brand.id, OR: TIPOLOGIE_PREFIXES.map((p) => ({ tipologia: { startsWith: p } })) },
    });
    for (const m of modelli) {
      await prisma.modelloProdotto.upsert({
        where: { brandId_tipologia: { brandId: brand.id, tipologia: m.tipologia } },
        create: {
          brandId: brand.id,
          tipologia: m.tipologia,
          descrizioneTecnica: m.descrizioneTecnica,
          famiglia: m.famiglia,
          gruppo: m.gruppo,
          immagineUrl: m.immagineUrl ?? null,
          modalitaCalcolo: m.modalitaCalcolo,
          parametriCalcolo: m.parametriCalcolo,
        },
        update: {
          descrizioneTecnica: m.descrizioneTecnica,
          famiglia: m.famiglia,
          gruppo: m.gruppo,
          immagineUrl: m.immagineUrl ?? null,
          modalitaCalcolo: m.modalitaCalcolo,
          parametriCalcolo: m.parametriCalcolo,
        },
      });
    }

    const tipologieModelliAttuali = new Set(modelli.map((m) => m.tipologia));
    const modelliOrfani = modelliEsistenti.filter((m) => !tipologieModelliAttuali.has(m.tipologia));
    let modelliRimossi = 0;
    if (modelliOrfani.length > 0) {
      const res = await prisma.modelloProdotto.deleteMany({ where: { id: { in: modelliOrfani.map((m) => m.id) } } });
      modelliRimossi = res.count;
    }

    const optionaliNuovi = optionaliData as OptionalRow[];
    const optionaliEsistenti = await prisma.optional.findMany({
      where: { brandId: brand.id, listino: "PERSIANE_GOCCIA" },
    });
    const mappaOptional = new Map(optionaliEsistenti.map((o) => [keyOptional(o), o]));

    let optCreati = 0;
    let optAggiornati = 0;
    let optInvariati = 0;
    for (const o of optionaliNuovi) {
      const esistente = mappaOptional.get(keyOptional(o));
      if (!esistente) {
        await prisma.optional.create({
          data: {
            brandId: brand.id,
            categoria: o.categoria,
            nome: o.nome,
            tipoPrezzo: o.tipoPrezzo,
            valore: o.valore,
            unita: o.unita,
            sporgenzaMm: o.sporgenzaMm,
            larghezzaMm: o.larghezzaMm,
            listino: o.listino,
            note: o.note,
            gruppiApplicabili: o.gruppiApplicabili,
          },
        });
        optCreati++;
      } else if (
        esistente.valore !== o.valore ||
        esistente.tipoPrezzo !== o.tipoPrezzo ||
        esistente.note !== o.note ||
        JSON.stringify(esistente.gruppiApplicabili) !== JSON.stringify(o.gruppiApplicabili)
      ) {
        await prisma.optional.update({
          where: { id: esistente.id },
          data: { valore: o.valore, tipoPrezzo: o.tipoPrezzo, note: o.note, gruppiApplicabili: o.gruppiApplicabili },
        });
        optAggiornati++;
      } else {
        optInvariati++;
      }
    }

    // Rimuove gli Optional la cui combinazione categoria+nome+listino non compare
    // piu' nel JSON (es. le 2 fasce "Apertura a libro" sostituite da un unico
    // optional flat), cosi' non restano voci orfane selezionabili nella tendina
    // "+ optional". Sicuro: RigaOptional.optional non ha onDelete cascade, quindi
    // se una riga preventivo esistente referenzia ancora un optional rimosso dal
    // JSON la delete fallisce con errore FK invece di corrompere il preventivo.
    const chiaviOptionaliAttuali = new Set(optionaliNuovi.map((o) => keyOptional(o)));
    const optionaliOrfani = optionaliEsistenti.filter((o) => !chiaviOptionaliAttuali.has(keyOptional(o)));
    let optRimossi = 0;
    if (optionaliOrfani.length > 0) {
      const res = await prisma.optional.deleteMany({ where: { id: { in: optionaliOrfani.map((o) => o.id) } } });
      optRimossi = res.count;
    }

    return NextResponse.json({
      ok: true,
      gruppo: GRUPPO,
      prodottiCreati,
      prodottiAggiornati,
      prodottiInvariati,
      prodottiRimossi,
      modelliAggiornati: modelli.length,
      modelliRimossi,
      optCreati,
      optAggiornati,
      optInvariati,
      optRimossi,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
