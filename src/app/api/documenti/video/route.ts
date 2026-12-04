// Permesso di caricare un video nell'archivio Vercel Blob (il browser poi lo manda direttamente là, senza passare dal server).
import { NextRequest, NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth";
import { puoVedereEntita } from "@/lib/documenti/server";
import { ENTITA_DOCUMENTI } from "@/lib/ordini/calcoli";
import { MAX_VIDEO, TIPI_VIDEO, archivioAttivo, prefissoBlob } from "@/lib/documenti/video";

export const dynamic = "force-dynamic";

/** Il browser chiede prima se l'archivio è attivo, per dare un messaggio chiaro invece dell'errore tecnico. */
export async function GET() {
  return NextResponse.json({ attivo: archivioAttivo() });
}

export async function POST(req: NextRequest) {
  if (!archivioAttivo()) return NextResponse.json({ error: "L'archivio dei video non è ancora attivo: va creato in Vercel (Storage › Blob) e collegato a P&C ONE." }, { status: 503 });
  const body = (await req.json()) as HandleUploadBody;
  try {
    const r = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, payload) => {
        const u = await getCurrentUser();
        if (!u) throw new Error("Sessione scaduta: riapri il CRM e riprova.");
        const p = JSON.parse(payload ?? "{}") as { entita?: string; entitaId?: string };
        const entita = String(p.entita ?? ""), entitaId = String(p.entitaId ?? "");
        if (!ENTITA_DOCUMENTI.includes(entita) || !entitaId) throw new Error("Richiesta non valida.");
        if (!pathname.startsWith(prefissoBlob(entita, entitaId))) throw new Error("Percorso non valido.");
        if (!(await puoVedereEntita(u, entita, entitaId))) throw new Error("Non autorizzato.");
        return { allowedContentTypes: TIPI_VIDEO, maximumSizeInBytes: MAX_VIDEO, addRandomSuffix: true };
      },
      // il documento lo registra il browser a caricamento finito (`/api/documenti/video/registra`)
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Errore" }, { status: 400 });
  }
}
