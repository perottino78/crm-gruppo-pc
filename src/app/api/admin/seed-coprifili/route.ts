import { NextRequest, NextResponse } from "next/server";
import { caricaCoprifili } from "@/lib/listini/coprifili-server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;
const ok = (req: NextRequest) => req.headers.get("x-seed-key") === SECRET;

/** Coprifili, angolari e listelli in PVC (INDOOR › SERRAMENTI › PVC — Coprifili e angolari): GET = prova, POST = carica (rilanciabile). */
export async function GET(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await caricaCoprifili(true));
}

export async function POST(req: NextRequest) {
  if (!ok(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await caricaCoprifili(false));
  } catch (e) {
    return NextResponse.json({ error: String(e).slice(0, 300) }, { status: 500 });
  }
}
