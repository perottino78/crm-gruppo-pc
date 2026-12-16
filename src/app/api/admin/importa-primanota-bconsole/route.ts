import { NextRequest, NextResponse } from "next/server";
import { importaPrimaNotaBC, type MovimentoBC } from "@/lib/amministrazione/primanota-bconsole";
import { registra } from "@/lib/amministrazione/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;

// Importa i movimenti della prima nota di BConsole (array JSON di MovimentoBC, a blocchi) e li abbina alle fatture.
// Rilanciabile: impronta BCPN:<id>, i movimenti già in ONE (estratto conto o a mano) si riconoscono. ?prova=1 conta soltanto.
export async function POST(req: NextRequest) {
  const key = req.headers.get("x-seed-key") || req.nextUrl.searchParams.get("key");
  if (key !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const prova = req.nextUrl.searchParams.get("prova") === "1";
  let elenco: MovimentoBC[];
  try {
    elenco = JSON.parse(await req.text());
    if (!Array.isArray(elenco)) throw new Error("serve un array");
  } catch (e) {
    return NextResponse.json({ error: `JSON non valido: ${(e as Error).message}` }, { status: 400 });
  }
  const e = await importaPrimaNotaBC(elenco, prova);
  if (!prova && (e.nuovi || e.riconosciuti)) await registra("Importazione", null, "Prima nota BConsole", `${elenco.length} movimenti: ${e.nuovi} nuovi, ${e.riconosciuti} già in ONE, ${e.abbinati} abbinati a fatture`, "Import BConsole");
  return NextResponse.json(e);
}
