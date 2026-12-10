import { NextRequest, NextResponse } from "next/server";
import { caricaAlzanti } from "@/lib/listini/alzanti-server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const SECRET = process.env.SEED_SECRET || "gpc-2026-seed-x7f2";
const ok = (req: NextRequest) => req.headers.get("x-seed-key") === SECRET;

/** Alzanti scorrevoli PVC, PVC-alluminio e alluminio (gruppo SERRAMENTI, «<materiale> — Alzante scorrevole»).
 * GET = prova, POST = crea le voci mancanti, POST ?riallinea=1 = riporta anche prezzi e optional ai valori dei file (rilanciabile). */
export async function GET(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json((await caricaAlzanti({ prova: true, riallinea: req.nextUrl.searchParams.get("riallinea") === "1" })) ?? { error: "brand P&C non trovato" });
}

export async function POST(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json((await caricaAlzanti({ riallinea: req.nextUrl.searchParams.get("riallinea") === "1" })) ?? { error: "brand P&C non trovato" });
  } catch (e) {
    return NextResponse.json({ error: String(e).slice(0, 300) }, { status: 500 });
  }
}
