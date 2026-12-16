import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import prodottiData from "../../../../../prisma/seed-data/tapparelle_prodotti.json";
import modelliData from "../../../../../prisma/seed-data/tapparelle_modelli.json";
import optionaliData from "../../../../../prisma/seed-data/tapparelle_optional.json";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;
const BRAND = "P&C";
const GRUPPO = "TAPPARELLE";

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

const TIPOLOGIE_PREFIXES = ["TAPPARELLE_"];
const keyProdotto = (p: { tipologia: string; colore: string; altezzaMm: number; larghezzaMm: number }) =>
  `${p.tipologia}|${p.colore}|${p.altezzaMm}|${p.larghezzaMm}`;
const keyOptional = (o: { categoria: string; nome: string; listino: string | null }) => `${o.categoria}|${o.nome}|${o.listino ?? ""}`;

export async function POST(req: NextRequest) {
  const key = req.headers.get("x-seed-key");
  if (key !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // Tapparelle: catalogo rifatto dal listino 2026 (Ugo 16/12/2026, vedi src/lib/listini/pracal.ts): il vecchio caricamento è spento.
  if (process.env.TAPPARELLE_VECCHIE !== "1") return NextResponse.json({ error: "Il vecchio listino tapparelle non si carica più: vale il catalogo nuovo (pracal)." }, { status: 410 });

  try {
    const brand = await prisma.brand.findUnique({ where: { nome: BRAND } });
    if (!brand) return NextResponse.json({ error: "brand P&C non trovato" }, { status: 400 });

    const prodottiNuovi = prodottiData as ProdottoRow[];
    const prodottiEsistenti = await prisma.prodotto.findMany({
      where: { brandId: brand.id, OR: TIPOLOGIE_PREFIXES.map((p) => ({ tipologia: { startsWith: p } })) },
    });
    const mappaProdotti = new Map(prodottiEsistenti.map((p) => [keyProdotto(p), p]));

    const daCreare: ProdottoRow[] = [];
    const daAggiornare: { id: string; prezzoBase: number }[] = [];
    let prodottiInvariati = 0;
    for (const p of prodottiNuovi) {
      const esistente = mappaProdotti.get(keyProdotto(p));
      if (!esistente) {
        daCreare.push(p);
      } else if (esistente.prezzoBase !== p.prezzoBase || esistente.coefficienteRicarico !== 1) {
        daAggiornare.push({ id: esistente.id, prezzoBase: p.prezzoBase });
      } else {
        prodottiInvariati++;
      }
    }

    // Bulk insert: con cataloghi molto grandi (es. Minibox, migliaia di righe) una create()
    // per riga rischia il timeout della funzione serverless — createMany fa un solo round-trip.
    let prodottiCreati = 0;
    if (daCreare.length > 0) {
      const res = await prisma.prodotto.createMany({
        data: daCreare.map((p) => ({
          brandId: brand.id,
          tipologia: p.tipologia,
          colore: p.colore,
          altezzaMm: p.altezzaMm,
          larghezzaMm: p.larghezzaMm,
          prezzoBase: p.prezzoBase,
          coefficienteRicarico: 1,
        })),
        skipDuplicates: true,
      });
      prodottiCreati = res.count;
    }

    let prodottiAggiornati = 0;
    for (const u of daAggiornare) {
      await prisma.prodotto.update({ where: { id: u.id }, data: { prezzoBase: u.prezzoBase, coefficienteRicarico: 1 } });
      prodottiAggiornati++;
    }

    // Rimuove i Prodotto la cui tipologia non compare piu' nel JSON (es. i vecchi
    // accessori cassonetto Minibox, ora convertiti in Optional), cosi' il seed resta
    // sincronizzato col file invece di lasciare righe orfane in DB.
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
      where: { brandId: brand.id, gruppiApplicabili: { has: GRUPPO } },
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
        esistente.unita !== (o.unita ?? null) ||
        JSON.stringify(esistente.gruppiApplicabili) !== JSON.stringify(o.gruppiApplicabili)
      ) {
        await prisma.optional.update({
          where: { id: esistente.id },
          data: {
            valore: o.valore,
            tipoPrezzo: o.tipoPrezzo,
            note: o.note,
            unita: o.unita ?? null,
            gruppiApplicabili: o.gruppiApplicabili,
          },
        });
        optAggiornati++;
      } else {
        optInvariati++;
      }
    }

    // Rimuove eventuali optional dello scope Tapparelle non piu' presenti nel JSON,
    // cosi' il seed resta sincronizzato col file invece di lasciare righe orfane in DB.
    const chiaviAttuali = new Set(optionaliNuovi.map(keyOptional));
    let optRimossi = 0;
    for (const o of optionaliEsistenti) {
      if (!chiaviAttuali.has(keyOptional(o))) {
        await prisma.optional.delete({ where: { id: o.id } });
        optRimossi++;
      }
    }

    return NextResponse.json({
      ok: true,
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

export async function GET(req: NextRequest) {
  const key = req.headers.get("x-seed-key");
  if (key !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // Tapparelle: catalogo rifatto dal listino 2026 (Ugo 16/12/2026, vedi src/lib/listini/pracal.ts): il vecchio caricamento è spento.
  if (process.env.TAPPARELLE_VECCHIE !== "1") return NextResponse.json({ error: "Il vecchio listino tapparelle non si carica più: vale il catalogo nuovo (pracal)." }, { status: 410 });

  const brand = await prisma.brand.findUnique({ where: { nome: BRAND } });
  if (!brand) return NextResponse.json({ error: "brand P&C non trovato" }, { status: 400 });

  const prodottiCount = await prisma.prodotto.count({
    where: { brandId: brand.id, OR: TIPOLOGIE_PREFIXES.map((p) => ({ tipologia: { startsWith: p } })) },
  });
  const modelliCount = await prisma.modelloProdotto.count({
    where: { brandId: brand.id, OR: TIPOLOGIE_PREFIXES.map((p) => ({ tipologia: { startsWith: p } })) },
  });
  const optionaliCount = await prisma.optional.count({
    where: { brandId: brand.id, gruppiApplicabili: { has: GRUPPO } },
  });

  return NextResponse.json({ ok: true, dryRun: true, prodottiCount, modelliCount, optionaliCount });
}
