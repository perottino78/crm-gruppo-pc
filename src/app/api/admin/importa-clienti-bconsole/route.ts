import { NextRequest, NextResponse } from "next/server";
import { importaAnagraficheBC } from "@/lib/clienti/importa-anagrafiche";
import type { AnagraficaBConsole } from "@/lib/clienti/bconsole";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;

// Importa lead e clienti letti da BConsole (array JSON nel corpo, a blocchi di qualche centinaio).
// Non duplica: riconosce il cliente per n. anagrafica BConsole, P.IVA, C.F., email, telefono o nome e cognome;
// su quelli già presenti completa solo i campi vuoti. Commerciale dalla sigla BConsole, se manca va a Ugo.
// ?prova=1 conta soltanto, senza scrivere.
export async function POST(req: NextRequest) {
  const key = req.headers.get("x-seed-key") || req.nextUrl.searchParams.get("key");
  if (key !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const prova = req.nextUrl.searchParams.get("prova") === "1";
  let elenco: AnagraficaBConsole[];
  try {
    elenco = JSON.parse(await req.text());
    if (!Array.isArray(elenco)) throw new Error("serve un array");
  } catch (e) {
    return NextResponse.json({ error: `JSON non valido: ${(e as Error).message}` }, { status: 400 });
  }

  return NextResponse.json({ prova, ...(await importaAnagraficheBC(elenco, prova)) });
}
