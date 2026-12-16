import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { svuotaCacheListino } from "@/lib/listini/cache";
import { eTapparellaVecchia } from "@/lib/listini/pracal";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;
const ok = (req: NextRequest) => req.headers.get("x-seed-key") === SECRET;
const LOTTO = 4000;

/**
 * Pulizia dei vecchi listini tapparelle (Ugo 16/12/2026: «lascia solo i kit manuale e motorizzato dei vecchi listini»).
 * Si tolgono i Prodotto (≈50.000 righe: Minibox, L14, Obliqua, Lupin, guide, accessori) che nessuna offerta usa e i modelli che restano
 * senza prodotti; i 5 optional «Accessorio Minibox» si spengono (restano sulle offerte già fatte). Quel che è già in un'offerta non si tocca.
 * GET = prova (conta), POST = esegue un lotto (si rilancia finché `restanti` è 0).
 */
async function esegui(prova: boolean) {
  const brand = await prisma.brand.findUnique({ where: { nome: "P&C" } });
  if (!brand) return { errore: "marchio P&C non trovato" };
  // startsWith diventa LIKE e «_» vale qualsiasi carattere: ricontrollo il prefisso in JS
  const candidati = (await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "TAPPARELLE_" } }, select: { id: true, tipologia: true, _count: { select: { righe: true } } } })).filter((p) => eTapparellaVecchia(p.tipologia));
  const liberi = candidati.filter((p) => p._count.righe === 0);
  const usati = candidati.length - liberi.length;
  let rimossi = 0;
  if (!prova) {
    const lotto = liberi.slice(0, LOTTO).map((p) => p.id);
    if (lotto.length) rimossi = (await prisma.prodotto.deleteMany({ where: { id: { in: lotto } } })).count;
  }
  const restanti = liberi.length - rimossi;
  let modelliRimossi = 0, optionalSpenti = 0;
  if (!prova && restanti === 0) {
    const modelli = (await prisma.modelloProdotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "TAPPARELLE_" } }, select: { id: true, tipologia: true } })).filter((m) => eTapparellaVecchia(m.tipologia));
    const conProdotti = new Set((await prisma.prodotto.findMany({ where: { brandId: brand.id, tipologia: { startsWith: "TAPPARELLE_" } }, select: { tipologia: true }, distinct: ["tipologia"] })).map((p) => p.tipologia));
    const daTogliere = modelli.filter((m) => !conProdotti.has(m.tipologia)).map((m) => m.id);
    if (daTogliere.length) modelliRimossi = (await prisma.modelloProdotto.deleteMany({ where: { id: { in: daTogliere } } })).count;
    optionalSpenti = (await prisma.optional.updateMany({ where: { brandId: brand.id, categoria: "Accessorio Minibox", attivo: true }, data: { attivo: false } })).count;
    svuotaCacheListino();
  }
  return { prova, vecchiTotali: candidati.length, usatiInOfferte: usati, rimossi, restanti, modelliRimossi, optionalSpenti };
}

export async function GET(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await esegui(true));
}
export async function POST(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await esegui(false));
}
