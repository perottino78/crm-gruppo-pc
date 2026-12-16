import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contrattiDi } from "@/lib/provvigioni/server";
import { stessaPersona } from "@/lib/provvigioni/calcoli";
import { SIGLE_COMMERCIALI } from "@/lib/clienti/bconsole";

export const dynamic = "force-dynamic";
export const maxDuration = 120;
// Senza SEED_SECRET su Vercel nessuna chiave è valida (la vecchia chiave scritta nel codice non vale più).
const SECRET = process.env.SEED_SECRET || `chiave-non-impostata-${crypto.randomUUID()}`;

/**
 * Diagnosi in sola lettura dei contratti (stessa logica della pagina Contratti, per tutti i venditori):
 * quanti sono, quali pratiche di ONE sono state unite a un contratto di BConsole e quali coppie restano sospette
 * (stesso cliente e date vicine ma importi diversi). Solo numeri di contratto, nessun dato personale.
 */
export async function GET(req: NextRequest) {
  if ((req.headers.get("x-seed-key") || req.nextUrl.searchParams.get("key")) !== SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const persone = await prisma.utente.findMany({
    where: { OR: [{ ruolo: "COMMERCIALE" }, { vende: true }, { username: { in: Object.values(SIGLE_COMMERCIALI) } }] },
    select: { id: true, nome: true, username: true },
  });
  const contratti = await contrattiDi(persone);
  const unite = contratti.filter((c) => c.ancheInBConsole?.length).map((c) => ({ crm: c.numero, bconsole: c.ancheInBConsole!.map((b) => b.numero), pagamenti: c.pagamenti.length, incassato: c.pagamenti.reduce((t, p) => t + p.incassato, 0) }));
  const crm = contratti.filter((c) => c.origine === "CRM"), bc = contratti.filter((c) => c.origine === "BCONSOLE");
  const sospette: { crm: string; bconsole: string; giorni: number; importiCrm: number[]; importiBC: number[]; imponibileCrm: number; imponibileBC: number }[] = [];
  for (const b of bc) for (const c of crm) {
    if (!b.data || !c.data || !stessaPersona(b.clienteNome, c.clienteNome)) continue;
    const g = Math.round((b.data.getTime() - c.data.getTime()) / 86400000);
    if (g >= -30 && g <= 120) sospette.push({ crm: c.numero, bconsole: b.numero, giorni: g, importiCrm: c.pagamenti.map((p) => p.importo), importiBC: b.pagamenti.map((p) => p.importo), imponibileCrm: c.imponibile, imponibileBC: b.imponibile });
  }
  return NextResponse.json({ contratti: contratti.length, daCrm: crm.length, daBConsole: bc.length, unite: unite.length, esempiUnite: unite.slice(0, 40), sospetteRimaste: sospette.length, esempiSospette: sospette.slice(0, 40) });
}
