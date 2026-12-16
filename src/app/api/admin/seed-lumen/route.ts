import { NextRequest, NextResponse } from "next/server";
import { caricaLumen } from "@/lib/listini/lumen-server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;
const ok = (req: NextRequest) => req.headers.get("x-seed-key") === SECRET;

/** Serramenti in PVC-alluminio Lumen K (gruppo SERRAMENTI, «PVC-Alluminio — Lumen K»).
 * GET = prova, POST = crea le voci mancanti, POST ?riallinea=1 = riporta anche prezzi e optional ai valori della griglia calcolata (rilanciabile). */
export async function GET(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json((await caricaLumen({ prova: true, riallinea: req.nextUrl.searchParams.get("riallinea") === "1" })) ?? { error: "brand P&C non trovato" });
}

export async function POST(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json((await caricaLumen({ riallinea: req.nextUrl.searchParams.get("riallinea") === "1" })) ?? { error: "brand P&C non trovato" });
  } catch (e) {
    return NextResponse.json({ error: String(e).slice(0, 300) }, { status: 500 });
  }
}
