import { NextRequest, NextResponse } from "next/server";
import { caricaCoprifiliK2 } from "@/lib/listini/coprifili-server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;
const ok = (req: NextRequest) => req.headers.get("x-seed-key") === SECRET;

/** Coprifili PVC, alluminio e legno del fornitore dei serramenti (listino × 0,55 × 2): GET = prova, POST = carica (rilanciabile). */
export async function GET(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await caricaCoprifiliK2(true));
}

export async function POST(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await caricaCoprifiliK2(false));
  } catch (e) {
    return NextResponse.json({ error: String(e).slice(0, 300) }, { status: 500 });
  }
}
