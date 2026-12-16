import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registra } from "@/lib/amministrazione/server";

export const dynamic = "force-dynamic";
// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;

// Fornitori doppi (es. creato dall'import BConsole perché il nome era scritto in modo diverso).
// GET ?q=<nome>: fornitori che contengono il nome, con quante cose sono collegate e le fatture d'acquisto (sola lettura).
// POST { da, a }: sposta tutto ciò che punta al fornitore «da» sul fornitore «a»; senza ?esegui=1 conta soltanto.
// «da» si elimina solo se è stato creato da un import e non resta collegato a niente.

async function collegati(id: string) {
  const [fatture, scadenze, ordini, articoli, schede, modelli, righeOrdine, bolle, aumenti, kit, ddt] = await Promise.all([
    prisma.fatturaAcquisto.count({ where: { fornitoreId: id } }),
    prisma.scadenza.count({ where: { soggettoId: id } }),
    prisma.ordineFornitore.count({ where: { fornitoreId: id } }),
    prisma.articolo.count({ where: { fornitoreId: id } }),
    prisma.schedaProduzioneModello.count({ where: { fornitoreId: id } }),
    prisma.modelloProdotto.count({ where: { fornitoreId: id } }),
    prisma.rigaOrdine.count({ where: { fornitoreId: id } }),
    prisma.bollaEntrata.count({ where: { fornitoreId: id } }),
    prisma.aumentoListino.count({ where: { fornitoreId: id } }),
    prisma.componenteKit.count({ where: { fornitoreId: id } }),
    prisma.ddtUscita.count({ where: { fornitoreId: id } }),
  ]);
  return { fatture, scadenze, ordini, articoli, schede, modelli, righeOrdine, bolle, aumenti, kit, ddt };
}

export async function GET(req: NextRequest) {
  if ((req.headers.get("x-seed-key") || req.nextUrl.searchParams.get("key")) !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 3) return NextResponse.json({ error: "q (almeno 3 lettere)" }, { status: 400 });
  const soggetti = await prisma.soggetto.findMany({
    where: { ragioneSociale: { contains: q, mode: "insensitive" } }, take: 20,
    select: { id: true, ragioneSociale: true, partitaIva: true, ruoli: true, note: true, createdAt: true },
  });
  const out = [];
  for (const s of soggetti) {
    const fatture = await prisma.fatturaAcquisto.findMany({
      where: { OR: [{ fornitoreId: s.id }, { fornitoreNome: { equals: s.ragioneSociale, mode: "insensitive" } }] },
      orderBy: { data: "desc" }, take: 60,
      select: { numero: true, data: true, totale: true, chiave: true, fornitoreId: true, fornitoreNome: true },
    });
    out.push({ ...s, collegati: await collegati(s.id), fatture });
  }
  return NextResponse.json({ soggetti: out });
}

export async function POST(req: NextRequest) {
  if ((req.headers.get("x-seed-key") || req.nextUrl.searchParams.get("key")) !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const esegui = req.nextUrl.searchParams.get("esegui") === "1";
  let corpo: { da?: string; a?: string };
  try { corpo = JSON.parse(await req.text()); } catch { return NextResponse.json({ error: "JSON non valido" }, { status: 400 }); }
  if (!corpo.da || !corpo.a || corpo.da === corpo.a) return NextResponse.json({ error: "servono da e a diversi" }, { status: 400 });
  const [da, a] = await Promise.all([
    prisma.soggetto.findUnique({ where: { id: corpo.da }, select: { id: true, ragioneSociale: true, note: true } }),
    prisma.soggetto.findUnique({ where: { id: corpo.a }, select: { id: true, ragioneSociale: true } }),
  ]);
  if (!da || !a) return NextResponse.json({ error: "fornitore non trovato" }, { status: 404 });
  const prima = await collegati(da.id);
  if (!esegui) return NextResponse.json({ prova: true, da, a, daSpostare: prima });

  await prisma.$transaction(async (tx) => {
    await tx.fatturaAcquisto.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id, fornitoreNome: a.ragioneSociale } });
    await tx.scadenza.updateMany({ where: { soggettoId: da.id }, data: { soggettoId: a.id, controparte: a.ragioneSociale } });
    await tx.ordineFornitore.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.articolo.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.schedaProduzioneModello.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.modelloProdotto.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.rigaOrdine.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.bollaEntrata.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.aumentoListino.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.componenteKit.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
    await tx.ddtUscita.updateMany({ where: { fornitoreId: da.id }, data: { fornitoreId: a.id } });
  }, { timeout: 30000 });

  const dopo = await collegati(da.id);
  const vuoto = Object.values(dopo).every((n) => n === 0);
  let eliminato = false;
  if (vuoto && /creato dall'import/i.test(da.note ?? "")) {
    await prisma.soggetto.delete({ where: { id: da.id } });
    eliminato = true;
  }
  await registra("Fornitore", a.id, "Fornitori uniti", `«${da.ragioneSociale}» unito in «${a.ragioneSociale}»${eliminato ? " (doppione eliminato)" : ""}`, "Import BConsole");
  return NextResponse.json({ prova: false, da, a, spostati: prima, eliminato });
}
