// Grafici del risparmio dello Studio salvati da soli (passo Risparmio e Proposta): finiscono nella pagina
// «☀️ Il risparmio del tuo impianto» dell'offerta stampata anche se poi si usa «↓ Importa nel preventivo».
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { salvaGraficiStudio } from "@/lib/solaris/porta-in-offerta";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const utente = await getCurrentUser();
  if (!utente) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const grafici = (Array.isArray(body.grafici) ? body.grafici : [])
    .map((g) => g as { titolo?: unknown; dataUri?: unknown })
    .filter((g) => typeof g.titolo === "string" && typeof g.dataUri === "string" && g.dataUri.length <= 900_000)
    .map((g) => ({ titolo: String(g.titolo), dataUri: String(g.dataUri) }));
  const esito = await salvaGraficiStudio(id, utente, grafici);
  if (!esito.ok) return NextResponse.json({ error: esito.errore }, { status: 400 });
  const p = await prisma.solarisProgetto.findUnique({ where: { id }, select: { preventivoId: true } });
  if (p?.preventivoId) revalidatePath(`/preventivi/${p.preventivoId}/stampa`);
  return NextResponse.json(esito);
}
